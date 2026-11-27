-- Spec section 8.4: private tables are closed to players, and countries are read-only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok('select * from private.questions', '42501', null, 'anon cannot read questions');
select throws_ok('select * from private.puzzles', '42501', null, 'anon cannot read puzzles');
select throws_ok('select * from private.plays', '42501', null, 'anon cannot read plays');
select lives_ok('select * from public.countries', 'anon can read countries');

set local role authenticated;
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok('select * from private.questions', '42501', null, 'a player cannot read questions');
select throws_ok('select * from private.puzzles', '42501', null, 'a player cannot read puzzles');
select throws_ok('select * from private.plays', '42501', null, 'a player cannot read plays');
select throws_ok(
	$$insert into public.countries (code, name) values ('XXX', 'Nowhere')$$, '42501', null,
	'a player cannot add countries'
);

select * from finish();
rollback;
