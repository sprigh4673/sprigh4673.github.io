# Debug mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the owner play a puzzle again for tests: a "New player" button on the live site, and any scheduled day on the local stack.

**Architecture:** `?debug` turns on debug mode for the browser tab. Then the layout shows a debug bar with a "New player" button, which signs out the anonymous player in this browser only and reloads the page. A local-only script copies the questions of a scheduled day into today's puzzle in the local database. No server code changes, so the live site gets no new ability that a player does not already have.

**Tech Stack:** SvelteKit 3 with Svelte 5 runes, supabase-js 2.119.0, Node scripts with JSDoc, Vitest projects `server` and `db`.

- Date: 2026-11-28
- The owner approved this design in the chat on 2026-11-28.

## Work rules

1. Work in the repository root on the `main` branch. Do not push.
2. Each commit message ends with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. This line is binding, also when your own instructions name another model.
3. Test first. Write each test, run it, and see it fail on an assertion (not on an import or a syntax error) before you write the code. Report each failure line.
4. Imports use `#lib/...`, never `$lib`. Public settings come from `$app/env/public`.
5. The Svelte components have no unit tests (Plan 4, decision 10). The controller checks them in a browser.
6. Never connect to the live project. The db tests and the script use the local database only.
7. Write comments and docs in ASD-STE100 Simplified Technical English: one idea per sentence, active voice, no -ing forms.

## Decisions in this plan

1. Debug mode lives in `sessionStorage` under the key `wunderlost-debug`, so it stays on during navigation in the tab. `?debug` (any value except `off`) turns it on. `?debug=off` turns it off. If storage fails, only the address counts.
2. "New player" calls `supabase.auth.signOut({ scope: 'local' })`. This removes the session of this browser only. The next game call signs in as a new anonymous player. If the sign-out fails, the bar shows a short message and the page does not reload.
3. The debug bar is in the normal page flow under the footer, not fixed. Then it never covers the "Lock in" button.
4. `npm run debug:day -- <date|today>` uses a fixed local connection string and never reads `DATABASE_URL`. It changes only today's row in `private.puzzles` and removes today's rows in `private.plays`, in one transaction. "Today" is the UTC date of the database, the same date that `get_puzzle` uses.

## Task 1: `readDebug`

**Files:** Create `src/lib/game/debug.ts` and `src/lib/game/debug.test.ts`.

- [ ] **Step 1: Write the failing test.**

  ```ts
  import { describe, expect, it } from 'vitest';
  import { readDebug } from './debug';

  describe('readDebug', () => {
  	it('keeps the stored value when the address has no debug parameter', () => {
  		expect(readDebug('', true)).toBe(true);
  		expect(readDebug('?x=1', false)).toBe(false);
  	});
  	it('turns debug mode on for ?debug with any value except off', () => {
  		expect(readDebug('?debug', false)).toBe(true);
  		expect(readDebug('?debug=1', false)).toBe(true);
  	});
  	it('turns debug mode off for ?debug=off', () => {
  		expect(readDebug('?debug=off', true)).toBe(false);
  	});
  });
  ```

- [ ] **Step 2: Make a stub with the right name and the wrong result, and see the test fail on an assertion.**
- [ ] **Step 3: Write the code.**

  ```ts
  /** The sessionStorage key that keeps debug mode on in this browser tab. */
  export const DEBUG_KEY = 'wunderlost-debug';

  /** `?debug` turns debug mode on, and `?debug=off` turns it off. With no parameter, the stored value stays. */
  export function readDebug(search: string, stored: boolean): boolean {
  	const value = new URLSearchParams(search).get('debug');
  	return value === null ? stored : value !== 'off';
  }
  ```

- [ ] **Step 4: Run `npx vitest run --project server src/lib/game/debug.test.ts`. All pass.**
- [ ] **Step 5: Commit** with the subject `feat: read the debug mode from the address`.

## Task 2: `newPlayer`

**Files:** Modify `src/lib/api/client.ts` and `src/lib/api/client.test.ts`.

- [ ] **Step 1: Write the failing tests.** In `client.test.ts`, give the fake auth a `signOut(options)` that records its options, clears `fake.session` when it succeeds, and returns `{ error: fake.signOutError }`. Reset the new fields in `beforeEach`. Add 2 tests:
  - "new player signs out only this browser, and the next call signs in again": call `api.getMyStats()`, then `newPlayer()`, then `api.getMyStats()`. Expect the recorded options `[{ scope: 'local' }]` and 2 sign-ins.
  - "new player fails as offline when the sign-out fails": set `fake.signOutError = { message: 'down' }`. Expect `newPlayer()` to reject with a `GameError` of kind `offline` (read `src/lib/api/types.ts` for the field name).
- [ ] **Step 2: Add a stub `newPlayer` that does nothing, and see both tests fail on an assertion.**
- [ ] **Step 3: Write the code** in `client.ts`, under `signedIn()`:

  ```ts
  /** Debug mode: forgets the player of this browser. The next game call signs in as a new anonymous player. */
  export async function newPlayer(): Promise<void> {
  	const { error } = await client().auth.signOut({ scope: 'local' });
  	if (error) throw new GameError('offline', error.message);
  }
  ```

- [ ] **Step 4: Run `npx vitest run --project server src/lib/api/client.test.ts`. All pass.**
- [ ] **Step 5: Commit** with the subject `feat: start a new anonymous player for debug mode`.

## Task 3: The debug bar

**Files:** Create `src/lib/ui/DebugBar.svelte`. Modify `src/routes/+layout.svelte`.

- [ ] **Step 1: Write `DebugBar.svelte`.** It shows the word "Debug" and a button "New player". The button calls `newPlayer()` and then `location.reload()`. On an error it shows "No new player. Check the connection." in an element with `role="alert"`, and it does not reload. Disable the button while the call runs. Use the existing tokens and button styles in `src/app.css`. Give the button a tap target of at least 44 px (spec section 9.3).
- [ ] **Step 2: Wire it into the layout.** In `onMount`, set a `$state` value `debug` from `readDebug(location.search, stored)`, where `stored` is `sessionStorage.getItem(DEBUG_KEY) === 'on'`. Then store `'on'` or `'off'`. Wrap the storage calls in `try`/`catch`, and on an error use `readDebug(location.search, false)`. Render `{#if debug}<DebugBar />{/if}` after the footer, inside `.page`.
- [ ] **Step 3: Run `npm run check` (0 errors, 0 warnings) and `npm run build`.**
- [ ] **Step 4: Commit** with the subject `feat: show a debug bar with a new-player button`.

## Task 4: `debug:day` on the local database

**Files:** Create `scripts/content/debug.js`, `scripts/content/debug.db.test.js` and `scripts/content/debug-day.js`. Modify `package.json`.

- [ ] **Step 1: Write the failing tests** in `debug.db.test.js`. Copy the `inRollback` helper and the local connection from `scripts/content/upload.db.test.js`. In each test, read today's UTC date from the database (`select to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') as today`), and insert 6 questions, a puzzle for today (`q1`, `q2`, `q3`) and a puzzle for another date (`q4`, `q5`, `q6`). Tests:
  1. With the other date as target, today's `question_ids` become `q4`, `q5`, `q6`. Today's plays are removed. A play on the other date stays.
  2. With `today` as target, today's `question_ids` become the schedule's questions for today.
  3. A date that is not in the schedule is rejected, and nothing changes.
  4. A day with a question that is not in the database is rejected.
  5. When the database has no puzzle for today, the call is rejected.
- [ ] **Step 2: Add a stub `debugDay` that returns at once, and see the tests fail on assertions.** The `db` project needs the local database: `npx supabase start`.
- [ ] **Step 3: Write `scripts/content/debug.js`.**

  ```js
  /**
   * Debug mode, local database only: today's puzzle gets the questions of another scheduled day,
   * and today's plays are removed, so that the owner can play that day again.
   * @param {import('postgres').TransactionSql} tx
   * @param {{ date: string, questions: string[] }[]} schedule
   * @param {string} target A date (YYYY-MM-DD) in the schedule, or "today".
   * @returns {Promise<{ today: string, questions: string[] }>}
   */
  export async function debugDay(tx, schedule, target) {
  	const [{ today }] =
  		await tx`select to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') as today`;
  	const date = target === 'today' ? today : target;
  	const day = schedule.find((d) => d.date === date);
  	if (!day) throw new Error(`${date} is not in content/schedule.json.`);
  	const found = await tx`select id from private.questions where id = any(${day.questions})`;
  	if (found.length !== day.questions.length) {
  		throw new Error(`A question of ${date} is not in the local database. Run the local content upload first.`);
  	}
  	await tx`delete from private.plays where date = ${today}`;
  	const updated =
  		await tx`update private.puzzles set question_ids = ${day.questions} where date = ${today} returning date`;
  	if (!updated.length) {
  		throw new Error(`The local database has no puzzle for today (${today}). Run the local content upload first.`);
  	}
  	return { today, questions: day.questions };
  }
  ```

- [ ] **Step 4: Write `scripts/content/debug-day.js`.**

  ```js
  import postgres from 'postgres';
  import { loadContent } from './load.js';
  import { debugDay } from './debug.js';

  // The local Supabase database only. This script never reads DATABASE_URL, so it cannot change the live project.
  const LOCAL_DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

  const target = process.argv[2] ?? '';
  if (target !== 'today' && !/^\d{4}-\d{2}-\d{2}$/.test(target)) {
  	console.error('Usage: npm run debug:day -- YYYY-MM-DD, or: npm run debug:day -- today');
  	process.exit(1);
  }

  const { schedule } = loadContent('content');
  const sql = postgres(LOCAL_DB, { max: 1, onnotice: () => {} });
  try {
  	const result = await sql.begin((tx) => debugDay(tx, schedule, target));
  	console.log(
  		`Today's local puzzle (${result.today}) now has ${result.questions.join(', ')}. Its local plays are removed.`
  	);
  } catch (error) {
  	console.error(error instanceof Error ? error.message : error);
  	process.exitCode = 1;
  } finally {
  	await sql.end();
  }
  ```

  Add `"debug:day": "node scripts/content/debug-day.js"` to the scripts in `package.json`, after `content:upload`.
- [ ] **Step 5: Run `npm run test:db`. All pass.** Then run `npm run debug:day -- 2026-12-01` and `npm run debug:day -- today` against the local stack, and report the output lines.
- [ ] **Step 6: Commit** with the subject `feat: play any scheduled day on the local database`.

## Task 5: The README

**Files:** Modify `README.md`.

- [ ] **Step 1:** Add the row `| npm run debug:day -- <date> | Debug mode, local database only: today's puzzle gets the questions of that day. "today" restores the real puzzle. |` to the commands table, after `content:upload`.
- [ ] **Step 2:** Add a section "Debug mode" after "Play locally":

  ```markdown
  ## Debug mode

  Add `?debug` to the address of any page, for example `https://wunderlost-game.github.io/?debug`. A debug bar then shows under the page, in this browser tab only. Open a page with `?debug=off` to remove it.

  - **New player** forgets the player of this browser and loads the page again. You can then play today's puzzle again. The old player and its streak are gone from this browser, so use a private tab on your own phone.
  - **Other days (local only):** start the local stack and write the local content (see "Play locally"). Then run `npm run debug:day -- 2026-12-05` and open the local site. Run `npm run debug:day -- today` to restore today's real puzzle. The command never connects to the live project.
  ```

- [ ] **Step 3: Commit** with the subject `docs: explain the debug mode`.

## Changes after the review

An independent review found these points. The code differs from the tasks above in these ways:

1. Decision 2 was wrong. With `scope: 'local'`, supabase-js removes the session before it calls the server. So a server error does not keep the old player. `newPlayer()` no longer checks the result, and the debug bar always loads the page again. The bar has no error message.
2. `debugDay` changes today's puzzle first and removes today's plays after that. Then a call that fails never loses plays, also outside a transaction.
3. When today has no local puzzle, the error now also says that today must be in `content/schedule.json`.
4. The second `newPlayer` test checks the class name `GameError`, not the class, because `vi.resetModules()` gives `client.ts` its own class. Change 1 replaced that test with "still forgets the player when the server cannot revoke the session".

## Final checks

Run `npm test`, `npm run test:db`, `npm run test:api`, `npm run check`, `npm run content:check` and `npm run build`. All must pass. Report each summary line.
