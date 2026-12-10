// Metrics ingestion for triv — mirrors bogged's api/metrics.ts contract but runs
// inside the Worker so it works same-origin on triv.johnmehler.io.
// Requires secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (wrangler secret put).

const MAX_BODY_BYTES = 4096;
const MAX_DURATION_SECONDS = 86_400;
const MAX_SCORE = 1_000_000;
const MAX_CORRECT = 10_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const RATE_LIMIT_MAX_KEYS = 2000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_MODES = new Set(['solo', 'ai', 'online', 'daily', 'traditional', 'elimination']);
const ALLOWED_WINNERS = new Set(['player', 'opponent', 'tie']);

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

interface MetricsEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

function isAllowedOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }
  const originHeader = request.headers.get('origin');
  if (!originHeader) return true;
  try {
    return new URL(originHeader).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'unknown';
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const current = rateBuckets.get(key);
  if (!current || now >= current.resetAt) {
    if (rateBuckets.size >= RATE_LIMIT_MAX_KEYS) {
      for (const [k, b] of rateBuckets) {
        if (now >= b.resetAt) rateBuckets.delete(k);
      }
      if (rateBuckets.size >= RATE_LIMIT_MAX_KEYS) {
        const oldest = rateBuckets.keys().next().value;
        if (oldest) rateBuckets.delete(oldest);
      }
    }
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT_MAX_REQUESTS;
}

function normalizeReferrer(value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString().slice(0, 255);
  } catch {
    return null;
  }
}

function parseBoundedInt(
  value: unknown,
  max: number
): { ok: true; value: number | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return { ok: false };
  }
  return { ok: true, value: Math.min(max, Math.round(value)) };
}

function decodeGeo(val: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  try {
    return decodeURIComponent(trimmed).slice(0, 128);
  } catch {
    return trimmed.slice(0, 128);
  }
}

async function dbRequest(
  baseUrl: string,
  serviceRoleKey: string,
  path: string,
  init: RequestInit
): Promise<Response> {
  return fetch(`${baseUrl.replace(/\/+$/, '')}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

async function ensureSession(
  baseUrl: string,
  serviceRoleKey: string,
  sessionId: string,
  playerId: string,
  isMobile: boolean,
  referrer: string | null,
  headers: Headers
): Promise<void> {
  const res = await dbRequest(baseUrl, serviceRoleKey, 'triv_sessions?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({
      id: sessionId,
      player_id: playerId,
      is_mobile: isMobile,
      referrer,
      country: decodeGeo(headers.get('cf-ipcountry')),
      region: decodeGeo(headers.get('cf-region')),
      city: decodeGeo(headers.get('cf-ipcity')),
      last_seen_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    throw new Error(`triv session upsert failed (${res.status})`);
  }
}

export async function handleMetrics(request: Request, env: MetricsEnv): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405 });
  }
  if (!isAllowedOrigin(request)) {
    return new Response(null, { status: 403 });
  }
  if (isRateLimited(getClientIp(request))) {
    return new Response(null, { status: 429 });
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }

  const rawBody = await request.text().catch(() => '');
  if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
    return new Response(null, { status: rawBody.length > MAX_BODY_BYTES ? 413 : 400 });
  }

  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return new Response(null, { status: 400 });
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }

  const op = payload.op;
  if (op !== 'session_start' && op !== 'run_start' && op !== 'run_end' && op !== 'session_end') {
    return new Response(null, { status: 400 });
  }

  if (!isValidUuid(payload.sessionId) || !isValidUuid(payload.playerId)) {
    return new Response(null, { status: 400 });
  }

  const baseUrl = (env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!baseUrl || !serviceRoleKey) {
    return new Response(null, { status: 204 });
  }

  const sessionId = payload.sessionId;
  const playerId = payload.playerId;

  try {
    if (op === 'session_start') {
      await ensureSession(
        baseUrl,
        serviceRoleKey,
        sessionId,
        playerId,
        Boolean(payload.isMobile),
        normalizeReferrer(payload.referrer),
        request.headers
      );
    } else if (op === 'run_start') {
      const gameMode = payload.gameMode;
      const questionCount = parseBoundedInt(payload.questionCount, 100);
      const timePerQuestionMs = parseBoundedInt(payload.timePerQuestionMs, 600_000);

      if (
        !isValidUuid(payload.runId) ||
        typeof gameMode !== 'string' ||
        !ALLOWED_MODES.has(gameMode) ||
        !questionCount.ok ||
        !timePerQuestionMs.ok
      ) {
        return new Response(null, { status: 400 });
      }

      await ensureSession(
        baseUrl,
        serviceRoleKey,
        sessionId,
        playerId,
        Boolean(payload.isMobile),
        normalizeReferrer(payload.referrer),
        request.headers
      );

      const runRes = await dbRequest(baseUrl, serviceRoleKey, 'triv_runs?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({
          id: payload.runId,
          session_id: sessionId,
          player_id: playerId,
          game_mode: gameMode,
          question_count: questionCount.value,
          time_per_question_ms: timePerQuestionMs.value,
          status: 'in_progress',
        }),
      });
      if (!runRes.ok) {
        throw new Error(`triv run insert failed (${runRes.status})`);
      }

      const inserted = (await runRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(inserted) && inserted.length > 0) {
        await dbRequest(baseUrl, serviceRoleKey, 'rpc/increment_triv_session_counters', {
          method: 'POST',
          body: JSON.stringify({
            p_session_id: sessionId,
            p_player_id: playerId,
            p_started_delta: 1,
            p_completed_delta: 0,
          }),
        });
      }
    } else if (op === 'run_end') {
      const playerScore = parseBoundedInt(payload.playerScore ?? 0, MAX_SCORE);
      const opponentScore = parseBoundedInt(payload.opponentScore, MAX_SCORE);
      const correctCount = parseBoundedInt(payload.correctCount ?? 0, MAX_CORRECT);
      const durationSeconds = parseBoundedInt(payload.durationSeconds, MAX_DURATION_SECONDS);
      const winner =
        payload.winner == null
          ? null
          : typeof payload.winner === 'string' && ALLOWED_WINNERS.has(payload.winner)
            ? payload.winner
            : undefined;

      if (
        !isValidUuid(payload.runId) ||
        !playerScore.ok ||
        !opponentScore.ok ||
        !correctCount.ok ||
        !durationSeconds.ok ||
        winner === undefined
      ) {
        return new Response(null, { status: 400 });
      }

      const updateRes = await dbRequest(
        baseUrl,
        serviceRoleKey,
        `triv_runs?id=eq.${encodeURIComponent(payload.runId)}&session_id=eq.${encodeURIComponent(sessionId)}&player_id=eq.${encodeURIComponent(playerId)}&status=eq.in_progress`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            status: 'completed',
            winner,
            player_won: typeof payload.playerWon === 'boolean' ? payload.playerWon : null,
            player_score: playerScore.value ?? 0,
            opponent_score: opponentScore.value,
            correct_count: correctCount.value ?? 0,
            duration_seconds: durationSeconds.value,
            completed_at: new Date().toISOString(),
          }),
        }
      );
      if (!updateRes.ok) {
        throw new Error(`triv run end failed (${updateRes.status})`);
      }

      const updated = (await updateRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(updated) && updated.length > 0) {
        await dbRequest(baseUrl, serviceRoleKey, 'rpc/increment_triv_session_counters', {
          method: 'POST',
          body: JSON.stringify({
            p_session_id: sessionId,
            p_player_id: playerId,
            p_started_delta: 0,
            p_completed_delta: 1,
          }),
        });
      }
    } else {
      const runId = payload.runId === undefined ? null : payload.runId;
      if (runId !== null && !isValidUuid(runId)) {
        return new Response(null, { status: 400 });
      }

      const now = new Date().toISOString();
      const updates: Promise<Response>[] = [
        dbRequest(
          baseUrl,
          serviceRoleKey,
          `triv_sessions?id=eq.${encodeURIComponent(sessionId)}&player_id=eq.${encodeURIComponent(playerId)}`,
          {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({ ended_at: now, last_seen_at: now }),
          }
        ),
      ];

      if (runId) {
        updates.push(
          dbRequest(
            baseUrl,
            serviceRoleKey,
            `triv_runs?id=eq.${encodeURIComponent(runId)}&session_id=eq.${encodeURIComponent(sessionId)}&player_id=eq.${encodeURIComponent(playerId)}&status=eq.in_progress`,
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ status: 'abandoned' }),
            }
          )
        );
      }

      await Promise.all(updates);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[triv/metrics] Error:', message);
  }

  return new Response(null, { status: 204 });
}
