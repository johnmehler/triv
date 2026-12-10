# Triv — Agent Notes

Trivia game served at `https://triv.johnmehler.io` — same architecture as `games/bogged` and `games/campaign-game`: a standalone Vite SPA deployed to Cloudflare Workers (static assets + Durable Object rooms over WebSocket), with Supabase-backed metrics.

## Stack

- **Frontend**: SvelteKit 3 + Svelte 5 (runes) + TypeScript, `ssr = false` SPA mode. `#lib/*` imports map to `src/lib` via package.json `imports` (Kit 3 removed `$lib`; config lives in the `sveltekit()` Vite plugin, not `svelte.config.js`).
- **Backend**: `worker/index.ts` — routes `/api/rooms` (create room), `/ws` (WebSocket → Durable Object), `/api/metrics` (Supabase REST), everything else → static assets.
- **Rooms**: `worker/room.ts` — `TriviaRoom` Durable Object (SQLite storage, hibernation-friendly, per-player socket tags, alarms for question deadlines / reveal / reconnect grace). Max 6 players, server-authoritative scoring.
- **Questions**: `shared/questions.ts` — 80-question bank shared by worker (online) and client (solo/AI). `shared/types.ts` — shared types + scoring.
- **Metrics**: `src/lib/metrics.ts` client → `/api/metrics` → `worker/metrics.ts` (same-origin) or `api/metrics.ts` (Vercel function, for `triv.vercel.app`). Schema: `supabase/metrics.sql` (`triv_sessions`, `triv_runs`, `triv_daily_summary`, `increment_triv_session_counters` RPC).

## Run / verify

- Dev: `npm run dev` — Vite on :5173 + `wrangler dev` on :8787 (vite proxies `/api` and `/ws` to it).
- Build: `npm run build` → static output in `build/` (adapter-static, `pages`/`assets` both `build`, fallback `index.html`).
- Typecheck app: `npm run check`. Typecheck worker: `npx tsc -p worker/tsconfig.json`.
- WS smoke test (needs `wrangler dev` running): `node scripts/smoke.mjs` — plays a full 2-player game.

## Deploy

- `npm run deploy` = build + `wrangler deploy`. Then attach custom domain `triv.johnmehler.io` to the worker in the Cloudflare dashboard.
- Worker secrets: `wrangler secret put SUPABASE_URL` and `wrangler secret put SUPABASE_SERVICE_ROLE_KEY` (metrics no-op with 204 until set).
- Vercel: `vercel.json` redirects `triv.vercel.app` → `triv.johnmehler.io`; `api/metrics.ts` needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` env vars if the Vercel deployment is used.
- Run `supabase/metrics.sql` once in the Supabase SQL editor before metrics collect data.

## Conventions

- Room protocol messages are JSON over `/ws?roomId=CODE&name=...&token=...`. Server → client: `room_joined`, `room_sync`, `player_joined/left/status`, `game_start`, `question`, `player_answered`, `reveal`, `game_over`, `back_to_lobby`, `error`. Client → server: `set_name`, `start` (host only), `answer {choice}`, `rematch` (host only), `leave_room`.
- Client keeps reconnect state in `localStorage` key `triv_room`; player name in `triv_name`.
- Metrics ops: `session_start`, `run_start`, `run_end`, `session_end` — same contract as bogged.
