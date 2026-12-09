-- 0024_field_board_moderation.sql   (V1 fixes, App Store guideline 1.2: user-generated content on the Field Board)
--
-- Four things, nothing else. NO scoring, ranking or board layout changes.
--   1. A stronger public.is_safe_display_name: length, characters, no URL / email / phone shapes, and a small curated
--      blocklist. Mirrored in src/lib/leaderboard-names.ts and src/lib/leaderboard-name-blocklist.ts; a test holds them
--      equal. The profiles check constraint (0013) is NOT VALID, so it applies to every new or updated row and re-checks
--      no existing one; the standings function already blanks any unsafe name at read time, so an old row that fails the
--      new rules simply shows as "No name set".
--   2. public.board_name_reports: a player reports another player's NAME. Insert-own, select-none, one report per
--      reporter and target per UTC day, and a daily cap per reporter. Written write-once: there is no update or delete
--      policy and no client privilege beyond a column-limited INSERT.
--   3. leaderboard_standings gains ONE trailing column, `handle`: an opaque one-way hash of the player's id. It is what a
--      client sends to report or locally block a row. It is not the user id, cannot be reversed to it, and carries no
--      score or place. The pinned signature otherwise stays exactly as in 0013/0019.
--   4. Two RPCs: report_board_name(handle, reason) and export_my_board_reports() (the reporter's own rows, for the account
--      data download, because the table is deliberately not readable).
-- Re-runnable apart from the function re-creation, which drops first. Depends on 0011, 0013, 0019.

-- ── 1. The name rules ───────────────────────────────────────────────────────────────────────────
-- Look-alike digits and symbols folded to the letters they imitate (position for position).
create or replace function public.display_name_screen_text(p text)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.translate(pg_catalog.lower(p), '013457@$!', 'oieastasi')
$$;

create or replace function public.is_safe_display_name(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is null or (
    pg_catalog.char_length(p) between 1 and 24
    and p !~ '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0]'
    and pg_catalog.lower(p) !~ '(plantdex|admin|moderator|official|support|staff)'
    -- letters, numbers, space and . _ ' ’ -
    and p ~ '^[[:alnum:] ._''’-]+$'
    -- not a phone number
    and pg_catalog.char_length(pg_catalog.regexp_replace(p, '[^0-9]', '', 'g')) <= 6
    -- not a web address
    and pg_catalog.lower(p) !~ '(://|www\.|\.(com|net|org|io|co|me|app|ly|gg|tv|xyz|info|biz|us|uk|link|site|dev|ca|au)(\y|$))'
    -- curated blocklist: stems anywhere once non-letters are removed, words only as whole words
    and pg_catalog.regexp_replace(public.display_name_screen_text(p), '[^a-z]', '', 'g') !~ '(fuck|shit|bitch|cunt|nigg|faggot|whore|slut|rapist|nazi|hitler|retard|penis|vagina|porn|pussy|asshole|bastard|pedophil|paedophil|jizz|wanker|tranny|dickhead|cocksuck|motherf)'
    and public.display_name_screen_text(p) !~ '\y(spic|kike|chink|coon|fag|paki|ass|arse|cum|cock|dick|piss|tit|tits|twat|wop|gook|dyke|anal|sex|sexy|nude)\y'
  )
$$;

-- Both stay executable by default: a CHECK constraint runs with the writer's privileges, and they read nothing.

-- ── 2. The opaque handle ──────────────────────────────────────────────────────────────────────
create or replace function public.board_handle(p_user uuid)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.left(pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to('board:' || p_user::text, 'UTF8')), 'hex'), 24)
$$;
-- Only the definer functions below call it; a client can use the handle but never compute one.
revoke all on function public.board_handle(uuid) from public, anon, authenticated;

drop function if exists public.leaderboard_standings(text, integer);
create function public.leaderboard_standings(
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
  is_self boolean,
  handle text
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
    (t.user_id = auth.uid()) as is_self,
    public.board_handle(t.user_id)
  from totals t
  left join public.profiles pr on pr.user_id = t.user_id
  order by (t.d_points + t.j_points + t.c_points) desc, t.user_id
  limit least(coalesce(p_limit, 50), 200);
$$;

-- A definer function is executable by `public` the moment it exists, so the grant has to be
-- narrowed explicitly. Signing in is the gate: the board is for players, and an anonymous
-- reader has no business enumerating the names people chose.
revoke all on function public.leaderboard_standings(text, integer) from public;
revoke all on function public.leaderboard_standings(text, integer) from anon;
grant execute on function public.leaderboard_standings(text, integer) to authenticated;

-- ── 3. Reports ──────────────────────────────────────────────────────────────────────────────────
create table if not exists public.board_name_reports (
  id uuid primary key default gen_random_uuid(),
  -- The REPORTER. Named user_id like every user-owned table so export and deletion treat it uniformly.
  user_id uuid not null references auth.users (id) on delete cascade,
  reported_user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('offensive', 'hateful', 'sexual', 'harassment', 'personal_info', 'impersonation', 'other')),
  report_day date not null default (pg_catalog.now() at time zone 'utc')::date,
  created_at timestamptz not null default pg_catalog.now(),
  constraint board_name_reports_not_self check (user_id <> reported_user_id),
  constraint board_name_reports_once_a_day unique (user_id, reported_user_id, report_day)
);

alter table public.board_name_reports enable row level security;

-- Insert-own. NO select, update or delete policy: a report cannot be read back, edited or withdrawn by a client.
-- Reading is the owner's, in the Supabase dashboard (docs/release/v1-rc/MODERATION.md).
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
      and tablename = 'board_name_reports' and policyname = 'own report insert') then
    create policy "own report insert" on public.board_name_reports
      for insert to authenticated
      with check (user_id = auth.uid() and user_id <> reported_user_id);
  end if;
end $$;

-- Column-limited: a client can name only the target and the reason, never the id or either timestamp.
revoke all on public.board_name_reports from public, anon, authenticated;
grant insert (user_id, reported_user_id, reason) on public.board_name_reports to authenticated;

-- The server clock decides the day, whatever a client sends, and one reporter may file at most 20 a day.
create or replace function public.board_name_reports_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := pg_catalog.now();
  new.report_day := (pg_catalog.now() at time zone 'utc')::date;
  if not exists (select 1 from public.leaderboard_participants lp where lp.user_id = new.reported_user_id) then
    raise exception 'that player is not listed on the board' using errcode = 'check_violation';
  end if;
  if (select pg_catalog.count(*) from public.board_name_reports r
       where r.user_id = new.user_id and r.report_day = new.report_day) >= 20 then
    raise exception 'daily report limit reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function public.board_name_reports_guard() from public, anon, authenticated;
drop trigger if exists board_name_reports_guard on public.board_name_reports;
create trigger board_name_reports_guard before insert on public.board_name_reports
  for each row execute function public.board_name_reports_guard();

-- Report by the opaque handle the standings returned. Returns one of: reported, already_reported, not_found, self, limit,
-- invalid_reason, not_signed_in.
create or replace function public.report_board_name(p_handle text, p_reason text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid;
begin
  if me is null then return 'not_signed_in'; end if;
  if p_reason is null or p_reason not in ('offensive', 'hateful', 'sexual', 'harassment', 'personal_info', 'impersonation', 'other') then
    return 'invalid_reason';
  end if;
  select lp.user_id into target from public.leaderboard_participants lp
   where public.board_handle(lp.user_id) = p_handle limit 1;
  if target is null then return 'not_found'; end if;
  if target = me then return 'self'; end if;
  if exists (select 1 from public.board_name_reports r
              where r.user_id = me and r.reported_user_id = target
                and r.report_day = (pg_catalog.now() at time zone 'utc')::date) then
    return 'already_reported';
  end if;
  if (select pg_catalog.count(*) from public.board_name_reports r
       where r.user_id = me and r.report_day = (pg_catalog.now() at time zone 'utc')::date) >= 20 then
    return 'limit';
  end if;
  insert into public.board_name_reports (user_id, reported_user_id, reason) values (me, target, p_reason);
  return 'reported';
end;
$$;
revoke all on function public.report_board_name(text, text) from public, anon;
grant execute on function public.report_board_name(text, text) to authenticated;

-- The reporter's own rows, for the account data download. The target is the handle, never a user id.
create or replace function public.export_my_board_reports()
returns table (id uuid, reason text, report_day date, created_at timestamptz, reported_handle text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.reason, r.report_day, r.created_at, public.board_handle(r.reported_user_id)
    from public.board_name_reports r where r.user_id = auth.uid() order by r.created_at desc
$$;
revoke all on function public.export_my_board_reports() from public, anon;
grant execute on function public.export_my_board_reports() to authenticated;
