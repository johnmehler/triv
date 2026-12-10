<script lang="ts">
	import { onMount } from 'svelte';
	import Menu from '#lib/components/Menu.svelte';
	import Lobby from '#lib/components/Lobby.svelte';
	import TraditionalWager from '#lib/components/TraditionalWager.svelte';
	import Race from '#lib/components/Race.svelte';
	import DailyChallenge from '#lib/components/DailyChallenge.svelte';
	import Results from '#lib/components/Results.svelte';
	import { LocalGame, type LocalSnapshot } from '#lib/game/local';
	import { DailyGame, loadDailyRecord, type DailySnapshot } from '#lib/game/daily';
	import {
		RoomClient,
		loadSavedRoom,
		saveRoom,
		clearSavedRoom,
		type RoomPlayerInfo,
		type TeamPublic,
		type ServerMessage,
		type SavedRoom
	} from '#lib/net';
	import { metrics } from '#lib/metrics';
	import { getDailyDateKey, type DailyRecord } from '../../shared/daily';
	import type {
		CompetitionFormat,
		DeckCategory,
		PlayerStructure,
		RoomSettings
	} from '../../shared/types';

	type Screen = 'menu' | 'daily' | 'local' | 'online';
	type LocalMode = 'solo' | 'ai';

	interface RevealRow {
		competitorId: string;
		name: string;
		correct: boolean;
		points: number;
		wager?: number | null;
		lives?: number;
		lifeDelta?: number;
		eliminatedNow?: boolean;
		responseMs?: number | null;
	}

	interface OnlineState {
		roomId: string;
		playerId: string;
		name: string;
		isHost: boolean;
		hostId: string | null;
		phase: 'lobby' | 'wager' | 'question' | 'reveal' | 'over';
		contentKind: 'poster' | 'trivia';
		players: RoomPlayerInfo[];
		teams: TeamPublic[];
		settings: RoomSettings;
		index: number;
		total: number;
		categoryLabel: string | null;
		poster: { id: string; kind?: 'movie' | 'album'; src: string; title?: string; year?: number | null } | null;
		trivia: { id: string; category: string; question: string; fact?: string | null } | null;
		wagerDeadlineLocal: number;
		wagerTimeMs: number;
		usedWagers: number[];
		pendingWager: number | null;
		lockedWager: boolean;
		currentWager: number | null;
		wagerProgress: { count: number; total: number } | null;
		teamSuggestions: Record<string, { choice?: number | null; wager?: number | null }>;
		deadlineLocal: number;
		timeMs: number;
		locked: boolean;
		correct: boolean;
		points: number;
		choices: string[];
		selected: number | null;
		answer: number | null;
		luckyBreak: boolean;
		slowestLoserId: string | null;
		reveal: {
			rows: RevealRow[];
		} | null;
		answerProgress: { count: number; total: number } | null;
		standings: {
			playerId: string;
			name: string;
			score: number;
			correct: number;
			you?: boolean;
			lives?: number;
			eliminated?: boolean;
			eliminatedRound?: number | null;
			isTeam?: boolean;
			memberNames?: string[];
		}[] | null;
	}

	let screen = $state<Screen>('menu');
	let localMode = $state<LocalMode>('solo');
	let localGame: LocalGame | null = null;
	let localSnap = $state<LocalSnapshot | null>(null);
	let localRunEnded = false;
	let runStartTime = 0;

	let dailyGame = $state.raw<DailyGame | null>(null);
	let dailySnap = $state<DailySnapshot | null>(null);
	let dailyRecord = $state<DailyRecord | null>(null);
	let dailyRunEnded = false;

	let name = $state('');
	let category = $state<DeckCategory>('trivia');
	let questionCount = $state(8);
	let timePerQuestion = $state(20);
	let structure = $state<PlayerStructure>('ffa');
	let format = $state<CompetitionFormat>('traditional');
	let savedRoom = $state<SavedRoom | null>(null);
	let menuError = $state<string | null>(null);
	let connecting = $state(false);

	let client: RoomClient | null = null;
	let online = $state<OnlineState | null>(null);
	let leavingRoom = false;
	let reconnectAttempts = 0;

	onMount(() => {
		const cleanup = metrics.initLifecycle();
		name = localStorage.getItem('triv_name') || '';
		savedRoom = loadSavedRoom();
		dailyRecord = loadDailyRecord(getDailyDateKey());
		return cleanup;
	});

	$effect(() => {
		localStorage.setItem('triv_name', name);
	});

	// Detect local game completion -> metrics
	$effect(() => {
		if (screen !== 'local' || !localSnap || localSnap.phase !== 'over' || localRunEnded) return;
		localRunEnded = true;
		const snap = localSnap;
		const aiScore = localMode === 'ai' ? snap.aiScore : null;
		const winner =
			localMode === 'solo'
				? null
				: aiScore === null
					? null
					: snap.playerScore > aiScore
						? 'player'
						: snap.playerScore < aiScore
							? 'opponent'
							: 'tie';
		metrics.endRun({
			playerScore: snap.playerScore,
			opponentScore: aiScore,
			correctCount: snap.playerCorrect,
			durationSeconds: Math.round((Date.now() - runStartTime) / 1000),
			playerWon: winner === 'player' ? true : winner === 'opponent' ? false : null,
			winner: winner as 'player' | 'opponent' | 'tie' | null
		});
	});

	// Detect daily completion -> metrics
	$effect(() => {
		if (screen !== 'daily' || !dailySnap || dailySnap.phase !== 'over' || dailyRunEnded) return;
		dailyRunEnded = true;
		dailyRecord = dailySnap.record;
		const correctCount = dailySnap.record.outcomes.filter((o) => o === 'correct').length;
		metrics.endRun({
			playerScore: correctCount,
			opponentScore: null,
			correctCount,
			durationSeconds: Math.round((Date.now() - runStartTime) / 1000),
			playerWon: null,
			winner: null
		});
	});

	function settings(): RoomSettings {
		return {
			questionCount: format === 'traditional' ? 10 : questionCount,
			timePerQuestionMs: timePerQuestion * 1000,
			category,
			structure,
			format
		};
	}

	// ---------- Daily Challenge ----------

	function startDaily() {
		dailyGame?.destroy();
		const key = getDailyDateKey();
		const existing = loadDailyRecord(key);
		dailyRunEnded = Boolean(existing?.completed);
		runStartTime = Date.now();
		dailyGame = new DailyGame(() => {
			if (dailyGame) {
				dailySnap = { ...dailyGame.state };
				dailyRecord = dailyGame.state.record;
			}
		}, key);
		if (!existing?.completed) {
			metrics.startRun({
				gameMode: 'daily',
				questionCount: dailyGame.questions.length,
				timePerQuestionMs: 30_000
			});
		}
		dailyGame.startOrResume();
		screen = 'daily';
	}

	function exitDaily() {
		dailyGame?.destroy();
		dailyGame = null;
		dailySnap = null;
		dailyRecord = loadDailyRecord(getDailyDateKey());
		screen = 'menu';
	}

	// ---------- Local Game ----------

	function startLocal(mode: LocalMode) {
		localMode = mode;
		localRunEnded = false;
		runStartTime = Date.now();
		localGame?.destroy();
		localGame = new LocalGame(
			mode,
			{ questionCount, timePerQuestionMs: timePerQuestion * 1000, category },
			() => {
				if (localGame) localSnap = { ...localGame.state };
			}
		);
		metrics.startRun({
			gameMode: mode,
			questionCount,
			timePerQuestionMs: timePerQuestion * 1000
		});
		localGame.start();
		screen = 'local';
	}

	function quitLocal() {
		localGame?.destroy();
		localGame = null;
		localSnap = null;
		screen = 'menu';
	}

	function localChoose(choice: number) {
		localGame?.choose(choice);
	}

	function localAgain() {
		if (!localGame) return;
		localRunEnded = false;
		runStartTime = Date.now();
		metrics.startRun({
			gameMode: localMode,
			questionCount,
			timePerQuestionMs: timePerQuestion * 1000
		});
		localGame.start();
	}

	// ---------- Online ----------

	function upsertPlayer(players: RoomPlayerInfo[], p: RoomPlayerInfo): RoomPlayerInfo[] {
		const idx = players.findIndex((x) => x.id === p.id);
		if (idx >= 0) {
			const next = [...players];
			next[idx] = { ...next[idx], ...p };
			return next;
		}
		return [...players, p];
	}

	function handleServerMessage(msg: ServerMessage) {
		if (!online) return;
		const o = online;

		switch (msg.type) {
			case 'room_joined':
			case 'room_sync': {
				const players = (msg.players as RoomPlayerInfo[]) ?? o.players;
				const teams = (msg.teams as TeamPublic[]) ?? o.teams;
				const scores = (msg.scores ?? null) as Record<
					string,
					{
						score: number;
						correct: number;
						lives?: number;
						eliminated?: boolean;
						eliminatedRound?: number | null;
						usedWagers?: number[];
					}
				> | null;
				const merged = scores
					? players.map((p) => ({
							...p,
							score: scores[p.id]?.score ?? p.score,
							correct: scores[p.id]?.correct ?? p.correct,
							lives: scores[p.id]?.lives ?? p.lives,
							eliminated: scores[p.id]?.eliminated ?? p.eliminated,
							eliminatedRound: scores[p.id]?.eliminatedRound ?? p.eliminatedRound,
							usedWagers: scores[p.id]?.usedWagers ?? p.usedWagers
						}))
					: players;
				const phase = (msg.phase as OnlineState['phase']) ?? 'lobby';
				const deadlineTs = msg.questionDeadline as number | null;
				const wagerDeadlineTs = msg.wagerDeadline as number | null;
				const serverNow = msg.serverNow as number;
				const nextSettings = (msg.settings as RoomSettings) ?? o.settings;
				const pid = String(msg.playerId ?? o.playerId);
				const myPlayer = merged.find((p) => p.id === pid);
				const myTeam = myPlayer?.teamId ? teams.find((t) => t.id === myPlayer.teamId) : undefined;
				const myCompId = nextSettings.structure === 'teams' ? (myTeam?.id ?? pid) : pid;

				online = {
					...o,
					playerId: pid,
					name: String(msg.name ?? o.name),
					isHost: Boolean(msg.isHost),
					hostId: (msg.hostId as string | null) ?? o.hostId,
					phase,
					contentKind:
						(msg.contentKind as 'poster' | 'trivia') ??
						(nextSettings.category === 'trivia' ? 'trivia' : 'poster'),
					players: merged,
					teams,
					settings: nextSettings,
					index: (msg.currentIndex as number) ?? o.index,
					total: (msg.totalQuestions as number) ?? o.total,
					categoryLabel: (msg.categoryLabel as string | null) ?? null,
					poster: (msg.poster as OnlineState['poster']) ?? null,
					trivia: (msg.trivia as OnlineState['trivia']) ?? null,
					wagerDeadlineLocal:
						phase === 'wager' && wagerDeadlineTs && serverNow
							? wagerDeadlineTs - serverNow + Date.now()
							: o.wagerDeadlineLocal,
					wagerTimeMs: 12_000,
					usedWagers: Array.isArray(msg.usedWagers) ? (msg.usedWagers as number[]) : [],
					pendingWager: typeof msg.pendingWager === 'number' ? msg.pendingWager : null,
					lockedWager: Boolean(msg.lockedWager),
					currentWager: typeof msg.currentWager === 'number' ? msg.currentWager : null,
					wagerProgress: null,
					teamSuggestions:
						(msg.teamSuggestions as OnlineState['teamSuggestions']) ?? {},
					deadlineLocal:
						phase === 'question' && deadlineTs && serverNow
							? deadlineTs - serverNow + Date.now()
							: o.deadlineLocal,
					timeMs: nextSettings.timePerQuestionMs ?? o.timeMs,
					standings:
						phase === 'over' && msg.standings
							? (
									msg.standings as NonNullable<OnlineState['standings']>
								).map((s) => ({ ...s, you: s.playerId === myCompId }))
							: phase === 'over'
								? o.standings
								: null,
					locked: Boolean(msg.youLocked),
					correct: Boolean(msg.youCorrect),
					points: Number(msg.youPoints ?? 0),
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : [],
					selected: typeof msg.youChoice === 'number' ? msg.youChoice : null,
					answer: typeof msg.answer === 'number' ? msg.answer : null,
					luckyBreak: Boolean(msg.luckyBreak),
					slowestLoserId: (msg.slowestLoserId as string | null) ?? null,
					reveal: null,
					answerProgress: null
				};
				if (client) {
					client.playerId = online.playerId;
					client.token = String(msg.token ?? client.token);
					saveRoom({
						roomId: online.roomId,
						token: client.token ?? '',
						playerId: online.playerId,
						name: online.name
					});
					savedRoom = loadSavedRoom();
				}
				break;
			}

			case 'settings_updated': {
				online = {
					...o,
					settings: (msg.settings as RoomSettings) ?? o.settings,
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					teams: (msg.teams as TeamPublic[]) ?? o.teams
				};
				break;
			}

			case 'teams_updated': {
				online = {
					...o,
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					teams: (msg.teams as TeamPublic[]) ?? o.teams
				};
				break;
			}

			case 'player_joined': {
				online = {
					...o,
					players: upsertPlayer(o.players, msg.player as RoomPlayerInfo),
					teams: (msg.teams as TeamPublic[]) ?? o.teams
				};
				break;
			}

			case 'player_left': {
				online = {
					...o,
					players: o.players.filter((p) => p.id !== msg.playerId),
					hostId: (msg.hostId as string | null) ?? o.hostId,
					isHost: ((msg.hostId as string | null) ?? o.hostId) === o.playerId,
					teams: (msg.teams as TeamPublic[]) ?? o.teams
				};
				break;
			}

			case 'player_status': {
				const pid = msg.playerId as string;
				const status = msg.status as string;
				online = {
					...o,
					players: o.players.map((p) =>
						p.id === pid ? { ...p, connected: status === 'connected' } : p
					)
				};
				break;
			}

			case 'game_start': {
				const nextSettings = (msg.settings as RoomSettings) ?? o.settings;
				const fmt = nextSettings.format ?? 'speed';
				runStartTime = Date.now();
				metrics.startRun({
					gameMode:
						fmt === 'traditional'
							? 'traditional'
							: fmt === 'elimination'
								? 'elimination'
								: 'online',
					questionCount: (msg.total as number) ?? nextSettings.questionCount,
					timePerQuestionMs: (msg.timeMs as number) ?? nextSettings.timePerQuestionMs
				});
				online = {
					...o,
					phase: fmt === 'traditional' ? 'wager' : 'question',
					settings: nextSettings,
					contentKind:
						(msg.contentKind as 'poster' | 'trivia') ??
						(nextSettings.category === 'trivia' ? 'trivia' : 'poster'),
					total: (msg.total as number) ?? o.total,
					timeMs: (msg.timeMs as number) ?? o.timeMs,
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					teams: (msg.teams as TeamPublic[]) ?? o.teams,
					hostId: (msg.hostId as string | null) ?? o.hostId,
					index: 0,
					poster: null,
					trivia: null,
					usedWagers: [],
					pendingWager: null,
					lockedWager: false,
					currentWager: null,
					wagerProgress: null,
					teamSuggestions: {},
					reveal: null,
					locked: false,
					correct: false,
					points: 0,
					choices: [],
					selected: null,
					answer: null,
					luckyBreak: false,
					slowestLoserId: null,
					standings: null,
					answerProgress: null
				};
				break;
			}

			case 'wager_phase': {
				const deadlineTs = msg.deadlineTs as number;
				const serverNow = msg.serverNow as number;
				const teams = (msg.teams as TeamPublic[]) ?? o.teams;
				const players = (msg.players as RoomPlayerInfo[]) ?? o.players;
				const me = players.find((p) => p.id === o.playerId);
				const myTeam = me?.teamId ? teams.find((t) => t.id === me.teamId) : undefined;
				const usedWagers =
					o.settings.structure === 'teams' ? (myTeam?.usedWagers ?? []) : (me?.usedWagers ?? o.usedWagers);

				online = {
					...o,
					phase: 'wager',
					index: (msg.index as number) ?? 0,
					total: (msg.total as number) ?? o.total,
					categoryLabel: (msg.categoryLabel as string | null) ?? null,
					wagerDeadlineLocal: deadlineTs - serverNow + Date.now(),
					wagerTimeMs: (msg.timeMs as number) ?? 12_000,
					usedWagers,
					pendingWager: null,
					lockedWager: false,
					currentWager: null,
					wagerProgress: null,
					teamSuggestions: {},
					teams,
					players,
					poster: null,
					trivia: null,
					reveal: null,
					luckyBreak: false,
					slowestLoserId: null
				};
				break;
			}

			case 'wager_state': {
				online = {
					...o,
					pendingWager: typeof msg.pendingWager === 'number' ? msg.pendingWager : o.pendingWager,
					lockedWager: msg.lockedWager !== null && msg.lockedWager !== undefined
				};
				break;
			}

			case 'wager_progress': {
				online = {
					...o,
					wagerProgress: {
						count: Number(msg.lockedCount ?? 0),
						total: Number(msg.total ?? 0)
					}
				};
				break;
			}

			case 'team_suggestion': {
				online = {
					...o,
					teamSuggestions:
						(msg.suggestions as OnlineState['teamSuggestions']) ?? o.teamSuggestions
				};
				break;
			}

			case 'poster': {
				const deadlineTs = msg.deadlineTs as number;
				const serverNow = msg.serverNow as number;
				const teams = (msg.teams as TeamPublic[]) ?? o.teams;
				const players = (msg.players as RoomPlayerInfo[]) ?? o.players;
				const me = players.find((p) => p.id === o.playerId);
				const compId = o.settings.structure === 'teams' ? (me?.teamId ?? o.playerId) : o.playerId;
				const wagers = (msg.wagers ?? null) as Record<string, number> | null;
				const myWager = wagers?.[compId] ?? o.pendingWager ?? null;
				const myTeam = me?.teamId ? teams.find((t) => t.id === me.teamId) : undefined;
				const usedWagers =
					o.settings.structure === 'teams' ? (myTeam?.usedWagers ?? o.usedWagers) : (me?.usedWagers ?? o.usedWagers);

				online = {
					...o,
					phase: 'question',
					index: (msg.index as number) ?? 0,
					total: (msg.total as number) ?? o.total,
					contentKind: (msg.contentKind as 'poster' | 'trivia') ?? o.contentKind,
					categoryLabel: (msg.categoryLabel as string | null) ?? o.categoryLabel,
					poster: (msg.poster as OnlineState['poster']) ?? null,
					trivia: (msg.trivia as OnlineState['trivia']) ?? null,
					deadlineLocal: deadlineTs - serverNow + Date.now(),
					timeMs: (msg.timeMs as number) ?? o.timeMs,
					currentWager: myWager,
					usedWagers,
					teamSuggestions: {},
					teams,
					players,
					locked: false,
					correct: false,
					points: 0,
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : [],
					selected: null,
					answer: null,
					reveal: null,
					luckyBreak: false,
					slowestLoserId: null,
					answerProgress: null
				};
				break;
			}

			case 'guess_result': {
				online = {
					...o,
					locked: true,
					correct: Boolean(msg.correct),
					points: Number(msg.points ?? 0),
					selected: typeof msg.choice === 'number' ? msg.choice : o.selected
				};
				break;
			}

			case 'player_answered': {
				online = {
					...o,
					answerProgress: {
						count: msg.answeredCount as number,
						total: msg.total as number
					}
				};
				break;
			}

			case 'reveal': {
				const results = (msg.results as {
					competitorId?: string;
					playerId: string;
					name: string;
					choice: number | null;
					correct: boolean;
					points: number;
					responseMs: number | null;
					wager?: number | null;
					lives?: number;
					lifeDelta?: number;
					eliminatedNow?: boolean;
				}[]) ?? [];

				const players = (msg.players as RoomPlayerInfo[]) ?? o.players;
				const teams = (msg.teams as TeamPublic[]) ?? o.teams;
				const me = players.find((p) => p.id === o.playerId);
				const myCompId = o.settings.structure === 'teams' ? (me?.teamId ?? o.playerId) : o.playerId;

				const mine = results.find((r) => (r.competitorId ?? r.playerId) === myCompId);
				const rows: RevealRow[] = results
					.filter((r) => (r.competitorId ?? r.playerId) !== myCompId)
					.map((r) => ({
						competitorId: r.competitorId ?? r.playerId,
						name: r.name,
						correct: r.correct,
						points: r.points,
						wager: r.wager ?? null,
						lives: r.lives,
						lifeDelta: r.lifeDelta,
						eliminatedNow: r.eliminatedNow,
						responseMs: r.responseMs
					}));

				const revealed = msg.poster as OnlineState['poster'];
				const revealedTrivia = msg.trivia as OnlineState['trivia'];

				online = {
					...o,
					phase: 'reveal',
					poster: revealed ?? o.poster,
					trivia: revealedTrivia ?? o.trivia,
					locked: mine != null || o.locked,
					correct: mine?.correct ?? o.correct,
					points: mine?.points ?? o.points,
					selected: mine?.choice ?? o.selected,
					answer: typeof msg.answer === 'number' ? msg.answer : o.answer,
					luckyBreak: Boolean(msg.luckyBreak),
					slowestLoserId: (msg.slowestLoserId as string | null) ?? null,
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : o.choices,
					reveal: { rows },
					players,
					teams,
					answerProgress: null
				};
				break;
			}

			case 'game_over': {
				const players = (msg.players as RoomPlayerInfo[]) ?? o.players;
				const teams = (msg.teams as TeamPublic[]) ?? o.teams;
				const me = players.find((p) => p.id === o.playerId);
				const myCompId = o.settings.structure === 'teams' ? (me?.teamId ?? o.playerId) : o.playerId;
				const standings = ((msg.standings as NonNullable<OnlineState['standings']>) ?? []).map(
					(s) => ({ ...s, you: s.playerId === myCompId })
				);
				const mine = standings.find((s) => s.you);
				const winners = (msg.winners as string[]) ?? [];
				const winner =
					standings.length <= 1
						? null
						: winners.includes(myCompId)
							? winners.length > 1
								? 'tie'
								: 'player'
							: 'opponent';
				const bestOther = Math.max(0, ...standings.filter((s) => !s.you).map((s) => s.score));

				metrics.endRun({
					playerScore: mine?.score ?? 0,
					opponentScore: standings.some((s) => !s.you) ? bestOther : null,
					correctCount: mine?.correct ?? 0,
					durationSeconds: Math.round((Date.now() - runStartTime) / 1000),
					playerWon: winner === 'player' ? true : winner === 'opponent' ? false : null,
					winner: winner as 'player' | 'opponent' | 'tie' | null
				});
				online = {
					...o,
					phase: 'over',
					standings,
					players,
					teams,
					poster: null,
					trivia: null,
					reveal: null,
					answerProgress: null
				};
				break;
			}

			case 'back_to_lobby': {
				online = {
					...o,
					phase: 'lobby',
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					teams: (msg.teams as TeamPublic[]) ?? o.teams,
					hostId: (msg.hostId as string | null) ?? o.hostId,
					isHost: ((msg.hostId as string | null) ?? o.hostId) === o.playerId,
					settings: (msg.settings as RoomSettings) ?? o.settings,
					index: -1,
					total: 0,
					categoryLabel: null,
					poster: null,
					trivia: null,
					usedWagers: [],
					pendingWager: null,
					lockedWager: false,
					currentWager: null,
					wagerProgress: null,
					teamSuggestions: {},
					reveal: null,
					luckyBreak: false,
					slowestLoserId: null,
					standings: null,
					locked: false,
					correct: false,
					points: 0,
					choices: [],
					selected: null,
					answer: null,
					answerProgress: null
				};
				break;
			}

			case 'error': {
				showError(String(msg.message || 'Something went wrong.'));
				break;
			}
		}
	}

	let errorTimer: ReturnType<typeof setTimeout> | null = null;
	function showError(msg: string) {
		menuError = msg;
		if (errorTimer) clearTimeout(errorTimer);
		errorTimer = setTimeout(() => (menuError = null), 4000);
	}

	async function connectToRoom(roomId: string, opts: { token?: string | null; name?: string | null } = {}) {
		connecting = true;
		menuError = null;
		try {
			const c = client ?? new RoomClient();
			client = c;
			c.onMessage = handleServerMessage;
			c.onClose = handleSocketClose;
			await c.connect(roomId, opts);
			reconnectAttempts = 0;
			connecting = false;
		} catch (e) {
			connecting = false;
			menuError = e instanceof Error ? e.message : 'Could not connect.';
			throw e;
		}
	}

	function emptyOnlineState(roomId: string, playerName: string, roomSettings: RoomSettings): OnlineState {
		return {
			roomId,
			playerId: '',
			name: playerName,
			isHost: false,
			hostId: null,
			phase: 'lobby',
			contentKind: roomSettings.category === 'trivia' ? 'trivia' : 'poster',
			players: [],
			teams: [],
			settings: roomSettings,
			index: -1,
			total: 0,
			categoryLabel: null,
			poster: null,
			trivia: null,
			wagerDeadlineLocal: 0,
			wagerTimeMs: 12_000,
			usedWagers: [],
			pendingWager: null,
			lockedWager: false,
			currentWager: null,
			wagerProgress: null,
			teamSuggestions: {},
			deadlineLocal: 0,
			timeMs: roomSettings.timePerQuestionMs,
			locked: false,
			correct: false,
			points: 0,
			choices: [],
			selected: null,
			answer: null,
			luckyBreak: false,
			slowestLoserId: null,
			reveal: null,
			answerProgress: null,
			standings: null
		};
	}

	async function hostGame() {
		try {
			const s = settings();
			const roomId = await RoomClient.createRoom(s);
			online = emptyOnlineState(roomId, name.trim() || 'Player', s);
			screen = 'online';
			await connectToRoom(roomId, { name: online.name });
		} catch (e) {
			menuError = e instanceof Error ? e.message : 'Could not create room.';
			screen = 'menu';
			online = null;
		}
	}

	async function joinGame(code: string) {
		const roomId = code.trim().toUpperCase();
		if (!roomId) return;
		online = emptyOnlineState(roomId, name.trim() || 'Player', settings());
		screen = 'online';
		try {
			await connectToRoom(roomId, { name: online.name });
		} catch {
			screen = 'menu';
			online = null;
		}
	}

	async function resumeGame() {
		if (!savedRoom) return;
		connecting = true;
		menuError = null;
		online = {
			...emptyOnlineState(savedRoom.roomId, savedRoom.name, settings()),
			playerId: savedRoom.playerId
		};
		screen = 'online';
		try {
			await connectToRoom(savedRoom.roomId, { token: savedRoom.token, name: savedRoom.name });
		} catch {
			clearSavedRoom();
			savedRoom = null;
			screen = 'menu';
			online = null;
		}
	}

	function handleSocketClose() {
		if (leavingRoom || !online || screen !== 'online') return;
		showError('Connection lost — reconnecting…');
		scheduleReconnect();
	}

	function scheduleReconnect() {
		if (leavingRoom || !online || reconnectAttempts >= 8) {
			if (reconnectAttempts >= 8) showError('Could not reconnect. Leaving room.');
			return;
		}
		reconnectAttempts += 1;
		const roomId = online.roomId;
		const token = client?.token;
		const playerName = online.name;
		setTimeout(() => {
			if (leavingRoom || !online || online.roomId !== roomId) return;
			connectToRoom(roomId, { token, name: playerName }).catch(() => scheduleReconnect());
		}, Math.min(8000, 1000 * reconnectAttempts));
	}

	function leaveRoom() {
		leavingRoom = true;
		client?.send({ type: 'leave_room' });
		client?.close();
		client = null;
		clearSavedRoom();
		savedRoom = null;
		online = null;
		screen = 'menu';
		leavingRoom = false;
	}

	function onlineUpdateSettings(next: Partial<RoomSettings>) {
		client?.send({ type: 'update_settings', settings: next });
	}
	function onlineJoinTeam(teamId: string) {
		client?.send({ type: 'join_team', teamId });
	}
	function onlineAddTeam() {
		client?.send({ type: 'add_team' });
	}
	function onlineRemoveTeam(teamId: string) {
		client?.send({ type: 'remove_team', teamId });
	}
	function onlineRenameTeam(teamId: string, nextName: string) {
		client?.send({ type: 'rename_team', teamId, name: nextName });
	}
	function onlineAutoBalance() {
		client?.send({ type: 'auto_balance' });
	}
	function onlineSelectWager(value: number, lock: boolean) {
		client?.send({ type: 'select_wager', value, lock });
	}
	function onlineSuggestWager(value: number) {
		client?.send({ type: 'suggest_wager', value });
	}
	function onlineSuggestChoice(choice: number) {
		client?.send({ type: 'suggest_choice', choice });
	}
	function onlineChoose(choice: number) {
		if (!online || online.locked || online.phase !== 'question') return;
		client?.send({ type: 'guess', choice });
	}
	function onlineStart() {
		client?.send({ type: 'start' });
	}
	function onlineRematch() {
		client?.send({ type: 'rematch' });
	}

	// Derived helpers for current online player / team / captain / suggestions
	const onlineMeta = $derived.by(() => {
		if (!online) return null;
		const o = online;
		const isTeams = o.settings.structure === 'teams';
		const fmt = o.settings.format ?? 'speed';
		const me = o.players.find((p) => p.id === o.playerId);
		const myTeam = isTeams && me?.teamId ? o.teams.find((t) => t.id === me.teamId) : undefined;
		const isCaptain = !isTeams || myTeam?.captainId === o.playerId;
		const captainName =
			isTeams && myTeam?.captainId
				? (o.players.find((p) => p.id === myTeam.captainId)?.name ?? null)
				: null;

		const myLives = isTeams ? (myTeam?.lives ?? 3) : (me?.lives ?? 3);
		const myEliminated = isTeams ? Boolean(myTeam?.eliminated) : Boolean(me?.eliminated);

		const survivalStrip =
			fmt === 'elimination'
				? isTeams
					? o.teams
							.filter((t) => t.memberIds.length > 0)
							.map((t) => ({
								id: t.id,
								name: t.name,
								lives: t.lives,
								eliminated: t.eliminated,
								you: t.id === myTeam?.id
							}))
					: o.players.map((p) => ({
							id: p.id,
							name: p.name,
							lives: p.lives,
							eliminated: p.eliminated,
							you: p.id === o.playerId
						}))
				: [];

		const suggestedByValue: Record<number, string[]> = {};
		const suggestedByChoice: Record<number, string[]> = {};
		for (const [pid, s] of Object.entries(o.teamSuggestions)) {
			const pName = o.players.find((p) => p.id === pid)?.name;
			if (!pName) continue;
			if (typeof s.wager === 'number') {
				suggestedByValue[s.wager] = [...(suggestedByValue[s.wager] ?? []), pName];
			}
			if (typeof s.choice === 'number') {
				suggestedByChoice[s.choice] = [...(suggestedByChoice[s.choice] ?? []), pName];
			}
		}

		const scoreboard = isTeams
			? o.teams
					.filter((t) => t.memberIds.length > 0)
					.map((t) => ({ name: t.name, score: t.score, you: t.id === myTeam?.id }))
			: o.players.map((p) => ({ name: p.name, score: p.score, you: p.id === o.playerId }));

		const slowestLoserName = o.slowestLoserId
			? isTeams
				? (o.teams.find((t) => t.id === o.slowestLoserId)?.name ?? null)
				: (o.players.find((p) => p.id === o.slowestLoserId)?.name ?? null)
			: null;

		const mySuggestedChoice = o.teamSuggestions[o.playerId]?.choice ?? null;

		return {
			isTeams,
			fmt,
			isCaptain,
			captainName,
			myLives,
			myEliminated,
			survivalStrip,
			suggestedByValue,
			suggestedByChoice,
			scoreboard,
			slowestLoserName,
			mySuggestedChoice
		};
	});
</script>

{#if screen === 'menu'}
	{#if menuError}
		<div class="notice error" role="alert">{menuError}</div>
	{/if}
	{#if connecting}
		<div class="notice">Connecting to room…</div>
	{/if}
	<Menu
		{name}
		{category}
		{questionCount}
		{timePerQuestion}
		{structure}
		{format}
		{savedRoom}
		{dailyRecord}
		onName={(v) => (name = v)}
		onCategory={(v) => (category = v)}
		onQuestionCount={(v) => (questionCount = v)}
		onTimePerQuestion={(v) => (timePerQuestion = v)}
		onStructure={(v) => (structure = v)}
		onFormat={(v) => (format = v)}
		onDaily={startDaily}
		onSolo={() => startLocal('solo')}
		onAi={() => startLocal('ai')}
		onHost={hostGame}
		onJoin={joinGame}
		onResume={resumeGame}
	/>
{:else if screen === 'daily' && dailySnap && dailyGame}
	<DailyChallenge
		snapshot={dailySnap}
		questions={dailyGame.questions}
		onChoose={(c) => dailyGame?.choose(c)}
		onNext={() => dailyGame?.advanceNow()}
		onBack={exitDaily}
	/>
{:else if screen === 'local' && localSnap}
	{#if localSnap.phase === 'over' && localSnap.standings}
		<Results standings={localSnap.standings} title="That's the race">
			{#snippet actions()}
				<button class="btn btn-primary btn-full" onclick={localAgain}>Play again</button>
				<button class="btn btn-full" onclick={quitLocal}>Back to menu</button>
			{/snippet}
		</Results>
	{:else if localSnap.poster || localSnap.trivia}
		<Race
			contentKind={localSnap.contentKind}
			src={localSnap.poster?.src ?? null}
			kind={localSnap.poster?.kind ?? 'movie'}
			trivia={localSnap.trivia}
			deadlineTs={localSnap.deadlineTs}
			timeMs={localSnap.timeMs}
			phase={localSnap.phase === 'question' ? 'answering' : 'reveal'}
			locked={localSnap.locked}
			correct={localSnap.correct}
			points={localSnap.points}
			choices={localSnap.choices}
			selected={localSnap.selected}
			answer={localSnap.answer}
			title={localSnap.reveal?.title ?? null}
			year={localSnap.reveal?.year ?? null}
			fact={localSnap.reveal?.fact ?? null}
			index={localSnap.index}
			total={localSnap.total}
			rivalNote={localSnap.rivalNote}
			others={
				localMode === 'ai' && localSnap.reveal
					? [
							{
								name: 'Computer',
								correct: localSnap.reveal.aiCorrect ?? false,
								points: localSnap.reveal.aiPoints ?? 0
							}
						]
					: []
			}
			onChoose={localChoose}
			onQuit={quitLocal}
		/>
	{/if}
{:else if screen === 'online' && online && onlineMeta}
	{#if menuError}
		<div class="notice error" role="alert">{menuError}</div>
	{/if}
	{#if online.phase === 'lobby'}
		<Lobby
			roomId={online.roomId}
			playerId={online.playerId}
			players={online.players}
			teams={online.teams}
			hostId={online.hostId}
			settings={online.settings}
			isHost={online.isHost}
			onUpdateSettings={onlineUpdateSettings}
			onJoinTeam={onlineJoinTeam}
			onAddTeam={onlineAddTeam}
			onRemoveTeam={onlineRemoveTeam}
			onRenameTeam={onlineRenameTeam}
			onAutoBalance={onlineAutoBalance}
			onStart={onlineStart}
			onLeave={leaveRoom}
		/>
	{:else if online.phase === 'wager'}
		<TraditionalWager
			index={online.index}
			total={online.total}
			categoryLabel={online.categoryLabel ?? 'Category'}
			deadlineTs={online.wagerDeadlineLocal}
			timeMs={online.wagerTimeMs}
			usedWagers={online.usedWagers}
			pendingWager={online.pendingWager}
			lockedWager={online.lockedWager}
			wagerProgress={online.wagerProgress}
			structure={online.settings.structure ?? 'ffa'}
			isCaptain={onlineMeta.isCaptain}
			captainName={onlineMeta.captainName}
			suggestedByValue={onlineMeta.suggestedByValue}
			scoreboard={onlineMeta.scoreboard}
			onSelectWager={onlineSelectWager}
			onSuggestWager={onlineSuggestWager}
		/>
	{:else if online.phase === 'over' && online.standings}
		<Results
			standings={online.standings}
			format={onlineMeta.fmt}
			title={onlineMeta.fmt === 'elimination'
				? 'Last standing'
				: onlineMeta.fmt === 'traditional'
					? 'Final scores'
					: "That's the race"}
		>
			{#snippet actions()}
				{#if online?.isHost}
					<button class="btn btn-primary btn-full" onclick={onlineRematch}>Back to lobby</button>
				{:else}
					<p style="margin: 0; text-align: center; font-size: 13px; color: var(--ink-3)">
						Waiting on the host.
					</p>
				{/if}
				<button class="btn btn-full" onclick={leaveRoom}>Leave room</button>
			{/snippet}
		</Results>
	{:else if online.poster || online.trivia}
		<Race
			contentKind={online.contentKind}
			format={onlineMeta.fmt}
			structure={online.settings.structure ?? 'ffa'}
			src={online.poster?.src ?? null}
			kind={online.poster?.kind ?? 'movie'}
			trivia={online.trivia}
			deadlineTs={online.deadlineLocal}
			timeMs={online.timeMs}
			phase={online.phase === 'question' ? 'answering' : 'reveal'}
			locked={online.locked}
			correct={online.correct}
			points={online.points}
			wager={online.currentWager}
			myLives={onlineMeta.myLives}
			myEliminated={onlineMeta.myEliminated}
			luckyBreak={online.luckyBreak}
			slowestLoserName={onlineMeta.slowestLoserName}
			survivalStrip={onlineMeta.survivalStrip}
			isCaptain={onlineMeta.isCaptain}
			captainName={onlineMeta.captainName}
			suggestionsByChoice={onlineMeta.suggestedByChoice}
			mySuggestedChoice={onlineMeta.mySuggestedChoice}
			choices={online.choices}
			selected={online.selected}
			answer={online.answer}
			title={online.phase === 'reveal' ? (online.poster?.title ?? null) : null}
			year={online.phase === 'reveal' ? (online.poster?.year ?? null) : null}
			fact={online.phase === 'reveal' ? (online.trivia?.fact ?? null) : null}
			index={online.index}
			total={online.total}
			answeredCount={online.answerProgress}
			others={online.phase === 'reveal' ? (online.reveal?.rows ?? []) : []}
			onChoose={onlineChoose}
			onSuggest={onlineSuggestChoice}
		/>
	{/if}
{/if}
