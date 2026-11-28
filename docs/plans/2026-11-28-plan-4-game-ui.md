# Plan 4: Game UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the playable game: the home and results page, the 3 questions with a world map, search and pick slots, the reveal, the share text, the countdown, the error messages, and the How to play and Privacy pages, in the Field Sketchbook look.

**Architecture:** The game rules that have no screen are small TypeScript modules in `src/lib/game/` with Vitest tests: pick slots, score texts, share text, countdown, map pins and the play flow with its error handling. `src/lib/api/` talks to the Supabase game functions of Plan 2 and turns every failure into a `GameError`. The Svelte components in `src/lib/ui/` and the pages in `src/routes/` only show the state and pass the player's actions to these modules. The site stays a static SvelteKit site. It asks the server for everything when it runs in the browser.

**Tech Stack:** SvelteKit 3.4 (Svelte 5 runes), TypeScript, `@supabase/supabase-js` 2.119.0, `d3-zoom` 3.0.0 and `d3-selection` 3.0.0, `@fontsource/caveat` and `@fontsource/patrick-hand` 5.3.0, Vitest 5, the Supabase CLI local stack (Docker).

- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md), sections 3, 8.1, 8.2 (item 6), 8.3, 9, 10, 11 and 12.2 (items 3 to 5)
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md), "Notes for later plans", Plan 4 (notes 1 to 11)
- Plan 2: [Database](2026-11-27-plan-2-database.md), "Decisions in this plan", items 1 and 3 (error names and JSON shapes)
- Plan 3: [Map data](2026-11-27-plan-3-map-data.md), "Decisions in this plan", item 2 (map file format)

---

## Rules for this plan

1. Work in `/path/to/wunderlost` on the `main` branch. Run every command from this folder.
2. The local Git config already sets the author to `Wunderlost <wunderlost-game@users.noreply.github.com>`. Do not change it.
3. End every commit message with this line, after a blank line:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. Each test must fail on an assertion before you write the code. A missing function, a syntax error or an import error does not count. For this reason, each task first makes a stub that has the right name and the wrong result.
5. Use `rm` only with the full absolute path.
6. Do not use sudo.
7. Never point a test, a command or the local site at the live Supabase project. Every Supabase address in this plan is the local stack (`127.0.0.1`).
8. `.env` is local and Git never commits it. Do not paste its values in a chat or a commit message.
9. Write text for people in ASD-STE100 Simplified Technical English: one idea per sentence, active voice, short sentences. This includes page text, code comments and commit messages.

## Decisions in this plan

1. **One file for the categories.** `content/categories.json` holds the 6 category ids, the chip label (spec section 6.1, for example "Food and drink") and the short label for the share text (for example "Food"). The content scripts and the app both read it (roadmap note 2 for Plan 4).
2. **Share text.** The label column is 10 characters wide, not 9 as in the spec example, because "Landmarks" has 9 letters and needs a space after it. The multiplier column shows `×2`, `×3`, or `×0` for a lost gamble, and nothing for no bonus. A line score has no thousands separator ("1200"), and the total has one ("1,950"), as in spec section 3.3. A negative score uses the minus sign `−` (U+2212).
3. **Package versions.** `d3-zoom` 3.0.0 and `d3-selection` 3.0.0 are exact. All d3 packages got a new release on 2026-11-03, after years with no release, the same as `d3-geo` in Plan 3 (decision 10). The `overrides` in `package.json` keep every d3 package that `d3-zoom` and `d3-geo` use at its version from before that date. This also moves `d3-array` from 3.2.5 back to 3.2.4. The map file test proves that the map does not change. `@supabase/supabase-js` is exactly 2.119.0, because 2.119.1 and 2.119.2 are less than 2 weeks old. `@types/d3-selection` is 3.0.12 for the same reason.
4. **Settings.** The site reads `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `$app/env/public`. In SvelteKit 3, `$env/static/public` is only an old alias with no values of its own. `src/env.ts` declares the 2 settings with `defineEnvVars`, as public and static, so the build puts the values into the site. Both are public by design (spec section 13, item 6). Both must be set, or SvelteKit stops when Vite starts. This applies to `npm run dev`, `npm run build` and every Vitest run. For local work, `.env` holds the values of the local stack. Plan 6 sets the live values as repository variables.
5. **The API client.** `src/lib/api/client.ts` exports one `api` object. Before the first call, it signs in as an anonymous player when the browser has no session (spec section 8.3). A request with no answer in 10 seconds fails. Every failure that is not a game error name (Plan 2, decision 1) becomes the kind `offline`.
6. **The play flow.** `src/lib/game/play.ts` holds the state of the day and the reactions to each error of spec section 10. The play page only shows this state. The tests use a fake API.
7. **The map.**
   - The view box has a margin of 16 map units on each side, which is more than the largest dot radius (roadmap note 10).
   - Zoom goes from 1× to 12×, with drag, the "+", "−" and "Reset" buttons and the mouse wheel. A double click does not zoom, because a double tap would also pick and remove a country.
   - A tap that moves less than 4 pixels is a tap, not a drag.
   - A dot has a radius of 5 screen pixels at every zoom, and a tap area with a radius of 12 screen pixels (roadmap note 7). The tap area is under the land, so a tap on a neighbour's land picks the neighbour. Over the sea, the full tap area works. A dot inside other land (for example Vatican City) has only its visible dot. The search box finds it too.
   - A pin goes on the dot of a small country, or on the centre of the box around the largest part of the main shape. Thus the United States pin is on the main land, not between Alaska and Hawaii.
   - The map shapes cannot take keyboard focus. The search box is the keyboard path to every country (spec section 9.3, item 3).
8. **Search** shows up to 8 countries. Search only adds a country. The player removes a pick with its slot or with a tap on the map.
9. **The integration test** (`npm run test:api`) runs against the local stack only (`npx supabase start`). It stops if `PUBLIC_SUPABASE_URL` is not the local address. It adds a test puzzle only when the local database has no puzzle for today, and it deletes its test player and its test puzzle when it ends.
10. **No component tests.** The Svelte components have no unit tests. Task 16 checks every screen by hand at 375 px and at desktop width (spec section 12.4).
11. **One theme.** Phase 1 has no dark theme (spec section 2). The tokens of spec section 9.1 are CSS variables in `src/app.css`.
12. **Imports.** SvelteKit 3 has no `$lib`. App code imports `#lib/...`. Test files import their module with a relative path, as the existing tests do.

## File structure

| File | Responsibility |
|---|---|
| `content/categories.json` | Category ids, chip labels and short labels |
| `scripts/content/validate.js` | Reads `CATEGORIES` from `content/categories.json` |
| `src/lib/game/categories.ts` (+ test) | `category(id)` |
| `src/lib/api/types.ts` | `Puzzle`, `Reveal`, `Stats`, `GameApi`, `GameError` |
| `src/lib/api/game.ts` (+ test) | `gameApi(client)` and `toGameError` |
| `src/lib/game/picks.ts` (+ test) | Pick slot rules (spec section 3.2) |
| `src/lib/game/score.ts` (+ test) | Score texts: hint, pick points, bonus line, number format |
| `src/lib/game/share.ts` (+ test) | Result lines, total and share text (spec section 3.3) |
| `src/lib/game/time.ts` (+ test) | Countdown to 00:00 UTC and the date text |
| `src/lib/game/map.ts` (+ test) | Adds `pinPoints` |
| `src/lib/game/play.ts` (+ test) | The play flow and the errors of spec section 10 |
| `src/env.ts` | Declares the 2 public settings (`defineEnvVars`) |
| `src/lib/api/client.ts` | Supabase client, anonymous sign-in, the `api` object |
| `src/lib/api/client.api.test.ts` | Integration test against the local stack |
| `src/app.css` | Tokens, fonts and shared styles |
| `src/lib/assets/favicon.svg` | New icon |
| `src/lib/ui/WorldMap.svelte` | Map with zoom, dots, pins and the reveal colours |
| `src/lib/ui/CountrySearch.svelte` | Search box with a list of matches |
| `src/lib/ui/PickSlots.svelte` | Pick slots 1 to 4 |
| `src/lib/ui/QuestionView.svelte` | The question screen |
| `src/lib/ui/RevealView.svelte` | The reveal screen |
| `src/lib/ui/Countdown.svelte` | Countdown to the next puzzle |
| `src/lib/ui/ShareBox.svelte` | Share button and share text |
| `src/routes/+layout.svelte` | Fonts, header and footer |
| `src/routes/+page.svelte` | Home and results |
| `src/routes/play/+page.svelte` | The 3 questions and reveals |
| `src/routes/how-to-play/+page.svelte` | The rules with a worked example |
| `src/routes/privacy/+page.svelte` | The privacy note |
| `supabase/config.jsonc` | Anonymous sign-ins on for the local stack |
| `.env.example` | The 2 public settings |
| `vite.config.ts`, `package.json` | `api` test project, `test:api`, packages, overrides |
| `README.md`, roadmap | Commands and notes for Plan 6 |

---

### Task 1: Packages and local settings

**Files:**
- Modify: `package.json`, `package-lock.json`, `vite.config.ts`, `supabase/config.jsonc`, `.env.example`

- [ ] **Step 1: Add the overrides**

In `package.json`, add this object after `"devDependencies"`:

```json
	"overrides": {
		"d3-array": "3.2.4",
		"d3-color": "3.1.0",
		"d3-dispatch": "3.0.1",
		"d3-drag": "3.0.0",
		"d3-ease": "3.0.1",
		"d3-interpolate": "3.0.1",
		"d3-selection": "3.0.0",
		"d3-timer": "3.0.1",
		"d3-transition": "3.0.1"
	}
```

- [ ] **Step 2: Install the packages**

```bash
npm install --save-dev --save-exact @supabase/supabase-js@2.119.0 d3-zoom@3.0.0 d3-selection@3.0.0 @types/d3-zoom@3.0.9 @types/d3-selection@3.0.12 @fontsource/caveat@5.3.0 @fontsource/patrick-hand@5.3.0
```

Then check the versions:

```bash
npm ls d3-array d3-color d3-dispatch d3-drag d3-ease d3-interpolate d3-selection d3-timer d3-transition d3-zoom d3-geo
```

Expected: every package has the version in the overrides, `d3-zoom@3.0.0` and `d3-geo@3.1.1`. No version is from 2026-11-03.

- [ ] **Step 3: Prove that the map did not change**

```bash
npm test
```

Expected: all tests pass. `scripts/map/world.test.js` compares the committed map with a new build, so it fails if `d3-array` 3.2.4 changes the map. If it fails, stop and report. Do not run `npm run map:build`.

- [ ] **Step 4: Add the `api` test project**

In `vite.config.ts`, change the `exclude` line of the `server` project and add a third project after the `db` project:

```ts
					exclude: [
						'src/**/*.svelte.{test,spec}.{js,ts}',
						'src/**/*.api.test.ts',
						'scripts/**/*.db.test.js'
					]
```

```ts
			{
				// Needs the local Supabase stack: npx supabase start
				extends: './vite.config.ts',
				test: {
					name: 'api',
					environment: 'node',
					include: ['src/**/*.api.test.ts']
				}
			}
```

In `package.json`, add this script after `"test:db"`:

```json
		"test:api": "vitest run --project api",
```

- [ ] **Step 5: Allow anonymous sign-ins on the local stack**

In `supabase/config.jsonc`, change `"enable_anonymous_sign_ins": false` to `true` (roadmap note 4 for Plan 4).

- [ ] **Step 6: Add the public settings to `.env.example`**

Add these lines at the end of `.env.example`:

```
# The site reads these 2 values when it builds. They are public by design (spec section 13, item 6).
# For local work, run: npx supabase status -o env
# Then copy API_URL to PUBLIC_SUPABASE_URL and PUBLISHABLE_KEY to PUBLIC_SUPABASE_PUBLISHABLE_KEY.
PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_LOCAL_KEY
```

- [ ] **Step 7: Run the checks and commit**

```bash
npm test
npm run check
```

Expected: all tests pass, and `svelte-check` finds 0 errors.

```bash
git add package.json package-lock.json vite.config.ts supabase/config.jsonc .env.example
git commit -m "build: add the packages and settings for the game UI" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Categories in one file

**Files:**
- Create: `content/categories.json`, `src/lib/game/categories.ts`, `src/lib/game/categories.test.ts`
- Modify: `scripts/content/validate.js`

- [ ] **Step 1: Make the data file**

`content/categories.json`:

```json
[
	{ "id": "food", "label": "Food and drink", "short": "Food" },
	{ "id": "animals", "label": "Animals and plants", "short": "Animals" },
	{ "id": "sports", "label": "Sports", "short": "Sports" },
	{ "id": "nature", "label": "Nature and landscape", "short": "Nature" },
	{ "id": "culture", "label": "Culture and language", "short": "Culture" },
	{ "id": "landmarks", "label": "Landmarks and history", "short": "Landmarks" }
]
```

- [ ] **Step 2: Make the stub**

`src/lib/game/categories.ts`:

```ts
export type Category = { id: string; label: string; short: string };

// Stub: wrong results, so that the tests fail on their assertions.
export const categories: readonly Category[] = [];

export function category(id: string): Category {
	return { id, label: '', short: '' };
}
```

- [ ] **Step 3: Write the failing test**

`src/lib/game/categories.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { categories, category } from './categories';

describe('category', () => {
	it('gives the chip label and the short label', () => {
		expect(category('food')).toEqual({ id: 'food', label: 'Food and drink', short: 'Food' });
		expect(category('landmarks').short).toBe('Landmarks');
	});

	it('gives the id as both labels for an unknown category', () => {
		expect(category('space')).toEqual({ id: 'space', label: 'space', short: 'space' });
	});

	it('has the 6 categories in the order of the content scripts', () => {
		expect(categories.map((c) => c.id)).toEqual(['food', 'animals', 'sports', 'nature', 'culture', 'landmarks']);
	});
});
```

- [ ] **Step 4: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/categories.test.ts
```

Expected: all 3 tests fail on `toEqual`.

- [ ] **Step 5: Write the code**

Replace `src/lib/game/categories.ts`:

```ts
import data from '../../../content/categories.json';

export type Category = { id: string; label: string; short: string };

/** The 6 categories, from content/categories.json. The content scripts read the same file. */
export const categories: readonly Category[] = data;

const byId = new Map(categories.map((c) => [c.id, c]));

/** The category with this id. An unknown id gives its own id as both labels. */
export function category(id: string): Category {
	return byId.get(id) ?? { id, label: id, short: id };
}
```

- [ ] **Step 6: Make the content scripts read the same file**

In `scripts/content/validate.js`, add this import as the first line:

```js
import { readFileSync } from 'node:fs';
```

Replace the line `export const CATEGORIES = ['food', 'animals', 'sports', 'nature', 'culture', 'landmarks'];` with:

```js
/** The category ids, from content/categories.json. The app reads the same file. */
export const CATEGORIES = JSON.parse(
	readFileSync(new URL('../../content/categories.json', import.meta.url), 'utf8')
).map((/** @type {{ id: string }} */ c) => c.id);
```

This is a change of structure with no change of behaviour. The existing content tests cover it.

- [ ] **Step 7: Run the checks**

```bash
npm test
npm run content:check
```

Expected: all tests pass. `content:check` shows `0 errors`.

- [ ] **Step 8: Commit**

```bash
git add content/categories.json src/lib/game/categories.ts src/lib/game/categories.test.ts scripts/content/validate.js
git commit -m "feat: keep the category labels in one file" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Game API types and errors

**Files:**
- Create: `src/lib/api/types.ts`, `src/lib/api/game.ts`, `src/lib/api/game.test.ts`

- [ ] **Step 1: Write the types**

`src/lib/api/types.ts`:

```ts
/** The JSON shapes of the game functions (Plan 2, "Decisions in this plan", item 3). */
export type PickResult = { code: string; correct: boolean };

export type Reveal = {
	question: number;
	picks: PickResult[];
	/** 1, 2 or 3, or 0 when the gamble is lost. */
	multiplier: number;
	score: number;
	answers: string[];
	note: string;
	source: string;
	asOf: string | null;
};

export type PuzzleQuestion = {
	question: number;
	category: string;
	difficulty: number;
	prompt: string;
	/** Null until the player submits this question. */
	reveal: Reveal | null;
};

export type Puzzle = { date: string; number: number; questions: PuzzleQuestion[] };

export type Stats = { finished: number; currentStreak: number; bestStreak: number };

/** The error names of the game functions (Plan 2, decision 1), and "offline" for every other failure. */
export const ERROR_KINDS = [
	'not_signed_in',
	'puzzle_closed',
	'future_puzzle',
	'bad_question',
	'bad_picks',
	'already_submitted',
	'offline'
] as const;

export type GameErrorKind = (typeof ERROR_KINDS)[number];

export class GameError extends Error {
	kind: GameErrorKind;

	constructor(kind: GameErrorKind, detail = '') {
		super(detail || kind);
		this.name = 'GameError';
		this.kind = kind;
	}
}

/** The 3 game functions of spec section 8.5. Every failure is a GameError. */
export type GameApi = {
	getPuzzle(): Promise<Puzzle | null>;
	submitPicks(date: string, question: number, picks: string[]): Promise<Reveal>;
	getMyStats(): Promise<Stats>;
};
```

- [ ] **Step 2: Make the stub**

`src/lib/api/game.ts`:

```ts
import { GameError, type GameApi, type Reveal, type Stats } from './types';

/** The part of the Supabase client that the game uses. */
export type RpcClient = {
	rpc(
		fn: string,
		args?: Record<string, unknown>
	): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export function toGameError(error: { message?: string } | null | undefined): GameError {
	return new GameError('offline');
}

export function gameApi(client: RpcClient): GameApi {
	return {
		getPuzzle: async () => null,
		submitPicks: async () => null as unknown as Reveal,
		getMyStats: async () => null as unknown as Stats
	};
}
```

- [ ] **Step 3: Write the failing test**

`src/lib/api/game.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { gameApi, toGameError, type RpcClient } from './game';
import { GameError } from './types';

type Result = { data: unknown; error: { message: string } | null };

/** A client that records each call and gives the same result every time. */
function fakeClient(result: Result | Error) {
	const calls: [string, Record<string, unknown> | undefined][] = [];
	const client: RpcClient = {
		rpc(fn, args) {
			calls.push([fn, args]);
			return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
		}
	};
	return { client, calls };
}

describe('gameApi', () => {
	it('calls get_puzzle with no arguments and gives its data', async () => {
		const puzzle = { date: '2026-11-28', number: 1, questions: [] };
		const { client, calls } = fakeClient({ data: puzzle, error: null });
		expect(await gameApi(client).getPuzzle()).toEqual(puzzle);
		expect(calls).toEqual([['get_puzzle', undefined]]);
	});

	it('sends the picks of one question to submit_picks', async () => {
		const { client, calls } = fakeClient({ data: { score: 100 }, error: null });
		await gameApi(client).submitPicks('2026-11-28', 2, ['FRA', 'DEU']);
		expect(calls).toEqual([
			['submit_picks', { p_date: '2026-11-28', p_question: 2, p_picks: ['FRA', 'DEU'] }]
		]);
	});

	it('turns a game error name into a GameError of that kind', async () => {
		const { client } = fakeClient({ data: null, error: { message: 'already_submitted' } });
		await expect(gameApi(client).submitPicks('2026-11-28', 1, ['FRA'])).rejects.toMatchObject({
			name: 'GameError',
			kind: 'already_submitted'
		});
	});

	it('treats every other error as offline', async () => {
		const { client } = fakeClient({ data: null, error: { message: 'TypeError: fetch failed' } });
		await expect(gameApi(client).getMyStats()).rejects.toMatchObject({ kind: 'offline' });
	});

	it('treats a client that throws as offline', async () => {
		const { client } = fakeClient(new Error('network down'));
		await expect(gameApi(client).getPuzzle()).rejects.toMatchObject({ kind: 'offline' });
	});
});

describe('toGameError', () => {
	it('keeps the server message', () => {
		const error = toGameError({ message: 'puzzle_closed' });
		expect(error).toBeInstanceOf(GameError);
		expect([error.kind, error.message]).toEqual(['puzzle_closed', 'puzzle_closed']);
	});
});
```

- [ ] **Step 4: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/api/game.test.ts
```

Expected: all 6 tests fail on their assertions (`toEqual`, or `rejects` because the stub resolves).

- [ ] **Step 5: Write the code**

Replace `src/lib/api/game.ts`:

```ts
import {
	ERROR_KINDS,
	GameError,
	type GameApi,
	type GameErrorKind,
	type Puzzle,
	type Reveal,
	type Stats
} from './types';

/** The part of the Supabase client that the game uses. */
export type RpcClient = {
	rpc(
		fn: string,
		args?: Record<string, unknown>
	): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

/** A GameError from a Supabase error. A message that is not a game error name means that the server did not answer. */
export function toGameError(error: { message?: string } | null | undefined): GameError {
	const message = error?.message ?? '';
	const known = (ERROR_KINDS as readonly string[]).includes(message);
	return new GameError(known ? (message as GameErrorKind) : 'offline', message);
}

/** The 3 game functions of spec section 8.5. Every failure is a GameError. */
export function gameApi(client: RpcClient): GameApi {
	async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
		let result: { data: unknown; error: { message: string } | null };
		try {
			result = await client.rpc(fn, args);
		} catch (error) {
			throw new GameError('offline', String(error));
		}
		if (result.error) throw toGameError(result.error);
		return result.data as T;
	}

	return {
		getPuzzle: () => call<Puzzle | null>('get_puzzle'),
		submitPicks: (date, question, picks) =>
			call<Reveal>('submit_picks', { p_date: date, p_question: question, p_picks: picks }),
		getMyStats: () => call<Stats>('get_my_stats')
	};
}
```

- [ ] **Step 6: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/api/game.test.ts
```

Expected: 6 tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/lib/api/types.ts src/lib/api/game.ts src/lib/api/game.test.ts
git commit -m "feat: add the game API calls and their errors" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Pick slot rules

**Files:**
- Create: `src/lib/game/picks.ts`, `src/lib/game/picks.test.ts`

- [ ] **Step 1: Make the stub**

`src/lib/game/picks.ts`:

```ts
/** The most picks for one question: 3, and then the optional 4th (spec section 3.2). */
export const MAX_PICKS = 4;

export function addPick(picks: readonly string[], code: string): string[] {
	return [];
}

export function removePick(picks: readonly string[], code: string): string[] {
	return [];
}

export function togglePick(picks: readonly string[], code: string): string[] {
	return [];
}

export function slotCount(picks: readonly string[]): number {
	return 0;
}

export function canLockIn(picks: readonly string[]): boolean {
	return false;
}
```

- [ ] **Step 2: Write the failing test**

`src/lib/game/picks.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { addPick, canLockIn, removePick, slotCount, togglePick } from './picks';

const filled = (n: number) => Array.from({ length: n }, (_, i) => `C${i}`);

describe('addPick', () => {
	it('fills the next free slot', () => {
		expect(addPick([], 'FRA')).toEqual(['FRA']);
		expect(addPick(['FRA', 'DEU'], 'ITA')).toEqual(['FRA', 'DEU', 'ITA']);
	});

	it('ignores a country that is already picked', () => {
		expect(addPick(['FRA', 'DEU'], 'FRA')).toEqual(['FRA', 'DEU']);
	});

	it('ignores a 5th country', () => {
		expect(addPick(['FRA', 'DEU', 'ITA', 'ESP'], 'PRT')).toEqual(['FRA', 'DEU', 'ITA', 'ESP']);
	});
});

describe('removePick', () => {
	it('removes the country and moves the later picks up one slot', () => {
		expect(removePick(['FRA', 'DEU', 'ITA', 'ESP'], 'DEU')).toEqual(['FRA', 'ITA', 'ESP']);
	});

	it('ignores a country that is not picked', () => {
		expect(removePick(['FRA'], 'DEU')).toEqual(['FRA']);
	});
});

describe('togglePick', () => {
	it('adds a new country and removes a picked country', () => {
		expect(togglePick(['FRA'], 'DEU')).toEqual(['FRA', 'DEU']);
		expect(togglePick(['FRA', 'DEU'], 'FRA')).toEqual(['DEU']);
	});
});

describe('slotCount', () => {
	it('shows the 4th slot only when slots 1 to 3 are full', () => {
		expect([0, 1, 2, 3, 4].map((n) => slotCount(filled(n)))).toEqual([3, 3, 3, 4, 4]);
	});
});

describe('canLockIn', () => {
	it('needs at least 1 pick', () => {
		expect([0, 1, 3, 4].map((n) => canLockIn(filled(n)))).toEqual([false, true, true, true]);
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/picks.test.ts
```

Expected: all 8 tests fail on `toEqual`.

- [ ] **Step 4: Write the code**

Replace `src/lib/game/picks.ts`:

```ts
/** The most picks for one question: 3, and then the optional 4th (spec section 3.2). */
export const MAX_PICKS = 4;

/** Adds the country to the next free slot. No change when it is already picked or all 4 slots are full. */
export function addPick(picks: readonly string[], code: string): string[] {
	if (picks.includes(code) || picks.length >= MAX_PICKS) return [...picks];
	return [...picks, code];
}

/** Removes the country. The later picks move up one slot. */
export function removePick(picks: readonly string[], code: string): string[] {
	return picks.filter((c) => c !== code);
}

/** A tap on the map: adds the country, or removes it when it is already picked. */
export function togglePick(picks: readonly string[], code: string): string[] {
	return picks.includes(code) ? removePick(picks, code) : addPick(picks, code);
}

/** The number of slots to show: 3, or 4 when slots 1 to 3 are full. */
export function slotCount(picks: readonly string[]): number {
	return picks.length >= 3 ? 4 : 3;
}

/** "Lock in" works when at least 1 slot is full. */
export function canLockIn(picks: readonly string[]): boolean {
	return picks.length >= 1 && picks.length <= MAX_PICKS;
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/picks.test.ts
```

Expected: 8 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/picks.ts src/lib/game/picks.test.ts
git commit -m "feat: add the pick slot rules" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Score texts

**Files:**
- Create: `src/lib/game/score.ts`, `src/lib/game/score.test.ts`

- [ ] **Step 1: Make the stub**

`src/lib/game/score.ts`:

```ts
import type { Reveal } from '../api/types';

export function formatScore(score: number): string {
	return String(score);
}

export function signed(points: number): string {
	return String(points);
}

export function scoreHint(count: number): string {
	return '';
}

export function pickPoints(reveal: Reveal): number[] {
	return [];
}

export function bonusLine(multiplier: number): string | null {
	return null;
}
```

- [ ] **Step 2: Write the failing test**

`src/lib/game/score.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import type { Reveal } from '../api/types';
import { bonusLine, formatScore, pickPoints, scoreHint, signed } from './score';

function reveal(multiplier: number, results: boolean[]): Reveal {
	return {
		question: 1,
		picks: results.map((correct, i) => ({ code: `C${i}`, correct })),
		multiplier,
		score: 0,
		answers: [],
		note: '',
		source: '',
		asOf: null
	};
}

describe('formatScore', () => {
	it('uses thousands separators and a real minus sign', () => {
		expect([0, 150, 1200, 3600, -50, -600].map(formatScore)).toEqual([
			'0',
			'150',
			'1,200',
			'3,600',
			'−50',
			'−600'
		]);
	});
});

describe('signed', () => {
	it('puts a plus sign on positive points', () => {
		expect([100, 0, -50].map(signed)).toEqual(['+100', '0', '−50']);
	});
});

describe('scoreHint', () => {
	it('explains the next bonus for the number of picks', () => {
		expect(scoreHint(0)).toBe('Each correct pick +100. Each wrong pick −50.');
		expect(scoreHint(2)).toBe('Each correct pick +100. Each wrong pick −50.');
		expect(scoreHint(3)).toBe('All 3 correct: ×2, 600 points. Or risk a 4th pick for ×3.');
		expect(scoreHint(4)).toBe('All 4 correct: ×3, 1,200 points. One wrong pick loses every +100.');
	});
});

describe('pickPoints', () => {
	it('gives +100 for a correct pick and −50 for a wrong pick', () => {
		expect(pickPoints(reveal(1, [true, false, true]))).toEqual([100, -50, 100]);
	});

	it('gives 0 for a correct pick in a lost gamble', () => {
		expect(pickPoints(reveal(0, [true, true, true, false]))).toEqual([0, 0, 0, -50]);
	});
});

describe('bonusLine', () => {
	it('names the bonus or the lost gamble', () => {
		expect([1, 2, 3, 0].map(bonusLine)).toEqual([
			null,
			'All 3 correct: ×2',
			'All 4 correct: ×3',
			'Gamble lost: the +100s do not count'
		]);
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/score.test.ts
```

Expected: all 6 tests fail on `toEqual` or `toBe`.

- [ ] **Step 4: Write the code**

Replace `src/lib/game/score.ts`:

```ts
import type { Reveal } from '../api/types';

/** A score with thousands separators and a real minus sign: "1,200", "−50". */
export function formatScore(score: number): string {
	const text = Math.abs(score).toLocaleString('en-US');
	return score < 0 ? `−${text}` : text;
}

/** Points with a sign: "+100", "0", "−50". */
export function signed(points: number): string {
	return points > 0 ? `+${formatScore(points)}` : formatScore(points);
}

/** The hint under the pick slots, for the number of picks (spec sections 3.1 and 4). */
export function scoreHint(count: number): string {
	if (count >= 4) return 'All 4 correct: ×3, 1,200 points. One wrong pick loses every +100.';
	if (count === 3) return 'All 3 correct: ×2, 600 points. Or risk a 4th pick for ×3.';
	return 'Each correct pick +100. Each wrong pick −50.';
}

/** The points of each pick on the reveal. In a lost gamble, a correct pick gives 0. */
export function pickPoints(reveal: Reveal): number[] {
	return reveal.picks.map((p) => (p.correct ? (reveal.multiplier === 0 ? 0 : 100) : -50));
}

/** The bonus line on the reveal, or null when there is no bonus. */
export function bonusLine(multiplier: number): string | null {
	if (multiplier === 2) return 'All 3 correct: ×2';
	if (multiplier === 3) return 'All 4 correct: ×3';
	if (multiplier === 0) return 'Gamble lost: the +100s do not count';
	return null;
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/score.test.ts
```

Expected: 6 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/score.ts src/lib/game/score.test.ts
git commit -m "feat: add the score texts" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Share text

**Files:**
- Create: `src/lib/game/share.ts`, `src/lib/game/share.test.ts`

- [ ] **Step 1: Make the stub**

`src/lib/game/share.ts`:

```ts
import type { Puzzle } from '../api/types';

export const SITE = 'wunderlost-game.github.io';

export type ResultLine = { label: string; marks: string; multiplier: string; score: number };

export function resultLines(puzzle: Puzzle): ResultLine[] {
	return [];
}

export function totalScore(puzzle: Puzzle): number {
	return 0;
}

export function shareText(puzzle: Puzzle): string {
	return '';
}
```

- [ ] **Step 2: Write the failing test**

`src/lib/game/share.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import type { Puzzle, Reveal } from '../api/types';
import { resultLines, shareText, totalScore } from './share';

function reveal(question: number, results: boolean[], multiplier: number, score: number): Reveal {
	return {
		question,
		picks: results.map((correct, i) => ({ code: `C${i}`, correct })),
		multiplier,
		score,
		answers: [],
		note: '',
		source: '',
		asOf: null
	};
}

function puzzle(reveals: (Reveal | null)[], categories = ['sports', 'food', 'animals']): Puzzle {
	return {
		date: '2026-11-28',
		number: 12,
		questions: reveals.map((r, i) => ({
			question: i + 1,
			category: categories[i],
			difficulty: i + 1,
			prompt: `Question ${i + 1}`,
			reveal: r
		}))
	};
}

describe('shareText', () => {
	it('gives the text of spec section 3.3, with a 10-character label column', () => {
		const day = puzzle([
			reveal(1, [true, true, true], 2, 600),
			reveal(2, [true, true, false], 1, 150),
			reveal(3, [true, true, true, true], 3, 1200)
		]);
		expect(shareText(day).split('\n')).toEqual([
			'Wunderlost #12 · 1,950',
			'Sports    ✓✓✓     ×2   600',
			'Food      ✓✓✗          150',
			'Animals   ✓✓✓✓    ×3  1200',
			'wunderlost-game.github.io'
		]);
	});

	it('shows a lost gamble as ×0 with its negative score', () => {
		const day = puzzle([
			reveal(1, [true, true, true, false], 0, -50),
			reveal(2, [false], 1, -50),
			reveal(3, [true], 1, 100)
		]);
		expect(shareText(day).split('\n')).toEqual([
			'Wunderlost #12 · 0',
			'Sports    ✓✓✓✗    ×0   −50',
			'Food      ✗            −50',
			'Animals   ✓            100',
			'wunderlost-game.github.io'
		]);
	});

	it('keeps the 9-letter label "Landmarks" apart from the marks', () => {
		const day = puzzle([reveal(1, [true, true, true], 2, 600)], ['landmarks']);
		expect(shareText(day).split('\n')[1]).toBe('Landmarks ✓✓✓     ×2   600');
	});
});

describe('totalScore and resultLines', () => {
	it('count only the answered questions', () => {
		const half = puzzle([reveal(1, [true], 1, 100), null, null]);
		expect(totalScore(half)).toBe(100);
		expect(resultLines(half)).toEqual([{ label: 'Sports', marks: '✓', multiplier: '', score: 100 }]);
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/share.test.ts
```

Expected: all 4 tests fail on `toEqual` or `toBe`.

- [ ] **Step 4: Write the code**

Replace `src/lib/game/share.ts`:

```ts
import type { Puzzle } from '../api/types';
import { category } from './categories';
import { formatScore } from './score';

export const SITE = 'wunderlost-game.github.io';

export type ResultLine = { label: string; marks: string; multiplier: string; score: number };

/** One line for each answered question, in question order. */
export function resultLines(puzzle: Puzzle): ResultLine[] {
	return puzzle.questions.flatMap((q) => {
		if (!q.reveal) return [];
		const { picks, multiplier, score } = q.reveal;
		return [
			{
				label: category(q.category).short,
				marks: picks.map((p) => (p.correct ? '✓' : '✗')).join(''),
				multiplier: multiplier === 1 ? '' : `×${multiplier}`,
				score
			}
		];
	});
}

/** The sum of the scores of the answered questions. */
export function totalScore(puzzle: Puzzle): number {
	return puzzle.questions.reduce((sum, q) => sum + (q.reveal?.score ?? 0), 0);
}

/** A line score has no thousands separator ("1200"), as in spec section 3.3. */
function lineScore(score: number): string {
	return score < 0 ? `−${-score}` : String(score);
}

/** The text that the Share button copies (spec section 3.3 and decision 2 of this plan). */
export function shareText(puzzle: Puzzle): string {
	const lines = resultLines(puzzle).map(
		(l) =>
			`${l.label.padEnd(10)}${l.marks.padEnd(8)}${l.multiplier.padEnd(2)}${lineScore(l.score).padStart(6)}`
	);
	return [`Wunderlost #${puzzle.number} · ${formatScore(totalScore(puzzle))}`, ...lines, SITE].join(
		'\n'
	);
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/share.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/share.ts src/lib/game/share.test.ts
git commit -m "feat: add the share text" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Countdown and dates

**Files:**
- Create: `src/lib/game/time.ts`, `src/lib/game/time.test.ts`

- [ ] **Step 1: Make the stub**

`src/lib/game/time.ts`:

```ts
export function msToNextPuzzle(now: Date): number {
	return 0;
}

export function formatCountdown(ms: number): string {
	return '';
}

export function formatDate(iso: string): string {
	return '';
}
```

- [ ] **Step 2: Write the failing test**

`src/lib/game/time.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { formatCountdown, formatDate, msToNextPuzzle } from './time';

const HOUR = 3_600_000;

describe('msToNextPuzzle', () => {
	it('counts to the next 00:00 UTC', () => {
		expect(msToNextPuzzle(new Date('2026-11-28T23:59:59.000Z'))).toBe(1000);
		expect(msToNextPuzzle(new Date('2026-11-28T12:00:00.000Z'))).toBe(12 * HOUR);
		expect(msToNextPuzzle(new Date('2026-11-28T00:00:00.000Z'))).toBe(24 * HOUR);
	});

	it('uses UTC, not the local time zone', () => {
		// 23:30 at UTC−5 is 04:30 UTC on the next day.
		expect(msToNextPuzzle(new Date('2026-11-28T23:30:00.000-05:00'))).toBe(19.5 * HOUR);
	});
});

describe('formatCountdown', () => {
	it('gives hours, minutes and seconds, rounded up to the next second', () => {
		expect([0, 1, 1000, 3_723_400, 24 * HOUR].map(formatCountdown)).toEqual([
			'00:00:00',
			'00:00:01',
			'00:00:01',
			'01:02:04',
			'24:00:00'
		]);
	});
});

describe('formatDate', () => {
	it('gives the day, the month name and the year', () => {
		expect(formatDate('2026-11-28')).toBe('28 November 2026');
		expect(formatDate('2027-01-01')).toBe('1 January 2027');
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/time.test.ts
```

Expected: all 4 tests fail on `toBe` or `toEqual`.

- [ ] **Step 4: Write the code**

Replace `src/lib/game/time.ts`:

```ts
const DAY = 86_400_000;

/** Milliseconds from now to the next 00:00 UTC, when the next puzzle starts (spec section 4, rule 1). */
export function msToNextPuzzle(now: Date): number {
	// Unix time has no leap seconds, so each UTC day is exactly DAY milliseconds.
	return DAY - (now.getTime() % DAY);
}

/** "05:03:09": hours, minutes and seconds, rounded up to the next second. */
export function formatCountdown(ms: number): string {
	const total = Math.max(0, Math.ceil(ms / 1000));
	const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
	return parts.map((n) => String(n).padStart(2, '0')).join(':');
}

/** "28 November 2026" for "2026-11-28". */
export function formatDate(iso: string): string {
	return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/time.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/time.ts src/lib/game/time.test.ts
git commit -m "feat: add the countdown and the date text" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Pin points on the map

**Files:**
- Modify: `src/lib/game/map.ts`, `src/lib/game/map.test.ts`

- [ ] **Step 1: Make the stub**

Add this function at the end of `src/lib/game/map.ts`:

```ts
export function pinPoints(shapes: readonly MapShape[]): Map<string, [number, number]> {
	return new Map();
}
```

- [ ] **Step 2: Write the failing test**

In `src/lib/game/map.test.ts`, change the import lines at the top to:

```ts
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { pinPoints, shapeLabel, type MapShape } from './map';
```

Add this block at the end of the file:

```ts
describe('pinPoints', () => {
	it('uses the dot of a small country', () => {
		expect(pinPoints([{ code: 'TUV', dot: [999, 300] }]).get('TUV')).toEqual([999, 300]);
	});

	it('uses the centre of the box around the largest part of the main shape', () => {
		const shape: MapShape = { code: 'USA', d: 'M100,100L200,100L200,150ZM10,10L12,10L12,12Z' };
		expect(pinPoints([shape]).get('USA')).toEqual([150, 125]);
	});

	it('ignores territories and land that nobody can pick', () => {
		const points = pinPoints([
			{ code: 'DNK', d: 'M0,0L4,0L4,4Z' },
			{ code: 'DNK', name: 'Greenland', d: 'M100,0L300,0L300,200Z' },
			{ code: null, name: 'Western Sahara', d: 'M0,0L1,1L0,1Z' }
		]);
		expect([...points]).toEqual([['DNK', [2, 2]]]);
	});

	it('gives a point for each of the 197 countries on the real map', () => {
		const world = JSON.parse(readFileSync('static/map/world.json', 'utf8'));
		expect(pinPoints(world.shapes).size).toBe(197);
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/map.test.ts
```

Expected: the 4 new tests fail on `toEqual` or `toBe`. The existing `shapeLabel` tests pass.

- [ ] **Step 4: Write the code**

Replace the stub at the end of `src/lib/game/map.ts`:

```ts
/** The centre of the box around the largest part of an SVG path ("M1,2L3,4Z" parts). */
// shortcut: on a concave country (Norway, Croatia) the box centre can be outside the land; use a pole of inaccessibility if the playtest shows this.
function largestPartCentre(d: string): [number, number] {
	let best: [number, number] = [0, 0];
	let bestArea = -1;
	for (const part of d.split(/(?=M)/)) {
		const points = (part.match(/-?[\d.]+,-?[\d.]+/g) ?? []).map((p) => p.split(',').map(Number));
		if (!points.length) continue;
		const xs = points.map(([x]) => x);
		const ys = points.map(([, y]) => y);
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		const area = (x1 - x0) * (y1 - y0);
		if (area > bestArea) {
			bestArea = area;
			best = [(x0 + x1) / 2, (y0 + y1) / 2];
		}
	}
	return best;
}

/**
 * Where the pin goes for each country: its dot, or the centre of the largest part of its main shape.
 * A territory and land that nobody can pick have a name, so they get no pin.
 */
export function pinPoints(shapes: readonly MapShape[]): Map<string, [number, number]> {
	const points = new Map<string, [number, number]>();
	for (const shape of shapes) {
		if (!shape.code || shape.name) continue;
		points.set(shape.code, shape.dot ?? largestPartCentre(shape.d ?? ''));
	}
	return points;
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/map.test.ts
```

Expected: all tests in the file pass. If the 197 test fails, the map has a country with only a territory shape. Stop and report the missing codes.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/map.ts src/lib/game/map.test.ts
git commit -m "feat: find the pin point of each country" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: The play flow

**Files:**
- Create: `src/lib/game/play.ts`, `src/lib/game/play.test.ts`

- [ ] **Step 1: Make the stub**

`src/lib/game/play.ts`:

```ts
import type { GameApi, Puzzle } from '../api/types';

/** Where the player is in the day. `index` is 0, 1 or 2. */
export type Phase =
	| { kind: 'loading' }
	| { kind: 'failed' }
	| { kind: 'empty' }
	| { kind: 'question'; index: number }
	| { kind: 'reveal'; index: number }
	| { kind: 'done' };

export type Play = {
	puzzle: Puzzle | null;
	phase: Phase;
	/** The picks of the open question. */
	picks: string[];
	/** The message to show, or null. */
	message: string | null;
	/** The action that the Retry button does again, or null for no Retry button. */
	retry: 'load' | 'lockIn' | null;
};

/** The messages of spec section 10. */
export const MESSAGES = {
	offline: "Can't reach the server. Check your connection and try again.",
	closed: "This puzzle ended at 00:00 UTC. Today's puzzle is ready.",
	empty: 'No puzzle today. Come back tomorrow.',
	picks: 'Something went wrong with your picks. Try again.'
} as const;

export const loading: Play = { puzzle: null, phase: { kind: 'loading' }, picks: [], message: null, retry: null };

export function firstOpen(puzzle: Puzzle): Phase {
	return { kind: 'loading' };
}

export async function load(api: GameApi): Promise<Play> {
	return loading;
}

export async function lockIn(api: GameApi, play: Play): Promise<Play> {
	return { ...play };
}

export function next(play: Play): Play {
	return play;
}
```

- [ ] **Step 2: Write the failing test**

`src/lib/game/play.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { GameError, type GameApi, type Puzzle, type Reveal } from '../api/types';
import { MESSAGES, firstOpen, load, loading, lockIn, next, type Play } from './play';

function revealOf(question: number): Reveal {
	return {
		question,
		picks: [{ code: 'FRA', correct: true }],
		multiplier: 1,
		score: 100,
		answers: ['FRA', 'DEU', 'ITA', 'ESP'],
		note: '',
		source: 'https://example.org',
		asOf: null
	};
}

/** A puzzle with the first `answered` questions submitted. */
function puzzle(answered: number, date = '2026-11-28'): Puzzle {
	return {
		date,
		number: 1,
		questions: [1, 2, 3].map((q) => ({
			question: q,
			category: 'food',
			difficulty: q,
			prompt: `Question ${q}`,
			reveal: q <= answered ? revealOf(q) : null
		}))
	};
}

/** An API that fails on every call that the test does not give. */
function fakeApi(api: Partial<GameApi>): GameApi {
	return {
		getPuzzle: () => Promise.reject(new Error('getPuzzle is not part of this test')),
		submitPicks: () => Promise.reject(new Error('submitPicks is not part of this test')),
		getMyStats: () => Promise.reject(new Error('getMyStats is not part of this test')),
		...api
	};
}

/** The player is at question `index` (0 to 2), and the earlier questions have a reveal. */
function atQuestion(index: number, picks: string[]): Play {
	return { ...loading, puzzle: puzzle(index), phase: { kind: 'question', index }, picks };
}

const fail = (kind: GameError['kind']) => () => Promise.reject(new GameError(kind));

describe('firstOpen', () => {
	it('finds the first question with no reveal, or the end of the day', () => {
		expect([0, 1, 2, 3].map((n) => firstOpen(puzzle(n)))).toEqual([
			{ kind: 'question', index: 0 },
			{ kind: 'question', index: 1 },
			{ kind: 'question', index: 2 },
			{ kind: 'done' }
		]);
	});
});

describe('load', () => {
	it('opens the first question with no reveal', async () => {
		const play = await load(fakeApi({ getPuzzle: async () => puzzle(1) }));
		expect([play.phase, play.puzzle?.number, play.message]).toEqual([
			{ kind: 'question', index: 1 },
			1,
			null
		]);
	});

	it('says when there is no puzzle today', async () => {
		const play = await load(fakeApi({ getPuzzle: async () => null }));
		expect([play.phase, play.message]).toEqual([{ kind: 'empty' }, MESSAGES.empty]);
	});

	it('offers a retry when the server does not answer', async () => {
		const play = await load(fakeApi({ getPuzzle: fail('offline') }));
		expect([play.phase, play.message, play.retry]).toEqual([
			{ kind: 'failed' },
			MESSAGES.offline,
			'load'
		]);
	});
});

describe('lockIn', () => {
	it('submits the picks and shows the reveal', async () => {
		const submitPicks = vi.fn(async () => revealOf(2));
		const play = await lockIn(fakeApi({ submitPicks }), atQuestion(1, ['FRA', 'DEU']));
		expect(submitPicks).toHaveBeenCalledWith('2026-11-28', 2, ['FRA', 'DEU']);
		expect(play.phase).toEqual({ kind: 'reveal', index: 1 });
		expect(play.puzzle?.questions[1].reveal).toEqual(revealOf(2));
		expect([play.picks, play.message, play.retry]).toEqual([[], null, null]);
	});

	it('does nothing when no slot is full', async () => {
		const before = atQuestion(0, []);
		expect(await lockIn(fakeApi({}), before)).toBe(before);
	});

	it('keeps the picks and offers a retry when the server does not answer', async () => {
		const play = await lockIn(fakeApi({ submitPicks: fail('offline') }), atQuestion(0, ['FRA']));
		expect([play.phase, play.picks, play.message, play.retry]).toEqual([
			{ kind: 'question', index: 0 },
			['FRA'],
			MESSAGES.offline,
			'lockIn'
		]);
	});

	it('shows the saved reveal when the question was already submitted', async () => {
		const api = fakeApi({ submitPicks: fail('already_submitted'), getPuzzle: async () => puzzle(1) });
		const play = await lockIn(api, atQuestion(0, ['DEU']));
		expect(play.phase).toEqual({ kind: 'reveal', index: 0 });
		expect(play.puzzle?.questions[0].reveal).toEqual(revealOf(1));
	});

	it("loads today's puzzle when the old puzzle closed", async () => {
		const api = fakeApi({
			submitPicks: fail('puzzle_closed'),
			getPuzzle: async () => puzzle(0, '2026-11-29')
		});
		const play = await lockIn(api, atQuestion(2, ['FRA']));
		expect([play.puzzle?.date, play.phase, play.picks, play.message]).toEqual([
			'2026-11-29',
			{ kind: 'question', index: 0 },
			[],
			MESSAGES.closed
		]);
	});

	it('says when the old puzzle closed and today has no puzzle', async () => {
		const api = fakeApi({ submitPicks: fail('puzzle_closed'), getPuzzle: async () => null });
		const play = await lockIn(api, atQuestion(0, ['FRA']));
		expect([play.phase, play.message]).toEqual([{ kind: 'empty' }, MESSAGES.empty]);
	});

	it('clears the slots and logs the error after bad picks', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const play = await lockIn(fakeApi({ submitPicks: fail('bad_picks') }), atQuestion(0, ['FRA']));
		expect([play.phase, play.picks, play.message, play.retry]).toEqual([
			{ kind: 'question', index: 0 },
			[],
			MESSAGES.picks,
			null
		]);
		expect(log).toHaveBeenCalledOnce();
		log.mockRestore();
	});
});

describe('next', () => {
	it('goes from a reveal to the next open question, and after question 3 to the end', () => {
		const second = next({ ...loading, puzzle: puzzle(1), phase: { kind: 'reveal', index: 0 } });
		expect(second.phase).toEqual({ kind: 'question', index: 1 });
		const end = next({ ...loading, puzzle: puzzle(3), phase: { kind: 'reveal', index: 2 } });
		expect(end.phase).toEqual({ kind: 'done' });
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/play.test.ts
```

Expected: all 12 tests fail on their assertions.

- [ ] **Step 4: Write the code**

Replace the 4 stub functions in `src/lib/game/play.ts`, and change the import line to:

```ts
import { GameError, type GameApi, type GameErrorKind, type Puzzle, type Reveal } from '../api/types';
```

```ts
function kindOf(error: unknown): GameErrorKind {
	return error instanceof GameError ? error.kind : 'offline';
}

/** Logs every error except a plain "no answer from the server". The player does not see the log. */
function logUnexpected(error: unknown): void {
	if (!(error instanceof GameError) || error.kind !== 'offline') console.error(error);
}

/** The first question with no reveal. When all 3 have a reveal, the day is done. */
export function firstOpen(puzzle: Puzzle): Phase {
	const index = puzzle.questions.findIndex((q) => !q.reveal);
	return index < 0 ? { kind: 'done' } : { kind: 'question', index };
}

/** Loads today's puzzle. The server decides which day is today (spec section 8.6). */
export async function load(api: GameApi): Promise<Play> {
	try {
		const puzzle = await api.getPuzzle();
		if (!puzzle) return { ...loading, phase: { kind: 'empty' }, message: MESSAGES.empty };
		return { ...loading, puzzle, phase: firstOpen(puzzle) };
	} catch (error) {
		logUnexpected(error);
		return { ...loading, phase: { kind: 'failed' }, message: MESSAGES.offline, retry: 'load' };
	}
}

function withReveal(puzzle: Puzzle, index: number, reveal: Reveal): Puzzle {
	return {
		...puzzle,
		questions: puzzle.questions.map((q, i) => (i === index ? { ...q, reveal } : q))
	};
}

/** Submits the picks of the open question. Handles each error of spec section 10. */
export async function lockIn(api: GameApi, play: Play): Promise<Play> {
	const { puzzle, phase, picks } = play;
	if (!puzzle || phase.kind !== 'question' || picks.length === 0) return play;
	try {
		const reveal = await api.submitPicks(puzzle.date, phase.index + 1, picks);
		return {
			...loading,
			puzzle: withReveal(puzzle, phase.index, reveal),
			phase: { kind: 'reveal', index: phase.index }
		};
	} catch (error) {
		const kind = kindOf(error);
		if (kind === 'already_submitted') {
			const fresh = await load(api);
			const saved = fresh.puzzle?.questions[phase.index]?.reveal;
			return saved ? { ...fresh, phase: { kind: 'reveal', index: phase.index } } : fresh;
		}
		if (kind === 'puzzle_closed') {
			const today = await load(api);
			return today.puzzle ? { ...today, message: MESSAGES.closed } : today;
		}
		logUnexpected(error);
		if (kind === 'bad_picks' || kind === 'bad_question') {
			return { ...play, picks: [], message: MESSAGES.picks, retry: null };
		}
		return { ...play, message: MESSAGES.offline, retry: 'lockIn' };
	}
}

/** From a reveal to the next open question, or to the end of the day. */
export function next(play: Play): Play {
	if (!play.puzzle || play.phase.kind !== 'reveal') return play;
	return { ...play, phase: firstOpen(play.puzzle), picks: [], message: null, retry: null };
}
```

- [ ] **Step 5: Run the test and see it pass**

```bash
npx vitest run --project server src/lib/game/play.test.ts
```

Expected: 12 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/play.ts src/lib/game/play.test.ts
git commit -m "feat: add the play flow and its error handling" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Supabase client and the integration test

**Files:**
- Create: `src/env.ts`, `src/lib/api/client.ts`, `src/lib/api/client.api.test.ts`, `.env` (local only, not in Git)

- [ ] **Step 1: Start the local stack and fill the local database**

The local database from Plan 2 may be running alone. Stop it and start the full stack, so that the new setting for anonymous sign-ins applies. `supabase stop` keeps the data.

```bash
npx supabase stop
npx supabase start
```

The first full start downloads more Docker images. This can take several minutes. Then write the content to the local database. The command gives the local address directly, so it never uses a `DATABASE_URL` from `.env`:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run content:upload
```

Expected: the upload reports the countries, the questions and the puzzle days.

- [ ] **Step 2: Make the local `.env` and declare the settings**

```bash
npx supabase status -o env
```

Create `.env` (or add to it, if it exists) with the 2 local values. Use `API_URL` for the first line and `PUBLISHABLE_KEY` for the second. If the output has no `PUBLISHABLE_KEY`, use `ANON_KEY`.

```
PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
PUBLIC_SUPABASE_PUBLISHABLE_KEY=<the local key>
```

Make sure that Git ignores it: `git status --short` must not show `.env`.

SvelteKit 3 reads public settings only through `src/env.ts`. Create it:

```ts
import { defineEnvVars } from '@sveltejs/kit/env';

/** The 2 public settings of the site. "static": the build puts the values into the site. */
export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, static: true },
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: { public: true, static: true }
});
```

From now on, `npm test`, `npm run dev` and `npm run build` need the 2 values in `.env`. SvelteKit stops at the start when one is not set.

- [ ] **Step 3: Make the stub**

`src/lib/api/client.ts`:

```ts
import { GameError, type GameApi } from './types';

// Stub: wrong results, so that the test fails on its assertion.
export const api: GameApi = {
	getPuzzle: async () => null,
	submitPicks: () => Promise.reject(new GameError('offline', 'not written yet')),
	getMyStats: async () => ({ finished: -1, currentStreak: -1, bestStreak: -1 })
};
```

- [ ] **Step 4: Write the failing test**

`src/lib/api/client.api.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import { api } from './client';
import { gameApi } from './game';

// The local Supabase stack only (npx supabase start). Never the live project.
const LOCAL_URL = 'http://127.0.0.1:54321';
const sql = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', {
	max: 1,
	onnotice: () => {}
});
const supabase = createClient(LOCAL_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
	auth: { persistSession: false }
});
const game = gameApi({ rpc: (fn, args) => supabase.rpc(fn, args) });
const today = new Date().toISOString().slice(0, 10);
const TEST_IDS = ['api-test-1', 'api-test-2', 'api-test-3'];
let addedPuzzle = false;
let started: Date | undefined;

beforeAll(async () => {
	if (PUBLIC_SUPABASE_URL !== LOCAL_URL) {
		throw new Error(`PUBLIC_SUPABASE_URL in .env must be ${LOCAL_URL} for this test.`);
	}
	[{ started }] = await sql`select now() as started`;
	const [{ count }] = await sql`select count(*)::integer as count from public.countries`;
	if (count !== 197) {
		throw new Error('Write the content to the local database first. See the README.');
	}
	const [found] = await sql`select 1 from private.puzzles where date = ${today}`;
	if (!found) {
		await sql`
			insert into private.questions (id, category, difficulty, prompt, answers, source, status)
			select id, 'food', d::smallint, 'API test ' || id, array['FRA', 'DEU', 'ITA', 'ESP'],
				'https://example.org', 'approved'
			from unnest(${TEST_IDS}::text[]) with ordinality as t (id, d)`;
		await sql`insert into private.puzzles (date, number, question_ids) values (${today}, 999999, ${TEST_IDS})`;
		addedPuzzle = true;
	}
	const { error } = await supabase.auth.signInAnonymously();
	if (error) throw error;
});

afterAll(async () => {
	// The 2 test players: one from this file and one from client.ts. Their plays go too (on delete cascade).
	// Local database only, so the time window is safe enough.
	if (started) await sql`delete from auth.users where is_anonymous and created_at >= ${started}`;
	if (addedPuzzle) {
		await sql`delete from private.puzzles where date = ${today}`;
		await sql`delete from private.questions where id in ${sql(TEST_IDS)}`;
	}
	await sql.end();
});

describe('the api object of client.ts', () => {
	it('signs in a new anonymous player who has no finished puzzles', async () => {
		expect(await api.getMyStats()).toEqual({ finished: 0, currentStreak: 0, bestStreak: 0 });
	});
});

describe('the game functions on the local stack', () => {
	it("gives today's puzzle with no reveals to a new player", async () => {
		const puzzle = await game.getPuzzle();
		expect(puzzle?.date).toBe(today);
		expect(puzzle?.questions.map((q) => q.reveal)).toEqual([null, null, null]);
	});

	it('gives the reveal after a submission, and only one submission for each question', async () => {
		const reveal = await game.submitPicks(today, 1, ['FRA']);
		expect(reveal.question).toBe(1);
		expect(reveal.picks).toEqual([{ code: 'FRA', correct: expect.any(Boolean) }]);
		expect(reveal.answers.length).toBeGreaterThanOrEqual(4);
		await expect(game.submitPicks(today, 1, ['DEU'])).rejects.toMatchObject({
			kind: 'already_submitted'
		});
		const puzzle = await game.getPuzzle();
		expect(puzzle?.questions[0].reveal?.picks).toEqual(reveal.picks);
	});

	it('refuses a submission for another day', async () => {
		await expect(game.submitPicks('2000-01-01', 1, ['FRA'])).rejects.toMatchObject({
			kind: 'puzzle_closed'
		});
	});

	it('reports offline when no server answers', async () => {
		const nowhere = createClient('http://127.0.0.1:9', PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
			auth: { persistSession: false }
		});
		const lost = gameApi({ rpc: (fn, args) => nowhere.rpc(fn, args) });
		await expect(lost.getPuzzle()).rejects.toMatchObject({ kind: 'offline' });
	});
});
```

- [ ] **Step 5: Run the test and see it fail**

```bash
npm run test:api
```

Expected: the test of the `api` object fails on `toEqual`, because the stub gives −1 for each number. The other 4 tests pass. They test the server functions of Plan 2 and `gameApi` from Task 3, which already exist. Step 8 proves that these 4 tests can fail.

- [ ] **Step 6: Write the code**

Replace `src/lib/api/client.ts`:

```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import { gameApi } from './game';
import { GameError, type GameApi } from './types';

/** A request with no answer in this time fails as "offline" (spec section 10). */
const TIMEOUT_MS = 10_000;

let supabase: SupabaseClient | undefined;
let session: Promise<void> | undefined;

function client(): SupabaseClient {
	supabase ??= createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
		global: {
			fetch: (input, init) =>
				fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(TIMEOUT_MS) })
		}
	});
	return supabase;
}

/** Signs in as an anonymous player when the browser has no session. supabase-js keeps the session (spec section 8.3). */
async function signIn(): Promise<void> {
	const auth = client().auth;
	const { data, error } = await auth.getSession();
	if (error) throw new GameError('offline', error.message);
	if (data.session) return;
	const result = await auth.signInAnonymously();
	if (result.error) throw new GameError('offline', result.error.message);
}

function signedIn(): Promise<void> {
	session ??= signIn().catch((error: unknown) => {
		console.error(error); // play.ts does not log "offline", so a sign-in problem shows here.
		session = undefined; // The next call tries again.
		throw error instanceof GameError ? error : new GameError('offline', String(error));
	});
	return session;
}

function calls(): GameApi {
	return gameApi({ rpc: (fn, args) => client().rpc(fn, args) });
}

/** The game functions for this browser. Each call signs in first when necessary. */
export const api: GameApi = {
	async getPuzzle() {
		await signedIn();
		return calls().getPuzzle();
	},
	async submitPicks(date, question, picks) {
		await signedIn();
		return calls().submitPicks(date, question, picks);
	},
	async getMyStats() {
		await signedIn();
		return calls().getMyStats();
	}
};
```

- [ ] **Step 7: Run the tests and see them pass**

```bash
npm run test:api
npm test
npm run check
```

Expected: 5 API tests pass, all unit tests pass, and `svelte-check` finds 0 errors. If `svelte-check` reports that `supabase.rpc` does not match `RpcClient`, fix the types only. Do not change the behaviour.

- [ ] **Step 8: Prove that the API tests find wrong code**

The 4 tests of Step 5 passed at once, because their code existed. Make 2 temporary changes in `src/lib/api/game.ts`, one at a time. Restore each change before the next.

Change A: in `call`, replace `throw toGameError(result.error);` with:

```ts
		throw new GameError('bad_picks', result.error.message);
```

```bash
npm run test:api
```

Expected: the `already_submitted`, `puzzle_closed` and offline tests fail on `toMatchObject`. Restore the line.

Change B: replace the `getPuzzle` line with:

```ts
		getPuzzle: () => call<Puzzle | null>('get_puzzle', { p_date: '2000-01-01' }),
```

```bash
npm run test:api
```

Expected: the test "gives today's puzzle with no reveals to a new player" fails on `toBe`. The submission test can fail too. Restore the line.

Then run `npm run test:api` again. Expected: 5 tests pass. `git diff src/lib/api/game.ts` must show nothing.

- [ ] **Step 9: Commit**

```bash
git add src/env.ts src/lib/api/client.ts src/lib/api/client.api.test.ts
git commit -m "feat: sign in anonymously and call the game functions" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: The look, the layout and the static pages

**Files:**
- Create: `src/app.css`, `src/routes/how-to-play/+page.svelte`, `src/routes/privacy/+page.svelte`
- Modify: `src/routes/+layout.svelte`, `src/lib/assets/favicon.svg`, `package.json`
- Delete: `src/lib/index.ts`

This task has no unit test. It has no logic. Step 7 checks it in the browser.

- [ ] **Step 1: Write the shared styles**

`src/app.css`:

```css
/* Field Sketchbook tokens (spec section 9.1). Every text colour meets 4.5:1 on paper. */
:root {
	--paper: #ffffff;
	--ink: #2b4a6f;
	--ink-muted: #56708c;
	--accent: #b44f34;
	--wash-land: #7fb7a4;
	--wash-shadow: #9cc3e0;
	--pick: #e07a5f;
	--ok: #3f7f5f;
	--bad: #b44f34;
	--line: #c9d6e2;
	--font-hand: 'Caveat', 'Segoe Print', 'Bradley Hand', cursive;
	--font-body: 'Patrick Hand', 'Segoe Print', 'Comic Sans MS', sans-serif;
	/* Slightly irregular, hand-drawn corners (spec section 9.2, item 3). */
	--rough: 255px 15px 225px 15px / 15px 225px 15px 255px;
	--rough-alt: 15px 225px 15px 255px / 255px 15px 225px 15px;
	color-scheme: light;
}

* {
	box-sizing: border-box;
}

body {
	margin: 0;
	background: var(--paper);
	color: var(--ink);
	font: 1.15rem/1.45 var(--font-body);
}

h1,
h2,
.hand {
	font-family: var(--font-hand);
	font-weight: 700;
	line-height: 1.1;
	text-wrap: balance;
}

h1 {
	font-size: 2.2rem;
	margin: 0;
}

h2 {
	font-size: 1.7rem;
	margin: 1rem 0 0.3rem;
}

a {
	color: var(--accent);
}

:focus-visible {
	outline: 2px solid var(--accent);
	outline-offset: 3px;
}

.button {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 44px;
	min-height: 44px;
	padding: 0.35rem 1.2rem;
	border: 2px solid var(--ink);
	border-radius: var(--rough);
	background: var(--paper);
	color: var(--ink);
	font: inherit;
	font-size: 1.2rem;
	text-decoration: none;
	cursor: pointer;
}

.button.primary {
	background: var(--ink);
	color: var(--paper);
}

.button:disabled {
	opacity: 0.45;
	cursor: not-allowed;
}

.chip {
	display: inline-block;
	padding: 0.05rem 0.7rem;
	border: 1.5px solid var(--accent);
	border-radius: var(--rough-alt);
	color: var(--accent);
	font-size: 1rem;
}

.message {
	margin: 0;
	padding: 0.6rem 0.9rem;
	border: 1.5px dashed var(--accent);
	border-radius: var(--rough-alt);
}

.muted {
	color: var(--ink-muted);
}

.ok {
	color: var(--ok);
}

.bad {
	color: var(--bad);
}

.sr-only {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
}

/* Animations stop when the device asks for reduced motion (spec section 9.3, item 5). */
@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after {
		animation: none !important;
		transition: none !important;
	}
}
```

- [ ] **Step 2: Write the layout**

Replace `src/routes/+layout.svelte`:

```svelte
<script lang="ts">
	import '@fontsource/caveat/700.css';
	import '@fontsource/patrick-hand/400.css';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="page">
	<header><a class="logo hand" href={resolve('/')}>Wunderlost</a></header>
	<main>{@render children()}</main>
	<footer class="muted">
		<a href={resolve('/how-to-play')}>How to play</a> · <a href={resolve('/privacy')}>Privacy</a>
	</footer>
</div>

<style>
	.page {
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 1rem;
		min-height: 100dvh;
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.75rem 1rem 1.5rem;
	}

	.logo {
		display: inline-block;
		padding: 0.3rem 0;
		color: var(--ink);
		font-size: 2rem;
		text-decoration: none;
	}

	main {
		display: grid;
		align-content: start;
		gap: 1rem;
		min-width: 0;
	}

	footer {
		font-size: 1rem;
		text-align: center;
	}

	/* Tap targets of at least 44 px (spec section 9.3, item 4). */
	footer a {
		display: inline-block;
		padding: 0.7rem 0.4rem;
	}
</style>
```

- [ ] **Step 3: Write the How to play page**

`src/routes/how-to-play/+page.svelte`:

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head><title>How to play · Wunderlost</title></svelte:head>

<article>
	<h1>How to play</h1>
	<p>
		Each day has 3 questions from 3 categories. Question 1 is the easiest and question 3 is the
		hardest. A new puzzle starts every day at 00:00 UTC. You can play each puzzle once.
	</p>

	<h2>Pick countries</h2>
	<ul>
		<li>Tap a country on the map, or type 2 or more letters in the search box.</li>
		<li>Pick 1, 2 or 3 different countries. Tap a pick again to remove it.</li>
		<li>After 3 picks, you can risk a 4th pick.</li>
		<li>A territory counts for its country. For example, Greenland counts for Denmark.</li>
		<li>Select "Lock in" when you are ready. There is no time limit.</li>
	</ul>

	<h2>Score</h2>
	<ul>
		<li>Each correct pick gives +100. Each wrong pick gives −50.</li>
		<li>3 picks, all correct: the score is doubled (600).</li>
		<li>4 picks, all correct: the score is tripled (1,200).</li>
		<li>4 picks with one or more wrong: you lose all the +100s and keep the −50s.</li>
	</ul>

	<h2>Example</h2>
	<p>The question is "Pick countries that have won the FIFA Men's World Cup".</p>
	<div class="table">
		<table>
			<thead>
				<tr><th scope="col">Your picks</th><th scope="col">Result</th><th scope="col">Score</th></tr>
			</thead>
			<tbody>
				<tr><td>Brazil, Germany, Mexico</td><td>✓ ✓ ✗</td><td>100 + 100 − 50 = 150</td></tr>
				<tr><td>Brazil, Germany, Italy</td><td>✓ ✓ ✓</td><td>300 × 2 = 600</td></tr>
				<tr><td>Brazil, Germany, Italy, France</td><td>✓ ✓ ✓ ✓</td><td>400 × 3 = 1,200</td></tr>
				<tr><td>Brazil, Germany, Italy, Mexico</td><td>✓ ✓ ✓ ✗</td><td>Gamble lost: −50</td></tr>
			</tbody>
		</table>
	</div>
	<p>The best score for a day is 3,600.</p>
	<p><a class="button primary" href={resolve('/')}>Go to today's puzzle</a></p>
</article>

<style>
	.table {
		overflow-x: auto;
	}

	table {
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.3rem 0.6rem;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
</style>
```

- [ ] **Step 4: Write the Privacy page**

`src/routes/privacy/+page.svelte`:

```svelte
<svelte:head><title>Privacy · Wunderlost</title></svelte:head>

<article>
	<h1>Privacy</h1>
	<p>Wunderlost does not ask for your name or your email address.</p>

	<h2>What the game stores</h2>
	<ul>
		<li>An anonymous player ID. Your browser gets it on your first visit.</li>
		<li>Your picks and your score for each question, and the time of each play.</li>
	</ul>

	<h2>Service providers</h2>
	<ul>
		<li>Supabase keeps the questions, the player IDs and the plays.</li>
		<li>GitHub serves the website (GitHub Pages).</li>
		<li>Both keep standard server logs. These logs include IP addresses.</li>
	</ul>

	<h2>Your browser</h2>
	<ul>
		<li>The site keeps only the Supabase session in local storage. The session holds your player ID.</li>
		<li>If you clear the site data, you get a new player ID, and your streak starts again.</li>
		<li>The site has no analytics. It loads no fonts, scripts or trackers from other companies.</li>
	</ul>

	<p class="muted">Map data: Natural Earth (public domain).</p>
</article>
```

- [ ] **Step 5: Replace the icon**

Replace `src/lib/assets/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
	<circle cx="32" cy="32" r="28" fill="#ffffff" stroke="#2b4a6f" stroke-width="3"/>
	<path d="M14 30c6-8 14-10 20-6s12 2 16-4M16 42c8-4 14-2 20 2s10 2 14-2" fill="none" stroke="#7fb7a4" stroke-width="5" stroke-linecap="round"/>
	<path d="M32 46c-6-9-9-13-9-18a9 9 0 1 1 18 0c0 5-3 9-9 18z" fill="#b44f34"/>
	<circle cx="32" cy="28" r="3.2" fill="#ffffff"/>
</svg>
```

- [ ] **Step 6: Remove the empty template file**

Check that no file imports the bare `#lib`:

```bash
grep -rn "from '#lib'" src
```

Expected: no output. Then delete the file and its entry:

```bash
rm /path/to/wunderlost/src/lib/index.ts
```

In `package.json`, remove the line `"#lib": "./src/lib/index.js",` from `"imports"`. Keep `"#lib/*"`.

- [ ] **Step 7: Check and commit**

```bash
npm run check
npm test
npm run dev
```

Expected: `svelte-check` finds 0 errors and all tests pass.

The controller does this browser check, not a subagent. Open `http://localhost:5173/how-to-play` and `http://localhost:5173/privacy`. Both pages use the handwriting fonts, the ink colour and the footer links. Stop the dev server.

```bash
git add src/app.css src/routes/+layout.svelte src/routes/how-to-play src/routes/privacy src/lib/assets/favicon.svg src/lib/index.ts package.json
git commit -m "feat: add the Field Sketchbook look and the static pages" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: The world map

**Files:**
- Create: `src/lib/ui/WorldMap.svelte`

This task has no unit test. `pinPoints` and `shapeLabel` have tests. Task 14 checks the map in the browser.

- [ ] **Step 1: Write the component**

`src/lib/ui/WorldMap.svelte`:

```svelte
<script module lang="ts">
	import { asset } from '$app/paths';
	import type { MapShape } from '#lib/game/map';

	type World = { width: number; height: number; shapes: MapShape[] };
	let worldFile: Promise<World> | undefined;

	/** Loads static/map/world.json once for the whole visit. */
	function loadWorld(): Promise<World> {
		worldFile ??= fetch(asset('map/world.json'))
			.then((response) => {
				if (!response.ok) throw new Error(`map/world.json: HTTP ${response.status}`);
				return response.json() as Promise<World>;
			})
			.catch((error: unknown) => {
				worldFile = undefined; // The next map tries again.
				throw error;
			});
		return worldFile;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { select } from 'd3-selection';
	import {
		zoom,
		zoomIdentity,
		type D3ZoomEvent,
		type ZoomBehavior,
		type ZoomTransform
	} from 'd3-zoom';
	import { pinPoints, shapeLabel } from '#lib/game/map';

	/** Map units around the map. More than the largest dot radius (roadmap Plan 4, note 10). */
	const MARGIN = 16;
	/** Dot radius and tap radius in screen pixels, the same at every zoom (roadmap Plan 4, note 7). */
	const DOT_PX = 5;
	const TAP_PX = 12;

	let {
		picked = [],
		answers = null,
		onpick
	}: {
		/** The picked countries. */
		picked?: string[];
		/** On the reveal: all correct countries. */
		answers?: string[] | null;
		/** Called with the country of a tapped shape. Leave it out on the reveal. */
		onpick?: (code: string) => void;
	} = $props();

	let world = $state.raw<World | null>(null);
	let failed = $state(false);
	let transform = $state<ZoomTransform>(zoomIdentity);
	let boxWidth = $state(0);
	let boxHeight = $state(0);
	let label = $state('');
	let svg = $state<SVGSVGElement>();
	let zoomer: ZoomBehavior<SVGSVGElement, unknown> | undefined;

	onMount(() => {
		loadWorld()
			.then((w) => (world = w))
			.catch((error: unknown) => {
				console.error(error);
				failed = true;
			});
	});

	const view = $derived(
		world && { x: -MARGIN, y: -MARGIN, w: world.width + 2 * MARGIN, h: world.height + 2 * MARGIN }
	);
	/** Screen pixels for one map unit at the current zoom. */
	const scale = $derived(
		(view && boxWidth && boxHeight ? Math.min(boxWidth / view.w, boxHeight / view.h) : 1) *
			transform.k
	);
	const items = $derived((world?.shapes ?? []).map((shape, i) => ({ shape, i })));
	const land = $derived(items.filter(({ shape }) => shape.d));
	const dots = $derived(
		items.flatMap(({ shape, i }) =>
			shape.dot ? [{ code: shape.code, i, x: shape.dot[0], y: shape.dot[1] }] : []
		)
	);
	const pins = $derived(world ? pinPoints(world.shapes) : new Map<string, [number, number]>());
	const answerSet = $derived(new Set(answers ?? []));
	const pickedSet = $derived(new Set(picked));
	const outlined = $derived(
		answers ? land.filter(({ shape }) => shape.code && answerSet.has(shape.code)) : []
	);

	/** The colour class of a shape. */
	function kind(code: string | null): string {
		if (!code) return 'none';
		if (answers) return answerSet.has(code) ? 'answer' : pickedSet.has(code) ? 'wrong' : '';
		return pickedSet.has(code) ? 'picked' : '';
	}

	function shapeAt(target: EventTarget | null): MapShape | undefined {
		const i = (target as Element | null)?.closest?.('[data-i]')?.getAttribute('data-i');
		return i == null ? undefined : world?.shapes[Number(i)];
	}

	$effect(() => {
		if (!svg || !view) return;
		const element = svg;
		const behaviour = zoom<SVGSVGElement, unknown>()
			.scaleExtent([1, 12])
			.translateExtent([
				[view.x, view.y],
				[view.x + view.w, view.y + view.h]
			])
			.clickDistance(4)
			.on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => (transform = event.transform));
		const selection = select(element).call(behaviour).on('dblclick.zoom', null);
		zoomer = behaviour;

		const click = (event: MouseEvent) => {
			const shape = shapeAt(event.target);
			if (!shape) return;
			label = shapeLabel(shape);
			if (shape.code && onpick) onpick(shape.code);
		};
		const over = (event: PointerEvent) => {
			const shape = shapeAt(event.target);
			if (shape && event.pointerType === 'mouse') label = shapeLabel(shape);
		};
		element.addEventListener('click', click);
		element.addEventListener('pointerover', over);
		return () => {
			selection.on('.zoom', null);
			element.removeEventListener('click', click);
			element.removeEventListener('pointerover', over);
		};
	});

	function zoomBy(factor: number) {
		if (svg && zoomer) select(svg).call(zoomer.scaleBy, factor);
	}

	function reset() {
		if (svg && zoomer) select(svg).call(zoomer.transform, zoomIdentity);
	}
</script>

<div class="map" bind:clientWidth={boxWidth} bind:clientHeight={boxHeight}>
	{#if failed}
		<p class="message">The map did not load. Use the search box to pick countries.</p>
	{:else if world && view}
		<svg
			bind:this={svg}
			viewBox="{view.x} {view.y} {view.w} {view.h}"
			role="img"
			aria-label={answers
				? 'World map with the correct countries'
				: 'World map. Tap a country to pick it, or use the search box.'}
		>
			<g transform={transform.toString()}>
				<g class="shadow" transform="translate(1.2 0.9)">
					{#each land as { shape, i } (i)}<path d={shape.d} />{/each}
				</g>
				<!-- Tap areas go under the land: a tap on a neighbour's land picks the neighbour. -->
				{#each dots as dot (dot.i)}
					<circle class="tap" data-i={dot.i} cx={dot.x} cy={dot.y} r={TAP_PX / scale} />
				{/each}
				{#each land as { shape, i } (i)}
					<path class="land {kind(shape.code)}" data-i={i} d={shape.d} />
				{/each}
				{#each outlined as { shape, i } (i)}
					<path class="ink" d={shape.d} pathLength="1" stroke-width={1.5 / scale} />
				{/each}
				{#each dots as dot (dot.i)}
					<circle class="dot {kind(dot.code)}" data-i={dot.i} cx={dot.x} cy={dot.y} r={DOT_PX / scale} />
				{/each}
				{#each picked as code (code)}
					{@const point = pins.get(code)}
					{#if point}
						<g transform="translate({point[0]} {point[1]}) scale({1 / scale})">
							<g class="pin {answers ? (answerSet.has(code) ? 'ok' : 'bad') : ''}">
								<path d="M0 0C-6-9-9-13-9-18a9 9 0 1 1 18 0c0 5-3 9-9 18z" />
								<circle cy="-18" r="3.2" />
							</g>
						</g>
					{/if}
				{/each}
			</g>
		</svg>
		<div class="controls">
			<button class="button" onclick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
			<button class="button" onclick={() => zoomBy(1 / 1.6)} aria-label="Zoom out">−</button>
			<button class="button" onclick={reset}>Reset</button>
		</div>
	{:else}
		<p class="muted">Loading the map…</p>
	{/if}
</div>
<p class="label muted" aria-live="polite">{label}</p>

<style>
	.map {
		position: relative;
		width: 100%;
		aspect-ratio: 1032 / 475;
		min-height: 240px;
		max-height: 62vh;
		overflow: hidden;
		border: 1.5px solid var(--line);
		border-radius: var(--rough-alt);
		background: var(--paper);
		touch-action: none;
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
		cursor: grab;
	}

	.shadow path {
		fill: var(--wash-shadow);
		opacity: 0.55;
		pointer-events: none;
	}

	.land {
		fill: var(--wash-land);
		fill-opacity: 0.8;
		stroke: var(--ink);
		stroke-width: 0.6px;
		vector-effect: non-scaling-stroke;
		cursor: pointer;
	}

	.land.none {
		fill-opacity: 0.35;
		cursor: default;
	}

	.dot {
		fill: var(--wash-land);
		cursor: pointer;
		stroke: var(--ink);
		stroke-width: 0.8px;
		vector-effect: non-scaling-stroke;
	}

	.land.picked,
	.dot.picked {
		fill: var(--pick);
		fill-opacity: 1;
	}

	.land.answer,
	.dot.answer {
		fill: var(--ok);
		fill-opacity: 0.55;
	}

	.land.wrong,
	.dot.wrong {
		fill: var(--bad);
		fill-opacity: 0.6;
	}

	.tap {
		fill: transparent;
		cursor: pointer;
	}

	/* On the reveal, an ink line draws around each correct country (spec section 9.4, item 2). */
	.ink {
		fill: none;
		stroke: var(--ink);
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw 1.4s ease-out forwards;
		pointer-events: none;
	}

	/* A pin drops when the player adds a pick (spec section 9.4, item 1). */
	.pin {
		pointer-events: none;
		animation: drop 0.35s ease-out;
	}

	.pin path {
		fill: var(--accent);
		stroke: var(--paper);
		stroke-width: 1.5;
	}

	.pin circle {
		fill: var(--paper);
	}

	.pin.ok path {
		fill: var(--ok);
	}

	.pin.bad path {
		fill: var(--bad);
	}

	.controls {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		display: flex;
		gap: 0.4rem;
	}

	.label {
		min-height: 1.5em;
		margin: 0;
	}

	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	@keyframes drop {
		from {
			transform: translateY(-14px);
			opacity: 0;
		}
	}
</style>
```

- [ ] **Step 2: Check the types**

```bash
npm run check
```

Expected: 0 errors. If `svelte-check` reports a type error in the d3 calls, fix the types only. Do not change the behaviour.

- [ ] **Step 3: Commit**

```bash
git add src/lib/ui/WorldMap.svelte
git commit -m "feat: add the world map with zoom, dots and pins" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Search and pick slots

**Files:**
- Create: `src/lib/ui/CountrySearch.svelte`, `src/lib/ui/PickSlots.svelte`

This task has no unit test. `searchCountries` and the pick rules have tests. Task 14 checks both components in the browser.

- [ ] **Step 1: Write the search component**

`src/lib/ui/CountrySearch.svelte`:

```svelte
<script lang="ts">
	import { countries } from '#lib/game/countries';
	import { MAX_PICKS } from '#lib/game/picks';
	import { searchCountries } from '#lib/game/search';

	let { picks, onpick }: { picks: string[]; onpick: (code: string) => void } = $props();

	const id = $props.id();
	let query = $state('');
	let active = $state(0);
	const results = $derived(searchCountries(query, countries).slice(0, 8));
	const full = $derived(picks.length >= MAX_PICKS);

	function choose(code: string) {
		if (picks.includes(code) || full) return;
		onpick(code);
		query = '';
		active = 0;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			query = '';
			return;
		}
		if (!results.length) return;
		if (event.key === 'ArrowDown') active = (active + 1) % results.length;
		else if (event.key === 'ArrowUp') active = (active - 1 + results.length) % results.length;
		else if (event.key === 'Enter') choose(results[active].code);
		else return;
		event.preventDefault();
	}
</script>

<div class="search">
	<label for="{id}-input">Search for a country</label>
	<input
		id="{id}-input"
		type="text"
		role="combobox"
		autocomplete="off"
		spellcheck="false"
		aria-autocomplete="list"
		aria-expanded={results.length > 0}
		aria-controls="{id}-list"
		aria-activedescendant={results.length ? `${id}-${active}` : undefined}
		bind:value={query}
		oninput={() => (active = 0)}
		{onkeydown}
	/>
	{#if results.length}
		<ul id="{id}-list" role="listbox" aria-label="Matching countries">
			{#each results as country, i (country.code)}
				{@const picked = picks.includes(country.code)}
				<!-- The input handles the keys (combobox pattern), so the option needs no key handler. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id="{id}-{i}"
					role="option"
					tabindex="-1"
					aria-selected={i === active}
					aria-disabled={picked || full}
					class:active={i === active}
					onpointerdown={(event) => event.preventDefault()}
					onclick={() => choose(country.code)}
				>
					{country.name}
					{#if picked}<span class="muted">picked</span>{:else if full}<span class="muted">slots full</span>{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.search {
		position: relative;
		display: grid;
		gap: 0.2rem;
	}

	input {
		min-height: 44px;
		padding: 0.3rem 0.8rem;
		border: 2px solid var(--ink);
		border-radius: var(--rough-alt);
		color: var(--ink);
		font: inherit;
	}

	ul {
		position: absolute;
		top: 100%;
		right: 0;
		left: 0;
		z-index: 2;
		margin: 0.2rem 0 0;
		padding: 0.2rem;
		list-style: none;
		border: 1.5px solid var(--ink);
		border-radius: var(--rough-alt);
		background: var(--paper);
	}

	li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		min-height: 44px;
		align-items: center;
		padding: 0 0.6rem;
		cursor: pointer;
	}

	li.active {
		background: var(--line);
	}

	li[aria-disabled='true'] {
		cursor: default;
	}
</style>
```

- [ ] **Step 2: Write the slots component**

`src/lib/ui/PickSlots.svelte`:

```svelte
<script lang="ts">
	import { countries } from '#lib/game/countries';
	import { slotCount } from '#lib/game/picks';

	let { picks, onremove }: { picks: string[]; onremove: (code: string) => void } = $props();

	const names = new Map(countries.map((c) => [c.code, c.name]));
	const slots = $derived(Array.from({ length: slotCount(picks) }, (_, i) => picks[i] ?? null));
</script>

<ol class="slots" aria-label="Your picks">
	{#each slots as code, i (i)}
		<li>
			{#if code}
				<button class="slot filled" class:fourth={i === 3} onclick={() => onremove(code)}>
					<span class="n">{i + 1}</span>
					{names.get(code)}
					<span aria-hidden="true">×</span>
					<span class="sr-only">Remove</span>
				</button>
			{:else}
				<span class="slot empty" class:fourth={i === 3}>
					<span class="n">{i + 1}</span>
					{i === 3 ? 'Risk a 4th, ×3' : 'Empty'}
				</span>
			{/if}
		</li>
	{/each}
</ol>

<style>
	.slots {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.slot {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 44px;
		padding: 0.2rem 0.7rem;
		border-radius: var(--rough);
		font: inherit;
		text-align: left;
	}

	.filled {
		border: 2px solid var(--ink);
		background: var(--paper);
		color: var(--ink);
		cursor: pointer;
	}

	.empty {
		border: 2px dashed var(--line);
		color: var(--ink-muted);
	}

	.fourth {
		border-color: var(--accent);
		color: var(--accent);
	}

	.n {
		font-family: var(--font-hand);
		font-size: 1.4rem;
	}
</style>
```

- [ ] **Step 3: Check the types and commit**

```bash
npm run check
```

Expected: 0 errors.

```bash
git add src/lib/ui/CountrySearch.svelte src/lib/ui/PickSlots.svelte
git commit -m "feat: add the country search and the pick slots" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: The play page

**Files:**
- Create: `src/lib/ui/QuestionView.svelte`, `src/lib/ui/RevealView.svelte`, `src/lib/ui/Countdown.svelte`, `src/routes/play/+page.svelte`

- [ ] **Step 1: Write the question screen**

`src/lib/ui/QuestionView.svelte`:

```svelte
<script lang="ts">
	import type { PuzzleQuestion } from '#lib/api/types';
	import { category } from '#lib/game/categories';
	import { addPick, canLockIn, removePick, togglePick } from '#lib/game/picks';
	import { scoreHint } from '#lib/game/score';
	import CountrySearch from './CountrySearch.svelte';
	import PickSlots from './PickSlots.svelte';
	import WorldMap from './WorldMap.svelte';

	let {
		question,
		picks,
		busy,
		message,
		canRetry,
		onchange,
		onlockin,
		onretry
	}: {
		question: PuzzleQuestion;
		picks: string[];
		busy: boolean;
		message: string | null;
		canRetry: boolean;
		onchange: (picks: string[]) => void;
		onlockin: () => void;
		onretry: () => void;
	} = $props();
</script>

<article class="screen">
	<header>
		<span class="chip">{category(question.category).label}</span>
		<span class="muted">Question {question.question} of 3</span>
	</header>
	<h1>{question.prompt}</h1>
	<WorldMap picked={picks} onpick={(code) => onchange(togglePick(picks, code))} />
	<CountrySearch {picks} onpick={(code) => onchange(addPick(picks, code))} />
	<PickSlots {picks} onremove={(code) => onchange(removePick(picks, code))} />
	<p class="muted hint">{scoreHint(picks.length)}</p>
	{#if message}
		<div class="message" role="alert">
			<p>{message}</p>
			{#if canRetry}
				<button class="button" onclick={onretry} disabled={busy}>Retry</button>
			{/if}
		</div>
	{/if}
	<button class="button primary" onclick={onlockin} disabled={busy || !canLockIn(picks)}>
		{busy ? 'Locking in…' : 'Lock in'}
	</button>
</article>

<style>
	.screen {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.hint {
		margin: 0;
	}

	.message p {
		margin: 0 0 0.4rem;
	}
</style>
```

- [ ] **Step 2: Write the reveal screen**

`src/lib/ui/RevealView.svelte`:

```svelte
<script lang="ts">
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import type { PuzzleQuestion, Reveal } from '#lib/api/types';
	import { category } from '#lib/game/categories';
	import { countries } from '#lib/game/countries';
	import { bonusLine, formatScore, pickPoints, signed } from '#lib/game/score';
	import { formatDate } from '#lib/game/time';
	import WorldMap from './WorldMap.svelte';

	let {
		question,
		reveal,
		nextLabel,
		onnext
	}: { question: PuzzleQuestion; reveal: Reveal; nextLabel: string; onnext: () => void } = $props();

	const names = new Map(countries.map((c) => [c.code, c.name]));
	const nameOf = (code: string) => names.get(code) ?? code;

	const points = $derived(pickPoints(reveal));
	const bonus = $derived(bonusLine(reveal.multiplier));
	const picked = $derived(reveal.picks.map((p) => p.code));
	const answers = $derived(
		[...reveal.answers].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'en'))
	);
	const source = $derived(/^https:\/\//.test(reveal.source) ? new URL(reveal.source) : null);

	/** The question score counts up (spec section 9.4, item 3). */
	const shown = new Tween(0, { duration: prefersReducedMotion.current ? 0 : 700 });
	$effect(() => {
		shown.target = reveal.score;
	});
</script>

<article class="screen">
	<header>
		<span class="chip">{category(question.category).label}</span>
		<span class="muted">Question {question.question} of 3</span>
	</header>
	<h1>{question.prompt}</h1>
	<WorldMap {picked} answers={reveal.answers} />

	<ul class="picks">
		{#each reveal.picks as pick, i (pick.code)}
			<li class={pick.correct ? 'ok' : 'bad'}>
				<span aria-hidden="true">{pick.correct ? '✓' : '✗'}</span>
				<span class="sr-only">{pick.correct ? 'Correct:' : 'Wrong:'}</span>
				{nameOf(pick.code)}
				<span class="points">{signed(points[i])}</span>
			</li>
		{/each}
	</ul>
	{#if bonus}<p class="bonus">{bonus}</p>{/if}
	<p class="score hand">{formatScore(Math.round(shown.current))} <span class="muted">points</span></p>

	<section>
		<h2>All {answers.length} answers</h2>
		<p>
			{#each answers as code, i (code)}<span class:found={picked.includes(code)}>{nameOf(code)}</span
				>{i < answers.length - 1 ? ', ' : ''}{/each}
		</p>
		{#if reveal.note}<p>{reveal.note}</p>{/if}
		<p class="muted">
			{#if source}<a href={source.href} target="_blank" rel="noopener noreferrer"
					>Source: {source.hostname}</a
				>{/if}
			{#if reveal.asOf}· As of {formatDate(reveal.asOf)}{/if}
		</p>
	</section>

	<button class="button primary" onclick={onnext}>{nextLabel}</button>
</article>

<style>
	.screen {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.picks {
		display: grid;
		gap: 0.2rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 1.25rem;
	}

	.picks li {
		display: flex;
		gap: 0.5rem;
	}

	.points {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
	}

	.bonus,
	.score {
		margin: 0;
	}

	.score {
		font-size: 2.6rem;
	}

	.found {
		color: var(--ok);
		font-weight: bold;
	}
</style>
```

- [ ] **Step 3: Write the countdown**

`src/lib/ui/Countdown.svelte`:

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { formatCountdown, msToNextPuzzle } from '#lib/game/time';

	/** Called once when the next puzzle starts. */
	let { onzero }: { onzero?: () => void } = $props();

	let left = $state(msToNextPuzzle(new Date()));

	onMount(() => {
		const end = Date.now() + msToNextPuzzle(new Date());
		const timer = setInterval(() => {
			left = Math.max(0, end - Date.now());
			if (left === 0) {
				clearInterval(timer);
				onzero?.();
			}
		}, 1000);
		return () => clearInterval(timer);
	});
</script>

<span class="countdown">{formatCountdown(left)}</span>

<style>
	.countdown {
		font-variant-numeric: tabular-nums;
	}
</style>
```

- [ ] **Step 4: Write the play page**

`src/routes/play/+page.svelte`:

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api/client';
	import { load, loading, lockIn, next, type Play } from '#lib/game/play';
	import Countdown from '#lib/ui/Countdown.svelte';
	import QuestionView from '#lib/ui/QuestionView.svelte';
	import RevealView from '#lib/ui/RevealView.svelte';

	let play = $state<Play>(loading);
	let busy = $state(false);

	async function run(step: () => Promise<Play>) {
		busy = true;
		try {
			play = await step();
		} finally {
			busy = false;
		}
	}

	const start = () => run(() => load(api));
	const submit = () => run(() => lockIn(api, $state.snapshot(play)));
	const retry = () => (play.retry === 'lockIn' ? submit() : start());

	// After question 3, the results are on the home page.
	$effect(() => {
		if (play.phase.kind === 'done') void goto(resolve('/'), { replaceState: true });
	});

	onMount(start);
</script>

<svelte:head><title>Play · Wunderlost</title></svelte:head>

{#if play.phase.kind === 'loading' || play.phase.kind === 'done'}
	<p class="muted">Loading today's puzzle…</p>
{:else if play.phase.kind === 'failed'}
	<p class="message" role="alert">{play.message}</p>
	<p><button class="button" onclick={retry} disabled={busy}>Retry</button></p>
{:else if play.phase.kind === 'empty'}
	<p class="message">{play.message}</p>
	<p>Next puzzle in <Countdown onzero={start} /></p>
	<p><a class="button" href={resolve('/')}>Home</a></p>
{:else if play.puzzle && play.phase.kind === 'question'}
	<QuestionView
		question={play.puzzle.questions[play.phase.index]}
		picks={play.picks}
		{busy}
		message={play.message}
		canRetry={play.retry === 'lockIn'}
		onchange={(picks) => (play.picks = picks)}
		onlockin={submit}
		onretry={retry}
	/>
{:else if play.puzzle && play.phase.kind === 'reveal'}
	{@const question = play.puzzle.questions[play.phase.index]}
	{#if question.reveal}
		<RevealView
			{question}
			reveal={question.reveal}
			nextLabel={play.puzzle.questions.some((q) => !q.reveal) ? 'Next question' : 'See results'}
			onnext={() => (play = next($state.snapshot(play)))}
		/>
	{/if}
{/if}
```

- [ ] **Step 5: Check the types**

```bash
npm run check
npm test
```

Expected: 0 errors, and all tests pass.

- [ ] **Step 6: Play one question in the browser**

The controller does this step in a browser, not a subagent. The local stack from Task 10 must run, and `.env` must hold the local values.

```bash
npm run dev
```

Open `http://localhost:5173/play` at 375 × 812 px. Check each item. Write down each problem.

1. The map loads. It drags, it zooms with the buttons and the mouse wheel, and "Reset" goes back to the whole world.
2. A tap on a country fills the next slot, drops a pin and shows the label, for example "Greenland (Denmark)" on Greenland. A second tap on the same country removes it.
3. A dot keeps the same size at every zoom. At 1×, try the close pairs of roadmap note 11, for example Qatar and Bahrain. Also at 1×, tap Saudi Arabia near Qatar, and Serbia near Kosovo. Each tap must pick the country under the finger, not the dot country.
4. Look at the pins of Norway and Croatia. Write down each pin that is outside its country. Task 16 adds these to the playtest notes.
5. The search box finds "fr" → France. Arrow keys and Enter add a country. A picked country shows "picked".
6. The 4th slot appears only after 3 picks. A tap on a slot removes the pick.
7. "Lock in" works with 1 pick or more. The reveal shows each pick with ✓ +100 or ✗ −50, the bonus, the score that counts up, the map with the correct countries and an ink line, all answers, the note and the source link.

Fix every problem before the commit in Step 7. Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add src/lib/ui/QuestionView.svelte src/lib/ui/RevealView.svelte src/lib/ui/Countdown.svelte src/routes/play
git commit -m "feat: add the question and reveal screens" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 15: Home and results

**Files:**
- Create: `src/lib/ui/ShareBox.svelte`
- Modify: `src/routes/+page.svelte`

- [ ] **Step 1: Write the share box**

`src/lib/ui/ShareBox.svelte`:

```svelte
<script lang="ts">
	let { text }: { text: string } = $props();

	let box = $state<HTMLTextAreaElement>();
	let status = $state('');

	/** Copies the text. If the browser blocks the copy, selects the text (spec section 3.3). */
	async function share() {
		try {
			await navigator.clipboard.writeText(text);
			status = 'Copied. Paste it anywhere.';
		} catch {
			box?.focus();
			box?.select();
			status = 'Copy the selected text.';
		}
	}
</script>

<div class="share">
	<button class="button primary" onclick={share}>Share</button>
	<textarea
		bind:this={box}
		readonly
		rows={text.split('\n').length}
		aria-label="Share text"
		value={text}
	></textarea>
	<p class="muted" role="status">{status}</p>
</div>

<style>
	.share {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
	}

	textarea {
		width: 100%;
		padding: 0.5rem 0.7rem;
		resize: none;
		border: 1.5px dashed var(--line);
		border-radius: var(--rough-alt);
		color: var(--ink);
		font: 0.95rem/1.4 ui-monospace, 'Cascadia Mono', Menlo, monospace;
	}

	p {
		margin: 0;
		min-height: 1.4em;
	}
</style>
```

- [ ] **Step 2: Write the home page**

Replace `src/routes/+page.svelte`:

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { api } from '#lib/api/client';
	import type { Puzzle, Stats } from '#lib/api/types';
	import { category } from '#lib/game/categories';
	import { MESSAGES } from '#lib/game/play';
	import { formatScore } from '#lib/game/score';
	import { resultLines, shareText, totalScore } from '#lib/game/share';
	import { formatDate } from '#lib/game/time';
	import Countdown from '#lib/ui/Countdown.svelte';
	import ShareBox from '#lib/ui/ShareBox.svelte';

	type Home =
		| { kind: 'loading' }
		| { kind: 'failed' }
		| { kind: 'empty' }
		| { kind: 'ready'; puzzle: Puzzle; stats: Stats | null };

	let home = $state<Home>({ kind: 'loading' });

	async function load() {
		home = { kind: 'loading' };
		try {
			const puzzle = await api.getPuzzle();
			if (!puzzle) {
				home = { kind: 'empty' };
				return;
			}
			const finished = puzzle.questions.every((q) => q.reveal);
			home = { kind: 'ready', puzzle, stats: finished ? await api.getMyStats() : null };
		} catch (error) {
			console.error(error);
			home = { kind: 'failed' };
		}
	}

	onMount(load);
</script>

<svelte:head><title>Wunderlost</title></svelte:head>

{#if home.kind === 'loading'}
	<p class="muted">Loading today's puzzle…</p>
{:else if home.kind === 'failed'}
	<p class="message" role="alert">{MESSAGES.offline}</p>
	<p><button class="button" onclick={load}>Retry</button></p>
{:else if home.kind === 'empty'}
	<p class="message">{MESSAGES.empty}</p>
	<p>Next puzzle in <Countdown onzero={load} /></p>
{:else}
	{@const puzzle = home.puzzle}
	<section class="intro">
		<h1>Wunderlost #{puzzle.number}</h1>
		<p class="muted">{formatDate(puzzle.date)}</p>
	</section>

	{#if home.stats}
		<section class="results">
			<p class="total hand">{formatScore(totalScore(puzzle))} <span class="muted">points</span></p>
			<table>
				<tbody>
					{#each resultLines(puzzle) as line, i (i)}
						<tr>
							<th scope="row">{line.label}</th>
							<td>
								{#each [...line.marks] as mark, j (j)}<span class={mark === '✓' ? 'ok' : 'bad'}
										>{mark}</span
									>{/each}
							</td>
							<td>{line.multiplier}</td>
							<td class="num">{formatScore(line.score)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<ShareBox text={shareText(puzzle)} />
			<p>Streak: {home.stats.currentStreak} · Best streak: {home.stats.bestStreak}</p>
			<p>Next puzzle in <Countdown onzero={load} /></p>
		</section>
	{:else}
		{@const answered = puzzle.questions.filter((q) => q.reveal).length}
		<ol class="today">
			{#each puzzle.questions as q (q.question)}
				<li>
					<span class="chip">{category(q.category).label}</span>
					{#if q.reveal}<span class="muted">done</span>{/if}
				</li>
			{/each}
		</ol>
		<p><a class="button primary" href={resolve('/play')}>{answered ? 'Continue' : 'Play'}</a></p>
		<p><a class="button" href={resolve('/how-to-play')}>How to play</a></p>
	{/if}
{/if}

<style>
	.intro p,
	.results p {
		margin: 0.3rem 0;
	}

	.total {
		font-size: 3rem;
	}

	table {
		border-collapse: collapse;
		font-size: 1.2rem;
	}

	th,
	td {
		padding: 0.2rem 0.8rem 0.2rem 0;
		text-align: left;
	}

	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.today {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding-left: 1.5rem;
		font-size: 1.3rem;
	}
</style>
```

- [ ] **Step 3: Check the types and commit**

```bash
npm run check
npm test
```

Expected: 0 errors, and all tests pass.

```bash
git add src/lib/ui/ShareBox.svelte src/routes/+page.svelte
git commit -m "feat: add the home page, the results and the share box" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 16: Documents, all checks and the manual check

**Files:**
- Modify: `README.md`, `docs/plans/2026-11-27-phase-1-roadmap.md`

- [ ] **Step 1: Update the README**

In `README.md`, add these rows to the command table, after the `npm run test:db` row:

```markdown
| `npx supabase start` | Starts the full local Supabase stack (database, sign-in and API) for the game. |
| `npm run test:api` | Runs the game API tests against the local stack. Needs `npx supabase start`, the local content and `.env`. |
```

Add this section after the command table:

```markdown
## Play locally

1. Start the local stack: `npx supabase start`.
2. Write the content to the local database: `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run content:upload`.
3. Run `npx supabase status -o env`. Put `API_URL` and `PUBLISHABLE_KEY` in `.env` as `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY`. See `.env.example`. `npm test`, `npm run build` and `npm run dev` need these 2 values.
4. Start the site: `npm run dev`.
```

- [ ] **Step 2: Add notes to the roadmap**

In `docs/plans/2026-11-27-phase-1-roadmap.md`, add these items at the end of the list under "### Plan 6: Publishing":

```markdown
8. `npm test`, `npm run build` and `npm run dev` need `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Plan 4, decision 4). SvelteKit stops at the start when one is not set. Set both as repository variables, and give them to every workflow step that runs Vite or Vitest.
9. `npm run test:api` needs the full local stack (`npx supabase start`) and the countries in the local database. In GitHub Actions, run it after `supabase start` and a local content upload, or leave it out of the workflow.
10. After the first playtest, tune the map height on phones (`min-height` in `src/lib/ui/WorldMap.svelte`), the dot sizes (`DOT_PX`, `TAP_PX`) and the search rank (roadmap note 3 for Plan 4). If a pin is outside its country (Plan 4, Task 14, Step 6), replace the box centre in `pinPoints`.
```

- [ ] **Step 3: Run all checks**

```bash
npm test
npm run test:db
npm run test:api
npm run check
npm run content:check
npm run build
```

Expected: all tests pass, `svelte-check` finds 0 errors, `content:check` shows `0 errors`, and the build writes `build/` with `index.html`, `play.html`, `how-to-play.html`, `privacy.html` and `404.html`.

- [ ] **Step 4: Manual check of a full puzzle (spec section 12.4)**

The controller does this step in a browser. Use the built site:

```bash
npm run preview
```

Do the check at 375 × 812 px and at desktop width. If today's local puzzle already has plays from Task 14, clear the browser's site data first, so that the browser gets a new player.

1. Home shows "Wunderlost #N", the date, the 3 category chips, "Play" and "How to play".
2. Play all 3 questions. Use the map for one question, the search box and the keyboard only for one question, and 4 picks for one question.
3. After question 3, the home page shows the total, one line for each question, the share text, "Streak: 1 · Best streak: 1" and the countdown.
4. "Share" copies the text. The text has the format of spec section 3.3 and decision 2 of this plan.
5. Open `/play` again. It goes to the home page.
6. Stop the API with `docker stop supabase_kong_wunderlost`. Reload the home page. It shows the offline message and "Retry". Start the API with `docker start supabase_kong_wunderlost`. "Retry" loads the page.
7. The How to play and Privacy pages work at both widths. No page scrolls sideways at 375 px.

Write down each problem. Fix each problem, run the checks of Step 3 again, and commit the fix.

- [ ] **Step 5: Commit**

```bash
git add README.md docs/plans/2026-11-27-phase-1-roadmap.md
git commit -m "docs: add the local game commands and the notes for Plan 6" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.

## Changes after the reviews

Each task got a spec review and a quality review. These changes differ from the tasks above:

1. Task 8: the box centre was outside the land for 13 countries (for example Norway, Chile and Vietnam). `pinPoints` now keeps the box centre only when it is inside the largest part. Otherwise it takes the grid point that is farthest inside the part. A test checks every country on the real map (commit ea27c1c).
2. Task 8: `map.test.ts` imports `static/map/world.json`, because the project has no Node types for `node:fs`.
3. Task 10: `signedIn()` kept the first sign-in for the life of the page, so a lost session never came back. Now only a sign-in in progress is shared (commit 6db31af, with a unit test that uses a fake client).
4. Task 12: `tsconfig.json` maps `#lib/*` to `./src/lib/*`, because `svelte-check` did not find `#lib` imports with no file extension.
5. Tasks 14 and 15: each countdown is in a `{#key}` block, so a reload at 00:00 UTC that finds no puzzle starts a new countdown. `run()` on the play page does nothing while a step is busy.
6. Task 14: focus moves to the heading of each new question and reveal. The reveal score has a screen-reader text with the final value, and it starts at the final value when the player prefers reduced motion. A `{#key}` block on the date and the question number gives each question a new map and search box (commit 0a666b3).
7. Final review: the Supabase client no longer reads a session from the page URL, so a crafted link cannot replace a player's session. The Privacy page names the IP address and the browser name that Supabase Auth keeps for each sign-in. The reveal outline shows at once when the player prefers reduced motion.
