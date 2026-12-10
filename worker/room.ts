import { DurableObject } from 'cloudflare:workers';
import { POSTERS, makeChoices, pickPosters, type ChoiceSet, type Poster } from '../shared/posters';
import {
	QUESTION_BANK,
	getCoverCategoryLabel,
	getQuestionById,
	pickQuestions,
} from '../shared/questions';
import {
	ELIMINATION_STARTING_LIVES,
	TRADITIONAL_ROUNDS,
	WAGER_TIME_MS,
	pointsForCorrect,
	type AnswerRecord,
	type CompetitionFormat,
	type DeckCategory,
	type PlayerStructure,
	type RevealResult,
	type RoomPlayerPublic,
	type RoomSettings,
	type Standing,
	type TeamPublic,
	type TriviaQuestion,
} from '../shared/types';

export interface Env {
	TRIVIA_ROOMS: DurableObjectNamespace<TriviaRoom>;
	ASSETS: Fetcher;
}

type Phase = 'lobby' | 'wager' | 'question' | 'reveal' | 'over';

interface StoredAnswer extends AnswerRecord {
	seq?: number;
}

interface RoomPlayer {
	id: string;
	name: string;
	token: string;
	connected: boolean;
	disconnectedAt: number | null;
	teamId: string | null;
	score: number;
	correctCount: number;
	lives: number;
	eliminated: boolean;
	eliminatedRound: number | null;
	usedWagers: number[];
	pendingWager: number | null;
	lockedWager: number | null;
	currentWager: number | null;
	/** answers[questionIndex] = StoredAnswer */
	answers: Record<number, StoredAnswer>;
}

interface RoomTeam {
	id: string;
	name: string;
	memberIds: string[];
	score: number;
	correctCount: number;
	lives: number;
	eliminated: boolean;
	eliminatedRound: number | null;
	usedWagers: number[];
	pendingWager: number | null;
	lockedWager: number | null;
	currentWager: number | null;
	captainId: string | null;
	suggestions: Record<string, { choice?: number | null; wager?: number | null }>;
	answers: Record<number, StoredAnswer>;
}

interface RoomState {
	id: string;
	settings: RoomSettings;
	players: Record<string, RoomPlayer>;
	teams: Record<string, RoomTeam>;
	teamOrder: string[];
	hostId: string | null;
	phase: Phase;
	contentKind: 'poster' | 'trivia';
	questionIds: string[];
	/** Parallel to questionIds. Same four choices for every participant. */
	choiceSets: ChoiceSet[];
	currentIndex: number;
	answerSeq: number;
	wagerDeadline: number | null;
	questionStartAt: number | null;
	questionDeadline: number | null;
	revealEndsAt: number | null;
	createdAt: number;
	lastRevealExtras?: {
		luckyBreak?: boolean;
		slowestLoserId?: string | null;
		category?: string | null;
		fact?: string | null;
	} | null;
}

interface SocketAttachment {
	playerId: string;
	token: string;
}

const MAX_PLAYERS = 20;
const MAX_TEAMS = 6;
const MIN_PLAYERS_TO_START = 2;
const RECONNECT_GRACE_MS = 30_000;
const ROOM_IDLE_TTL_MS = 60 * 60 * 1000;
const REVEAL_MS = 5_000;
const MAX_NAME_LEN = 16;
const MAX_TEAM_NAME_LEN = 18;

const POSTER_BY_ID = new Map<string, Poster>(POSTERS.map((poster) => [poster.id, poster]));

const DEFAULT_SETTINGS: RoomSettings = {
	questionCount: 8,
	timePerQuestionMs: 20_000,
	category: 'all',
	structure: 'ffa',
	format: 'speed',
};

function clampCategory(raw: unknown): DeckCategory {
	if (raw === 'movie' || raw === 'album' || raw === 'all' || raw === 'trivia') return raw;
	return 'all';
}

function clampStructure(raw: unknown): PlayerStructure {
	if (raw === 'teams' || raw === 'ffa') return raw;
	return 'ffa';
}

function clampFormat(raw: unknown): CompetitionFormat {
	if (raw === 'traditional' || raw === 'elimination' || raw === 'speed') return raw;
	return 'speed';
}

function clampSettings(raw: unknown): RoomSettings {
	const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const format = clampFormat(s.format);
	const structure = clampStructure(s.structure);
	const category = clampCategory(s.category);
	const rawCount = Math.round(Number(s.questionCount));
	const rawTime = Math.round(Number(s.timePerQuestionMs));
	const questionCount =
		format === 'traditional'
			? TRADITIONAL_ROUNDS
			: Number.isFinite(rawCount)
				? Math.min(20, Math.max(3, rawCount))
				: DEFAULT_SETTINGS.questionCount;
	const timePerQuestionMs = Number.isFinite(rawTime)
		? Math.min(60_000, Math.max(5_000, rawTime))
		: DEFAULT_SETTINGS.timePerQuestionMs;
	return {
		questionCount,
		timePerQuestionMs,
		category,
		structure,
		format,
	};
}

function sanitizeName(raw: string | null, fallback: string, maxLen = MAX_NAME_LEN): string {
	if (!raw) return fallback;
	// eslint-disable-next-line no-control-regex
	const cleaned = raw.replace(/[\u0000-\u001f]/g, '').trim().slice(0, maxLen);
	return cleaned || fallback;
}

function shuffleChoicesForQuestion(q: TriviaQuestion): ChoiceSet {
	const indexed = q.choices.map((text, idx) => ({ text, isAnswer: idx === q.answer }));
	for (let i = indexed.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[indexed[i], indexed[j]] = [indexed[j], indexed[i]];
	}
	return {
		choices: indexed.map((item) => item.text) as ChoiceSet['choices'],
		answer: indexed.findIndex((item) => item.isAnswer),
	};
}

function publicPlayer(p: RoomPlayer): RoomPlayerPublic {
	return {
		id: p.id,
		name: p.name,
		score: p.score,
		correct: p.correctCount,
		connected: p.connected,
		teamId: p.teamId,
		lives: p.lives,
		eliminated: p.eliminated,
		eliminatedRound: p.eliminatedRound,
		usedWagers: p.usedWagers,
	};
}

function publicTeam(t: RoomTeam): TeamPublic {
	return {
		id: t.id,
		name: t.name,
		memberIds: t.memberIds,
		score: t.score,
		correct: t.correctCount,
		lives: t.lives,
		eliminated: t.eliminated,
		eliminatedRound: t.eliminatedRound,
		usedWagers: t.usedWagers,
		captainId: t.captainId,
	};
}

function publicPoster(poster: Poster, reveal: boolean) {
	if (!reveal) return { id: poster.id, kind: poster.kind, src: poster.src };
	return { id: poster.id, kind: poster.kind, src: poster.src, title: poster.title, year: poster.year };
}

function standingsOf(room: RoomState): Standing[] {
	const format = room.settings.format ?? 'speed';
	const isTeams = room.settings.structure === 'teams';

	if (isTeams) {
		const teams = room.teamOrder
			.map((id) => room.teams[id])
			.filter((t): t is RoomTeam => Boolean(t) && t.memberIds.length > 0);

		return teams
			.map((t) => ({
				playerId: t.id,
				name: t.name,
				score: t.score,
				correct: t.correctCount,
				lives: t.lives,
				eliminated: t.eliminated,
				eliminatedRound: t.eliminatedRound,
				isTeam: true,
				memberNames: t.memberIds.map((pid) => room.players[pid]?.name).filter(Boolean) as string[],
			}))
			.sort((a, b) => {
				if (format === 'elimination') {
					if (Boolean(a.eliminated) !== Boolean(b.eliminated)) return a.eliminated ? 1 : -1;
					if ((b.lives ?? 0) !== (a.lives ?? 0)) return (b.lives ?? 0) - (a.lives ?? 0);
					if ((b.eliminatedRound ?? 999) !== (a.eliminatedRound ?? 999)) {
						return (b.eliminatedRound ?? 999) - (a.eliminatedRound ?? 999);
					}
					return b.correct - a.correct || a.name.localeCompare(b.name);
				}
				return b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name);
			});
	}

	return Object.values(room.players)
		.map((p) => ({
			playerId: p.id,
			name: p.name,
			score: p.score,
			correct: p.correctCount,
			lives: p.lives,
			eliminated: p.eliminated,
			eliminatedRound: p.eliminatedRound,
			isTeam: false,
		}))
		.sort((a, b) => {
			if (format === 'elimination') {
				if (Boolean(a.eliminated) !== Boolean(b.eliminated)) return a.eliminated ? 1 : -1;
				if ((b.lives ?? 0) !== (a.lives ?? 0)) return (b.lives ?? 0) - (a.lives ?? 0);
				if ((b.eliminatedRound ?? 999) !== (a.eliminatedRound ?? 999)) {
					return (b.eliminatedRound ?? 999) - (a.eliminatedRound ?? 999);
				}
				return b.correct - a.correct || a.name.localeCompare(b.name);
			}
			return b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name);
		});
}

function lowestRemainingWager(used: number[]): number {
	const usedSet = new Set(used);
	for (let v = 1; v <= 10; v++) {
		if (!usedSet.has(v)) return v;
	}
	return 1;
}

export class TriviaRoom extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
	}

	private async getRoom(): Promise<RoomState | undefined> {
		const room = await this.ctx.storage.get<RoomState>('room');
		if (room) {
			if (!room.teams) room.teams = {};
			if (!room.teamOrder) room.teamOrder = [];
			if (!room.contentKind) room.contentKind = room.settings?.category === 'trivia' ? 'trivia' : 'poster';
		}
		return room;
	}

	private async saveRoom(room: RoomState): Promise<void> {
		await this.ctx.storage.put('room', room);
	}

	private playerList(room: RoomState): RoomPlayerPublic[] {
		return Object.values(room.players).map(publicPlayer);
	}

	private teamList(room: RoomState): TeamPublic[] {
		return (room.teamOrder ?? [])
			.map((id) => room.teams?.[id])
			.filter((t): t is RoomTeam => Boolean(t))
			.map(publicTeam);
	}

	private ensureDefaultTeams(room: RoomState): void {
		if (room.teamOrder.length < 2) {
			for (let i = 1; i <= 2; i++) {
				const id = `team-${i}`;
				if (!room.teams[id]) {
					room.teams[id] = {
						id,
						name: `Team ${i}`,
						memberIds: [],
						score: 0,
						correctCount: 0,
						lives: ELIMINATION_STARTING_LIVES,
						eliminated: false,
						eliminatedRound: null,
						usedWagers: [],
						pendingWager: null,
						lockedWager: null,
						currentWager: null,
						captainId: null,
						suggestions: {},
						answers: {},
					};
					room.teamOrder.push(id);
				}
			}
		}
		this.assignUnassignedPlayersToTeams(room);
	}

	private assignUnassignedPlayersToTeams(room: RoomState): void {
		if (room.settings.structure !== 'teams' || room.teamOrder.length === 0) return;
		for (const p of Object.values(room.players)) {
			if (!p.teamId || !room.teams[p.teamId]) {
				const smallestId = this.smallestTeamId(room);
				if (smallestId) {
					p.teamId = smallestId;
					if (!room.teams[smallestId].memberIds.includes(p.id)) {
						room.teams[smallestId].memberIds.push(p.id);
					}
				}
			}
		}
	}

	private smallestTeamId(room: RoomState): string | null {
		let bestId: string | null = null;
		let bestLen = Infinity;
		for (const tid of room.teamOrder) {
			const team = room.teams[tid];
			if (!team) continue;
			if (team.memberIds.length < bestLen) {
				bestLen = team.memberIds.length;
				bestId = tid;
			}
		}
		return bestId;
	}

	private movePlayerToTeam(room: RoomState, player: RoomPlayer, targetTeamId: string): boolean {
		const target = room.teams[targetTeamId];
		if (!target) return false;
		if (player.teamId && room.teams[player.teamId]) {
			room.teams[player.teamId].memberIds = room.teams[player.teamId].memberIds.filter(
				(id) => id !== player.id
			);
		}
		player.teamId = targetTeamId;
		if (!target.memberIds.includes(player.id)) {
			target.memberIds.push(player.id);
		}
		return true;
	}

	private autoBalanceTeams(room: RoomState): void {
		if (room.teamOrder.length === 0) return;
		for (const tid of room.teamOrder) {
			if (room.teams[tid]) room.teams[tid].memberIds = [];
		}
		const players = Object.values(room.players);
		players.forEach((p, i) => {
			const tid = room.teamOrder[i % room.teamOrder.length];
			p.teamId = tid;
			room.teams[tid].memberIds.push(p.id);
		});
	}

	private broadcast(payload: unknown, exclude?: WebSocket): void {
		const msg = JSON.stringify(payload);
		for (const ws of this.ctx.getWebSockets()) {
			if (ws === exclude) continue;
			try {
				ws.send(msg);
			} catch {
				// Ignore sockets that are already closing
			}
		}
	}

	private sendToTeam(room: RoomState, teamId: string, payload: unknown): void {
		const team = room.teams[teamId];
		if (!team) return;
		const memberSet = new Set(team.memberIds);
		const msg = JSON.stringify(payload);
		for (const ws of this.ctx.getWebSockets()) {
			const att = ws.deserializeAttachment() as SocketAttachment | null;
			if (!att?.playerId || !memberSet.has(att.playerId)) continue;
			try {
				ws.send(msg);
			} catch {
				// Ignore
			}
		}
	}

	private currentPoster(room: RoomState): Poster | null {
		if (room.contentKind !== 'poster') return null;
		if (room.currentIndex < 0 || room.currentIndex >= room.questionIds.length) return null;
		return POSTER_BY_ID.get(room.questionIds[room.currentIndex]) ?? null;
	}

	private currentTrivia(room: RoomState): TriviaQuestion | null {
		if (room.contentKind !== 'trivia') return null;
		if (room.currentIndex < 0 || room.currentIndex >= room.questionIds.length) return null;
		return getQuestionById(room.questionIds[room.currentIndex]) ?? null;
	}

	private currentCategoryLabel(room: RoomState): string {
		if (room.contentKind === 'trivia') {
			return this.currentTrivia(room)?.category ?? 'Trivia';
		}
		const poster = this.currentPoster(room);
		return poster ? getCoverCategoryLabel(poster.kind, poster.year) : 'Cover';
	}

	private assignCaptainsForRound(room: RoomState): void {
		if (room.settings.structure !== 'teams') return;
		const roundIdx = Math.max(0, room.currentIndex);
		for (const tid of room.teamOrder) {
			const team = room.teams[tid];
			if (!team) continue;
			team.suggestions = {};
			if (team.eliminated && room.settings.format === 'elimination') {
				team.captainId = null;
				continue;
			}
			const connectedMembers = team.memberIds.filter((id) => room.players[id]?.connected);
			if (connectedMembers.length === 0) {
				team.captainId = null;
				continue;
			}
			team.captainId = connectedMembers[roundIdx % connectedMembers.length];
		}
	}

	private ensureTeamHasConnectedCaptain(room: RoomState, teamId: string): boolean {
		const team = room.teams[teamId];
		if (!team) return false;
		if (team.captainId && room.players[team.captainId]?.connected) return false;
		const connectedMembers = team.memberIds.filter((id) => room.players[id]?.connected);
		team.captainId = connectedMembers[0] ?? null;
		return true;
	}

	private activeCompetitors(room: RoomState): Array<
		| { kind: 'player'; id: string; entity: RoomPlayer }
		| { kind: 'team'; id: string; entity: RoomTeam }
	> {
		const isElim = room.settings.format === 'elimination';
		if (room.settings.structure === 'teams') {
			return room.teamOrder
				.map((id) => room.teams[id])
				.filter((t): t is RoomTeam => {
					if (!t || t.memberIds.length === 0) return false;
					if (isElim && (t.eliminated || t.lives <= 0)) return false;
					const hasConnected = t.memberIds.some((pid) => room.players[pid]?.connected);
					return hasConnected || isElim;
				})
				.map((t) => ({ kind: 'team' as const, id: t.id, entity: t }));
		}
		return Object.values(room.players)
			.filter((p) => {
				if (isElim && (p.eliminated || p.lives <= 0)) return false;
				return p.connected || isElim;
			})
			.map((p) => ({ kind: 'player' as const, id: p.id, entity: p }));
	}

	private activeConnectedCompetitors(room: RoomState) {
		return this.activeCompetitors(room).filter((c) => {
			if (c.kind === 'player') return c.entity.connected;
			return c.entity.memberIds.some((pid) => room.players[pid]?.connected);
		});
	}

	private async scheduleNextAlarm(room: RoomState): Promise<void> {
		const deadlines: number[] = [];
		if (room.phase === 'wager' && room.wagerDeadline) {
			deadlines.push(room.wagerDeadline);
		}
		if (room.phase === 'question' && room.questionDeadline) {
			deadlines.push(room.questionDeadline);
		}
		if (room.phase === 'reveal' && room.revealEndsAt) {
			deadlines.push(room.revealEndsAt);
		}
		for (const p of Object.values(room.players)) {
			if (!p.connected && p.disconnectedAt) {
				deadlines.push(p.disconnectedAt + RECONNECT_GRACE_MS);
			}
		}
		if (deadlines.length > 0) {
			await this.ctx.storage.setAlarm(Math.min(...deadlines));
		}
	}

	private sendErrorAndClose(server: WebSocket, message: string): void {
		try {
			server.send(JSON.stringify({ type: 'error', message }));
			server.close(1008, message);
		} catch {
			// Ignore
		}
	}

	private scoreMap(room: RoomState) {
		return Object.fromEntries(
			Object.values(room.players).map((p) => [
				p.id,
				{
					score: p.score,
					correct: p.correctCount,
					lives: p.lives,
					eliminated: p.eliminated,
					eliminatedRound: p.eliminatedRound,
					usedWagers: p.usedWagers,
				},
			])
		);
	}

	private syncPayload(room: RoomState, player: RoomPlayer) {
		const inRound = room.phase === 'wager' || room.phase === 'question' || room.phase === 'reveal';
		const poster = inRound ? this.currentPoster(room) : null;
		const trivia = inRound ? this.currentTrivia(room) : null;
		const idx = room.currentIndex;

		const team = player.teamId ? room.teams[player.teamId] : undefined;
		const mine =
			idx >= 0
				? room.settings.structure === 'teams'
					? team?.answers[idx]
					: player.answers[idx]
				: undefined;

		const usedWagers = room.settings.structure === 'teams' ? (team?.usedWagers ?? []) : player.usedWagers;
		const currentWager =
			room.settings.structure === 'teams' ? (team?.currentWager ?? null) : player.currentWager;
		const pendingWager =
			room.settings.structure === 'teams' ? (team?.pendingWager ?? null) : player.pendingWager;
		const lockedWager =
			room.settings.structure === 'teams' ? (team?.lockedWager ?? null) : player.lockedWager;

		return {
			type: 'room_sync',
			roomId: room.id,
			playerId: player.id,
			name: player.name,
			token: player.token,
			isHost: room.hostId === player.id,
			phase: room.phase,
			settings: room.settings,
			contentKind: room.contentKind,
			players: this.playerList(room),
			teams: this.teamList(room),
			hostId: room.hostId,
			currentIndex: room.currentIndex,
			totalQuestions: room.settings.format === 'elimination' ? 0 : room.questionIds.length,
			categoryLabel: inRound ? this.currentCategoryLabel(room) : null,
			poster:
				room.phase !== 'wager' && poster ? publicPoster(poster, room.phase === 'reveal') : null,
			trivia:
				room.phase !== 'wager' && trivia
					? {
							id: trivia.id,
							category: trivia.category,
							question: trivia.question,
							fact: room.phase === 'reveal' ? (trivia.fact ?? null) : null,
						}
					: null,
			choices:
				room.phase !== 'wager' ? (room.choiceSets?.[room.currentIndex]?.choices ?? null) : null,
			answer: room.phase === 'reveal' ? (room.choiceSets?.[room.currentIndex]?.answer ?? null) : null,
			youChoice: mine?.choice ?? null,
			youLocked: Boolean(mine),
			youCorrect: Boolean(mine?.correct),
			youPoints: mine?.points ?? 0,
			usedWagers,
			currentWager,
			pendingWager,
			lockedWager: lockedWager !== null,
			teamSuggestions: team ? team.suggestions : {},
			wagerDeadline: room.wagerDeadline,
			questionStartAt: room.questionStartAt,
			questionDeadline: room.questionDeadline,
			revealEndsAt: room.revealEndsAt,
			scores: this.scoreMap(room),
			myAnswers: player.answers,
			serverNow: Date.now(),
			standings: room.phase === 'over' ? standingsOf(room) : null,
			luckyBreak: room.phase === 'reveal' ? Boolean(room.lastRevealExtras?.luckyBreak) : false,
			slowestLoserId:
				room.phase === 'reveal' ? (room.lastRevealExtras?.slowestLoserId ?? null) : null,
		};
	}

	private async beginRoundWager(room: RoomState): Promise<void> {
		const now = Date.now();
		room.phase = 'wager';
		room.wagerDeadline = now + WAGER_TIME_MS;
		room.questionStartAt = null;
		room.questionDeadline = null;
		room.revealEndsAt = null;
		room.lastRevealExtras = null;

		for (const p of Object.values(room.players)) {
			p.pendingWager = null;
			p.lockedWager = null;
			p.currentWager = null;
		}
		for (const t of Object.values(room.teams)) {
			t.pendingWager = null;
			t.lockedWager = null;
			t.currentWager = null;
		}
		this.assignCaptainsForRound(room);

		this.broadcast({
			type: 'wager_phase',
			index: room.currentIndex,
			total: room.questionIds.length,
			categoryLabel: this.currentCategoryLabel(room),
			timeMs: WAGER_TIME_MS,
			deadlineTs: room.wagerDeadline,
			serverNow: now,
			teams: this.teamList(room),
			players: this.playerList(room),
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async finalizeWagersAndSendQuestion(room: RoomState): Promise<void> {
		if (room.phase !== 'wager') return;
		for (const comp of this.activeCompetitors(room)) {
			const e = comp.entity;
			const validSet = new Set<number>();
			const usedSet = new Set(e.usedWagers);
			for (let v = 1; v <= 10; v++) {
				if (!usedSet.has(v)) validSet.add(v);
			}
			const picked =
				e.lockedWager && validSet.has(e.lockedWager)
					? e.lockedWager
					: e.pendingWager && validSet.has(e.pendingWager)
						? e.pendingWager
						: lowestRemainingWager(e.usedWagers);

			e.currentWager = picked;
			e.lockedWager = picked;
			if (!e.usedWagers.includes(picked)) {
				e.usedWagers.push(picked);
			}
		}
		room.wagerDeadline = null;
		room.phase = 'question';
		await this.sendQuestion(room);
	}

	private async sendQuestion(room: RoomState): Promise<void> {
		const idx = room.currentIndex;
		const now = Date.now();
		if (!room.choiceSets) room.choiceSets = [];

		let set: ChoiceSet;
		let posterPayload: ReturnType<typeof publicPoster> | null = null;
		let triviaPayload: { id: string; category: string; question: string } | null = null;

		if (room.contentKind === 'trivia') {
			const q = this.currentTrivia(room);
			if (!q) return;
			set = shuffleChoicesForQuestion(q);
			triviaPayload = { id: q.id, category: q.category, question: q.question };
		} else {
			const poster = this.currentPoster(room);
			if (!poster) return;
			set = makeChoices(poster);
			posterPayload = publicPoster(poster, false);
		}

		room.choiceSets[idx] = set;
		room.questionStartAt = now;
		room.questionDeadline = now + room.settings.timePerQuestionMs;
		room.revealEndsAt = null;
		room.lastRevealExtras = null;

		if (room.settings.format !== 'traditional') {
			this.assignCaptainsForRound(room);
		}

		const wagers =
			room.settings.format === 'traditional'
				? Object.fromEntries(
						this.activeCompetitors(room).map((c) => [c.id, c.entity.currentWager ?? 1])
					)
				: null;

		this.broadcast({
			type: 'poster',
			index: idx,
			total: room.settings.format === 'elimination' ? 0 : room.questionIds.length,
			contentKind: room.contentKind,
			categoryLabel: this.currentCategoryLabel(room),
			poster: posterPayload,
			trivia: triviaPayload,
			choices: set.choices,
			timeMs: room.settings.timePerQuestionMs,
			deadlineTs: room.questionDeadline,
			serverNow: now,
			wagers,
			teams: this.teamList(room),
			players: this.playerList(room),
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async finalizeQuestion(room: RoomState): Promise<void> {
		if (room.phase !== 'question') return;
		const now = Date.now();
		const idx = room.currentIndex;
		const format = room.settings.format ?? 'speed';
		const isTeams = room.settings.structure === 'teams';
		const poster = this.currentPoster(room);
		const trivia = this.currentTrivia(room);

		const results: RevealResult[] = [];
		let luckyBreak = false;
		let slowestLoserId: string | null = null;

		if (format === 'elimination') {
			const aliveComps = this.activeCompetitors(room);
			for (const c of aliveComps) {
				if (!c.entity.answers[idx]) {
					c.entity.answers[idx] = { choice: null, correct: false, points: 0, responseMs: null };
				}
			}

			const correctComps = aliveComps.filter((c) => c.entity.answers[idx]?.correct);
			const wrongOrBlank = aliveComps.filter((c) => !c.entity.answers[idx]?.correct);
			const slatedLossIds = new Set<string>();

			if (wrongOrBlank.length > 0) {
				for (const c of wrongOrBlank) slatedLossIds.add(c.id);
			} else if (aliveComps.length > 1) {
				// Everyone answered correctly: the last correct answer loses 1 life
				let slowest = aliveComps[0];
				for (const c of aliveComps) {
					const a = c.entity.answers[idx];
					const best = slowest.entity.answers[idx];
					const aMs = a?.responseMs ?? 0;
					const bMs = best?.responseMs ?? 0;
					if (aMs > bMs || (aMs === bMs && (a?.seq ?? 0) > (best?.seq ?? 0))) {
						slowest = c;
					}
				}
				slatedLossIds.add(slowest.id);
				slowestLoserId = slowest.id;
			}

			// Lucky Break Rule: if a question would eliminate every remaining participant, no one loses a life
			const wouldEliminateAll =
				aliveComps.length > 0 &&
				aliveComps.every((c) => c.entity.lives - (slatedLossIds.has(c.id) ? 1 : 0) <= 0);

			if (wouldEliminateAll) {
				luckyBreak = true;
				slatedLossIds.clear();
				slowestLoserId = null;
			}

			for (const c of aliveComps) {
				const lost = slatedLossIds.has(c.id) ? 1 : 0;
				let eliminatedNow = false;
				if (lost > 0) {
					c.entity.lives = Math.max(0, c.entity.lives - lost);
					if (c.entity.lives === 0) {
						c.entity.eliminated = true;
						c.entity.eliminatedRound = idx + 1;
						eliminatedNow = true;
					}
				}
				const a = c.entity.answers[idx];
				results.push({
					competitorId: c.id,
					playerId: c.id,
					name: c.entity.name,
					choice: a.choice,
					correct: a.correct,
					points: 0,
					responseMs: a.responseMs,
					lives: c.entity.lives,
					lifeDelta: lost > 0 ? -lost : 0,
					eliminatedNow,
					isTeam: isTeams,
				});
			}
		} else {
			const competitors = this.activeCompetitors(room);
			for (const c of competitors) {
				if (!c.entity.answers[idx]) {
					c.entity.answers[idx] = {
						choice: null,
						correct: false,
						points: 0,
						responseMs: null,
						wager: format === 'traditional' ? (c.entity.currentWager ?? null) : null,
					};
				}
				const a = c.entity.answers[idx];
				results.push({
					competitorId: c.id,
					playerId: c.id,
					name: c.entity.name,
					choice: a.choice,
					correct: a.correct,
					points: a.points,
					responseMs: a.responseMs,
					wager: format === 'traditional' ? (a.wager ?? c.entity.currentWager ?? null) : null,
					isTeam: isTeams,
				});
			}
		}

		room.phase = 'reveal';
		room.revealEndsAt = now + REVEAL_MS;
		room.questionDeadline = null;
		room.lastRevealExtras = {
			luckyBreak,
			slowestLoserId,
			category: trivia?.category ?? null,
			fact: trivia?.fact ?? null,
		};

		this.broadcast({
			type: 'reveal',
			index: idx,
			total: format === 'elimination' ? 0 : room.questionIds.length,
			contentKind: room.contentKind,
			poster: poster ? publicPoster(poster, true) : null,
			trivia: trivia
				? {
						id: trivia.id,
						category: trivia.category,
						question: trivia.question,
						fact: trivia.fact ?? null,
					}
				: null,
			answer: room.choiceSets?.[idx]?.answer ?? null,
			choices: room.choiceSets?.[idx]?.choices ?? null,
			results,
			luckyBreak,
			slowestLoserId,
			players: this.playerList(room),
			teams: this.teamList(room),
			scores: this.scoreMap(room),
			serverNow: now,
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async advance(room: RoomState): Promise<void> {
		const format = room.settings.format ?? 'speed';
		const isElim = format === 'elimination';

		if (isElim && room.currentIndex >= 0) {
			const remainingAlive = this.activeCompetitors(room);
			if (remainingAlive.length <= 1) {
				await this.finishGame(room);
				return;
			}
		}

		room.currentIndex += 1;
		if (room.currentIndex >= room.questionIds.length) {
			await this.finishGame(room);
			return;
		}

		if (format === 'traditional') {
			await this.beginRoundWager(room);
		} else {
			room.phase = 'question';
			await this.sendQuestion(room);
		}
	}

	private async finishGame(room: RoomState, reason?: string): Promise<void> {
		room.phase = 'over';
		room.wagerDeadline = null;
		room.questionDeadline = null;
		room.revealEndsAt = null;
		const standings = standingsOf(room);
		const format = room.settings.format ?? 'speed';

		let winners: string[] = [];
		if (standings.length > 0 && reason !== 'not_enough_players') {
			if (format === 'elimination') {
				const top = standings[0];
				winners = standings
					.filter(
						(s) =>
							Boolean(s.eliminated) === Boolean(top.eliminated) &&
							(s.lives ?? 0) === (top.lives ?? 0)
					)
					.map((s) => s.playerId);
			} else {
				const top = standings[0].score;
				winners = standings.filter((s) => s.score === top).map((s) => s.playerId);
			}
		}

		this.broadcast({
			type: 'game_over',
			standings,
			winners,
			reason,
			players: this.playerList(room),
			teams: this.teamList(room),
			scores: this.scoreMap(room),
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async endGameEarlyIfTooFew(room: RoomState): Promise<void> {
		if (room.phase !== 'wager' && room.phase !== 'question' && room.phase !== 'reveal') return;
		if (room.settings.structure === 'teams') {
			const connectedTeams = room.teamOrder.filter((tid) => {
				const t = room.teams[tid];
				if (!t) return false;
				if (room.settings.format === 'elimination' && t.eliminated) return false;
				return t.memberIds.some((pid) => room.players[pid]?.connected);
			});
			if (connectedTeams.length < 2) {
				await this.finishGame(room, 'not_enough_players');
			}
		} else {
			const connected = Object.values(room.players).filter((p) => {
				if (room.settings.format === 'elimination' && p.eliminated) return false;
				return p.connected;
			}).length;
			if (connected < MIN_PLAYERS_TO_START) {
				await this.finishGame(room, 'not_enough_players');
			}
		}
	}

	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		// Room initialization via POST /init
		if (request.method === 'POST' && url.pathname === '/init') {
			const existing = await this.getRoom();
			const isActive =
				existing &&
				(Object.keys(existing.players).length > 0 ||
					Date.now() - existing.createdAt < ROOM_IDLE_TTL_MS);

			if (isActive) {
				return new Response(JSON.stringify({ error: 'Room code already in use' }), {
					status: 409,
					headers: { 'content-type': 'application/json' },
				});
			}

			const body = (await request.json()) as { roomId: string; settings?: unknown };
			const settings = clampSettings(body.settings);

			const room: RoomState = {
				id: body.roomId,
				settings,
				players: {},
				teams: {},
				teamOrder: [],
				hostId: null,
				phase: 'lobby',
				contentKind: settings.category === 'trivia' ? 'trivia' : 'poster',
				questionIds: [],
				choiceSets: [],
				currentIndex: -1,
				answerSeq: 0,
				wagerDeadline: null,
				questionStartAt: null,
				questionDeadline: null,
				revealEndsAt: null,
				createdAt: Date.now(),
				lastRevealExtras: null,
			};

			if (settings.structure === 'teams') {
				this.ensureDefaultTeams(room);
			}

			await this.saveRoom(room);
			return new Response(JSON.stringify({ ok: true, roomId: room.id }), {
				status: 200,
				headers: { 'content-type': 'application/json' },
			});
		}

		// WebSocket upgrade
		if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
			return new Response('Expected WebSocket upgrade', { status: 426 });
		}

		const pair = new WebSocketPair();
		const [client, server] = Object.values(pair);

		const room = await this.getRoom();
		if (!room) {
			this.ctx.acceptWebSocket(server);
			this.sendErrorAndClose(server, 'Room not found.');
			return new Response(null, { status: 101, webSocket: client });
		}

		const tokenParam = url.searchParams.get('token');
		const nameParam = url.searchParams.get('name');

		// 1. Reconnect via token
		if (tokenParam) {
			const matched = Object.values(room.players).find((p) => p.token === tokenParam);
			if (matched) {
				matched.connected = true;
				matched.disconnectedAt = null;

				for (const existingWs of this.ctx.getWebSockets(matched.id)) {
					try {
						existingWs.close(1000, 'Replaced by reconnected session');
					} catch {
						// Ignore
					}
				}

				this.ctx.acceptWebSocket(server, [matched.id]);
				server.serializeAttachment({ playerId: matched.id, token: tokenParam } satisfies SocketAttachment);
				await this.saveRoom(room);
				await this.scheduleNextAlarm(room);

				server.send(JSON.stringify(this.syncPayload(room, matched)));
				this.broadcast({ type: 'player_status', playerId: matched.id, status: 'connected' }, server);
				return new Response(null, { status: 101, webSocket: client });
			}
		}

		// 2. New join — lobby only
		if (room.phase !== 'lobby') {
			this.ctx.acceptWebSocket(server);
			this.sendErrorAndClose(server, 'This game has already started.');
			return new Response(null, { status: 101, webSocket: client });
		}

		if (Object.keys(room.players).length >= MAX_PLAYERS) {
			this.ctx.acceptWebSocket(server);
			this.sendErrorAndClose(server, 'This room is full.');
			return new Response(null, { status: 101, webSocket: client });
		}

		const playerId = crypto.randomUUID();
		const token = crypto.randomUUID();
		const name = sanitizeName(nameParam, `Player ${Object.keys(room.players).length + 1}`);
		const isHost = room.hostId === null;

		const player: RoomPlayer = {
			id: playerId,
			name,
			token,
			connected: true,
			disconnectedAt: null,
			teamId: null,
			score: 0,
			correctCount: 0,
			lives: ELIMINATION_STARTING_LIVES,
			eliminated: false,
			eliminatedRound: null,
			usedWagers: [],
			pendingWager: null,
			lockedWager: null,
			currentWager: null,
			answers: {},
		};
		room.players[playerId] = player;
		if (isHost) room.hostId = playerId;

		if (room.settings.structure === 'teams') {
			this.ensureDefaultTeams(room);
		}

		this.ctx.acceptWebSocket(server, [playerId]);
		server.serializeAttachment({ playerId, token } satisfies SocketAttachment);
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);

		server.send(
			JSON.stringify({
				type: 'room_joined',
				roomId: room.id,
				playerId,
				token,
				name,
				isHost,
				settings: room.settings,
				players: this.playerList(room),
				teams: this.teamList(room),
				hostId: room.hostId,
			})
		);

		this.broadcast(
			{
				type: 'player_joined',
				player: publicPlayer(player),
				teams: this.teamList(room),
			},
			server
		);
		return new Response(null, { status: 101, webSocket: client });
	}

	async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
		if (typeof message !== 'string') return;
		if (message === 'ping') return;

		let data: Record<string, unknown>;
		try {
			data = JSON.parse(message);
		} catch {
			return;
		}

		const attachment = ws.deserializeAttachment() as SocketAttachment | null;
		if (!attachment?.playerId) return;

		const room = await this.getRoom();
		if (!room) return;

		const player = room.players[attachment.playerId];
		if (!player || player.token !== attachment.token) return;

		switch (data.type) {
			case 'set_name': {
				if (room.phase !== 'lobby') return;
				const name = sanitizeName(typeof data.name === 'string' ? data.name : null, player.name);
				if (name === player.name) return;
				player.name = name;
				await this.saveRoom(room);
				this.broadcast({ type: 'player_joined', player: publicPlayer(player), teams: this.teamList(room) });
				return;
			}

			case 'update_settings': {
				if (room.phase !== 'lobby') return;
				if (room.hostId !== player.id) {
					ws.send(JSON.stringify({ type: 'error', message: 'Only the host can change settings.' }));
					return;
				}
				const next = clampSettings({ ...room.settings, ...(data.settings as object) });
				room.settings = next;
				room.contentKind = next.category === 'trivia' ? 'trivia' : 'poster';
				if (next.structure === 'teams') {
					this.ensureDefaultTeams(room);
				} else {
					for (const p of Object.values(room.players)) p.teamId = null;
					for (const t of Object.values(room.teams)) t.memberIds = [];
				}
				await this.saveRoom(room);
				this.broadcast({
					type: 'settings_updated',
					settings: room.settings,
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'join_team': {
				if (room.phase !== 'lobby' || room.settings.structure !== 'teams') return;
				const teamId = typeof data.teamId === 'string' ? data.teamId : '';
				if (!this.movePlayerToTeam(room, player, teamId)) return;
				await this.saveRoom(room);
				this.broadcast({
					type: 'teams_updated',
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'add_team': {
				if (room.phase !== 'lobby' || room.settings.structure !== 'teams') return;
				if (room.hostId !== player.id) return;
				if (room.teamOrder.length >= MAX_TEAMS) return;
				const idx = room.teamOrder.length + 1;
				const id = `team-${crypto.randomUUID().slice(0, 6)}`;
				room.teams[id] = {
					id,
					name: `Team ${idx}`,
					memberIds: [],
					score: 0,
					correctCount: 0,
					lives: ELIMINATION_STARTING_LIVES,
					eliminated: false,
					eliminatedRound: null,
					usedWagers: [],
					pendingWager: null,
					lockedWager: null,
					currentWager: null,
					captainId: null,
					suggestions: {},
					answers: {},
				};
				room.teamOrder.push(id);
				await this.saveRoom(room);
				this.broadcast({
					type: 'teams_updated',
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'remove_team': {
				if (room.phase !== 'lobby' || room.settings.structure !== 'teams') return;
				if (room.hostId !== player.id) return;
				if (room.teamOrder.length <= 2) return;
				const teamId = typeof data.teamId === 'string' ? data.teamId : '';
				const team = room.teams[teamId];
				if (!team) return;
				room.teamOrder = room.teamOrder.filter((id) => id !== teamId);
				const orphaned = [...team.memberIds];
				delete room.teams[teamId];
				for (const pid of orphaned) {
					const orphan = room.players[pid];
					if (orphan) {
						orphan.teamId = null;
						const dest = this.smallestTeamId(room);
						if (dest) this.movePlayerToTeam(room, orphan, dest);
					}
				}
				await this.saveRoom(room);
				this.broadcast({
					type: 'teams_updated',
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'rename_team': {
				if (room.phase !== 'lobby' || room.settings.structure !== 'teams') return;
				const teamId = typeof data.teamId === 'string' ? data.teamId : '';
				const team = room.teams[teamId];
				if (!team) return;
				if (room.hostId !== player.id && player.teamId !== teamId) return;
				team.name = sanitizeName(
					typeof data.name === 'string' ? data.name : null,
					team.name,
					MAX_TEAM_NAME_LEN
				);
				await this.saveRoom(room);
				this.broadcast({
					type: 'teams_updated',
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'auto_balance': {
				if (room.phase !== 'lobby' || room.settings.structure !== 'teams') return;
				if (room.hostId !== player.id) return;
				this.autoBalanceTeams(room);
				await this.saveRoom(room);
				this.broadcast({
					type: 'teams_updated',
					players: this.playerList(room),
					teams: this.teamList(room),
				});
				return;
			}

			case 'start': {
				if (room.phase !== 'lobby') return;
				if (room.hostId !== player.id) {
					ws.send(JSON.stringify({ type: 'error', message: 'Only the host can start the game.' }));
					return;
				}
				const connected = Object.values(room.players).filter((p) => p.connected);
				if (connected.length < MIN_PLAYERS_TO_START) {
					ws.send(JSON.stringify({ type: 'error', message: 'Need at least 2 players to start.' }));
					return;
				}

				if (room.settings.structure === 'teams') {
					this.ensureDefaultTeams(room);
					const activeTeams = room.teamOrder.filter((tid) => {
						const t = room.teams[tid];
						return t && t.memberIds.some((pid) => room.players[pid]?.connected);
					});
					if (activeTeams.length < 2) {
						ws.send(
							JSON.stringify({
								type: 'error',
								message: 'Need at least 2 teams with connected players to start.',
							})
						);
						return;
					}
				}

				const format = room.settings.format ?? 'speed';
				const category = room.settings.category ?? 'all';
				room.contentKind = category === 'trivia' ? 'trivia' : 'poster';

				if (room.contentKind === 'trivia') {
					const count =
						format === 'elimination'
							? QUESTION_BANK.length
							: format === 'traditional'
								? TRADITIONAL_ROUNDS
								: room.settings.questionCount;
					const picked = pickQuestions(count);
					if (picked.length === 0) {
						ws.send(JSON.stringify({ type: 'error', message: 'No questions available.' }));
						return;
					}
					room.questionIds = picked.map((q) => q.id);
				} else {
					const count =
						format === 'elimination'
							? POSTERS.length
							: format === 'traditional'
								? TRADITIONAL_ROUNDS
								: room.settings.questionCount;
					const picked = pickPosters(count, category);
					if (picked.length === 0) {
						ws.send(JSON.stringify({ type: 'error', message: 'No posters available for this deck.' }));
						return;
					}
					room.questionIds = picked.map((poster) => poster.id);
				}

				room.choiceSets = [];
				room.answerSeq = 0;
				room.lastRevealExtras = null;
				for (const p of Object.values(room.players)) {
					p.score = 0;
					p.correctCount = 0;
					p.lives = ELIMINATION_STARTING_LIVES;
					p.eliminated = false;
					p.eliminatedRound = null;
					p.usedWagers = [];
					p.pendingWager = null;
					p.lockedWager = null;
					p.currentWager = null;
					p.answers = {};
				}
				for (const t of Object.values(room.teams)) {
					t.score = 0;
					t.correctCount = 0;
					t.lives = ELIMINATION_STARTING_LIVES;
					t.eliminated = t.memberIds.length === 0;
					t.eliminatedRound = null;
					t.usedWagers = [];
					t.pendingWager = null;
					t.lockedWager = null;
					t.currentWager = null;
					t.captainId = null;
					t.suggestions = {};
					t.answers = {};
				}
				room.currentIndex = -1;
				room.phase = format === 'traditional' ? 'wager' : 'question';
				room.wagerDeadline = null;
				room.revealEndsAt = null;
				room.questionDeadline = null;
				room.questionStartAt = null;

				this.broadcast({
					type: 'game_start',
					total: format === 'elimination' ? 0 : room.questionIds.length,
					timeMs: room.settings.timePerQuestionMs,
					settings: room.settings,
					contentKind: room.contentKind,
					players: this.playerList(room),
					teams: this.teamList(room),
					hostId: room.hostId,
				});
				await this.saveRoom(room);
				await this.advance(room);
				return;
			}

			case 'suggest_wager': {
				if (room.phase !== 'wager' || room.settings.structure !== 'teams') return;
				if (!player.teamId) return;
				const team = room.teams[player.teamId];
				if (!team || team.lockedWager !== null) return;
				const val = Math.round(Number(data.value));
				if (!Number.isInteger(val) || val < 1 || val > 10 || team.usedWagers.includes(val)) return;
				team.suggestions[player.id] = { ...(team.suggestions[player.id] ?? {}), wager: val };
				await this.saveRoom(room);
				this.sendToTeam(room, team.id, {
					type: 'team_suggestion',
					teamId: team.id,
					suggestions: team.suggestions,
				});
				return;
			}

			case 'select_wager': {
				if (room.phase !== 'wager' || room.settings.format !== 'traditional') return;
				const val = Math.round(Number(data.value));
				const lock = Boolean(data.lock);
				if (!Number.isInteger(val) || val < 1 || val > 10) return;

				if (room.settings.structure === 'teams') {
					if (!player.teamId) return;
					const team = room.teams[player.teamId];
					if (!team || team.captainId !== player.id || team.lockedWager !== null) return;
					if (team.usedWagers.includes(val)) return;
					team.pendingWager = val;
					if (lock) team.lockedWager = val;
					this.sendToTeam(room, team.id, {
						type: 'wager_state',
						teamId: team.id,
						pendingWager: team.pendingWager,
						lockedWager: team.lockedWager,
					});
				} else {
					if (player.lockedWager !== null || player.usedWagers.includes(val)) return;
					player.pendingWager = val;
					if (lock) player.lockedWager = val;
					ws.send(
						JSON.stringify({
							type: 'wager_state',
							pendingWager: player.pendingWager,
							lockedWager: player.lockedWager,
						})
					);
				}

				const active = this.activeConnectedCompetitors(room);
				const lockedCount = active.filter((c) => c.entity.lockedWager !== null).length;
				await this.saveRoom(room);

				this.broadcast({
					type: 'wager_progress',
					lockedCount,
					total: active.length,
				});

				if (lockedCount === active.length && active.length > 0) {
					await this.finalizeWagersAndSendQuestion(room);
				}
				return;
			}

			case 'suggest_choice': {
				if (room.phase !== 'question' || room.settings.structure !== 'teams') return;
				if (!player.teamId) return;
				const team = room.teams[player.teamId];
				if (!team || team.eliminated || team.answers[room.currentIndex]) return;
				const choice = Number(data.choice);
				const set = room.choiceSets?.[room.currentIndex];
				if (!set || !Number.isInteger(choice) || choice < 0 || choice >= set.choices.length) return;
				team.suggestions[player.id] = { ...(team.suggestions[player.id] ?? {}), choice };
				await this.saveRoom(room);
				this.sendToTeam(room, team.id, {
					type: 'team_suggestion',
					teamId: team.id,
					suggestions: team.suggestions,
				});
				return;
			}

			case 'guess': {
				if (room.phase !== 'question' || !room.questionDeadline) return;
				const now = Date.now();
				if (now > room.questionDeadline) return;

				const idx = room.currentIndex;
				const set = room.choiceSets?.[idx];
				const choice = Number(data.choice);
				if (!set || !Number.isInteger(choice) || choice < 0 || choice >= set.choices.length) return;

				const format = room.settings.format ?? 'speed';
				const isTeams = room.settings.structure === 'teams';
				const elapsed = Math.max(0, now - (room.questionStartAt ?? now));
				const correct = choice === set.answer;
				room.answerSeq += 1;
				const seq = room.answerSeq;

				if (isTeams) {
					if (!player.teamId) return;
					const team = room.teams[player.teamId];
					if (!team) return;
					if (format === 'elimination' && (team.eliminated || team.lives <= 0)) return;
					if (team.captainId !== player.id) return;
					if (team.answers[idx]) return;

					const points =
						format === 'traditional'
							? correct
								? (team.currentWager ?? 1)
								: 0
							: format === 'elimination'
								? 0
								: correct
									? pointsForCorrect(elapsed, room.settings.timePerQuestionMs)
									: 0;

					team.answers[idx] = {
						choice,
						correct,
						points,
						responseMs: elapsed,
						wager: format === 'traditional' ? (team.currentWager ?? null) : null,
						seq,
					};
					if (format !== 'elimination') {
						team.score += points;
					}
					if (correct) {
						team.correctCount += 1;
					}

					await this.saveRoom(room);
					this.sendToTeam(room, team.id, {
						type: 'guess_result',
						correct,
						points,
						choice,
						format,
					});
				} else {
					if (format === 'elimination' && (player.eliminated || player.lives <= 0)) return;
					if (player.answers[idx]) return;

					const points =
						format === 'traditional'
							? correct
								? (player.currentWager ?? 1)
								: 0
							: format === 'elimination'
								? 0
								: correct
									? pointsForCorrect(elapsed, room.settings.timePerQuestionMs)
									: 0;

					player.answers[idx] = {
						choice,
						correct,
						points,
						responseMs: elapsed,
						wager: format === 'traditional' ? (player.currentWager ?? null) : null,
						seq,
					};
					if (format !== 'elimination') {
						player.score += points;
					}
					if (correct) {
						player.correctCount += 1;
					}

					await this.saveRoom(room);
					ws.send(JSON.stringify({ type: 'guess_result', correct, points, choice, format }));
				}

				const active = this.activeConnectedCompetitors(room);
				const answeredCount = active.filter((c) => Boolean(c.entity.answers[idx])).length;
				const allAnswered = answeredCount === active.length && active.length > 0;

				this.broadcast({
					type: 'player_answered',
					playerId: isTeams ? (player.teamId ?? player.id) : player.id,
					name: isTeams ? (room.teams[player.teamId ?? '']?.name ?? player.name) : player.name,
					answeredCount,
					total: active.length,
				});

				if (allAnswered) {
					await this.finalizeQuestion(room);
				}
				return;
			}

			case 'rematch': {
				if (room.phase !== 'over') return;
				if (room.hostId !== player.id) {
					ws.send(JSON.stringify({ type: 'error', message: 'Only the host can rematch.' }));
					return;
				}
				for (const p of Object.values(room.players)) {
					p.score = 0;
					p.correctCount = 0;
					p.lives = ELIMINATION_STARTING_LIVES;
					p.eliminated = false;
					p.eliminatedRound = null;
					p.usedWagers = [];
					p.pendingWager = null;
					p.lockedWager = null;
					p.currentWager = null;
					p.answers = {};
				}
				for (const t of Object.values(room.teams)) {
					t.score = 0;
					t.correctCount = 0;
					t.lives = ELIMINATION_STARTING_LIVES;
					t.eliminated = false;
					t.eliminatedRound = null;
					t.usedWagers = [];
					t.pendingWager = null;
					t.lockedWager = null;
					t.currentWager = null;
					t.captainId = null;
					t.suggestions = {};
					t.answers = {};
				}
				room.phase = 'lobby';
				room.questionIds = [];
				room.choiceSets = [];
				room.currentIndex = -1;
				room.wagerDeadline = null;
				room.questionStartAt = null;
				room.questionDeadline = null;
				room.revealEndsAt = null;
				room.lastRevealExtras = null;
				await this.saveRoom(room);
				this.broadcast({
					type: 'back_to_lobby',
					players: this.playerList(room),
					teams: this.teamList(room),
					hostId: room.hostId,
					settings: room.settings,
				});
				return;
			}

			case 'leave_room': {
				if (player.teamId && room.teams[player.teamId]) {
					room.teams[player.teamId].memberIds = room.teams[player.teamId].memberIds.filter(
						(id) => id !== player.id
					);
				}
				delete room.players[player.id];
				if (room.hostId === player.id) {
					room.hostId = Object.keys(room.players)[0] ?? null;
				}
				if (player.teamId && this.ensureTeamHasConnectedCaptain(room, player.teamId)) {
					this.broadcast({
						type: 'teams_updated',
						players: this.playerList(room),
						teams: this.teamList(room),
					});
				}
				this.broadcast({
					type: 'player_left',
					playerId: player.id,
					hostId: room.hostId,
					teams: this.teamList(room),
				});
				try {
					ws.close(1000, 'Player left room');
				} catch {
					// Ignore
				}

				if (Object.keys(room.players).length === 0) {
					await this.ctx.storage.deleteAll();
				} else {
					await this.endGameEarlyIfTooFew(room);
					await this.saveRoom(room);
					await this.scheduleNextAlarm(room);
				}
				return;
			}
		}
	}

	async webSocketClose(ws: WebSocket, code: number): Promise<void> {
		const attachment = ws.deserializeAttachment() as SocketAttachment | null;
		if (!attachment?.playerId) return;

		const room = await this.getRoom();
		if (!room) return;

		const player = room.players[attachment.playerId];
		if (!player || player.token !== attachment.token) return;

		// Clean intentional close (1000) means leave_room already handled it
		if (code === 1000) return;

		player.connected = false;
		player.disconnectedAt = Date.now();
		if (player.teamId && this.ensureTeamHasConnectedCaptain(room, player.teamId)) {
			this.broadcast({
				type: 'teams_updated',
				players: this.playerList(room),
				teams: this.teamList(room),
			});
		}
		await this.saveRoom(room);

		this.broadcast({ type: 'player_status', playerId: player.id, status: 'disconnected' }, ws);
		await this.scheduleNextAlarm(room);
	}

	async webSocketError(ws: WebSocket): Promise<void> {
		await this.webSocketClose(ws, 1006);
	}

	async alarm(): Promise<void> {
		const room = await this.getRoom();
		if (!room) return;

		const now = Date.now();

		// Expire disconnected players past the reconnect grace period
		for (const p of Object.values(room.players)) {
			if (!p.connected && p.disconnectedAt && now - p.disconnectedAt >= RECONNECT_GRACE_MS - 500) {
				if (p.teamId && room.teams[p.teamId]) {
					room.teams[p.teamId].memberIds = room.teams[p.teamId].memberIds.filter(
						(id) => id !== p.id
					);
				}
				delete room.players[p.id];
				if (room.hostId === p.id) {
					room.hostId = Object.values(room.players)[0]?.id ?? null;
				}
				this.broadcast({
					type: 'player_left',
					playerId: p.id,
					hostId: room.hostId,
					teams: this.teamList(room),
				});
			}
		}

		if (Object.keys(room.players).length === 0) {
			await this.ctx.storage.deleteAll();
			return;
		}

		await this.endGameEarlyIfTooFew(room);
		if (room.phase !== 'over') {
			if (room.phase === 'wager' && room.wagerDeadline && now >= room.wagerDeadline) {
				await this.finalizeWagersAndSendQuestion(room);
			} else if (room.phase === 'question' && room.questionDeadline && now >= room.questionDeadline) {
				await this.finalizeQuestion(room);
			} else if (room.phase === 'reveal' && room.revealEndsAt && now >= room.revealEndsAt) {
				await this.advance(room);
			}
		}
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}
}
