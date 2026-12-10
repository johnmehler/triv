<script lang="ts">
	import { onMount } from 'svelte';
	import Menu from '#lib/components/Menu.svelte';
	import Lobby from '#lib/components/Lobby.svelte';
	import Race from '#lib/components/Race.svelte';
	import Results from '#lib/components/Results.svelte';
	import { LocalGame, type LocalSnapshot } from '#lib/game/local';
	import { RoomClient, loadSavedRoom, saveRoom, clearSavedRoom, type RoomPlayerInfo, type ServerMessage, type SavedRoom } from '#lib/net';
	import { metrics } from '#lib/metrics';
	import type { DeckCategory, RoomSettings } from '../../shared/types';

	type Screen = 'menu' | 'local' | 'online';
	type LocalMode = 'solo' | 'ai';

	interface OnlineState {
		roomId: string;
		playerId: string;
		name: string;
		isHost: boolean;
		hostId: string | null;
		phase: 'lobby' | 'question' | 'reveal' | 'over';
		players: RoomPlayerInfo[];
		settings: RoomSettings;
		index: number;
		total: number;
		poster: { id: string; kind?: 'movie' | 'album'; src: string; title?: string; year?: number | null } | null;
		deadlineLocal: number;
		timeMs: number;
		locked: boolean;
		correct: boolean;
		points: number;
		choices: string[];
		selected: number | null;
		answer: number | null;
		reveal: {
			others: { name: string; correct: boolean; points: number }[];
		} | null;
		answerProgress: { count: number; total: number } | null;
		standings: {
			name: string;
			score: number;
			correct: number;
			you?: boolean;
		}[] | null;
	}

	let screen = $state<Screen>('menu');
	let localMode = $state<LocalMode>('solo');
	let localGame: LocalGame | null = null;
	let localSnap = $state<LocalSnapshot | null>(null);
	let localRunEnded = false;
	let runStartTime = 0;

	let name = $state('');
	let category = $state<DeckCategory>('all');
	let questionCount = $state(8);
	let timePerQuestion = $state(20);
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

	function settings(): RoomSettings {
		return { questionCount, timePerQuestionMs: timePerQuestion * 1000, category };
	}

	function startLocal(mode: LocalMode) {
		localMode = mode;
		localRunEnded = false;
		runStartTime = Date.now();
		localGame?.destroy();
		localGame = new LocalGame(mode, settings(), () => {
			if (localGame) localSnap = { ...localGame.state };
		});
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
				const scores = (msg.scores ?? null) as Record<string, { score: number; correct: number }> | null;
				const merged = scores
					? players.map((p) => ({
							...p,
							score: scores[p.id]?.score ?? p.score,
							correct: scores[p.id]?.correct ?? p.correct
						}))
					: players;
				const phase = (msg.phase as OnlineState['phase']) ?? 'lobby';
				const deadlineTs = msg.questionDeadline as number | null;
				const serverNow = msg.serverNow as number;
				online = {
					...o,
					playerId: String(msg.playerId ?? o.playerId),
					name: String(msg.name ?? o.name),
					isHost: Boolean(msg.isHost),
					hostId: (msg.hostId as string | null) ?? o.hostId,
					phase,
					players: merged,
					settings: (msg.settings as RoomSettings) ?? o.settings,
					index: (msg.currentIndex as number) ?? o.index,
					total: (msg.totalQuestions as number) ?? o.total,
					poster: (msg.poster as OnlineState['poster']) ?? null,
					deadlineLocal:
						phase === 'question' && deadlineTs && serverNow
							? deadlineTs - serverNow + Date.now()
							: o.deadlineLocal,
					timeMs: (msg.settings as RoomSettings | undefined)?.timePerQuestionMs ?? o.timeMs,
					standings:
						phase === 'over' && msg.standings
							? ((msg.standings as { playerId: string; name: string; score: number; correct: number }[]).map(
									(s) => ({ ...s, you: s.playerId === String(msg.playerId ?? o.playerId) })
								))
							: phase === 'over'
								? o.standings
								: null,
					locked: Boolean(msg.youLocked),
					correct: Boolean(msg.youCorrect),
					points: Number(msg.youPoints ?? 0),
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : [],
					selected: typeof msg.youChoice === 'number' ? msg.youChoice : null,
					answer: typeof msg.answer === 'number' ? msg.answer : null,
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

			case 'player_joined': {
				online = { ...o, players: upsertPlayer(o.players, msg.player as RoomPlayerInfo) };
				break;
			}

			case 'player_left': {
				online = { ...o, players: o.players.filter((p) => p.id !== msg.playerId) };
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
				runStartTime = Date.now();
				metrics.startRun({
					gameMode: 'online',
					questionCount: (msg.total as number) ?? questionCount,
					timePerQuestionMs: (msg.timeMs as number) ?? timePerQuestion * 1000
				});
				online = {
					...o,
					phase: 'question',
					total: (msg.total as number) ?? o.total,
					timeMs: (msg.timeMs as number) ?? o.timeMs,
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					hostId: (msg.hostId as string | null) ?? o.hostId,
					index: 0,
					poster: null,
					reveal: null,
					locked: false,
					correct: false,
					points: 0,
					choices: [],
					selected: null,
					answer: null,
					standings: null,
					answerProgress: null
				};
				break;
			}

			case 'poster': {
				const deadlineTs = msg.deadlineTs as number;
				const serverNow = msg.serverNow as number;
				online = {
					...o,
					phase: 'question',
					index: (msg.index as number) ?? 0,
					total: (msg.total as number) ?? o.total,
					poster: msg.poster as OnlineState['poster'],
					deadlineLocal: deadlineTs - serverNow + Date.now(),
					timeMs: (msg.timeMs as number) ?? o.timeMs,
					locked: false,
					correct: false,
					points: 0,
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : [],
					selected: null,
					answer: null,
					reveal: null,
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
					playerId: string;
					name: string;
					choice: number | null;
					correct: boolean;
					points: number;
					responseMs: number | null;
				}[]) ?? [];
				const mine = results.find((r) => r.playerId === o.playerId);
				const others = results
					.filter((r) => r.playerId !== o.playerId)
					.map((r) => ({ name: r.name, correct: r.correct, points: r.points }));
				const scores = msg.scores as Record<string, { score: number; correct: number }> | undefined;
				const revealed = msg.poster as OnlineState['poster'];
				online = {
					...o,
					phase: 'reveal',
					poster: revealed ?? o.poster,
					locked: mine != null || o.locked,
					correct: mine?.correct ?? o.correct,
					points: mine?.points ?? o.points,
					selected: mine?.choice ?? o.selected,
					answer: typeof msg.answer === 'number' ? msg.answer : o.answer,
					choices: Array.isArray(msg.choices) ? (msg.choices as string[]) : o.choices,
					reveal: { others },
					players: scores
						? o.players.map((p) => ({
								...p,
								score: scores[p.id]?.score ?? p.score,
								correct: scores[p.id]?.correct ?? p.correct
							}))
						: o.players,
					answerProgress: null
				};
				break;
			}

			case 'game_over': {
				const standings = ((msg.standings as {
					playerId: string;
					name: string;
					score: number;
					correct: number;
				}[]) ?? []).map((s) => ({ ...s, you: s.playerId === o.playerId }));
				const mine = standings.find((s) => s.you);
				const bestOther = Math.max(0, ...standings.filter((s) => !s.you).map((s) => s.score));
				const myScore = mine?.score ?? 0;
				const winner =
					standings.length <= 1
						? null
						: myScore > bestOther
							? 'player'
							: myScore < bestOther
								? 'opponent'
								: 'tie';
				metrics.endRun({
					playerScore: myScore,
					opponentScore: standings.some((s) => !s.you) ? bestOther : null,
					correctCount: mine?.correct ?? 0,
					durationSeconds: Math.round((Date.now() - runStartTime) / 1000),
					playerWon: winner === 'player' ? true : winner === 'opponent' ? false : null,
					winner: winner as 'player' | 'opponent' | 'tie' | null
				});
				online = { ...o, phase: 'over', standings, poster: null, reveal: null, answerProgress: null };
				break;
			}

			case 'back_to_lobby': {
				online = {
					...o,
					phase: 'lobby',
					players: (msg.players as RoomPlayerInfo[]) ?? o.players,
					hostId: (msg.hostId as string | null) ?? o.hostId,
					settings: (msg.settings as RoomSettings) ?? o.settings,
					index: -1,
					total: 0,
					poster: null,
					reveal: null,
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

	async function hostGame() {
		try {
			const roomId = await RoomClient.createRoom(settings());
			online = {
				roomId,
				playerId: '',
				name: name.trim() || 'Player',
				isHost: false,
				hostId: null,
				phase: 'lobby',
				players: [],
				settings: settings(),
				index: -1,
				total: 0,
				poster: null,
				deadlineLocal: 0,
				timeMs: timePerQuestion * 1000,
				locked: false,
				points: 0,
				correct: false,
				choices: [],
				selected: null,
				answer: null,
				reveal: null,
				answerProgress: null,
				standings: null
			};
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
		online = {
			roomId,
			playerId: '',
			name: name.trim() || 'Player',
			isHost: false,
			hostId: null,
			phase: 'lobby',
			players: [],
			settings: settings(),
			index: -1,
			total: 0,
			poster: null,
			deadlineLocal: 0,
			timeMs: timePerQuestion * 1000,
			locked: false,
			correct: false,
			points: 0,
			choices: [],
			selected: null,
			answer: null,
			reveal: null,
			answerProgress: null,
			standings: null
		};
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
			roomId: savedRoom.roomId,
			playerId: savedRoom.playerId,
			name: savedRoom.name,
			isHost: false,
			hostId: null,
			phase: 'lobby',
			players: [],
			settings: settings(),
			index: -1,
			total: 0,
			poster: null,
			deadlineLocal: 0,
			timeMs: timePerQuestion * 1000,
			locked: false,
			correct: false,
			points: 0,
			choices: [],
			selected: null,
			answer: null,
			reveal: null,
			answerProgress: null,
			standings: null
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
		{savedRoom}
		onName={(v) => (name = v)}
		onCategory={(v) => (category = v)}
		onQuestionCount={(v) => (questionCount = v)}
		onTimePerQuestion={(v) => (timePerQuestion = v)}
		onSolo={() => startLocal('solo')}
		onAi={() => startLocal('ai')}
		onHost={hostGame}
		onJoin={joinGame}
		onResume={resumeGame}
	/>
{:else if screen === 'local' && localSnap}
	{#if localSnap.phase === 'over' && localSnap.standings}
		<Results standings={localSnap.standings} title="That's the race">
			{#snippet actions()}
				<button class="btn btn-primary btn-full" onclick={localAgain}>Play again</button>
				<button class="btn btn-full" onclick={quitLocal}>Back to menu</button>
			{/snippet}
		</Results>
	{:else if localSnap.poster}
		<Race
			src={localSnap.poster.src}
			kind={localSnap.poster.kind}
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
{:else if screen === 'online' && online}
	{#if menuError}
		<div class="notice error" role="alert">{menuError}</div>
	{/if}
	{#if online.phase === 'lobby'}
		<Lobby
			roomId={online.roomId}
			players={online.players}
			hostId={online.hostId}
			settings={online.settings}
			isHost={online.isHost}
			onStart={onlineStart}
			onLeave={leaveRoom}
		/>
	{:else if online.phase === 'over' && online.standings}
		<Results standings={online.standings} title="That's the race">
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
	{:else if online.poster}
		<Race
			src={online.poster.src}
			kind={online.poster.kind}
			deadlineTs={online.deadlineLocal}
			timeMs={online.timeMs}
			phase={online.phase === 'question' ? 'answering' : 'reveal'}
			locked={online.locked}
			correct={online.correct}
			points={online.points}
			choices={online.choices}
			selected={online.selected}
			answer={online.answer}
			title={online.phase === 'reveal' ? (online.poster.title ?? null) : null}
			year={online.phase === 'reveal' ? (online.poster.year ?? null) : null}
			index={online.index}
			total={online.total}
			answeredCount={online.answerProgress}
			others={online.phase === 'reveal' ? (online.reveal?.others ?? []) : []}
			onChoose={onlineChoose}
		/>
	{/if}
{/if}
