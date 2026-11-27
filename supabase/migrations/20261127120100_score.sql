-- Wunderlost Phase 1: score rules.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 4.1.

-- Spec section 4.1: n picks, w wrong. 0 means the 4th-pick gamble is lost.
create function private.multiplier(n integer, w integer) returns integer
language sql immutable set search_path = pg_catalog, pg_temp
as $$
	select case
		when n = 4 and w = 0 then 3
		when n = 4 then 0
		when n = 3 and w = 0 then 2
		else 1
	end
$$;

-- The +100s are multiplied. The -50s are never multiplied.
create function private.score(n integer, w integer) returns integer
language sql immutable set search_path = pg_catalog, pg_temp
as $$
	select private.multiplier(n, w) * 100 * (n - w) - 50 * w
$$;

revoke execute on function private.multiplier(integer, integer), private.score(integer, integer) from public;
