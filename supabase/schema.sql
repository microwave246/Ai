-- Mindclash global leaderboard. Paste this whole file into the Supabase
-- SQL Editor and press Run. Safe to run more than once.

create table if not exists public.scores (
  id bigint generated always as identity primary key,
  player_code text not null check (player_code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  name text not null check (char_length(name) between 1 and 18),
  avatar text not null check (char_length(avatar) <= 8),
  color int not null default 0,
  category int not null check (category between 0 and 40),
  score int not null,
  correct int not null,
  total int not null check (total in (5, 10, 15)),
  mode text not null check (mode in ('solo', 'duel')),
  created_at timestamptz not null default now(),
  check (correct between 0 and total),
  check (score between 0 and total * 1000)
);

create index if not exists scores_created_at_idx on public.scores (created_at);
create index if not exists scores_category_idx on public.scores (category);

-- Anyone can read scores and add new ones; nobody can edit or delete them.
alter table public.scores enable row level security;
drop policy if exists "read scores" on public.scores;
create policy "read scores" on public.scores for select to anon, authenticated using (true);
drop policy if exists "add scores" on public.scores;
create policy "add scores" on public.scores for insert to anon, authenticated with check (true);
grant select, insert on public.scores to anon, authenticated;

-- Each player's best game, scaled to a 10-question game (max 10,000).
create or replace view public.leaderboard_all with (security_invoker = true) as
select distinct on (player_code)
  player_code, name, avatar, color, (score * 10 / total) as best, correct, total, created_at
from public.scores
where score > 0
order by player_code, score::float / total desc, created_at desc;

create or replace view public.leaderboard_week with (security_invoker = true) as
select distinct on (player_code)
  player_code, name, avatar, color, (score * 10 / total) as best, correct, total, created_at
from public.scores
where score > 0 and created_at > now() - interval '7 days'
order by player_code, score::float / total desc, created_at desc;

grant select on public.leaderboard_all, public.leaderboard_week to anon, authenticated;

-- Averages for the "how you compare" panel, overall and for one topic.
-- ppq = points per question of the game being compared.
create or replace function public.compare(cat int, ppq float)
returns json language sql stable security invoker as $$
  select json_build_object(
    'overall', (
      select json_build_object(
        'games', count(*),
        'accuracy', avg(correct::float / total),
        'ppq', avg(score::float / total),
        'beat', avg((score::float / total < ppq)::int))
      from public.scores),
    'category', (
      select json_build_object(
        'games', count(*),
        'accuracy', avg(correct::float / total),
        'ppq', avg(score::float / total),
        'beat', avg((score::float / total < ppq)::int))
      from public.scores where category = cat)
  );
$$;

grant execute on function public.compare(int, float) to anon, authenticated;
