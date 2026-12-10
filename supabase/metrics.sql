-- Lightweight game metrics schema for triv
-- Run this once in the shared Supabase SQL Editor.
-- Access is restricted to server-side service_role only (no anon/authenticated access).

create table if not exists public.triv_sessions (
    id uuid primary key,
    player_id text not null,
    started_at timestamptz not null default now(),
    last_seen_at timestamptz not null default now(),
    ended_at timestamptz,
    games_started integer not null default 0,
    games_completed integer not null default 0,
    is_mobile boolean not null default false,
    referrer text,
    country text,
    region text,
    city text
);

create index if not exists idx_triv_sessions_started_at on public.triv_sessions (started_at desc);
create index if not exists idx_triv_sessions_player_id on public.triv_sessions (player_id);

create table if not exists public.triv_runs (
    id uuid primary key,
    session_id uuid references public.triv_sessions(id) on delete set null,
    player_id text not null,
    game_mode text not null,
    question_count integer,
    time_per_question_ms integer,
    status text not null default 'in_progress',
    winner text,
    player_won boolean,
    player_score integer not null default 0,
    opponent_score integer,
    correct_count integer not null default 0,
    duration_seconds integer,
    started_at timestamptz not null default now(),
    completed_at timestamptz
);

create index if not exists idx_triv_runs_started_at on public.triv_runs (started_at desc);
create index if not exists idx_triv_runs_session_id on public.triv_runs (session_id);

create or replace function public.increment_triv_session_counters(
    p_session_id uuid,
    p_player_id text,
    p_started_delta integer default 0,
    p_completed_delta integer default 0
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
    update public.triv_sessions
    set
        games_started = games_started + greatest(0, least(p_started_delta, 1)),
        games_completed = games_completed + greatest(0, least(p_completed_delta, 1)),
        last_seen_at = now(),
        ended_at = null
    where id = p_session_id
      and player_id = p_player_id;
end;
$$;

create or replace view public.triv_daily_summary
with (security_invoker = true) as
select
    date_trunc('day', s.started_at)::date as day,
    count(distinct s.id) as sessions,
    count(distinct s.player_id) as unique_players,
    coalesce(sum(s.games_started), 0) as games_started,
    coalesce(sum(s.games_completed), 0) as games_completed,
    round(
        case
            when count(distinct s.id) > 0
            then coalesce(sum(s.games_started), 0)::numeric / count(distinct s.id)
            else 0
        end,
        2
    ) as avg_games_per_session
from public.triv_sessions s
group by 1
order by 1 desc;

alter table public.triv_sessions enable row level security;
alter table public.triv_runs enable row level security;

drop policy if exists "Allow anon select triv_sessions" on public.triv_sessions;
drop policy if exists "Allow anon insert triv_sessions" on public.triv_sessions;
drop policy if exists "Allow anon update triv_sessions" on public.triv_sessions;
drop policy if exists "Allow anon select triv_runs" on public.triv_runs;
drop policy if exists "Allow anon insert triv_runs" on public.triv_runs;
drop policy if exists "Allow anon update triv_runs" on public.triv_runs;

revoke all on table public.triv_sessions, public.triv_runs, public.triv_daily_summary
    from public, anon, authenticated;
revoke all on function public.increment_triv_session_counters(uuid, text, integer, integer)
    from public, anon, authenticated;

grant select, insert, update on table public.triv_sessions, public.triv_runs to service_role;
grant select on table public.triv_daily_summary to service_role;
grant execute on function public.increment_triv_session_counters(uuid, text, integer, integer) to service_role;
