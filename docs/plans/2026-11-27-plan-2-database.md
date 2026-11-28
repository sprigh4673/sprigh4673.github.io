# Plan 2: Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Supabase database for the game: tables, access rules, the 3 game functions, pgTAP tests, and the `content:upload` command.

**Architecture:** Supabase migrations in `supabase/migrations/` make a `public.countries` table and a `private` schema that players cannot read. Three `SECURITY DEFINER` functions (`get_puzzle`, `submit_picks`, `get_my_stats`) are the only way in. pgTAP tests run against a local Postgres in Docker. The upload script writes `content/` to the database in one transaction with the `postgres` package.

**Tech Stack:** Supabase CLI 3.4.0 (npm package `supabase`), Postgres 17 in Docker, pgTAP, `postgres` 4.1.1, Node 22, Vitest 5.

- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md), sections 4, 7, 8.3 to 8.6 and 12.1
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md), "Notes for later plans", Plan 2
- Plan 1: [Foundation](2026-11-27-plan-1-foundation.md)

---

## Rules for this plan

1. Work in `/path/to/wunderlost` on the `main` branch. Run every command from this folder.
2. The local Git config already sets the author to `Wunderlost <wunderlost-game@users.noreply.github.com>`. Do not change it.
3. End every commit message with this line, after a blank line:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. Never commit `.env` or other files with secrets. Never put a real connection string in a file that Git tracks, in a command line or in a report.
5. Node 22 on this machine cannot run TypeScript files. Write scripts in `scripts/` as `.js` ES modules with JSDoc types.
6. Each test must fail on an assertion before you write the code. A missing function or a syntax error does not count. For this reason, each task first makes a stub that has the right name and the wrong result.
7. Use `rm` only with the full absolute path.
8. Docker runs without sudo. Do not use sudo.
9. The tests use only the local database (`127.0.0.1:54322`). Never run a test against the live Supabase project.

## Decisions in this plan

1. Every error from a game function has SQLSTATE `P0001`, and the error name is the message, for example `puzzle_closed`. The client reads `error.message`.
2. `submit_picks` raises `puzzle_closed` when today has no puzzle. The spec has no separate error for this case.
3. The JSON keys are camelCase:
   - `get_puzzle` gives `{ date, number, questions: [{ question, category, difficulty, prompt, reveal }] }`. `reveal` is `null` until the player submits that question.
   - A reveal is `{ question, picks: [{ code, correct }], multiplier, score, answers, note, source, asOf }`.
   - `get_my_stats` gives `{ finished, currentStreak, bestStreak }`.
4. The score is `multiplier × 100 × correct − 50 × wrong`. The multiplier is 3, 2, 1, or 0 when the gamble is lost. This gives all 14 rows of spec section 4.1.
5. The upload never changes a puzzle day that has plays. The schedule replaces every other puzzle day. The upload never deletes questions.
6. `npm test` runs only the unit tests. `npm run test:db` runs the pgTAP tests and the upload test. It needs the local database.
7. `loadContent` also reads `content/schedule.json`. `validateContent` checks the questions and the schedule. `content:check`, `content:schedule` and `content:upload` all use these 2 functions.

## File structure

| File | Responsibility |
|---|---|
| `supabase/config.jsonc` | Local Supabase settings, made by `supabase init` |
| `supabase/.gitignore` | Keeps Supabase temporary files out of Git |
| `supabase/migrations/20261127120000_tables.sql` | `private` schema, 4 tables, Row Level Security, grants |
| `supabase/migrations/20261127120100_score.sql` | `private.multiplier` and `private.score` |
| `supabase/migrations/20261127120200_play.sql` | `private.reveal`, `public.get_puzzle`, `public.submit_picks` |
| `supabase/migrations/20261127120300_stats.sql` | `public.get_my_stats` |
| `supabase/tests/access_test.sql` | Private tables are closed. Countries are read-only. |
| `supabase/tests/score_test.sql` | The 14 rows of the score table |
| `supabase/tests/get_puzzle_test.sql` | `get_puzzle` and the hidden answers |
| `supabase/tests/submit_picks_test.sql` | `submit_picks`: errors, results, score, one play for each question |
| `supabase/tests/stats_test.sql` | `get_my_stats` streaks over gaps |
| `scripts/content/load.js` | Also reads `content/schedule.json` |
| `scripts/content/validate.js` | Adds `validateSchedule` and `validateContent` |
| `scripts/content/check.js`, `make-schedule.js` | Use `validateContent` |
| `scripts/content/upload.js` | `uploadContent(tx, content)` |
| `scripts/content/upload.db.test.js` | Upload test against the local database |
| `scripts/content/upload-content.js` | Command for `npm run content:upload` |
| `.env.example` | Placeholder for `DATABASE_URL` |
| `vite.config.ts` | Adds a `db` Vitest project |

---

### Task 1: Supabase CLI and local database

**Files:**
- Create: `supabase/config.jsonc`, `supabase/.gitignore` (made by `supabase init`)
- Modify: `package.json`, `package-lock.json`

- [ ] **Step 1: Add the Supabase CLI**

```bash
npm install --save-dev supabase@3.4.0
npx supabase --version
```

Expected: `3.4.0`.

- [ ] **Step 2: Make the Supabase folder**

```bash
npx supabase init
```

Expected: `Finished supabase init.` The CLI also prints a tip about an experimental stack. Ignore it. Do not change `supabase/config.jsonc`.

```bash
git status --short
```

Expected: `M package-lock.json`, `M package.json` and `?? supabase/`. `supabase/config.jsonc` has `"project_id": "wunderlost"`.

- [ ] **Step 3: Start the local database**

```bash
npx supabase db start
```

Expected: the last line is `{"status":"started","message":"Started local database."}`. The first start downloads Docker images and can take a few minutes.

```bash
docker ps --format '{{.Names}}' | grep supabase_db_wunderlost
```

Expected: `supabase_db_wunderlost`.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json supabase/config.jsonc supabase/.gitignore
git commit -m "chore: add the Supabase CLI and local database" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing. `supabase/.temp/` is ignored.

---

### Task 2: Tables and access rules

Spec section 8.4. Players cannot read the `private` schema. Players can read countries but cannot change them.

**Files:**
- Create: `supabase/migrations/20261127120000_tables.sql`
- Test: `supabase/tests/access_test.sql`

- [ ] **Step 1: Write the test**

Create `supabase/tests/access_test.sql`:

```sql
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
```

- [ ] **Step 2: Run the test before the tables exist**

```bash
npx supabase test db supabase/tests/access_test.sql
```

Expected: `Failed 8/8 subtests` and `Result: FAIL`. The tables do not exist yet, so no check gets the error it wants.

- [ ] **Step 3: Write the tables**

Create `supabase/migrations/20261127120000_tables.sql`:

```sql
-- Wunderlost Phase 1: tables and access rules.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 8.4.

-- Private schema: the Data API does not expose it. Only the game functions read it.
create schema private;
revoke all on schema private from public, anon, authenticated;

-- Countries: public and read-only.
create table public.countries (
	code text primary key check (code ~ '^[A-Z]{3}$'),
	name text not null
);
alter table public.countries enable row level security;
create policy "Anyone can read countries" on public.countries
	for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.countries from anon, authenticated;
grant select on public.countries to anon, authenticated;

create table private.questions (
	id text primary key,
	category text not null,
	difficulty smallint not null check (difficulty between 1 and 3),
	prompt text not null,
	answers text[] not null,
	note text not null default '',
	source text not null,
	as_of date,
	status text not null check (status in ('draft', 'approved'))
);
alter table private.questions enable row level security;

create table private.puzzles (
	date date primary key,
	number integer not null unique check (number > 0),
	question_ids text[] not null check (cardinality(question_ids) = 3)
);
alter table private.puzzles enable row level security;

create table private.plays (
	user_id uuid not null references auth.users (id) on delete cascade,
	date date not null references private.puzzles (date),
	question smallint not null check (question between 1 and 3),
	picks text[] not null,
	results boolean[] not null,
	score integer not null,
	created_at timestamptz not null default now(),
	primary key (user_id, date, question)
);
alter table private.plays enable row level security;
```

- [ ] **Step 4: Apply the migration and run the test**

```bash
npx supabase db reset
npx supabase test db supabase/tests/access_test.sql
```

Expected: the reset ends with `Finished supabase db reset`. The test gives `access_test.sql .. ok` and `Result: PASS`.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261127120000_tables.sql supabase/tests/access_test.sql
git commit -m "feat: add the game tables and access rules" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Score rules

Spec section 4.1. The test checks the score and the multiplier for all 14 rows.

**Files:**
- Create: `supabase/migrations/20261127120100_score.sql`
- Test: `supabase/tests/score_test.sql`

- [ ] **Step 1: Write the test**

Create `supabase/tests/score_test.sql`:

```sql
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
```

- [ ] **Step 2: Write a stub**

Create `supabase/migrations/20261127120100_score.sql`:

```sql
-- Stub: wrong on purpose, so that the tests fail first.
create function private.multiplier(n integer, w integer) returns integer
language sql immutable set search_path = ''
as $$ select 0 $$;

create function private.score(n integer, w integer) returns integer
language sql immutable set search_path = ''
as $$ select 0 $$;
```

- [ ] **Step 3: Run the test**

```bash
npx supabase db reset
npx supabase test db supabase/tests/score_test.sql
```

Expected: `Failed 14/14 subtests`. The first failure is:

```
# Failed test 1: "1 pick, 1 right: 100"
#         have: {0,0}
#         want: {100,1}
```

- [ ] **Step 4: Write the score rules**

Replace `supabase/migrations/20261127120100_score.sql` with:

```sql
-- Wunderlost Phase 1: score rules.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 4.1.

-- Spec section 4.1: n picks, w wrong. 0 means the 4th-pick gamble is lost.
create function private.multiplier(n integer, w integer) returns integer
language sql immutable set search_path = ''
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
language sql immutable set search_path = ''
as $$
	select private.multiplier(n, w) * 100 * (n - w) - 50 * w
$$;

revoke execute on function private.multiplier(integer, integer), private.score(integer, integer) from public;
```

- [ ] **Step 5: Run the test**

```bash
npx supabase db reset
npx supabase test db supabase/tests/score_test.sql
```

Expected: `score_test.sql .. ok` and `Result: PASS`.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261127120100_score.sql supabase/tests/score_test.sql
git commit -m "feat: add the score rules" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: get_puzzle and submit_picks

Spec section 8.5. The tests cover each error, the reveal, one play for each question, no future puzzle, and no answers before a submission.

**Files:**
- Create: `supabase/migrations/20261127120200_play.sql`
- Test: `supabase/tests/get_puzzle_test.sql`, `supabase/tests/submit_picks_test.sql`

- [ ] **Step 1: Write the get_puzzle test**

Create `supabase/tests/get_puzzle_test.sql`:

```sql
-- Spec section 8.5: get_puzzle. Answers stay hidden until the player submits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- Fixture: start from empty game tables, then add 3 questions and today's puzzle (#5).
delete from private.plays;
delete from private.puzzles;
delete from private.questions;
insert into public.countries (code, name) values
	('FRA', 'France'), ('DEU', 'Germany'), ('ITA', 'Italy'), ('ESP', 'Spain'), ('GBR', 'United Kingdom')
on conflict do nothing;
insert into private.questions (id, category, difficulty, prompt, answers, note, source, as_of, status) values
	('q1', 'food', 1, 'Pick q1', array['FRA', 'DEU', 'ITA', 'ESP'], 'Note 1', 'https://example.org/1', '2026-11-27', 'approved'),
	('q2', 'animals', 2, 'Pick q2', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/2', null, 'approved'),
	('q3', 'sports', 3, 'Pick q3', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/3', null, 'approved');
insert into private.puzzles (date, number, question_ids)
values ((now() at time zone 'utc')::date, 5, array['q1', 'q2', 'q3']);
insert into auth.users (id) values
	('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok('select public.get_puzzle()', '42501', null, 'anon cannot call get_puzzle');

set local role authenticated;
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';

select throws_ok(
	$$select public.get_puzzle((now() at time zone 'utc')::date + 1)$$, 'P0001', 'future_puzzle',
	'a future date raises future_puzzle'
);
select is(public.get_puzzle((now() at time zone 'utc')::date - 30), null, 'a date with no puzzle gives null');
select is(public.get_puzzle() ->> 'number', '5', 'no date gives the puzzle of today (UTC)');
select is(
	jsonb_path_query_array(public.get_puzzle(), '$.questions[*].category'),
	'["food", "animals", "sports"]'::jsonb,
	'the 3 questions come in order'
);
select is(
	(public.get_puzzle() -> 'questions' -> 0) - 'reveal',
	'{"question": 1, "category": "food", "difficulty": 1, "prompt": "Pick q1"}'::jsonb,
	'each question has its number, category, difficulty and prompt'
);
select ok(not jsonb_path_exists(public.get_puzzle(), '$.**.answers'), 'no answers before a submission');

select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA']);
select ok(
	public.get_puzzle() -> 'questions' -> 0 -> 'reveal' -> 'answers' = '["FRA", "DEU", "ITA", "ESP"]'::jsonb,
	'a submitted question has its reveal'
);
select is(public.get_puzzle() -> 'questions' -> 1 -> 'reveal', 'null'::jsonb, 'other questions stay hidden');

set local request.jwt.claims to '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select ok(
	not jsonb_path_exists(public.get_puzzle(), '$.**.answers'),
	'another player does not see the reveal of the first player'
);

select * from finish();
rollback;
```

- [ ] **Step 2: Write the submit_picks test**

Create `supabase/tests/submit_picks_test.sql`:

```sql
-- Spec section 8.5: submit_picks. Each error, the results, the score and one submission per question.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Fixture: start from empty game tables, then add 3 questions and today's puzzle (#5).
delete from private.plays;
delete from private.puzzles;
delete from private.questions;
insert into public.countries (code, name) values
	('FRA', 'France'), ('DEU', 'Germany'), ('ITA', 'Italy'), ('ESP', 'Spain'), ('GBR', 'United Kingdom')
on conflict do nothing;
insert into private.questions (id, category, difficulty, prompt, answers, note, source, as_of, status) values
	('q1', 'food', 1, 'Pick q1', array['FRA', 'DEU', 'ITA', 'ESP'], 'Note 1', 'https://example.org/1', '2026-11-27', 'approved'),
	('q2', 'animals', 2, 'Pick q2', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/2', null, 'approved'),
	('q3', 'sports', 3, 'Pick q3', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/3', null, 'approved');
insert into private.puzzles (date, number, question_ids)
values ((now() at time zone 'utc')::date, 5, array['q1', 'q2', 'q3']);
insert into auth.users (id) values
	('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA'])$$, '42501', null,
	'anon cannot call submit_picks'
);

set local role authenticated;
set local request.jwt.claims to '{"role": "authenticated"}';
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA'])$$,
	'P0001', 'not_signed_in', 'no player id raises not_signed_in'
);

set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date - 1, 1::smallint, array['FRA'])$$,
	'P0001', 'puzzle_closed', 'yesterday raises puzzle_closed'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date + 1, 1::smallint, array['FRA'])$$,
	'P0001', 'puzzle_closed', 'tomorrow raises puzzle_closed'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 0::smallint, array['FRA'])$$,
	'P0001', 'bad_question', 'question 0 raises bad_question'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 4::smallint, array['FRA'])$$,
	'P0001', 'bad_question', 'question 4 raises bad_question'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array[]::text[])$$,
	'P0001', 'bad_picks', 'no picks raises bad_picks'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, null)$$,
	'P0001', 'bad_picks', 'null picks raises bad_picks'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint,
		array['FRA', 'DEU', 'ITA', 'ESP', 'GBR'])$$,
	'P0001', 'bad_picks', '5 picks raises bad_picks'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA', 'FRA'])$$,
	'P0001', 'bad_picks', 'a country twice raises bad_picks'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA', 'XXX'])$$,
	'P0001', 'bad_picks', 'an unknown code raises bad_picks'
);

select is(
	public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA', 'DEU', 'GBR']),
	jsonb_build_object(
		'question', 1,
		'picks', '[{"code": "FRA", "correct": true}, {"code": "DEU", "correct": true}, {"code": "GBR", "correct": false}]'::jsonb,
		'multiplier', 1,
		'score', 150,
		'answers', '["FRA", "DEU", "ITA", "ESP"]'::jsonb,
		'note', 'Note 1',
		'source', 'https://example.org/1',
		'asOf', '2026-11-27'
	),
	'the reveal has each pick with its result, the score and the full answer'
);
select throws_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['FRA'])$$,
	'P0001', 'already_submitted', 'a second submission raises already_submitted'
);
select is(
	public.submit_picks((now() at time zone 'utc')::date, 2::smallint, array['FRA', 'DEU', 'ITA', 'ESP']) - 'answers' - 'note' - 'source' - 'asOf' - 'picks',
	'{"question": 2, "multiplier": 3, "score": 1200}'::jsonb,
	'4 right picks give x3'
);
select is(
	public.submit_picks((now() at time zone 'utc')::date, 3::smallint, array['FRA', 'DEU', 'ITA', 'GBR']) - 'answers' - 'note' - 'source' - 'asOf' - 'picks',
	'{"question": 3, "multiplier": 0, "score": -50}'::jsonb,
	'4 picks with 1 wrong lose the gamble'
);

set local request.jwt.claims to '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
	$$select public.submit_picks((now() at time zone 'utc')::date, 1::smallint, array['ITA'])$$,
	'another player can submit the same question'
);

reset role;
select is(
	(select count(*)::integer from private.plays
	where user_id = '11111111-1111-1111-1111-111111111111' and question = 1),
	1, 'the first player has one play for question 1'
);
select is(
	(select results from private.plays
	where user_id = '11111111-1111-1111-1111-111111111111' and question = 1),
	array[true, true, false], 'the play keeps the result of each pick'
);
select is(
	(select array_agg(score order by question) from private.plays
	where user_id = '11111111-1111-1111-1111-111111111111'),
	array[150, 1200, -50], 'the plays keep the scores'
);
select is((select count(*)::integer from private.plays), 4, 'there are 4 plays in total');

select * from finish();
rollback;
```

- [ ] **Step 3: Write a stub**

Create `supabase/migrations/20261127120200_play.sql`:

```sql
-- Stub: wrong on purpose, so that the tests fail first.
create function public.get_puzzle(p_date date default null) returns jsonb
language sql stable security definer set search_path = ''
as $$ select null::jsonb $$;

create function public.submit_picks(p_date date, p_question smallint, p_picks text[]) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select null::jsonb $$;

revoke execute on function public.get_puzzle(date), public.submit_picks(date, smallint, text[]) from public, anon;
grant execute on function public.get_puzzle(date), public.submit_picks(date, smallint, text[]) to authenticated;
```

- [ ] **Step 4: Run the tests**

```bash
npx supabase db reset
npx supabase test db supabase/tests/get_puzzle_test.sql supabase/tests/submit_picks_test.sql
```

Expected: `Failed 8/10 subtests` for `get_puzzle_test.sql` and `Failed 18/20 subtests` for `submit_picks_test.sql`. Many failures say `caught: no exception`.

- [ ] **Step 5: Write the functions**

Replace `supabase/migrations/20261127120200_play.sql` with:

```sql
-- Wunderlost Phase 1: get_puzzle and submit_picks.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 8.5.

-- What the player sees after a question: picks with results, score and the full answer.
create function private.reveal(p_play private.plays) returns jsonb
language sql stable set search_path = ''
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
language plpgsql stable security definer set search_path = ''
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
language plpgsql volatile security definer set search_path = ''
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
	if p_picks is null
		or cardinality(p_picks) not between 1 and 4
		or (select count(distinct c) from unnest(p_picks) as c) <> cardinality(p_picks)
		or exists (
			select 1 from unnest(p_picks) as c
			where not exists (select 1 from public.countries k where k.code = c)
		)
	then
		raise exception 'bad_picks';
	end if;

	select q.answers into v_answers from private.questions q where q.id = v_puzzle.question_ids[p_question];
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
```

- [ ] **Step 6: Run the tests**

```bash
npx supabase db reset
npx supabase test db supabase/tests/get_puzzle_test.sql supabase/tests/submit_picks_test.sql
```

Expected: both files `ok`, and `Result: PASS`.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20261127120200_play.sql supabase/tests/get_puzzle_test.sql supabase/tests/submit_picks_test.sql
git commit -m "feat: add get_puzzle and submit_picks" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Player stats

Spec section 8.5. A puzzle is finished when all 3 questions have a play. The current streak continues up to today or yesterday.

**Files:**
- Create: `supabase/migrations/20261127120300_stats.sql`
- Test: `supabase/tests/stats_test.sql`

- [ ] **Step 1: Write the test**

Create `supabase/tests/stats_test.sql`:

```sql
-- Spec section 8.5: get_my_stats. Finished puzzles, current streak and best streak over gaps.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

-- Fixture: start from empty game tables, then add 3 questions and today's puzzle (#5).
delete from private.plays;
delete from private.puzzles;
delete from private.questions;
insert into public.countries (code, name) values
	('FRA', 'France'), ('DEU', 'Germany'), ('ITA', 'Italy'), ('ESP', 'Spain'), ('GBR', 'United Kingdom')
on conflict do nothing;
insert into private.questions (id, category, difficulty, prompt, answers, note, source, as_of, status) values
	('q1', 'food', 1, 'Pick q1', array['FRA', 'DEU', 'ITA', 'ESP'], 'Note 1', 'https://example.org/1', '2026-11-27', 'approved'),
	('q2', 'animals', 2, 'Pick q2', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/2', null, 'approved'),
	('q3', 'sports', 3, 'Pick q3', array['FRA', 'DEU', 'ITA', 'ESP'], '', 'https://example.org/3', null, 'approved');
insert into private.puzzles (date, number, question_ids)
values ((now() at time zone 'utc')::date, 5, array['q1', 'q2', 'q3']);
insert into auth.users (id) values
	('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');

-- Puzzles for the 7 days before today. Today has puzzle #5 from the fixture.
insert into private.puzzles (date, number, question_ids)
select (now() at time zone 'utc')::date - d, 100 - d, array['q1', 'q2', 'q3'] from generate_series(1, 7) as d;

-- Player 1 finishes days -7, -6 and -5 (best streak 3), skips -4 and -3, finishes -2 and -1
-- (current streak 2), and plays only 2 questions today (not finished).
insert into private.plays (user_id, date, question, picks, results, score)
select '11111111-1111-1111-1111-111111111111', (now() at time zone 'utc')::date - d, q, array['FRA'], array[true], 100
from unnest(array[7, 6, 5, 2, 1]) as d, generate_series(1, 3) as q;
insert into private.plays (user_id, date, question, picks, results, score)
select '11111111-1111-1111-1111-111111111111', (now() at time zone 'utc')::date, q, array['FRA'], array[true], 100
from generate_series(1, 2) as q;

-- Player 2 last finished a puzzle 3 days ago.
insert into private.plays (user_id, date, question, picks, results, score)
select '22222222-2222-2222-2222-222222222222', (now() at time zone 'utc')::date - 3, q, array['FRA'], array[true], 100
from generate_series(1, 3) as q;

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok('select public.get_my_stats()', '42501', null, 'anon cannot call get_my_stats');

set local role authenticated;
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select is(
	public.get_my_stats(), '{"finished": 5, "currentStreak": 2, "bestStreak": 3}'::jsonb,
	'a streak continues up to yesterday, and a gap ends a streak'
);

set local request.jwt.claims to '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select is(
	public.get_my_stats(), '{"finished": 1, "currentStreak": 0, "bestStreak": 1}'::jsonb,
	'a streak that ended 3 days ago is not current'
);

set local request.jwt.claims to '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select is(
	public.get_my_stats(), '{"finished": 0, "currentStreak": 0, "bestStreak": 0}'::jsonb,
	'a new player has no stats'
);

reset role;
insert into private.plays (user_id, date, question, picks, results, score)
values ('11111111-1111-1111-1111-111111111111', (now() at time zone 'utc')::date, 3, array['FRA'], array[true], 100);
set local role authenticated;
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select is(
	public.get_my_stats(), '{"finished": 6, "currentStreak": 3, "bestStreak": 3}'::jsonb,
	'finishing today adds today to the current streak'
);

select * from finish();
rollback;
```

- [ ] **Step 2: Write a stub**

Create `supabase/migrations/20261127120300_stats.sql`:

```sql
-- Stub: wrong on purpose, so that the tests fail first.
create function public.get_my_stats() returns jsonb
language sql stable security definer set search_path = ''
as $$ select '{}'::jsonb $$;

revoke execute on function public.get_my_stats() from public, anon;
grant execute on function public.get_my_stats() to authenticated;
```

- [ ] **Step 3: Run the test**

```bash
npx supabase db reset
npx supabase test db supabase/tests/stats_test.sql
```

Expected: `Failed 4/5 subtests`. The passing check is "anon cannot call get_my_stats".

- [ ] **Step 4: Write the stats**

Replace `supabase/migrations/20261127120300_stats.sql` with:

```sql
-- Wunderlost Phase 1: player stats.
-- Spec: docs/specs/2026-11-27-wunderlost-phase-1-design.md, section 8.5.

create function public.get_my_stats() returns jsonb
language sql stable security definer set search_path = ''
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
```

- [ ] **Step 5: Run all database tests**

```bash
npx supabase db reset
npx supabase test db
```

Expected: all 5 files `ok`, `Files=5, Tests=57` and `Result: PASS`.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261127120300_stats.sql supabase/tests/stats_test.sql
git commit -m "feat: add player stats" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Schedule check and shared content loading

Roadmap notes for Plan 2, items 1, 5 and 6. `loadContent` also reads the schedule and names the file when its JSON is bad. `validateSchedule` checks the schedule against the questions. `validateContent` runs all content rules, and the 3 content commands use it.

**Files:**
- Modify: `scripts/content/load.js`, `scripts/content/validate.js`, `scripts/content/check.js`, `scripts/content/make-schedule.js`
- Test: `scripts/content/load.test.js`, `scripts/content/validate.test.js`

- [ ] **Step 1: Write the tests**

Replace `scripts/content/load.test.js` with this content. The last 2 tests are new.

```js
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from './load.js';

/** @type {string} */
let dir;

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'wunderlost-content-'));
	writeFileSync(join(dir, 'countries.json'), '[{"code":"FRA","name":"France","aliases":[]}]');
	mkdirSync(join(dir, 'questions'));
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('loadContent', () => {
	it('names the file that has bad JSON', () => {
		writeFileSync(join(dir, 'questions', 'food.json'), '[{"id":');
		expect(() => loadContent(dir)).toThrow(/food\.json: /);
	});

	it('rejects a file that is not a list of questions', () => {
		writeFileSync(join(dir, 'questions', 'food.json'), '{"id":"f1"}');
		expect(() => loadContent(dir)).toThrow(/food\.json: must be a list of questions/);
	});

	it('reads the schedule, or gives an empty schedule when the file is missing', () => {
		expect(loadContent(dir).schedule).toEqual([]);
		writeFileSync(join(dir, 'schedule.json'), '[{"date":"2026-12-01","number":1,"questions":["a","b","c"]}]');
		expect(loadContent(dir).schedule).toEqual([{ date: '2026-12-01', number: 1, questions: ['a', 'b', 'c'] }]);
	});

	it('names the schedule file when it has bad JSON or is not a list', () => {
		writeFileSync(join(dir, 'schedule.json'), '[{');
		expect(() => loadContent(dir)).toThrow(/schedule\.json: /);
		writeFileSync(join(dir, 'schedule.json'), '{}');
		expect(() => loadContent(dir)).toThrow(/schedule\.json: must be a list of days/);
	});
});
```

Replace `scripts/content/validate.test.js` with this content. The import line changes, and the `validateSchedule` and `validateContent` blocks at the end are new.

```js
import { describe, it, expect } from 'vitest';
import { validateContent, validateQuestions, validateSchedule } from './validate.js';

const codes = new Set(['FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'GBR']);

/** @param {Partial<import('./validate.js').Question>} [changes] */
function question(changes = {}) {
	return {
		id: 'food-test',
		category: 'food',
		difficulty: 1,
		prompt: 'Pick countries that test the check',
		answers: ['FRA', 'DEU', 'ITA', 'ESP'],
		note: '',
		source: 'https://example.org/source',
		asOf: '2026-11-27',
		status: 'draft',
		...changes
	};
}

describe('validateQuestions', () => {
	it('accepts a valid question', () => {
		expect(validateQuestions([question()], codes)).toEqual([]);
	});

	it('rejects fewer than 4 or more than 20 answers', () => {
		const many = Array.from({ length: 21 }, (_, i) => `C${i}`);
		expect(validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA'] })], codes)).toEqual([
			'food-test: needs 4 to 20 answers, has 3'
		]);
		expect(validateQuestions([question({ answers: many })], new Set(many))).toEqual([
			'food-test: needs 4 to 20 answers, has 21'
		]);
	});

	it('rejects an answer that is not a country code', () => {
		expect(validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA', 'XXX'] })], codes)).toEqual([
			'food-test: answer XXX is not a country code'
		]);
	});

	it('rejects an answer that appears twice', () => {
		expect(
			validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA', 'ESP', 'FRA'] })], codes)
		).toEqual(['food-test: answer FRA appears twice']);
	});

	it('rejects a source that is missing or not an http or https link', () => {
		expect(validateQuestions([question({ source: '' })], codes)).toEqual([
			'food-test: source must be an http or https link'
		]);
		expect(validateQuestions([question({ source: 'example.org' })], codes)).toEqual([
			'food-test: source must be an http or https link'
		]);
	});

	it('rejects a missing id, and an id or a prompt that is not unique', () => {
		expect(validateQuestions([question({ id: '' })], codes)).toEqual(['(no id): id is missing']);
		const first = question({ id: 'food-a', prompt: 'Same prompt' });
		expect(validateQuestions([first, question({ id: 'food-a', prompt: 'Other' })], codes)).toEqual([
			'food-a: id is not unique'
		]);
		expect(validateQuestions([first, question({ id: 'food-b', prompt: 'same PROMPT ' })], codes)).toEqual([
			'food-b: prompt is not unique'
		]);
	});

	it('rejects a category or a difficulty that is not valid', () => {
		expect(validateQuestions([question({ category: 'music' })], codes)).toEqual([
			'food-test: category music is not valid'
		]);
		expect(validateQuestions([question({ difficulty: 4 })], codes)).toEqual([
			'food-test: difficulty must be 1, 2 or 3'
		]);
		expect(validateQuestions([question({ difficulty: '1' })], codes)).toEqual([
			'food-test: difficulty must be 1, 2 or 3'
		]);
	});

	it('rejects a status that is not draft or approved', () => {
		expect(validateQuestions([question({ status: 'aproved' })], codes)).toEqual([
			'food-test: status must be draft or approved'
		]);
	});

	it('rejects a missing prompt', () => {
		expect(validateQuestions([question({ prompt: ' ' })], codes)).toEqual([
			'food-test: prompt is missing'
		]);
	});

	it('rejects answers that are not a list', () => {
		expect(validateQuestions([question({ answers: 'FRA' })], codes)).toEqual([
			'food-test: answers must be a list'
		]);
	});
});

describe('validateSchedule', () => {
	const questions = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((id) =>
		question({ id, prompt: id, status: 'approved' })
	);
	/** @param {Partial<import('./schedule.js').Day>} [changes] */
	const day = (changes = {}) => ({ date: '2026-12-01', number: 1, questions: ['q1', 'q2', 'q3'], ...changes });
	const day2 = day({ date: '2026-12-02', number: 2, questions: ['q4', 'q5', 'q6'] });

	it('accepts a valid schedule', () => {
		expect(validateSchedule([day(), day2], questions)).toEqual([]);
	});

	it('rejects a day that does not have exactly 3 questions', () => {
		expect(validateSchedule([day({ questions: ['q1', 'q2'] })], questions)).toEqual([
			'2026-12-01: needs 3 questions, has 2'
		]);
	});

	it('rejects a question that does not exist or is not approved', () => {
		const withDraft = [...questions, question({ id: 'q7', prompt: 'q7', status: 'draft' })];
		expect(validateSchedule([day({ questions: ['q1', 'q2', 'q9'] })], questions)).toEqual([
			'2026-12-01: question q9 does not exist'
		]);
		expect(validateSchedule([day({ questions: ['q1', 'q2', 'q7'] })], withDraft)).toEqual([
			'2026-12-01: question q7 is not approved'
		]);
	});

	it('rejects a question that is used twice', () => {
		expect(validateSchedule([day(), { ...day2, questions: ['q4', 'q5', 'q1'] }], questions)).toEqual([
			'2026-12-02: question q1 is used twice'
		]);
	});

	it('rejects a date or a number that is not valid or is used twice', () => {
		expect(validateSchedule([day({ date: '1 Dec' })], questions)).toEqual(['1 Dec: date must be YYYY-MM-DD']);
		expect(validateSchedule([day({ number: 0 })], questions)).toEqual([
			'2026-12-01: number must be a whole number above 0'
		]);
		expect(validateSchedule([day(), { ...day2, date: '2026-12-01' }], questions)).toEqual([
			'2026-12-01: date is used twice'
		]);
		expect(validateSchedule([day(), { ...day2, number: 1 }], questions)).toEqual([
			'2026-12-02: number 1 is used twice'
		]);
	});
});

describe('validateContent', () => {
	it('checks the questions and the schedule', () => {
		const content = {
			countries: [{ code: 'FRA', name: 'France', aliases: [] }],
			questions: [question({ answers: ['FRA'] })],
			schedule: [{ date: '2026-12-01', number: 1, questions: ['food-test', 'x', 'y'] }]
		};
		expect(validateContent(content)).toEqual([
			'food-test: needs 4 to 20 answers, has 1',
			'2026-12-01: question food-test is not approved',
			'2026-12-01: question x does not exist',
			'2026-12-01: question y does not exist'
		]);
	});
});
```

- [ ] **Step 2: Write stubs**

Add this to the end of `scripts/content/validate.js`:

```js
/**
 * @param {import('./schedule.js').Day[]} schedule
 * @param {Question[]} questions
 * @returns {string[]}
 */
export function validateSchedule(schedule, questions) {
	return [];
}

/**
 * @param {{ countries: { code: string }[], questions: Question[], schedule: import('./schedule.js').Day[] }} content
 * @returns {string[]}
 */
export function validateContent(content) {
	return [];
}
```

- [ ] **Step 3: Run the tests**

```bash
npx vitest run scripts/content/load.test.js scripts/content/validate.test.js
```

Expected: `Tests  7 failed | 13 passed (20)`. Each failure is an `AssertionError`, for example `expected undefined to deeply equal []` for the schedule in `loadContent`.

- [ ] **Step 4: Write the code**

Replace `scripts/content/load.js` with:

```js
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Reads and parses a JSON file. An error names the file.
 * @param {string} path
 */
function readJson(path) {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch (error) {
		throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
	}
}

/**
 * Reads content/countries.json, every file in content/questions/ and content/schedule.json.
 * @param {string} dir The content folder.
 */
export function loadContent(dir) {
	/** @type {{ code: string, name: string, aliases: string[] }[]} */
	const countries = readJson(join(dir, 'countries.json'));
	const questionDir = join(dir, 'questions');
	const files = existsSync(questionDir)
		? readdirSync(questionDir).filter((f) => f.endsWith('.json')).sort()
		: [];
	/** @type {import('./validate.js').Question[]} */
	const questions = files.flatMap((f) => {
		const path = join(questionDir, f);
		const list = readJson(path);
		if (!Array.isArray(list)) throw new Error(`${path}: must be a list of questions`);
		return list;
	});
	const schedulePath = join(dir, 'schedule.json');
	/** @type {import('./schedule.js').Day[]} */
	const schedule = existsSync(schedulePath) ? readJson(schedulePath) : [];
	if (!Array.isArray(schedule)) throw new Error(`${schedulePath}: must be a list of days`);
	return { countries, questions, schedule };
}
```

Replace `scripts/content/validate.js` with:

```js
/**
 * @typedef {{ id: string, category: string, difficulty: number, prompt: string, answers: string[],
 *   note: string, source: string, asOf: string, status: string }} Question
 */

export const CATEGORIES = ['food', 'animals', 'sports', 'nature', 'culture', 'landmarks'];

/**
 * Applies the rejection rules of spec section 7.
 * @param {Question[]} questions
 * @param {Set<string>} countryCodes
 * @returns {string[]} One message for each problem. Empty when all questions pass.
 */
export function validateQuestions(questions, countryCodes) {
	/** @type {string[]} */
	const errors = [];
	const ids = new Set();
	const prompts = new Set();
	for (const q of questions) {
		const name = q.id || '(no id)';
		const fail = (/** @type {string} */ message) => errors.push(`${name}: ${message}`);
		if (!q.id) fail('id is missing');
		else if (ids.has(q.id)) fail('id is not unique');
		ids.add(q.id);
		const prompt = String(q.prompt ?? '').trim().toLowerCase();
		if (!prompt) fail('prompt is missing');
		else if (prompts.has(prompt)) fail('prompt is not unique');
		prompts.add(prompt);
		if (!CATEGORIES.includes(q.category)) fail(`category ${q.category} is not valid`);
		if (![1, 2, 3].includes(q.difficulty)) fail('difficulty must be 1, 2 or 3');
		if (!['draft', 'approved'].includes(q.status)) fail('status must be draft or approved');
		if (!/^https?:\/\/\S+$/.test(q.source ?? '')) fail('source must be an http or https link');
		if (!Array.isArray(q.answers)) {
			fail('answers must be a list');
			continue;
		}
		const answers = q.answers;
		if (answers.length < 4 || answers.length > 20) fail(`needs 4 to 20 answers, has ${answers.length}`);
		const seen = new Set();
		for (const code of answers) {
			if (!countryCodes.has(code)) fail(`answer ${code} is not a country code`);
			if (seen.has(code)) fail(`answer ${code} appears twice`);
			seen.add(code);
		}
	}
	return errors;
}

/**
 * Checks content/schedule.json against the questions.
 * @param {import('./schedule.js').Day[]} schedule
 * @param {Question[]} questions
 * @returns {string[]} One message for each problem. Empty when the schedule passes.
 */
export function validateSchedule(schedule, questions) {
	/** @type {string[]} */
	const errors = [];
	const byId = new Map(questions.map((q) => [q.id, q]));
	const dates = new Set();
	const numbers = new Set();
	const used = new Set();
	for (const day of schedule) {
		const fail = (/** @type {string} */ message) => errors.push(`${day.date}: ${message}`);
		if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date)) fail('date must be YYYY-MM-DD');
		else if (dates.has(day.date)) fail('date is used twice');
		dates.add(day.date);
		if (!Number.isInteger(day.number) || day.number < 1) fail('number must be a whole number above 0');
		else if (numbers.has(day.number)) fail(`number ${day.number} is used twice`);
		numbers.add(day.number);
		const ids = Array.isArray(day.questions) ? day.questions : [];
		if (ids.length !== 3) fail(`needs 3 questions, has ${ids.length}`);
		for (const id of ids) {
			const q = byId.get(id);
			if (!q) fail(`question ${id} does not exist`);
			else if (q.status !== 'approved') fail(`question ${id} is not approved`);
			if (used.has(id)) fail(`question ${id} is used twice`);
			used.add(id);
		}
	}
	return errors;
}

/**
 * All content rules: the questions and the schedule.
 * @param {{ countries: { code: string }[], questions: Question[], schedule: import('./schedule.js').Day[] }} content
 * @returns {string[]}
 */
export function validateContent({ countries, questions, schedule }) {
	return [
		...validateQuestions(questions, new Set(countries.map((c) => c.code))),
		...validateSchedule(schedule, questions)
	];
}
```

Replace `scripts/content/check.js` with:

```js
import { loadContent } from './load.js';
import { validateContent } from './validate.js';

const content = loadContent('content');
const errors = validateContent(content);
for (const error of errors) console.error(error);
const approved = content.questions.filter((q) => q.status === 'approved').length;
console.log(
	`${content.questions.length} questions, ${approved} approved, ${content.schedule.length} days, ${errors.length} errors`
);
process.exitCode = errors.length ? 1 : 0;
```

Replace `scripts/content/make-schedule.js` with:

```js
import { writeFileSync } from 'node:fs';
import { loadContent } from './load.js';
import { planSchedule } from './schedule.js';
import { validateContent } from './validate.js';

const content = loadContent('content');
const errors = validateContent(content);
if (errors.length) {
	for (const error of errors) console.error(error);
	console.error('Fix these errors first. Run npm run content:check.');
	process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const plan = planSchedule({ schedule: content.schedule, questions: content.questions, today });
writeFileSync('content/schedule.json', `${JSON.stringify(plan.schedule, null, '\t')}\n`);

const range = plan.added.length
	? ` (${plan.added[0].date} to ${plan.added[plan.added.length - 1].date})`
	: '';
console.log(`Added ${plan.added.length} days${range}. ${plan.unused} approved questions are not used.`);
if (plan.futureDays < 7) {
	console.warn(`Warning: only ${plan.futureDays} future days have a puzzle. Approve more questions.`);
}
```

- [ ] **Step 5: Run the tests and the commands**

```bash
npm test
```

Expected: `Test Files  5 passed (5)` and `Tests  41 passed (41)`.

```bash
npm run content:check
npm run content:schedule
```

Expected: `0 questions, 0 approved, 0 days, 0 errors`, then `Added 0 days. 0 approved questions are not used.` and the warning about 0 future days. `content/schedule.json` is still `[]`.

- [ ] **Step 6: Commit**

```bash
git add scripts/content
git commit -m "feat: check the schedule and share content loading" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Content upload

Spec section 7, step 5, and roadmap notes for Plan 2, items 2 to 4. The upload writes countries and questions, keeps puzzle days that have plays, and replaces the other puzzle days. It runs in one transaction.

**Files:**
- Create: `scripts/content/upload.js`, `scripts/content/upload-content.js`, `.env.example`
- Test: `scripts/content/upload.db.test.js`
- Modify: `vite.config.ts`, `package.json`, `package-lock.json`

- [ ] **Step 1: Add the Postgres client**

```bash
npm install --save-dev postgres@4.1.1
```

- [ ] **Step 2: Add the db test project and scripts**

Replace `vite.config.ts` with this content. The `server` project now leaves out `*.db.test.js` files, and a new `db` project runs them.

```ts
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.test.js'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'scripts/**/*.db.test.js']
				}
			},
			{
				// Needs the local Supabase database: npx supabase db start
				extends: './vite.config.ts',
				test: {
					name: 'db',
					environment: 'node',
					include: ['scripts/**/*.db.test.js']
				}
			}
		]
	}
});
```

In `package.json`, change `"test:unit"` and add `"test:db"` after `"test"`:

```json
"test:unit": "vitest --project server",
"test": "npm run test:unit -- --run",
"test:db": "supabase test db && vitest run --project db",
```

- [ ] **Step 3: Write the test**

Create `scripts/content/upload.db.test.js`:

```js
import { describe, it, expect, afterAll } from 'vitest';
import postgres from 'postgres';
import { uploadContent } from './upload.js';

// The local Supabase database only (npx supabase db start). Never the live project.
const sql = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', {
	max: 1,
	onnotice: () => {}
});
afterAll(() => sql.end());

class Rollback extends Error {}

/**
 * Runs the test body in a transaction that starts with empty game tables and always rolls back.
 * @param {(tx: import('postgres').TransactionSql) => Promise<void>} body
 */
async function inRollback(body) {
	try {
		await sql.begin(async (tx) => {
			await tx`delete from private.plays`;
			await tx`delete from private.puzzles`;
			await tx`delete from private.questions`;
			await body(tx);
			throw new Rollback();
		});
	} catch (error) {
		if (!(error instanceof Rollback)) throw error;
	}
}

const countries = [
	{ code: 'FRA', name: 'France', aliases: [] },
	{ code: 'DEU', name: 'Germany', aliases: [] }
];
const questions = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((id) => ({
	id,
	category: 'food',
	difficulty: 1,
	prompt: `Prompt ${id}`,
	answers: ['FRA', 'DEU', 'ITA', 'ESP'],
	note: '',
	source: 'https://example.org',
	asOf: '',
	status: 'approved'
}));
const schedule = [
	{ date: '2026-12-01', number: 1, questions: ['q1', 'q2', 'q3'] },
	{ date: '2026-12-02', number: 2, questions: ['q4', 'q5', 'q6'] }
];

describe('uploadContent', () => {
	it('writes the countries, the questions and the puzzle days', () =>
		inRollback(async (tx) => {
			expect(await uploadContent(tx, { countries, questions, schedule })).toEqual({
				countries: 2,
				questions: 6,
				puzzles: 2
			});
			expect([...(await tx`select code, name from public.countries where code in ('FRA', 'DEU') order by code`)]).toEqual([
				{ code: 'DEU', name: 'Germany' },
				{ code: 'FRA', name: 'France' }
			]);
			expect([...(await tx`select answers, note, as_of from private.questions where id = 'q1'`)]).toEqual([
				{ answers: ['FRA', 'DEU', 'ITA', 'ESP'], note: '', as_of: null }
			]);
			expect([...(await tx`select date::text, number, question_ids from private.puzzles order by date`)]).toEqual([
				{ date: '2026-12-01', number: 1, question_ids: ['q1', 'q2', 'q3'] },
				{ date: '2026-12-02', number: 2, question_ids: ['q4', 'q5', 'q6'] }
			]);
		}));

	it('replaces the puzzle days that have no plays', () =>
		inRollback(async (tx) => {
			await uploadContent(tx, { countries, questions, schedule });
			const later = [{ date: '2026-12-05', number: 5, questions: ['q4', 'q5', 'q6'] }];
			await uploadContent(tx, { countries, questions, schedule: later });
			expect([...(await tx`select date::text from private.puzzles`)]).toEqual([{ date: '2026-12-05' }]);
		}));

	it('keeps a puzzle day that has plays, and refuses to change it', () =>
		inRollback(async (tx) => {
			await tx`insert into private.puzzles (date, number, question_ids) values ('2026-12-01', 1, ${['q1', 'q2', 'q3']})`;
			const [user] = await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
			await tx`
				insert into private.plays (user_id, date, question, picks, results, score)
				values (${user.id}, '2026-12-01', 1, ${['FRA']}, ${[true]}, 100)`;

			await uploadContent(tx, { countries, questions, schedule });
			expect([...(await tx`select count(*)::int as n from private.puzzles`)]).toEqual([{ n: 2 }]);

			const changed = [{ ...schedule[0], questions: ['q1', 'q3', 'q2'] }, schedule[1]];
			await expect(uploadContent(tx, { countries, questions, schedule: changed })).rejects.toThrow(
				'2026-12-01 has plays, so the schedule must keep it the same'
			);
			await expect(uploadContent(tx, { countries, questions, schedule: [schedule[1]] })).rejects.toThrow(
				'2026-12-01 has plays, so the schedule must keep it the same'
			);
		}));
});
```

- [ ] **Step 4: Write a stub**

Create `scripts/content/upload.js`:

```js
/**
 * @param {import('postgres').TransactionSql} tx
 * @param {{ countries: { code: string, name: string }[], questions: import('./validate.js').Question[],
 *   schedule: import('./schedule.js').Day[] }} content
 * @returns {Promise<{ countries: number, questions: number, puzzles: number }>}
 */
export async function uploadContent(tx, content) {
	return { countries: 0, questions: 0, puzzles: 0 };
}
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run --project db
```

Expected: `Tests  3 failed (3)`. The failures are:

```
AssertionError: expected { countries: +0, questions: +0, …(1) } to deeply equal { countries: 2, questions: 6, …(1) }
AssertionError: expected [] to deeply equal [ { date: '2026-12-05' } ]
AssertionError: expected [ { n: 1 } ] to deeply equal [ { n: 2 } ]
```

- [ ] **Step 6: Write the upload**

Replace `scripts/content/upload.js` with:

```js
/**
 * Writes the content to the database. Call it inside a transaction.
 * A puzzle day that has plays must stay the same. The schedule replaces all other puzzle days.
 * @param {import('postgres').TransactionSql} tx
 * @param {{ countries: { code: string, name: string }[], questions: import('./validate.js').Question[],
 *   schedule: import('./schedule.js').Day[] }} content
 * @returns {Promise<{ countries: number, questions: number, puzzles: number }>}
 */
export async function uploadContent(tx, { countries, questions, schedule }) {
	if (countries.length) {
		await tx`
			insert into public.countries ${tx(countries.map(({ code, name }) => ({ code, name })))}
			on conflict (code) do update set name = excluded.name`;
	}
	if (questions.length) {
		const rows = questions.map((q) => ({
			id: q.id,
			category: q.category,
			difficulty: q.difficulty,
			prompt: q.prompt,
			answers: q.answers,
			note: q.note ?? '',
			source: q.source,
			as_of: q.asOf || null,
			status: q.status
		}));
		await tx`
			insert into private.questions ${tx(rows)}
			on conflict (id) do update set
				category = excluded.category, difficulty = excluded.difficulty, prompt = excluded.prompt,
				answers = excluded.answers, note = excluded.note, source = excluded.source,
				as_of = excluded.as_of, status = excluded.status`;
	}

	const played = await tx`
		select date::text as date, number, question_ids from private.puzzles z
		where exists (select 1 from private.plays p where p.date = z.date)`;
	const byDate = new Map(schedule.map((day) => [day.date, day]));
	for (const old of played) {
		const day = byDate.get(old.date);
		if (!day || day.number !== old.number || day.questions.join() !== old.question_ids.join()) {
			throw new Error(`${old.date} has plays, so the schedule must keep it the same`);
		}
	}

	await tx`delete from private.puzzles z where not exists (select 1 from private.plays p where p.date = z.date)`;
	const playedDates = new Set(played.map((old) => old.date));
	const days = schedule
		.filter((day) => !playedDates.has(day.date))
		.map((day) => ({ date: day.date, number: day.number, question_ids: day.questions }));
	if (days.length) await tx`insert into private.puzzles ${tx(days)}`;
	return { countries: countries.length, questions: questions.length, puzzles: schedule.length };
}
```

- [ ] **Step 7: Run the test**

```bash
npx vitest run --project db
```

Expected: `Tests  3 passed (3)`.

- [ ] **Step 8: Write the command**

Create `scripts/content/upload-content.js`:

```js
import postgres from 'postgres';
import { loadContent } from './load.js';
import { uploadContent } from './upload.js';
import { validateContent } from './validate.js';

const content = loadContent('content');
const errors = validateContent(content);
if (errors.length) {
	for (const error of errors) console.error(error);
	console.error('Fix these errors first. Run npm run content:check.');
	process.exit(1);
}
if (!process.env.DATABASE_URL) {
	console.error('DATABASE_URL is not set. Put the session pooler connection string in .env.');
	process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
try {
	const counts = await sql.begin((tx) => uploadContent(tx, content));
	console.log(
		`Uploaded ${counts.countries} countries, ${counts.questions} questions and ${counts.puzzles} puzzle days.`
	);
} finally {
	await sql.end();
}
```

Create `.env.example`:

```
# Copy this file to .env and put in the real value. Git never commits .env.
# Supabase dashboard > Connect > Session pooler. Keep ?sslmode=require at the end.
DATABASE_URL=postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require
```

Add this line to `"scripts"` in `package.json`, after `"content:schedule"`:

```json
"content:upload": "node --env-file-if-exists=.env scripts/content/upload-content.js"
```

- [ ] **Step 9: Try the command**

Make sure that no `.env` file exists (`ls .env` must fail). Then:

```bash
npm run content:upload; echo "exit $?"
```

Expected: `DATABASE_URL is not set. Put the session pooler connection string in .env.` and `exit 1`.

Then upload to the local database:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run content:upload
```

Expected: `Uploaded 197 countries, 0 questions and 0 puzzle days.`

- [ ] **Step 10: Commit**

```bash
git add vite.config.ts package.json package-lock.json .env.example scripts/content/upload.js scripts/content/upload.db.test.js scripts/content/upload-content.js
git commit -m "feat: add the content upload" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: README and final checks

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update the README**

Replace `README.md` with:

````markdown
# Wunderlost

Wunderlost is a free daily geography game. Each day has 3 questions. For each question, pick the countries that match.

Play at <https://wunderlost-game.github.io/>.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the local development server. |
| `npm test` | Runs the unit tests. |
| `npm run check` | Checks the types. |
| `npm run build` | Builds the static site into `build/`. |
| `npm run content:check` | Checks the questions in `content/questions/` and the schedule. |
| `npm run content:schedule` | Adds puzzle days to `content/schedule.json`. |
| `npx supabase db start` | Starts the local database in Docker. The first start downloads the images. |
| `npx supabase db reset` | Makes the local database empty and applies the migrations again. |
| `npm run test:db` | Runs the database tests. Needs the local database. |
| `npm run content:upload` | Writes the content to the database in `DATABASE_URL`. See `.env.example`. |

## Documents

- Design: `docs/specs/`
- Build plans: `docs/plans/`
````

- [ ] **Step 2: Run all checks**

```bash
npm test
```

Expected: `Test Files  5 passed (5)` and `Tests  41 passed (41)`.

```bash
npm run test:db
```

Expected: the pgTAP part gives `Files=5, Tests=57` and `Result: PASS`. The Vitest part gives `Tests  3 passed (3)`.

```bash
npm run check
```

Expected: `0 ERRORS 0 WARNINGS`.

```bash
npm run build
```

Expected: `Wrote site to "build"`.

```bash
npm run content:check
```

Expected: `0 questions, 0 approved, 0 days, 0 errors`.

```bash
npx supabase db advisors
```

Expected: `No issues found`.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add the database commands to the README" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.

## Changes after review

The code reviews during execution changed some files after the task text above. The files in the repo are the reference.

| Commit | Change |
|---|---|
| `0c6e899` | The closing-time tests have puzzles for yesterday and tomorrow, so that only the date rule closes them. All functions use `search_path = pg_catalog, pg_temp`. Countries: `revoke all`, then `grant select`. `submit_picks` raises `bad_question` when the question does not exist or is not approved, and `bad_picks` for picks in more than 1 dimension. New index `plays_date_idx`. New tests: exact country privileges, temporary types, null question, 2-D picks, draft and missing questions, the streak boundary at 2 days. pgTAP total: 65. |
| `4f5e54c` | `uploadContent` checks before any write. It refuses to change the answers of a question in a day that has plays, and its errors list every blocked day or question. `.env.example` says to URL-encode the password. The db test total is 4. |
| `68ab65d` | The temporary-type test for `get_my_stats` could not fail. A catalog check replaces it: each function in `public` and `private` must use `search_path = pg_catalog, pg_temp`. The pgTAP total stays 65. |
