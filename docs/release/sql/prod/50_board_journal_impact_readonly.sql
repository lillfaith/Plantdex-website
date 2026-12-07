-- 50_board_journal_impact_readonly.sql   READ-ONLY. Run in the production SQL editor AFTER 0013 and BEFORE 0019 (it answers "who loses points when 0019 lands").
-- It reads the Field Board's own published standings (display name, region, counts: exactly what /leaderboard already shows opted-in players)
-- and prints the points each listed player would have once journal entries pay 0. It changes nothing. After 0019 it returns no rows.
-- Players who never opted in are not in the standings function's output at all, so they appear nowhere here.
select standing, display_name, region_id, points as points_now, journal_points as loses, (points - journal_points) as points_after, journal_entries
  from public.leaderboard_standings(null, 200)
 where journal_points > 0
 order by journal_points desc, display_name;
