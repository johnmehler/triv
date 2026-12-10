// Smoke test: exercises Speed Race, Traditional (Confidence 1-10), Elimination (3 lives + slowest),
// and Teams (lobby teams + rotating captain + suggestions) over live WebSockets against wrangler dev.
// Usage: node scripts/smoke.mjs [port]   (default 8787)

const PORT = process.argv[2] || '8787';
const BASE = `http://127.0.0.1:${PORT}`;
const WS_BASE = `ws://127.0.0.1:${PORT}/ws`;

function assert(cond, msg) {
	if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function connect(roomId, name) {
	return new Promise((resolve, reject) => {
		const ws = new WebSocket(`${WS_BASE}?roomId=${roomId}&name=${encodeURIComponent(name)}`);
		const msgs = [];
		ws.onmessage = (e) => {
			const msg = JSON.parse(e.data);
			msgs.push(msg);
			if (msg.type === 'room_joined' || msg.type === 'room_sync' || msg.type === 'error') {
				resolve({ ws, msgs, joined: msg });
			}
		};
		ws.onerror = () => reject(new Error('ws error'));
		setTimeout(() => reject(new Error('join timeout')), 8000);
	});
}

function nextMsg(client, type, timeoutMs = 15000) {
	return new Promise((resolve, reject) => {
		const start = Date.now();
		const iv = setInterval(() => {
			const idx = client.msgs.findIndex((m) => m.type === type);
			if (idx >= 0) {
				clearInterval(iv);
				resolve(client.msgs.splice(idx, 1)[0]);
			} else if (Date.now() - start > timeoutMs) {
				clearInterval(iv);
				reject(new Error(`timeout waiting for ${type}`));
			}
		}, 20);
	});
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function createRoom(settings) {
	const res = await fetch(`${BASE}/api/rooms`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ settings })
	});
	assert(res.ok, `POST /api/rooms failed (${res.status})`);
	const { roomId } = await res.json();
	return roomId;
}

async function testSpeedRace() {
	console.log('--- 1. Speed Race (FFA, Covers) ---');
	const roomId = await createRoom({ questionCount: 3, timePerQuestionMs: 8000, format: 'speed', structure: 'ffa', category: 'all' });
	const host = await connect(roomId, 'Alice');
	const guest = await connect(roomId, 'Bob');
	assert(host.joined.isHost === true, 'host should be host');

	host.ws.send(JSON.stringify({ type: 'start' }));
	await nextMsg(host, 'game_start');

	for (let q = 0; q < 3; q++) {
		const poster = await nextMsg(host, 'poster');
		assert(poster.poster && poster.choices.length === 4, 'poster payload valid');
		host.ws.send(JSON.stringify({ type: 'guess', choice: 0 }));
		guest.ws.send(JSON.stringify({ type: 'guess', choice: 1 }));
		const rev = await nextMsg(host, 'reveal');
		assert(rev.results.length === 2, '2 reveal results');
	}

	const over = await nextMsg(host, 'game_over');
	assert(over.standings.length === 2, '2 standings');
	host.ws.send(JSON.stringify({ type: 'rematch' }));
	await nextMsg(host, 'back_to_lobby');

	host.ws.send(JSON.stringify({ type: 'leave_room' }));
	guest.ws.send(JSON.stringify({ type: 'leave_room' }));
	await sleep(200);
	console.log('PASS: Speed Race');
}

async function testTraditionalTeams() {
	console.log('--- 2. Teams + Traditional (Trivia, 10 rounds, 1-10 wagers, rotating captain) ---');
	const roomId = await createRoom({
		timePerQuestionMs: 10000,
		format: 'traditional',
		structure: 'teams',
		category: 'trivia'
	});
	const p1 = await connect(roomId, 'P1');
	const p2 = await connect(roomId, 'P2');
	const p3 = await connect(roomId, 'P3');
	const p4 = await connect(roomId, 'P4');
	const clients = [p1, p2, p3, p4];
	const byId = new Map(clients.map((c) => [c.joined.playerId, c]));

	p1.ws.send(JSON.stringify({ type: 'auto_balance' }));
	const balanced = await nextMsg(p1, 'teams_updated');
	assert(balanced.teams.length === 2, '2 teams');
	assert(balanced.teams[0].memberIds.length === 2 && balanced.teams[1].memberIds.length === 2, 'balanced 2v2');

	p1.ws.send(JSON.stringify({ type: 'start' }));
	const start = await nextMsg(p1, 'game_start');
	assert(start.total === 10, 'Traditional has 10 rounds');

	const seenCaptainsT0 = new Set();
	for (let r = 0; r < 10; r++) {
		const wager = await nextMsg(p1, 'wager_phase');
		assert(typeof wager.categoryLabel === 'string' && wager.categoryLabel.length > 0, 'category revealed in wager phase');
		const teams = wager.teams;
		seenCaptainsT0.add(teams[0].captainId);

		const wagerVal = r + 1; // use 1..10 once each
		for (const t of teams) {
			const capClient = byId.get(t.captainId);
			const nonCapId = t.memberIds.find((id) => id !== t.captainId);
			const nonCapClient = byId.get(nonCapId);
			// Non-captain suggests a wager
			nonCapClient.ws.send(JSON.stringify({ type: 'suggest_wager', value: wagerVal }));
			await nextMsg(capClient, 'team_suggestion');
			// Captain locks wager
			capClient.ws.send(JSON.stringify({ type: 'select_wager', value: wagerVal, lock: true }));
		}

		const qMsg = await nextMsg(p1, 'poster');
		assert(qMsg.contentKind === 'trivia' && qMsg.trivia?.question, 'trivia question received');
		for (const t of qMsg.teams) {
			const capClient = byId.get(t.captainId);
			const nonCapId = t.memberIds.find((id) => id !== t.captainId);
			const nonCapClient = byId.get(nonCapId);
			nonCapClient.ws.send(JSON.stringify({ type: 'suggest_choice', choice: 0 }));
			await nextMsg(capClient, 'team_suggestion');
			capClient.ws.send(JSON.stringify({ type: 'guess', choice: 0 }));
		}

		const rev = await nextMsg(p1, 'reveal');
		assert(rev.results.length === 2, '2 team results on reveal');
	}

	assert(seenCaptainsT0.size === 2, 'captain rotated between both teammates');
	const over = await nextMsg(p1, 'game_over');
	assert(over.standings.length === 2, '2 team standings');
	assert(over.standings[0].score <= 55, 'max possible score 55');

	for (const c of clients) c.ws.send(JSON.stringify({ type: 'leave_room' }));
	await sleep(200);
	console.log('PASS: Teams + Traditional (captain rotation, suggestions, 1-10 wagers)');
}

async function testEliminationFFA() {
	console.log('--- 3. FFA + Elimination (3 lives, slowest-when-all-right / timeout) ---');
	const roomId = await createRoom({
		timePerQuestionMs: 5000,
		format: 'elimination',
		structure: 'ffa',
		category: 'trivia'
	});
	const a = await connect(roomId, 'FastA');
	const b = await connect(roomId, 'SlowB');

	a.ws.send(JSON.stringify({ type: 'start' }));
	await nextMsg(a, 'game_start');

	// Play rounds until game_over: FastA answers choice 0, SlowB waits 250ms and answers choice 0.
	// Note: if both happen to be right, SlowB loses 1 life; if both wrong, Lucky Break only triggers when BOTH are at 1 life!
	let rounds = 0;
	let sawOver = false;
	while (!sawOver && rounds < 20) {
		rounds += 1;
		await nextMsg(a, 'poster', 10000);
		a.ws.send(JSON.stringify({ type: 'guess', choice: 0 }));
		await sleep(120);
		b.ws.send(JSON.stringify({ type: 'guess', choice: 1 }));
		const rev = await nextMsg(a, 'reveal', 10000);
		console.log(`  Elim round ${rounds}: luckyBreak=${rev.luckyBreak}, results=${rev.results.map((r) => `${r.name}:${r.lives}♥(${r.lifeDelta})`).join(', ')}`);

		// Wait up to 6s to see if game_over arrives or next poster arrives
		await sleep(5300);
		const overIdx = a.msgs.findIndex((m) => m.type === 'game_over');
		if (overIdx >= 0) {
			const over = a.msgs.splice(overIdx, 1)[0];
			sawOver = true;
			console.log(`  Winner: ${over.standings[0].name} (lives=${over.standings[0].lives})`);
		}
	}
	assert(sawOver, 'Elimination game reached game_over');

	a.ws.send(JSON.stringify({ type: 'leave_room' }));
	b.ws.send(JSON.stringify({ type: 'leave_room' }));
	await sleep(200);
	console.log('PASS: FFA + Elimination');
}

async function main() {
	await testSpeedRace();
	await testEliminationFFA();
	await testTraditionalTeams();
	console.log('ALL SMOKE TESTS PASSED');
	process.exit(0);
}

main().catch((e) => {
	console.error('SMOKE TEST FAILED:', e);
	process.exit(1);
});
