import { DurableObject } from 'cloudflare:workers';
import { TriviaRoom } from './room';
import { handleMetrics } from './metrics';

export { TriviaRoom };

export interface Env {
  TRIVIA_ROOMS: DurableObjectNamespace<TriviaRoom>;
  ASSETS: Fetcher;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const ALLOWED_ORIGINS = new Set([
  'https://triv.johnmehler.io',
  'https://triv.triv.workers.dev',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin =
    ALLOWED_ORIGINS.has(origin) || origin.endsWith('.vercel.app') || origin.endsWith('.workers.dev')
      ? origin
      : 'https://triv.johnmehler.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function generateRoomCode(): string {
  const prefixes = ['TRV', 'QUIZ', 'FACT', 'TRIV', 'BRAIN'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}${num}`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Game metrics -> Supabase (same-origin on triv.johnmehler.io)
    if (url.pathname === '/api/metrics') {
      return handleMetrics(request, env);
    }

    // CORS preflight for cross-origin frontend (e.g. triv.vercel.app preview)
    if (request.method === 'OPTIONS' && url.pathname === '/api/rooms') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    // Create a new trivia room and reserve a unique room code
    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const headers = { 'content-type': 'application/json', ...corsHeaders(request) };
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
          status: 400,
          headers,
        });
      }

      for (let attempt = 0; attempt < 8; attempt++) {
        const roomId = generateRoomCode();
        const id = env.TRIVIA_ROOMS.idFromName(roomId);
        const stub = env.TRIVIA_ROOMS.get(id);

        const initResp = await stub.fetch(
          new Request('https://do/init', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...body, roomId }),
          })
        );

        if (initResp.ok) {
          return new Response(JSON.stringify({ roomId }), {
            status: 201,
            headers,
          });
        }
      }

      return new Response(JSON.stringify({ error: 'Could not allocate room code' }), {
        status: 503,
        headers,
      });
    }

    // Route WebSocket connections directly to the room's Durable Object
    if (url.pathname === '/ws') {
      const roomId = url.searchParams.get('roomId')?.toUpperCase().trim();
      if (!roomId) {
        return new Response('Missing roomId', { status: 400 });
      }
      const id = env.TRIVIA_ROOMS.idFromName(roomId);
      const stub = env.TRIVIA_ROOMS.get(id);
      return stub.fetch(request);
    }

    // Serve static frontend assets (SPA fallback handled by wrangler assets config)
    return env.ASSETS.fetch(request);
  },
};
