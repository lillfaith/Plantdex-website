-- 0030_cotd_season_pick.sql  (ADDITIVE; TEST first; production only on the owner's word)
--
-- WHY: the Card of the Day was drawn uniformly from every eligible card, so in December it was as
-- likely to be a summer desert shrub as a late-autumn or winter plant. The owner supplied the season
-- plan (PlantDex-Seasons.html: every card placed in early/mid/late spring, summer, autumn, plus early
-- and late winter) and asked the pick to follow the calendar with some randomness left in.
--
-- WHAT: public.cotd_card_seasons holds each card's slot (src/data/cotd-seasons.json is the source; a
-- test keeps it equal to the seed file). cotd_pick() now WEIGHTS the draw by how close the card's slot is to the
-- UTC date (circular, on a 12-month wheel; Dec = early winter, Feb = late winter, Nov = late autumn):
--   within 0.75 month  weight 6      within 1.75  weight 4      within 2.75  weight 2
--   within 3.75        weight 0.5    farther      weight 0.05 (never zero, so a pick can still surprise)
-- The kernel is a SLOT's weight, shared out among that slot's cards (weight / slot size), so a slot with
-- two cards (winter) is not drowned by one with thirty. It then skips any card picked in the previous 14 days unless that would leave nothing. The draw stays
-- deterministic from md5(date) and is still stored write-once in card_of_the_day_picks, so
-- a day already picked never changes and every player sees the same card. Slots are suggested display
-- positions, not verified bloom or harvest dates (the plan's own wording). Cards with no slot row get the
-- neutral weight 1. No update policy, no client access: SECURITY DEFINER functions only.

create table if not exists public.cotd_card_seasons (
  card_id text primary key check (card_id ~ '^[a-z0-9-]+$' and char_length(card_id) <= 80),
  slot text not null check (slot in ('early-spring','mid-spring','late-spring','early-summer','mid-summer','late-summer','early-autumn','mid-autumn','late-autumn','early-winter','late-winter'))
);
alter table public.cotd_card_seasons enable row level security;
revoke all on public.cotd_card_seasons from public, anon, authenticated;

-- Rows are loaded by supabase/seeds/cotd-card-seasons.sql (like the expansion ids: a card list is data, not a migration).
-- A card with no row takes the neutral weight, so applying this migration alone never breaks the pick.

-- Slot centre on the month wheel (January 1 = 0.0, December 31 = 12.0).
create or replace function public.cotd_slot_pos(p_slot text)
returns numeric language sql immutable set search_path = '' as $$
  select case p_slot
    when 'early-spring' then 2.5 when 'mid-spring' then 3.5 when 'late-spring' then 4.5
    when 'early-summer' then 5.5 when 'mid-summer' then 6.5 when 'late-summer' then 7.5
    when 'early-autumn' then 8.5 when 'mid-autumn' then 9.5 when 'late-autumn' then 10.5
    when 'early-winter' then 11.5 when 'late-winter' then 1.5 end $$;

create or replace function public.cotd_weight(p_slot text, p_pos numeric)
returns numeric language sql immutable set search_path = '' as $$
  with d as (select pg_catalog.abs(public.cotd_slot_pos(p_slot) - p_pos) as raw)
  select case when p_slot is null then 1::numeric
    else (select case when least(raw, 12 - raw) <= 0.75 then 6::numeric
                      when least(raw, 12 - raw) <= 1.75 then 4::numeric
                      when least(raw, 12 - raw) <= 2.75 then 2::numeric
                      when least(raw, 12 - raw) <= 3.75 then 0.5::numeric
                      else 0.05::numeric end from d) end $$;

create or replace function public.cotd_pick(p_day date)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_herb text;
  v_pos numeric;
  v_frac numeric;
begin
  select herb_id into v_herb from public.card_of_the_day_picks where day = p_day;
  if found then return v_herb; end if;
  if p_day > (pg_catalog.now() at time zone 'utc')::date then return null; end if;

  v_pos := (pg_catalog.date_part('month', p_day) - 1)
         + (pg_catalog.date_part('day', p_day) - 1)
           / pg_catalog.date_part('day', (pg_catalog.date_trunc('month', p_day) + interval '1 month - 1 day'));
  -- md5 of the date text: stable across Postgres versions (hashtext is not promised to be).
  v_frac := (('x' || pg_catalog.substr(pg_catalog.md5(p_day::text), 1, 7))::bit(28)::integer)::numeric / 268435456;

  with base as (
    select e.card_id,
           public.cotd_weight(s.slot, v_pos)
             / pg_catalog.count(*) over (partition by coalesce(s.slot, e.card_id)) as w,
           exists (select 1 from public.card_of_the_day_picks p
                    where p.herb_id = e.card_id and p.day >= p_day - 14 and p.day < p_day) as recent
      from public.eligible_cards e
      left join public.cotd_card_seasons s on s.card_id = e.card_id
     where e.collection_id <> 'field-cards'
  ), pool as (
    select card_id, w from base
     where not recent or not exists (select 1 from base b2 where not b2.recent)
  ), run as (
    select card_id, pg_catalog.sum(w) over (order by card_id) as cum, pg_catalog.sum(w) over () as total from pool
  )
  select card_id into v_herb from run where cum > v_frac * total order by card_id limit 1;

  if v_herb is null then return null; end if;
  insert into public.card_of_the_day_picks (day, herb_id) values (p_day, v_herb) on conflict (day) do nothing;
  select herb_id into v_herb from public.card_of_the_day_picks where day = p_day;
  return v_herb;
end $$;
revoke all on function public.cotd_pick(date) from public, anon, authenticated;
revoke all on function public.cotd_slot_pos(text), public.cotd_weight(text, numeric) from public, anon, authenticated;
