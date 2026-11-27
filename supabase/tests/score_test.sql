-- Spec section 4.1: all 14 rows of the score table. Each check is [score, multiplier].
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

select is(array[private.score(1, 0), private.multiplier(1, 0)], array[100, 1], '1 pick, 1 right: 100');
select is(array[private.score(1, 1), private.multiplier(1, 1)], array[-50, 1], '1 pick, 1 wrong: -50');
select is(array[private.score(2, 0), private.multiplier(2, 0)], array[200, 1], '2 picks, 2 right: 200');
select is(array[private.score(2, 1), private.multiplier(2, 1)], array[50, 1], '2 picks, 1 wrong: 50');
select is(array[private.score(2, 2), private.multiplier(2, 2)], array[-100, 1], '2 picks, 2 wrong: -100');
select is(array[private.score(3, 0), private.multiplier(3, 0)], array[600, 2], '3 picks, 3 right: 600 (x2)');
select is(array[private.score(3, 1), private.multiplier(3, 1)], array[150, 1], '3 picks, 1 wrong: 150');
select is(array[private.score(3, 2), private.multiplier(3, 2)], array[0, 1], '3 picks, 2 wrong: 0');
select is(array[private.score(3, 3), private.multiplier(3, 3)], array[-150, 1], '3 picks, 3 wrong: -150');
select is(array[private.score(4, 0), private.multiplier(4, 0)], array[1200, 3], '4 picks, 4 right: 1200 (x3)');
select is(array[private.score(4, 1), private.multiplier(4, 1)], array[-50, 0], '4 picks, 1 wrong: gamble lost, -50');
select is(array[private.score(4, 2), private.multiplier(4, 2)], array[-100, 0], '4 picks, 2 wrong: gamble lost, -100');
select is(array[private.score(4, 3), private.multiplier(4, 3)], array[-150, 0], '4 picks, 3 wrong: gamble lost, -150');
select is(array[private.score(4, 4), private.multiplier(4, 4)], array[-200, 0], '4 picks, 4 wrong: gamble lost, -200');

select * from finish();
rollback;
