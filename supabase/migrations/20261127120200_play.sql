-- Wunderlost Phase 1: get_puzzle and submit_picks.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 8.5.

-- What the player sees after a question: picks with results, score and the full answer.
-- search_path puts pg_temp last, so a temporary object cannot replace a built-in type.
create function private.reveal(p_play private.plays) returns jsonb
language sql stable set search_path = pg_catalog, pg_temp
as $$
	select jsonb_build_object(
		'question', p_play.question,
		'picks', (
			select jsonb_agg(jsonb_build_object('code', t.code, 'correct', t.correct) order by t.i)
			from unnest(p_play.picks, p_play.results) with ordinality as t (code, correct, i)
		),
		'multiplier', private.multiplier(
			cardinality(p_play.picks),
			(select count(*)::integer from unnest(p_play.results) as r (ok) where not r.ok)
		),
		'score', p_play.score,
		'answers', to_jsonb(q.answers),
		'note', q.note,
		'source', q.source,
		'asOf', q.as_of
	)
	from private.puzzles z
	join private.questions q on q.id = z.question_ids[p_play.question]
	where z.date = p_play.date
$$;

create function public.get_puzzle(p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, pg_temp
as $$
declare
	v_today date := (now() at time zone 'utc')::date;
	v_date date := coalesce(p_date, v_today);
	v_puzzle private.puzzles;
begin
	if v_date > v_today then
		raise exception 'future_puzzle';
	end if;
	select * into v_puzzle from private.puzzles where date = v_date;
	if not found then
		return null;
	end if;
	return jsonb_build_object(
		'date', v_puzzle.date,
		'number', v_puzzle.number,
		'questions', (
			select jsonb_agg(
				jsonb_build_object(
					'question', t.i,
					'category', q.category,
					'difficulty', q.difficulty,
					'prompt', q.prompt,
					'reveal', (
						select private.reveal(p) from private.plays p
						where p.user_id = auth.uid() and p.date = v_date and p.question = t.i
					)
				)
				order by t.i
			)
			from unnest(v_puzzle.question_ids) with ordinality as t (id, i)
			join private.questions q on q.id = t.id
		)
	);
end;
$$;

create function public.submit_picks(p_date date, p_question smallint, p_picks text[]) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, pg_temp
as $$
declare
	v_user uuid := auth.uid();
	v_puzzle private.puzzles;
	v_answers text[];
	v_results boolean[];
	v_play private.plays;
begin
	if v_user is null then
		raise exception 'not_signed_in';
	end if;
	if p_date is distinct from (now() at time zone 'utc')::date then
		raise exception 'puzzle_closed';
	end if;
	select * into v_puzzle from private.puzzles where date = p_date;
	if not found then
		raise exception 'puzzle_closed';
	end if;
	if p_question is null or p_question not between 1 and 3 then
		raise exception 'bad_question';
	end if;
	if p_picks is null or array_ndims(p_picks) <> 1
		or cardinality(p_picks) not between 1 and 4
		or (select count(distinct c) from unnest(p_picks) as c) <> cardinality(p_picks)
		or exists (
			select 1 from unnest(p_picks) as c
			where not exists (select 1 from public.countries k where k.code = c)
		)
	then
		raise exception 'bad_picks';
	end if;

	select q.answers into v_answers from private.questions q
	where q.id = v_puzzle.question_ids[p_question] and q.status = 'approved';
	if v_answers is null then
		raise exception 'bad_question';
	end if;
	select array_agg(t.code = any (v_answers) order by t.i) into v_results
	from unnest(p_picks) with ordinality as t (code, i);

	insert into private.plays (user_id, date, question, picks, results, score)
	values (
		v_user, p_date, p_question, p_picks, v_results,
		private.score(
			cardinality(p_picks),
			(select count(*)::integer from unnest(v_results) as r (ok) where not r.ok)
		)
	)
	on conflict do nothing
	returning * into v_play;
	if not found then
		raise exception 'already_submitted';
	end if;
	return private.reveal(v_play);
end;
$$;

-- Only signed-in players (anonymous players included) call the game functions.
revoke execute on function private.reveal(private.plays) from public;
revoke execute on function public.get_puzzle(date), public.submit_picks(date, smallint, text[]) from public, anon;
grant execute on function public.get_puzzle(date), public.submit_picks(date, smallint, text[]) to authenticated;
