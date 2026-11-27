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
revoke all on public.countries from anon, authenticated;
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
-- The upload and later leaderboards look up plays by date.
create index plays_date_idx on private.plays (date);
