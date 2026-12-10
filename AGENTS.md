# Triv — Agent Notes

Trivia game ("name that poster") served at `https://triv.johnmehler.io` — same architecture as `bogged` and `games/campaign-game`: a Vite SPA on Vercel plus a Cloudflare Worker (Durable Object rooms over WebSocket) for multiplayer, with Supabase-backed metrics.

## Stack

- **Frontend**: SvelteKit 3 + Svelte 5 (runes) + TypeScript, `ssr = false` SPA mode. `#lib/*` imports map to `src/lib` via package.json `imports` (Kit 3 removed `$lib`; config lives in the `sveltekit()` Vite plugin, not `svelte.config.js`).
- **Backend**: `worker/index.ts` — routes `/api/rooms` (create room), `/ws` (WebSocket → Durable Object), `/api/metrics` (Supabase REST), everything else → static assets. Live at `https://triv.bogged.workers.dev`.
- **Rooms**: `worker/room.ts` — `TriviaRoom` Durable Object (SQLite storage, hibernation-friendly, per-player socket tags, alarms for question deadlines / reveal / reconnect grace). Max 6 players, server-authoritative scoring.
- **Content**: `shared/poster-data.ts`, `shared/posters.ts`, `shared/guess.ts`, `shared/blur.ts` — poster/album media library (`static/posters`, `static/albums`, `posters/`, `albums/` asset dirs, `MEDIA_STATUS.md`).
- **Metrics**: `src/lib/metrics.ts` client → `/api/metrics` → `api/metrics.ts` (Vercel function on triv.johnmehler.io) or `worker/metrics.ts` (on the worker origin). Schema: `supabase/metrics.sql` (`triv_sessions`, `triv_runs`, `triv_daily_summary`, `increment_triv_session_counters` RPC).

## Run / verify

- Dev: `npm run dev` — Vite on :5173 + `wrangler dev` on :8787 (vite proxies `/api` and `/ws` to it).
- Build: `npm run build` → static output in `dist/` (adapter-static, `pages`/`assets` both `dist`, fallback `index.html`).
- Typecheck app: `npm run check`. Typecheck worker: `npx tsc -p worker/tsconfig.json`.
- WS smoke test (needs `wrangler dev` running): `node scripts/smoke.mjs` — plays a full 2-player game.

## Deploy

Production mirrors bogged exactly — Vercel serves the static SPA + `/api/metrics` function; the Worker handles `/api/rooms` + `/ws` and the client reaches it cross-origin.

- Worker: `npm run deploy` (build + `wrangler deploy`) → `https://triv.bogged.workers.dev`.
- Vercel project `triv` (team `johnmehler-gmailcoms-projects`): `vercel deploy --prod`. Domain `triv.johnmehler.io` is attached to the project; `vercel.json` only does the SPA fallback + `triv.vercel.app` → `triv.johnmehler.io` redirects.
- Vercel env (production): `VITE_WS_URL=wss://triv.bogged.workers.dev/ws`, `VITE_API_URL=https://triv.bogged.workers.dev` (inlined at build time; `src/lib/net.ts` reads them), plus `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` for `api/metrics.ts`.
- Worker secrets: `wrangler secret put SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` (only used if the worker origin serves `/api/metrics` directly).
- Run `supabase/metrics.sql` once in the Supabase SQL editor (`kkphnynxlyotwxrnaigj` project) before metrics collect data.

## Conventions

- Room protocol messages are JSON over `/ws?roomId=CODE&name=...&token=...`. Server → client: `room_joined`, `room_sync`, `player_joined/left/status`, `game_start`, `question`, `player_answered`, `reveal`, `game_over`, `back_to_lobby`, `error`. Client → server: `set_name`, `start` (host only), `answer {choice}`, `rematch` (host only), `leave_room`.
- Client keeps reconnect state in `localStorage` key `triv_room`; player name in `triv_name`.
- Metrics ops: `session_start`, `run_start`, `run_end`, `session_end` — same contract as bogged.
