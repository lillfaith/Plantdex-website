-- 0019_leaderboard_journal_zero.sql            *** DRAFT. LOCAL POSTGRES ONLY. NOT APPLIED ANYWHERE REMOTE. ***
--
-- Owner direction (2026-11-19, CLAUDE.md "Progression is self-declared"): competitive points follow in-app
-- capture, not self-reported records. A journal entry is the player's own note and nothing links a
-- `sightings` row to a capture receipt, so it contributes 0 board points. The signature is IDENTICAL to
-- 0013 (journal_points stays, always 0; journal_entries and photo_backed_entries stay as counts), so no
-- client breaks. Discoveries (50) and challenges (100) are unchanged. Re-runnable. Does not touch any row.
-- Depends on 0013.

-- The standings function as in 0013, with ONE change: journal entries pay 0 points. Same signature.
create or replace function public.leaderboard_standings(
  p_region text default null,
  p_limit integer default 50
)
returns table (
  standing bigint,
  display_name text,
  region_id text,
  points integer,
  discovery_points integer,
  journal_points integer,
  challenge_points integer,
  discoveries integer,
  journal_entries integer,
  challenges integer,
  photo_backed_entries integer,
  is_self boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with
  -- A journal entry counts when it is a RETURN to a species already in the collection and it
  -- carries an observation: a photograph, or a note of real length. See
  -- `isQualifyingEntry` — this join and this `char_length` are the two halves of it.
  qualifying as (
    select s.user_id, s.herb_id, min(s.created_at) as first_at
    from public.sightings s
    join public.discoveries d
      on d.user_id = s.user_id and d.herb_id = s.herb_id
    where public.is_catalogue_herb(s.herb_id)
      and (public.sighting_photo_exists(s.user_id, s.photo_path)
       or char_length(btrim(coalesce(s.notes, ''))) >= 24)  -- MIN_QUALIFYING_NOTE
    group by s.user_id, s.herb_id
  ),
  -- The daily cap. Ordered by `(first_at, herb_id)` so that two entries written in the same
  -- instant rank identically here and in the client mirror.
  capped as (
    select
      user_id,
      row_number() over (
        partition by user_id, (first_at at time zone 'UTC')::date
        order by first_at, herb_id
      ) as rank_in_day
    from qualifying
  ),
  paid as (
    select user_id, count(*)::int as entries
    from capped
    where rank_in_day <= 4                                   -- DAILY_JOURNAL_POINT_CAP
    group by user_id
  ),
  -- Reported beside the score and never folded into it: a photograph is better evidence than
  -- a tap, and still not proof that anybody went outside.
  photo_backed as (
    select s.user_id, count(distinct s.herb_id)::int as backed
    from public.sightings s
    join public.discoveries d
      on d.user_id = s.user_id and d.herb_id = s.herb_id
    where public.is_catalogue_herb(s.herb_id)
      and public.sighting_photo_exists(s.user_id, s.photo_path)
    group by s.user_id
  ),
  finds as (
    select user_id, count(*)::int as n from public.discoveries
    where public.is_catalogue_herb(herb_id)
    group by user_id
  ),
  -- Collection challenges and seasonal ladders only. `daily:%` is excluded deliberately —
  -- see LEADERBOARD_POINTS.challenge.
  challenges as (
    select user_id, count(*)::int as n
    from public.research_completions
    where public.is_scoring_task(task_id)
    group by user_id
  ),
  totals as (
    select
      lp.user_id,
      lp.region_id as region,
      (coalesce(f.n, 0) * 50)::int as d_points,              -- LEADERBOARD_POINTS.discovery
      (coalesce(pd.entries, 0) * 0)::int as j_points,        -- LEADERBOARD_POINTS.journalEntry (0: self-declared)
      (coalesce(c.n, 0) * 100)::int as c_points,             -- LEADERBOARD_POINTS.challenge
      coalesce(f.n, 0)::int as n_finds,
      coalesce(pd.entries, 0)::int as n_entries,
      coalesce(c.n, 0)::int as n_challenges,
      coalesce(pb.backed, 0)::int as n_backed
    from public.leaderboard_participants lp
    left join finds f on f.user_id = lp.user_id
    left join paid pd on pd.user_id = lp.user_id
    left join photo_backed pb on pb.user_id = lp.user_id
    left join challenges c on c.user_id = lp.user_id
    where p_region is null or lp.region_id = p_region
  )
  select
    -- `rank()`, not `row_number()`: equal scores are equal standings, and two players who
    -- have done exactly the same amount of work must not be told one of them is ahead. The
    -- user_id tiebreak decides only the ORDER rows come back in, never the number shown.
    rank() over (order by (t.d_points + t.j_points + t.c_points) desc)::bigint,
    case when public.is_safe_display_name(pr.display_name) then pr.display_name end,
    t.region,
    (t.d_points + t.j_points + t.c_points)::int,
    t.d_points,
    t.j_points,
    t.c_points,
    t.n_finds,
    t.n_entries,
    t.n_challenges,
    t.n_backed,
    (t.user_id = auth.uid()) as is_self
  from totals t
  left join public.profiles pr on pr.user_id = t.user_id
  order by (t.d_points + t.j_points + t.c_points) desc, t.user_id
  limit least(coalesce(p_limit, 50), 200);
$$;

-- A definer function is executable by `public` the moment it exists, so the grant has to be
-- narrowed explicitly. Signing in is the gate: the board is for players, and an anonymous
-- reader has no business enumerating the names people chose.
revoke all on function public.leaderboard_standings(text, integer) from public;
-- Supabase also grants EXECUTE on every new public function to `anon` directly, through its
-- default privileges, and `from public` does not touch a grant made to a named role. The live
-- test caught exactly this: a signed-out client could call the function. Revoke it by name.
revoke all on function public.leaderboard_standings(text, integer) from anon;
grant execute on function public.leaderboard_standings(text, integer) to authenticated;
