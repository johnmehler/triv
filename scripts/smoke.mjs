// Smoke test: create a room, join two players, play a full game over WS.
// Usage: node scripts/smoke.mjs [port]   (default 8787, expects `wrangler dev` running)

const PORT = process.argv[2] || '8787';
const BASE = `http://127.0.0.1:${PORT}`;
const WS_BASE = `ws://127.0.0.1:${PORT}/ws`;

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

function nextMsg(client, type, timeoutMs = 10000) {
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
		}, 25);
	});
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
	const res = await fetch(`${BASE}/api/rooms`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ settings: { questionCount: 3, timePerQuestionMs: 8000 } })
	});
	const { roomId } = await res.json();
	console.log('room:', roomId);

	const host = await connect(roomId, 'Alice');
	const guest = await connect(roomId, 'Bob');
	console.log('joined:', host.joined.type, guest.joined.type, 'isHost:', host.joined.isHost);

	host.ws.send(JSON.stringify({ type: 'start' }));

	let lastReveal = null;
	for (let q = 0; q < 3; q++) {
		const poster = await nextMsg(host, 'poster', 15000);
		console.log(
			`poster ${poster.index + 1}:`,
			poster.poster.id,
			'| deadline in',
			poster.deadlineTs - poster.serverNow,
			'ms'
		);

		host.ws.send(JSON.stringify({ type: 'guess', choice: 0 }));
		guest.ws.send(JSON.stringify({ type: 'guess', choice: 1 }));

		lastReveal = await nextMsg(host, 'reveal', 15000);
		console.log('  reveal title =', lastReveal.poster.title, 'results =', lastReveal.results.length);
		await sleep(5300);
	}

	const over = await nextMsg(host, 'game_over');
	console.log('game_over standings:', over.standings.map((s) => `${s.name}:${s.score}`).join(', '), 'winners:', over.winners.length);

	// rematch -> back to lobby
	host.ws.send(JSON.stringify({ type: 'rematch' }));
	const lobby = await nextMsg(host, 'back_to_lobby');
	console.log('back_to_lobby players:', lobby.players.length);

	host.ws.send(JSON.stringify({ type: 'leave_room' }));
	guest.ws.send(JSON.stringify({ type: 'leave_room' }));
	await sleep(300);
	console.log('SMOKE TEST PASSED');
	process.exit(0);
}

main().catch((e) => {
	console.error('SMOKE TEST FAILED:', e.message);
	process.exit(1);
});
