-- Wunderlost Phase 1: player stats.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 8.5.

create function public.get_my_stats() returns jsonb
language sql stable security definer set search_path = pg_catalog, pg_temp
as $$
	with finished as (
		select p.date from private.plays p
		where p.user_id = auth.uid()
		group by p.date
		having count(*) = 3
	),
	runs as (
		-- Consecutive dates have the same date minus row number.
		select max(f.date) as last, count(*)::integer as length
		from (select date, date - (row_number() over (order by date))::integer as grp from finished) f
		group by f.grp
	)
	select jsonb_build_object(
		'finished', (select count(*) from finished),
		'currentStreak', coalesce(
			(select r.length from runs r where r.last >= (now() at time zone 'utc')::date - 1), 0
		),
		'bestStreak', coalesce((select max(r.length) from runs r), 0)
	)
$$;

revoke execute on function public.get_my_stats() from public, anon;
grant execute on function public.get_my_stats() to authenticated;
