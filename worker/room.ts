import { DurableObject } from 'cloudflare:workers';
import { POSTERS, makeChoices, pickPosters, type ChoiceSet, type Poster } from '../shared/posters';
import {
	pointsForCorrect,
	type AnswerRecord,
	type DeckCategory,
	type RevealResult,
	type RoomSettings,
	type Standing,
} from '../shared/types';

export interface Env {
	TRIVIA_ROOMS: DurableObjectNamespace<TriviaRoom>;
	ASSETS: Fetcher;
}

type Phase = 'lobby' | 'question' | 'reveal' | 'over';

interface RoomPlayer {
	id: string;
	name: string;
	token: string;
	connected: boolean;
	disconnectedAt: number | null;
	score: number;
	correctCount: number;
	/** answers[questionIndex] = AnswerRecord */
	answers: Record<number, AnswerRecord>;
}

interface RoomState {
	id: string;
	settings: RoomSettings;
	players: Record<string, RoomPlayer>;
	hostId: string | null;
	phase: Phase;
	questionIds: string[];
	/** Parallel to the posters already sent. Same four titles for every player. */
	choiceSets: ChoiceSet[];
	currentIndex: number;
	questionStartAt: number | null;
	questionDeadline: number | null;
	revealEndsAt: number | null;
	createdAt: number;
}

interface SocketAttachment {
	playerId: string;
	token: string;
}

const MAX_PLAYERS = 6;
const MIN_PLAYERS_TO_START = 2;
const RECONNECT_GRACE_MS = 30_000;
const ROOM_IDLE_TTL_MS = 60 * 60 * 1000;
const REVEAL_MS = 5_000;
const MAX_NAME_LEN = 16;

const POSTER_BY_ID = new Map<string, Poster>(POSTERS.map((poster) => [poster.id, poster]));

const DEFAULT_SETTINGS: RoomSettings = { questionCount: 8, timePerQuestionMs: 20_000, category: 'all' };

function clampCategory(raw: unknown): DeckCategory {
	if (raw === 'movie' || raw === 'album' || raw === 'all') return raw;
	return 'all';
}

function clampSettings(raw: unknown): RoomSettings {
	const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const questionCount = Math.round(Number(s.questionCount));
	const timePerQuestionMs = Math.round(Number(s.timePerQuestionMs));
	return {
		questionCount: Number.isFinite(questionCount)
			? Math.min(20, Math.max(3, questionCount))
			: DEFAULT_SETTINGS.questionCount,
		timePerQuestionMs: Number.isFinite(timePerQuestionMs)
			? Math.min(60_000, Math.max(5_000, timePerQuestionMs))
			: DEFAULT_SETTINGS.timePerQuestionMs,
		category: clampCategory(s.category),
	};
}

function sanitizeName(raw: string | null, fallback: string): string {
	if (!raw) return fallback;
	// eslint-disable-next-line no-control-regex
	const cleaned = raw.replace(/[-]/g, '').trim().slice(0, MAX_NAME_LEN);
	return cleaned || fallback;
}

function publicPlayer(p: RoomPlayer) {
	return {
		id: p.id,
		name: p.name,
		score: p.score,
		correct: p.correctCount,
		connected: p.connected,
	};
}

function publicPoster(poster: Poster, reveal: boolean) {
	if (!reveal) return { id: poster.id, kind: poster.kind, src: poster.src };
	return { id: poster.id, kind: poster.kind, src: poster.src, title: poster.title, year: poster.year };
}

function standingsOf(room: RoomState): Standing[] {
	return Object.values(room.players)
		.map((p) => ({
			playerId: p.id,
			name: p.name,
			score: p.score,
			correct: p.correctCount,
		}))
		.sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name));
}

export class TriviaRoom extends DurableObject<Env> {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		// Edge-level ping/pong without waking the Durable Object from hibernation
		this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
	}

	private async getRoom(): Promise<RoomState | undefined> {
		return this.ctx.storage.get<RoomState>('room');
	}

	private async saveRoom(room: RoomState): Promise<void> {
		await this.ctx.storage.put('room', room);
	}

	private playerList(room: RoomState) {
		return Object.values(room.players).map(publicPlayer);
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

	private currentPoster(room: RoomState): Poster | null {
		if (room.currentIndex < 0 || room.currentIndex >= room.questionIds.length) return null;
		return POSTER_BY_ID.get(room.questionIds[room.currentIndex]) ?? null;
	}

	private async scheduleNextAlarm(room: RoomState): Promise<void> {
		const deadlines: number[] = [];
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

	private syncPayload(room: RoomState, player: RoomPlayer) {
		const poster = room.phase === 'question' || room.phase === 'reveal' ? this.currentPoster(room) : null;
		const mine = room.currentIndex >= 0 ? player.answers[room.currentIndex] : undefined;
		return {
			type: 'room_sync',
			roomId: room.id,
			playerId: player.id,
			name: player.name,
			token: player.token,
			isHost: room.hostId === player.id,
			phase: room.phase,
			settings: room.settings,
			players: this.playerList(room),
			hostId: room.hostId,
			currentIndex: room.currentIndex,
			totalQuestions: room.questionIds.length,
			poster: poster ? publicPoster(poster, room.phase === 'reveal') : null,
			choices: room.choiceSets?.[room.currentIndex]?.choices ?? null,
			answer: room.phase === 'reveal' ? (room.choiceSets?.[room.currentIndex]?.answer ?? null) : null,
			youChoice: mine?.choice ?? null,
			youLocked: Boolean(mine),
			youCorrect: Boolean(mine?.correct),
			youPoints: mine?.points ?? 0,
			questionStartAt: room.questionStartAt,
			questionDeadline: room.questionDeadline,
			revealEndsAt: room.revealEndsAt,
			scores: Object.fromEntries(
				Object.values(room.players).map((p) => [p.id, { score: p.score, correct: p.correctCount }])
			),
			myAnswers: player.answers,
			serverNow: Date.now(),
			standings: room.phase === 'over' ? standingsOf(room) : null,
		};
	}

	private async sendQuestion(room: RoomState): Promise<void> {
		const poster = this.currentPoster(room);
		if (!poster) return;
		const now = Date.now();
		const set = makeChoices(poster);
		if (!room.choiceSets) room.choiceSets = [];
		room.choiceSets[room.currentIndex] = set;
		room.questionStartAt = now;
		room.questionDeadline = now + room.settings.timePerQuestionMs;
		room.revealEndsAt = null;

		this.broadcast({
			type: 'poster',
			index: room.currentIndex,
			total: room.questionIds.length,
			poster: publicPoster(poster, false),
			choices: set.choices,
			timeMs: room.settings.timePerQuestionMs,
			deadlineTs: room.questionDeadline,
			serverNow: now,
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async finalizeQuestion(room: RoomState): Promise<void> {
		if (room.phase !== 'question') return;
		const poster = this.currentPoster(room);
		const now = Date.now();
		const idx = room.currentIndex;

		const results: RevealResult[] = [];
		for (const p of Object.values(room.players)) {
			if (!p.answers[idx]) {
				p.answers[idx] = { choice: null, correct: false, points: 0, responseMs: null };
			}
			const a = p.answers[idx];
			results.push({
				playerId: p.id,
				name: p.name,
				choice: a.choice,
				correct: a.correct,
				points: a.points,
				responseMs: a.responseMs,
			});
		}

		room.phase = 'reveal';
		room.revealEndsAt = now + REVEAL_MS;
		room.questionDeadline = null;

		this.broadcast({
			type: 'reveal',
			index: idx,
			total: room.questionIds.length,
			poster: poster ? publicPoster(poster, true) : null,
			answer: room.choiceSets?.[idx]?.answer ?? null,
			choices: room.choiceSets?.[idx]?.choices ?? null,
			results,
			scores: Object.fromEntries(
				Object.values(room.players).map((p) => [p.id, { score: p.score, correct: p.correctCount }])
			),
			serverNow: now,
		});
		await this.saveRoom(room);
		await this.scheduleNextAlarm(room);
	}

	private async advance(room: RoomState): Promise<void> {
		room.currentIndex += 1;
		if (room.currentIndex >= room.questionIds.length) {
			room.phase = 'over';
			room.revealEndsAt = null;
			const standings = standingsOf(room);
			const top = standings[0]?.score ?? 0;
			const winners = standings.filter((s) => s.score === top).map((s) => s.playerId);
			this.broadcast({
				type: 'game_over',
				standings,
				winners,
				scores: Object.fromEntries(
					Object.values(room.players).map((p) => [p.id, { score: p.score, correct: p.correctCount }])
				),
			});
			await this.saveRoom(room);
			await this.scheduleNextAlarm(room);
			return;
		}
		room.phase = 'question';
		await this.sendQuestion(room);
	}

	private async endGameEarlyIfTooFew(room: RoomState): Promise<void> {
		const connected = Object.values(room.players).filter((p) => p.connected).length;
		if ((room.phase === 'question' || room.phase === 'reveal') && connected < MIN_PLAYERS_TO_START) {
			room.phase = 'over';
			room.revealEndsAt = null;
			room.questionDeadline = null;
			this.broadcast({
				type: 'game_over',
				standings: standingsOf(room),
				winners: [],
				reason: 'not_enough_players',
			});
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

			const room: RoomState = {
				id: body.roomId,
				settings: clampSettings(body.settings),
				players: {},
				hostId: null,
				phase: 'lobby',
				questionIds: [],
				choiceSets: [],
				currentIndex: -1,
				questionStartAt: null,
				questionDeadline: null,
				revealEndsAt: null,
				createdAt: Date.now(),
			};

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

				// Close any older socket for the same player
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
			score: 0,
			correctCount: 0,
			answers: {},
		};
		room.players[playerId] = player;
		if (isHost) room.hostId = playerId;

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
				hostId: room.hostId,
			})
		);

		this.broadcast({ type: 'player_joined', player: publicPlayer(player) }, server);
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
				this.broadcast({ type: 'player_joined', player: publicPlayer(player) });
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
					ws.send(
						JSON.stringify({ type: 'error', message: 'Need at least 2 players to start.' })
					);
					return;
				}

				const picked = pickPosters(room.settings.questionCount, room.settings.category ?? 'all');
				if (picked.length === 0) {
					ws.send(JSON.stringify({ type: 'error', message: 'No posters available for this deck.' }));
					return;
				}
				room.questionIds = picked.map((poster) => poster.id);
				room.choiceSets = [];
				for (const p of Object.values(room.players)) {
					p.score = 0;
					p.correctCount = 0;
					p.answers = {};
				}
				room.currentIndex = -1;
				room.phase = 'question';
				room.revealEndsAt = null;
				room.questionDeadline = null;
				room.questionStartAt = null;

				this.broadcast({
					type: 'game_start',
					total: room.questionIds.length,
					timeMs: room.settings.timePerQuestionMs,
					players: this.playerList(room),
					hostId: room.hostId,
				});
				await this.saveRoom(room);
				await this.advance(room);
				return;
			}

			case 'guess': {
				if (room.phase !== 'question' || !room.questionDeadline) return;
				const now = Date.now();
				if (now > room.questionDeadline) return;

				const poster = this.currentPoster(room);
				if (!poster) return;

				const idx = room.currentIndex;
				if (player.answers[idx]) return;

				const set = room.choiceSets?.[idx];
				const choice = Number(data.choice);
				if (!set || !Number.isInteger(choice) || choice < 0 || choice >= set.choices.length) return;

				const elapsed = Math.max(0, now - (room.questionStartAt ?? now));
				const correct = choice === set.answer;
				const points = correct ? pointsForCorrect(elapsed, room.settings.timePerQuestionMs) : 0;
				player.answers[idx] = {
					choice,
					correct,
					points,
					responseMs: elapsed,
				};
				if (correct) {
					player.score += points;
					player.correctCount += 1;
				}

				const connectedIds = new Set(
					Object.values(room.players)
						.filter((p) => p.connected)
						.map((p) => p.id)
				);
				const answeredCount = [...connectedIds].filter((id) => room.players[id]?.answers[idx]).length;
				const allAnswered = answeredCount === connectedIds.size;

				await this.saveRoom(room);

				ws.send(JSON.stringify({ type: 'guess_result', correct, points, choice }));
				this.broadcast({
					type: 'player_answered',
					playerId: player.id,
					name: player.name,
					answeredCount,
					total: connectedIds.size,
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
					p.answers = {};
				}
				room.phase = 'lobby';
				room.questionIds = [];
				room.choiceSets = [];
				room.currentIndex = -1;
				room.questionStartAt = null;
				room.questionDeadline = null;
				room.revealEndsAt = null;
				await this.saveRoom(room);
				this.broadcast({
					type: 'back_to_lobby',
					players: this.playerList(room),
					hostId: room.hostId,
					settings: room.settings,
				});
				return;
			}

			case 'leave_room': {
				delete room.players[player.id];
				if (room.hostId === player.id) {
					room.hostId = Object.keys(room.players)[0] ?? null;
				}
				this.broadcast({ type: 'player_left', playerId: player.id });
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
				delete room.players[p.id];
				if (room.hostId === p.id) {
					room.hostId = Object.values(room.players)[0]?.id ?? null;
				}
				this.broadcast({ type: 'player_left', playerId: p.id });
			}
		}

		if (Object.keys(room.players).length === 0) {
			await this.ctx.storage.deleteAll();
			return;
		}

		await this.endGameEarlyIfTooFew(room);
		if (room.phase !== 'over') {
			if (room.phase === 'question' && room.questionDeadline && now >= room.questionDeadline) {
				await this.finalizeQuestion(room);
			} else if (room.phase === 'reveal' && room.revealEndsAt && now >= room.revealEndsAt) {
				await this.advance(room);
			}
		}
		await this.saveRoom(room);

		await this.scheduleNextAlarm(room);
	}
}
