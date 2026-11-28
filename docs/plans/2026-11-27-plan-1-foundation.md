# Plan 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make a SvelteKit app that builds, with the country list, country search and the two content commands `content:check` and `content:schedule`.

**Architecture:** A static SvelteKit app (adapter-static, all pages prerendered). The country list is one JSON file, `content/countries.json`, used by the app and by the scripts. The content scripts are plain JavaScript ES modules with JSDoc types. Each script has a pure module with tests and a small command-line file that reads and writes the files.

**Tech Stack:** SvelteKit 3, Svelte 5, TypeScript 6, Vite 8, Vitest 5, Node 22, `i18n-iso-countries` 7.14.0 (tests only).

- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md)
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md)

---

## Rules for this plan

1. Work in `/path/to/wunderlost` on the `main` branch. Run every command from this folder.
2. The local Git config already sets the author to `Wunderlost <wunderlost-game@users.noreply.github.com>`. Do not change it.
3. End every commit message with this line, after a blank line:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. Never commit `.env` or other files with secrets.
5. Node 22 on this machine cannot run TypeScript files. Write scripts in `scripts/` as `.js` ES modules with JSDoc types. App code in `src/` is TypeScript.
6. Each test must fail on an assertion before you write the code. An import error or a syntax error does not count. For this reason, each task first makes a stub that exports the function with the wrong result.
7. Use `rm` only with the full absolute path.

## File structure

| File | Responsibility |
|---|---|
| `vite.config.ts` | SvelteKit plugin, static adapter with `404.html` fallback, Vitest projects |
| `src/routes/+layout.ts` | Prerenders all pages |
| `README.md` | Short project description and commands |
| `content/countries.json` | The 197 countries: code, name, aliases. Single source for the app and the database. |
| `scripts/content/countries.test.js` | Checks the country list |
| `src/lib/game/countries.ts` | Typed export of the country list for the app |
| `src/lib/game/search.ts` | Text normalization and country search |
| `src/lib/game/search.test.ts` | Search tests |
| `scripts/content/validate.js` | Question rules of spec section 7. Exports `CATEGORIES`. |
| `scripts/content/validate.test.js` | Question rule tests |
| `scripts/content/load.js` | Reads the country list and the question files |
| `scripts/content/check.js` | Command for `npm run content:check` |
| `scripts/content/schedule.js` | Adds puzzle days to a schedule |
| `scripts/content/schedule.test.js` | Schedule tests |
| `scripts/content/make-schedule.js` | Command for `npm run content:schedule` |
| `content/schedule.json` | The puzzle days. Starts as `[]`. |

---

### Task 1: Scaffold the SvelteKit app

**Files:**
- Create: everything that `sv create` makes
- Create: `src/routes/+layout.ts`
- Modify: `vite.config.ts`, `README.md`
- Delete: `src/lib/vitest-examples/`

- [ ] **Step 1: Run the scaffold command**

The repo already has `docs/`. The `--no-dir-check` flag lets `sv` write into a folder that is not empty. It does not change `docs/`.

```bash
npx --yes sv@1.7.1 create --template minimal --types ts --add vitest="usages:unit" sveltekit-adapter="adapter:static" --install npm --no-dir-check .
```

Expected: the output ends with `You're all set!`. Then run:

```bash
git status --short
```

Expected:

```
?? .gitignore
?? .npmrc
?? .vscode/
?? README.md
?? package-lock.json
?? package.json
?? src/
?? static/
?? tsconfig.json
?? vite.config.ts
```

- [ ] **Step 2: Remove the example tests**

```bash
rm -r /path/to/wunderlost/src/lib/vitest-examples
```

- [ ] **Step 3: Prerender all pages**

Create `src/routes/+layout.ts`:

```ts
export const prerender = true;
```

- [ ] **Step 4: Set the adapter fallback and the test folders**

Replace `vite.config.ts` with this content. Only two lines change from the generated file: `adapter({ fallback: '404.html' })` and the `include` list, which adds `scripts/**/*.test.js`.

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
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
```

- [ ] **Step 5: Replace the README**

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
| `npm run content:check` | Checks the questions in `content/questions/`. |
| `npm run content:schedule` | Adds puzzle days to `content/schedule.json`. |

## Documents

- Design: `docs/specs/`
- Build plans: `docs/plans/`
````

- [ ] **Step 6: Check and build**

```bash
npm run check
```

Expected: the last line has `0 ERRORS 0 WARNINGS`.

```bash
npm run build && ls build
```

Expected: `Wrote site to "build"`, and `build` has `404.html`, `_app`, `index.html` and `robots.txt`.

Do not run `npm test` yet. Vitest stops with "No test files found" until Task 2 adds a test.

- [ ] **Step 7: Commit**

```bash
git add .gitignore .npmrc .vscode package.json package-lock.json README.md src static tsconfig.json vite.config.ts
git commit -m "chore: scaffold the SvelteKit app" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Country list

**Files:**
- Create: `content/countries.json`
- Test: `scripts/content/countries.test.js`
- Modify: `package.json`, `package-lock.json` (new dev dependency)

- [ ] **Step 1: Add the ISO code library for the test**

```bash
npm install --save-dev i18n-iso-countries@7.14.0
```

- [ ] **Step 2: Write the test**

Create `scripts/content/countries.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import iso from 'i18n-iso-countries';

/** @type {{ code: string, name: string, aliases: string[] }[]} */
const countries = JSON.parse(readFileSync('content/countries.json', 'utf8'));

describe('content/countries.json', () => {
	it('has the 197 countries of spec section 5', () => {
		expect(countries).toHaveLength(197);
	});

	it('uses unique codes that are ISO 3166-1 alpha-3, or XKX for Kosovo', () => {
		const codes = countries.map((c) => c.code);
		expect(new Set(codes).size).toBe(codes.length);
		expect(codes.filter((code) => code !== 'XKX' && !iso.alpha3ToAlpha2(code))).toEqual([]);
		expect(codes).toContain('XKX');
	});

	it('uses each name and alias only once, ignoring case and accents', () => {
		const labels = countries.flatMap((c) => [c.name, ...c.aliases]).map((s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
		expect(labels.filter((label, i) => labels.indexOf(label) !== i)).toEqual([]);
	});

	it('has the 4 non-UN countries and no Western Sahara', () => {
		const codes = countries.map((c) => c.code);
		expect(codes).toEqual(expect.arrayContaining(['VAT', 'PSE', 'XKX', 'TWN']));
		expect(codes).not.toContain('ESH');
	});
});
```

- [ ] **Step 3: Make an empty list and run the test**

Create `content/countries.json`:

```json
[]
```

```bash
npx vitest run scripts/content/countries.test.js
```

Expected: `Tests  3 failed | 1 passed (4)`. The first failure is `AssertionError: expected [] to have a length of 197 but got +0`.

- [ ] **Step 4: Write the full list**

Replace `content/countries.json` with this content. It has the 193 UN members, then Vatican City, Palestine, Kosovo and Taiwan.

```json
[
{"code":"AFG","name":"Afghanistan","aliases":[]},
{"code":"ALB","name":"Albania","aliases":[]},
{"code":"DZA","name":"Algeria","aliases":[]},
{"code":"AND","name":"Andorra","aliases":[]},
{"code":"AGO","name":"Angola","aliases":[]},
{"code":"ATG","name":"Antigua and Barbuda","aliases":["Antigua","Barbuda"]},
{"code":"ARG","name":"Argentina","aliases":[]},
{"code":"ARM","name":"Armenia","aliases":[]},
{"code":"AUS","name":"Australia","aliases":[]},
{"code":"AUT","name":"Austria","aliases":[]},
{"code":"AZE","name":"Azerbaijan","aliases":[]},
{"code":"BHS","name":"Bahamas","aliases":["The Bahamas"]},
{"code":"BHR","name":"Bahrain","aliases":[]},
{"code":"BGD","name":"Bangladesh","aliases":[]},
{"code":"BRB","name":"Barbados","aliases":[]},
{"code":"BLR","name":"Belarus","aliases":[]},
{"code":"BEL","name":"Belgium","aliases":[]},
{"code":"BLZ","name":"Belize","aliases":[]},
{"code":"BEN","name":"Benin","aliases":[]},
{"code":"BTN","name":"Bhutan","aliases":[]},
{"code":"BOL","name":"Bolivia","aliases":[]},
{"code":"BIH","name":"Bosnia and Herzegovina","aliases":["Bosnia","Herzegovina"]},
{"code":"BWA","name":"Botswana","aliases":[]},
{"code":"BRA","name":"Brazil","aliases":["Brasil"]},
{"code":"BRN","name":"Brunei","aliases":[]},
{"code":"BGR","name":"Bulgaria","aliases":[]},
{"code":"BFA","name":"Burkina Faso","aliases":[]},
{"code":"BDI","name":"Burundi","aliases":[]},
{"code":"CPV","name":"Cape Verde","aliases":["Cabo Verde"]},
{"code":"KHM","name":"Cambodia","aliases":[]},
{"code":"CMR","name":"Cameroon","aliases":[]},
{"code":"CAN","name":"Canada","aliases":[]},
{"code":"CAF","name":"Central African Republic","aliases":["CAR"]},
{"code":"TCD","name":"Chad","aliases":[]},
{"code":"CHL","name":"Chile","aliases":[]},
{"code":"CHN","name":"China","aliases":["PRC","People's Republic of China"]},
{"code":"COL","name":"Colombia","aliases":[]},
{"code":"COM","name":"Comoros","aliases":[]},
{"code":"COG","name":"Republic of the Congo","aliases":["Congo","Congo-Brazzaville"]},
{"code":"CRI","name":"Costa Rica","aliases":[]},
{"code":"CIV","name":"Côte d'Ivoire","aliases":["Ivory Coast"]},
{"code":"HRV","name":"Croatia","aliases":[]},
{"code":"CUB","name":"Cuba","aliases":[]},
{"code":"CYP","name":"Cyprus","aliases":[]},
{"code":"CZE","name":"Czechia","aliases":["Czech Republic"]},
{"code":"PRK","name":"North Korea","aliases":["DPRK","Democratic People's Republic of Korea"]},
{"code":"COD","name":"DR Congo","aliases":["Democratic Republic of the Congo","DRC","Congo-Kinshasa"]},
{"code":"DNK","name":"Denmark","aliases":[]},
{"code":"DJI","name":"Djibouti","aliases":[]},
{"code":"DMA","name":"Dominica","aliases":[]},
{"code":"DOM","name":"Dominican Republic","aliases":[]},
{"code":"ECU","name":"Ecuador","aliases":[]},
{"code":"EGY","name":"Egypt","aliases":[]},
{"code":"SLV","name":"El Salvador","aliases":[]},
{"code":"GNQ","name":"Equatorial Guinea","aliases":[]},
{"code":"ERI","name":"Eritrea","aliases":[]},
{"code":"EST","name":"Estonia","aliases":[]},
{"code":"SWZ","name":"Eswatini","aliases":["Swaziland"]},
{"code":"ETH","name":"Ethiopia","aliases":[]},
{"code":"FJI","name":"Fiji","aliases":[]},
{"code":"FIN","name":"Finland","aliases":[]},
{"code":"FRA","name":"France","aliases":[]},
{"code":"GAB","name":"Gabon","aliases":[]},
{"code":"GMB","name":"Gambia","aliases":["The Gambia"]},
{"code":"GEO","name":"Georgia","aliases":[]},
{"code":"DEU","name":"Germany","aliases":["Deutschland"]},
{"code":"GHA","name":"Ghana","aliases":[]},
{"code":"GRC","name":"Greece","aliases":["Hellas"]},
{"code":"GRD","name":"Grenada","aliases":[]},
{"code":"GTM","name":"Guatemala","aliases":[]},
{"code":"GIN","name":"Guinea","aliases":[]},
{"code":"GNB","name":"Guinea-Bissau","aliases":[]},
{"code":"GUY","name":"Guyana","aliases":[]},
{"code":"HTI","name":"Haiti","aliases":[]},
{"code":"HND","name":"Honduras","aliases":[]},
{"code":"HUN","name":"Hungary","aliases":[]},
{"code":"ISL","name":"Iceland","aliases":[]},
{"code":"IND","name":"India","aliases":[]},
{"code":"IDN","name":"Indonesia","aliases":[]},
{"code":"IRN","name":"Iran","aliases":["Persia"]},
{"code":"IRQ","name":"Iraq","aliases":[]},
{"code":"IRL","name":"Ireland","aliases":["Eire"]},
{"code":"ISR","name":"Israel","aliases":[]},
{"code":"ITA","name":"Italy","aliases":[]},
{"code":"JAM","name":"Jamaica","aliases":[]},
{"code":"JPN","name":"Japan","aliases":[]},
{"code":"JOR","name":"Jordan","aliases":[]},
{"code":"KAZ","name":"Kazakhstan","aliases":[]},
{"code":"KEN","name":"Kenya","aliases":[]},
{"code":"KIR","name":"Kiribati","aliases":[]},
{"code":"KWT","name":"Kuwait","aliases":[]},
{"code":"KGZ","name":"Kyrgyzstan","aliases":[]},
{"code":"LAO","name":"Laos","aliases":[]},
{"code":"LVA","name":"Latvia","aliases":[]},
{"code":"LBN","name":"Lebanon","aliases":[]},
{"code":"LSO","name":"Lesotho","aliases":[]},
{"code":"LBR","name":"Liberia","aliases":[]},
{"code":"LBY","name":"Libya","aliases":[]},
{"code":"LIE","name":"Liechtenstein","aliases":[]},
{"code":"LTU","name":"Lithuania","aliases":[]},
{"code":"LUX","name":"Luxembourg","aliases":[]},
{"code":"MDG","name":"Madagascar","aliases":[]},
{"code":"MWI","name":"Malawi","aliases":[]},
{"code":"MYS","name":"Malaysia","aliases":[]},
{"code":"MDV","name":"Maldives","aliases":[]},
{"code":"MLI","name":"Mali","aliases":[]},
{"code":"MLT","name":"Malta","aliases":[]},
{"code":"MHL","name":"Marshall Islands","aliases":[]},
{"code":"MRT","name":"Mauritania","aliases":[]},
{"code":"MUS","name":"Mauritius","aliases":[]},
{"code":"MEX","name":"Mexico","aliases":[]},
{"code":"FSM","name":"Micronesia","aliases":["Federated States of Micronesia"]},
{"code":"MDA","name":"Moldova","aliases":[]},
{"code":"MCO","name":"Monaco","aliases":[]},
{"code":"MNG","name":"Mongolia","aliases":[]},
{"code":"MNE","name":"Montenegro","aliases":[]},
{"code":"MAR","name":"Morocco","aliases":[]},
{"code":"MOZ","name":"Mozambique","aliases":[]},
{"code":"MMR","name":"Myanmar","aliases":["Burma"]},
{"code":"NAM","name":"Namibia","aliases":[]},
{"code":"NRU","name":"Nauru","aliases":[]},
{"code":"NPL","name":"Nepal","aliases":[]},
{"code":"NLD","name":"Netherlands","aliases":["Holland"]},
{"code":"NZL","name":"New Zealand","aliases":["Aotearoa"]},
{"code":"NIC","name":"Nicaragua","aliases":[]},
{"code":"NER","name":"Niger","aliases":[]},
{"code":"NGA","name":"Nigeria","aliases":[]},
{"code":"MKD","name":"North Macedonia","aliases":["Macedonia"]},
{"code":"NOR","name":"Norway","aliases":[]},
{"code":"OMN","name":"Oman","aliases":[]},
{"code":"PAK","name":"Pakistan","aliases":[]},
{"code":"PLW","name":"Palau","aliases":[]},
{"code":"PAN","name":"Panama","aliases":[]},
{"code":"PNG","name":"Papua New Guinea","aliases":["PNG"]},
{"code":"PRY","name":"Paraguay","aliases":[]},
{"code":"PER","name":"Peru","aliases":[]},
{"code":"PHL","name":"Philippines","aliases":[]},
{"code":"POL","name":"Poland","aliases":[]},
{"code":"PRT","name":"Portugal","aliases":[]},
{"code":"QAT","name":"Qatar","aliases":[]},
{"code":"KOR","name":"South Korea","aliases":["Korea","Republic of Korea"]},
{"code":"ROU","name":"Romania","aliases":[]},
{"code":"RUS","name":"Russia","aliases":["Russian Federation"]},
{"code":"RWA","name":"Rwanda","aliases":[]},
{"code":"KNA","name":"Saint Kitts and Nevis","aliases":["St Kitts and Nevis"]},
{"code":"LCA","name":"Saint Lucia","aliases":["St Lucia"]},
{"code":"VCT","name":"Saint Vincent and the Grenadines","aliases":["St Vincent and the Grenadines"]},
{"code":"WSM","name":"Samoa","aliases":[]},
{"code":"SMR","name":"San Marino","aliases":[]},
{"code":"STP","name":"São Tomé and Príncipe","aliases":[]},
{"code":"SAU","name":"Saudi Arabia","aliases":[]},
{"code":"SEN","name":"Senegal","aliases":[]},
{"code":"SRB","name":"Serbia","aliases":[]},
{"code":"SYC","name":"Seychelles","aliases":[]},
{"code":"SLE","name":"Sierra Leone","aliases":[]},
{"code":"SGP","name":"Singapore","aliases":[]},
{"code":"SVK","name":"Slovakia","aliases":[]},
{"code":"SVN","name":"Slovenia","aliases":[]},
{"code":"SLB","name":"Solomon Islands","aliases":[]},
{"code":"SOM","name":"Somalia","aliases":[]},
{"code":"ZAF","name":"South Africa","aliases":[]},
{"code":"SSD","name":"South Sudan","aliases":[]},
{"code":"ESP","name":"Spain","aliases":["España"]},
{"code":"LKA","name":"Sri Lanka","aliases":["Ceylon"]},
{"code":"SDN","name":"Sudan","aliases":[]},
{"code":"SUR","name":"Suriname","aliases":[]},
{"code":"SWE","name":"Sweden","aliases":[]},
{"code":"CHE","name":"Switzerland","aliases":[]},
{"code":"SYR","name":"Syria","aliases":[]},
{"code":"TJK","name":"Tajikistan","aliases":[]},
{"code":"TZA","name":"Tanzania","aliases":[]},
{"code":"THA","name":"Thailand","aliases":["Siam"]},
{"code":"TLS","name":"Timor-Leste","aliases":["East Timor"]},
{"code":"TGO","name":"Togo","aliases":[]},
{"code":"TON","name":"Tonga","aliases":[]},
{"code":"TTO","name":"Trinidad and Tobago","aliases":["Trinidad","Tobago"]},
{"code":"TUN","name":"Tunisia","aliases":[]},
{"code":"TUR","name":"Turkey","aliases":["Türkiye"]},
{"code":"TKM","name":"Turkmenistan","aliases":[]},
{"code":"TUV","name":"Tuvalu","aliases":[]},
{"code":"UGA","name":"Uganda","aliases":[]},
{"code":"UKR","name":"Ukraine","aliases":[]},
{"code":"ARE","name":"United Arab Emirates","aliases":["UAE","Emirates"]},
{"code":"GBR","name":"United Kingdom","aliases":["UK","Britain","Great Britain","England","Scotland","Wales","Northern Ireland"]},
{"code":"USA","name":"United States","aliases":["USA","US","America","United States of America"]},
{"code":"URY","name":"Uruguay","aliases":[]},
{"code":"UZB","name":"Uzbekistan","aliases":[]},
{"code":"VUT","name":"Vanuatu","aliases":[]},
{"code":"VEN","name":"Venezuela","aliases":[]},
{"code":"VNM","name":"Vietnam","aliases":["Viet Nam"]},
{"code":"YEM","name":"Yemen","aliases":[]},
{"code":"ZMB","name":"Zambia","aliases":[]},
{"code":"ZWE","name":"Zimbabwe","aliases":[]},
{"code":"VAT","name":"Vatican City","aliases":["Holy See","Vatican"]},
{"code":"PSE","name":"Palestine","aliases":["State of Palestine"]},
{"code":"XKX","name":"Kosovo","aliases":[]},
{"code":"TWN","name":"Taiwan","aliases":["Chinese Taipei"]}
]
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run scripts/content/countries.test.js
```

Expected: `Tests  4 passed (4)`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json content/countries.json scripts/content/countries.test.js
git commit -m "feat: add the list of 197 countries" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Country search

Spec section 5, item 6, and section 3.2, item 2: search needs 2 or more letters and ignores case and accents. An exact match comes first, so every country is the first result for its own name.

**Files:**
- Create: `src/lib/game/countries.ts`, `src/lib/game/search.ts`
- Test: `src/lib/game/search.test.ts`

- [ ] **Step 1: Export the typed country list**

Create `src/lib/game/countries.ts`:

```ts
import data from '../../../content/countries.json';

export type Country = { code: string; name: string; aliases: string[] };

/** The 197 countries of the game, from content/countries.json. */
export const countries: readonly Country[] = data;
```

- [ ] **Step 2: Write the test**

Create `src/lib/game/search.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { countries } from './countries';
import { normalize, searchCountries } from './search';

const codes = (query: string) => searchCountries(query, countries).map((c) => c.code);

describe('normalize', () => {
	it('ignores case, accents and punctuation', () => {
		expect(normalize('  Côte d’Ivoire ')).toBe('cote d ivoire');
		expect(normalize('São Tomé and Príncipe')).toBe('sao tome and principe');
		expect(normalize('Guinea-Bissau')).toBe('guinea bissau');
	});
});

describe('searchCountries', () => {
	it('needs at least 2 letters', () => {
		expect(codes('')).toEqual([]);
		expect(codes('f')).toEqual([]);
		expect(codes('fr')).toContain('FRA');
	});

	it('finds names, ignoring case and accents', () => {
		expect(codes('FRANCE')).toEqual(['FRA']);
		expect(codes('cote')[0]).toBe('CIV');
		expect(codes('turkiye')).toEqual(['TUR']);
	});

	it('finds aliases', () => {
		expect(codes('usa')[0]).toBe('USA');
		expect(codes('holland')).toEqual(['NLD']);
		expect(codes('burma')).toEqual(['MMR']);
		expect(codes('ivory coast')).toEqual(['CIV']);
		expect(codes('czech republic')).toEqual(['CZE']);
		expect(codes('swaziland')).toEqual(['SWZ']);
		expect(codes('uk')[0]).toBe('GBR');
	});

	it('puts an exact match first, then prefix matches, then other matches', () => {
		expect(codes('niger')).toEqual(['NER', 'NGA']);
		expect(codes('guinea')).toEqual(['GIN', 'GNB', 'GNQ', 'PNG']);
		expect(codes('sudan')).toEqual(['SDN', 'SSD']);
		expect(codes('korea')).toEqual(['KOR', 'PRK']);
		expect(codes('congo')).toEqual(['COG', 'COD']);
	});

	it('gives every country as the first result for its own name', () => {
		const misses = countries.filter((c) => codes(c.name)[0] !== c.code).map((c) => c.code);
		expect(misses).toEqual([]);
	});
});
```

- [ ] **Step 3: Write a stub**

Create `src/lib/game/search.ts`:

```ts
import type { Country } from './countries';

export function normalize(text: string): string {
	return text;
}

export function searchCountries(query: string, list: readonly Country[]): Country[] {
	return [];
}
```

- [ ] **Step 4: Run the test**

```bash
npx vitest run src/lib/game
```

Expected: `Tests  6 failed (6)`. Each failure is an `AssertionError`, for example `expected [] to deeply equal [ 'FRA' ]`.

- [ ] **Step 5: Write the search**

Replace `src/lib/game/search.ts` with:

```ts
import type { Country } from './countries';

/** Lowercase, no accents, and one space for each run of other characters. */
export function normalize(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/** 0 for an exact match, 1 for a prefix match, 2 for another match, -1 for no match. */
function rank(labels: string[], q: string): number {
	if (labels.includes(q)) return 0;
	if (labels.some((label) => label.startsWith(q))) return 1;
	if (labels.some((label) => label.includes(q))) return 2;
	return -1;
}

/**
 * Countries whose name or alias contains the query, best match first.
 * Each rank group is in name order. A query needs at least 2 letters.
 */
export function searchCountries(query: string, list: readonly Country[]): Country[] {
	const q = normalize(query);
	if (q.length < 2) return [];
	return list
		.map((country) => ({ country, rank: rank([country.name, ...country.aliases].map(normalize), q) }))
		.filter((found) => found.rank >= 0)
		.sort((a, b) => a.rank - b.rank || a.country.name.localeCompare(b.country.name, 'en'))
		.map((found) => found.country);
}
```

- [ ] **Step 6: Run the test and the type check**

```bash
npx vitest run src/lib/game
```

Expected: `Tests  6 passed (6)`.

```bash
npm run check
```

Expected: `0 ERRORS 0 WARNINGS`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/game
git commit -m "feat: add country search" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Content check

Spec section 7, step 2. The check also rejects a missing `id` and a `status` that is not `draft` or `approved` (roadmap decision 4).

**Files:**
- Create: `scripts/content/validate.js`, `scripts/content/load.js`, `scripts/content/check.js`
- Test: `scripts/content/validate.test.js`
- Modify: `package.json` (script `content:check`)

- [ ] **Step 1: Write the test**

Create `scripts/content/validate.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { validateQuestions } from './validate.js';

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

	it('rejects a missing source', () => {
		expect(validateQuestions([question({ source: '' })], codes)).toEqual([
			'food-test: source is missing'
		]);
	});

	it('rejects a missing id, and an id or a prompt that is not unique', () => {
		expect(validateQuestions([question({ id: '' })], codes)).toEqual([': id is missing']);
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
	});

	it('rejects a status that is not draft or approved', () => {
		expect(validateQuestions([question({ status: 'aproved' })], codes)).toEqual([
			'food-test: status must be draft or approved'
		]);
	});
});
```

- [ ] **Step 2: Write a stub**

Create `scripts/content/validate.js`:

```js
/**
 * @typedef {{ id: string, category: string, difficulty: number, prompt: string, answers: string[],
 *   note: string, source: string, asOf: string, status: string }} Question
 */

/**
 * @param {Question[]} questions
 * @param {Set<string>} countryCodes
 * @returns {string[]}
 */
export function validateQuestions(questions, countryCodes) {
	return [];
}
```

- [ ] **Step 3: Run the test**

```bash
npx vitest run scripts/content/validate.test.js
```

Expected: `Tests  7 failed | 1 passed (8)`. The passing test is "accepts a valid question". Each failure is an `AssertionError`.

- [ ] **Step 4: Write the rules**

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
		const fail = (/** @type {string} */ message) => errors.push(`${q.id}: ${message}`);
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
		if (!/^https?:\/\/\S+$/.test(q.source ?? '')) fail('source is missing');
		const answers = q.answers ?? [];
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
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run scripts/content/validate.test.js
```

Expected: `Tests  8 passed (8)`.

- [ ] **Step 6: Write the file reader and the command**

Create `scripts/content/load.js`:

```js
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Reads content/countries.json and every file in content/questions/.
 * @param {string} dir The content folder.
 */
export function loadContent(dir) {
	/** @type {{ code: string, name: string, aliases: string[] }[]} */
	const countries = JSON.parse(readFileSync(join(dir, 'countries.json'), 'utf8'));
	const questionDir = join(dir, 'questions');
	const files = existsSync(questionDir)
		? readdirSync(questionDir).filter((f) => f.endsWith('.json')).sort()
		: [];
	/** @type {import('./validate.js').Question[]} */
	const questions = files.flatMap((f) => JSON.parse(readFileSync(join(questionDir, f), 'utf8')));
	return { countries, questions };
}
```

Create `scripts/content/check.js`:

```js
import { loadContent } from './load.js';
import { validateQuestions } from './validate.js';

const { countries, questions } = loadContent('content');
const errors = validateQuestions(questions, new Set(countries.map((c) => c.code)));
for (const error of errors) console.error(error);
const approved = questions.filter((q) => q.status === 'approved').length;
console.log(`${questions.length} questions, ${approved} approved, ${errors.length} errors`);
process.exitCode = errors.length ? 1 : 0;
```

Add this line to `"scripts"` in `package.json`, after `"test"`:

```json
"content:check": "node scripts/content/check.js"
```

- [ ] **Step 7: Try the command**

```bash
npm run content:check
```

Expected: `0 questions, 0 approved, 0 errors`.

Then try a bad question:

```bash
mkdir -p content/questions
printf '[{"id":"sports-bad","category":"sports","difficulty":1,"prompt":"Bad","answers":["FRA"],"note":"","source":"https://example.org","asOf":"2026-11-27","status":"draft"}]\n' > content/questions/sports.json
npm run content:check; echo "exit $?"
```

Expected: `sports-bad: needs 4 to 20 answers, has 1`, then `1 questions, 0 approved, 1 errors`, then `exit 1`.

Remove the test file:

```bash
rm /path/to/wunderlost/content/questions/sports.json
```

- [ ] **Step 8: Commit**

```bash
git add package.json scripts/content/validate.js scripts/content/validate.test.js scripts/content/load.js scripts/content/check.js
git commit -m "feat: add the content check" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Puzzle schedule

Spec section 7, step 4, and roadmap decisions 2 and 3:

- Each new day has questions of difficulty 1, 2 and 3, in that order, from 3 different categories.
- It never uses a question twice and uses only approved questions.
- It prefers the categories that were used least recently.
- It continues the day after the last scheduled day, or starts today when the schedule is empty or ends in the past.
- The day number counts days from the first puzzle, so it is unique.
- It stops when the approved questions cannot fill another day.
- The command warns when fewer than 7 future days have a puzzle.

**Files:**
- Create: `scripts/content/schedule.js`, `scripts/content/make-schedule.js`, `content/schedule.json`
- Test: `scripts/content/schedule.test.js`
- Modify: `package.json` (script `content:schedule`)

- [ ] **Step 1: Write the test**

Create `scripts/content/schedule.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { addDays, planSchedule } from './schedule.js';
import { CATEGORIES } from './validate.js';

/**
 * @param {string} category
 * @param {number} difficulty
 * @param {string} [status]
 */
function question(category, difficulty, status = 'approved') {
	return {
		id: `${category}-${difficulty}`,
		category,
		difficulty,
		prompt: `${category} ${difficulty}`,
		answers: ['FRA', 'DEU', 'ITA', 'ESP'],
		note: '',
		source: 'https://example.org',
		asOf: '2026-11-27',
		status
	};
}

/** One approved question for each category and difficulty: 18 questions, enough for 6 days. */
const all = CATEGORIES.flatMap((category) => [1, 2, 3].map((d) => question(category, d)));
const byId = new Map(all.map((q) => [q.id, q]));
/** @param {{ questions: string[] }} day */
const categories = (day) => day.questions.map((id) => byId.get(id)?.category);
const today = '2026-12-01';

describe('addDays', () => {
	it('adds days across the end of a month and a year', () => {
		expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
	});
});

describe('planSchedule', () => {
	it('fills one day for each 3 questions while it can', () => {
		const { added, unused } = planSchedule({ schedule: [], questions: all, today });
		expect(added).toHaveLength(6);
		expect(unused).toBe(0);
	});

	it('gives each day 3 different categories, with difficulty 1, 2 and 3 in that order', () => {
		const { added } = planSchedule({ schedule: [], questions: all, today });
		expect(added).not.toEqual([]);
		for (const day of added) {
			expect(new Set(categories(day)).size).toBe(3);
			expect(day.questions.map((id) => byId.get(id)?.difficulty)).toEqual([1, 2, 3]);
		}
	});

	it('never uses a question twice, including questions already in the schedule', () => {
		const schedule = [{ date: today, number: 1, questions: ['food-1', 'animals-2', 'sports-3'] }];
		const { schedule: result } = planSchedule({ schedule, questions: all, today });
		const ids = result.flatMap((day) => day.questions);
		expect(result.length).toBeGreaterThan(1);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('uses only approved questions', () => {
		const questions = all.map((q) => (q.id === 'food-1' ? { ...q, status: 'draft' } : q));
		const ids = planSchedule({ schedule: [], questions, today }).added.flatMap((d) => d.questions);
		expect(ids).not.toEqual([]);
		expect(ids).not.toContain('food-1');
	});

	it('starts today with number 1 when the schedule is empty', () => {
		const { added } = planSchedule({ schedule: [], questions: all, today });
		expect(added.slice(0, 2).map((d) => [d.date, d.number])).toEqual([
			['2026-12-01', 1],
			['2026-12-02', 2]
		]);
	});

	it('continues the day after the last scheduled day', () => {
		const schedule = [
			{ date: '2026-12-01', number: 1, questions: ['food-1', 'animals-2', 'sports-3'] },
			{ date: '2026-12-02', number: 2, questions: ['nature-1', 'culture-2', 'landmarks-3'] }
		];
		const { added } = planSchedule({ schedule, questions: all, today });
		expect(added[0]).toMatchObject({ date: '2026-12-03', number: 3 });
	});

	it('starts today after a gap, and numbers each day from the first puzzle', () => {
		const schedule = [{ date: '2026-11-20', number: 1, questions: ['food-1', 'animals-2', 'sports-3'] }];
		const { added } = planSchedule({ schedule, questions: all, today });
		expect(added[0]).toMatchObject({ date: '2026-12-01', number: 12 });
	});

	it('prefers the categories that were used least recently', () => {
		const schedule = [{ date: today, number: 1, questions: ['food-1', 'animals-2', 'sports-3'] }];
		const { added } = planSchedule({ schedule, questions: all, today });
		expect(added).not.toEqual([]);
		expect(new Set(categories(added[0]))).toEqual(new Set(['nature', 'culture', 'landmarks']));
	});

	it('stops when the approved questions cannot fill a day', () => {
		const questions = all.filter((q) => q.category === 'food' || q.category === 'animals');
		const { added, unused } = planSchedule({ schedule: [], questions, today });
		expect(added).toEqual([]);
		expect(unused).toBe(6);
	});

	it('counts the days after today that have a puzzle', () => {
		const { futureDays } = planSchedule({ schedule: [], questions: all, today });
		expect(futureDays).toBe(5);
	});
});
```

- [ ] **Step 2: Write a stub**

Create `scripts/content/schedule.js`:

```js
/** @typedef {{ date: string, number: number, questions: string[] }} Day */

/**
 * @param {string} date
 * @param {number} days
 */
export function addDays(date, days) {
	return date;
}

/**
 * @param {{ schedule: Day[], questions: import('./validate.js').Question[], today: string }} input
 * @returns {{ schedule: Day[], added: Day[], unused: number, futureDays: number }}
 */
export function planSchedule({ schedule, questions, today }) {
	return { schedule, added: [], unused: 0, futureDays: 0 };
}
```

- [ ] **Step 3: Run the test**

```bash
npx vitest run scripts/content/schedule.test.js
```

Expected: `Tests  11 failed (11)`. Each failure is an `AssertionError`, for example `expected '2026-11-30' to be '2026-12-01'`.

- [ ] **Step 4: Write the schedule**

Replace `scripts/content/schedule.js` with:

```js
import { CATEGORIES } from './validate.js';

/** @typedef {{ date: string, number: number, questions: string[] }} Day */
/** @typedef {import('./validate.js').Question} Question */

const DAY_MS = 86_400_000;

/**
 * @param {string} date YYYY-MM-DD
 * @param {number} days
 */
export function addDays(date, days) {
	return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Adds days to the schedule until the approved questions cannot fill another day.
 * Each new day has questions of difficulty 1, 2 and 3, in that order, from 3 different categories.
 * It prefers the categories that were used least recently.
 * @param {{ schedule: Day[], questions: Question[], today: string }} input
 * @returns {{ schedule: Day[], added: Day[], unused: number, futureDays: number }}
 */
export function planSchedule({ schedule, questions, today }) {
	const used = new Set(schedule.flatMap((day) => day.questions));
	const pool = questions
		.filter((q) => q.status === 'approved' && !used.has(q.id))
		.sort((a, b) => a.id.localeCompare(b.id));

	// The number of the last day that used each category. 0 means never.
	const categoryOf = new Map(questions.map((q) => [q.id, q.category]));
	/** @type {Map<string, number>} */
	const lastUsed = new Map();
	for (const day of schedule) {
		for (const id of day.questions) lastUsed.set(categoryOf.get(id) ?? '', day.number);
	}

	const next = schedule.length ? addDays(schedule[schedule.length - 1].date, 1) : today;
	let date = next > today ? next : today;
	const first = schedule[0]?.date ?? date;
	/** @type {Day[]} */
	const added = [];

	for (;;) {
		const best = bestDay(pool, lastUsed);
		if (!best) break;
		const number = Math.round((Date.parse(date) - Date.parse(first)) / DAY_MS) + 1;
		added.push({ date, number, questions: best.map((q) => q.id) });
		for (const q of best) {
			pool.splice(pool.indexOf(q), 1);
			lastUsed.set(q.category, number);
		}
		date = addDays(date, 1);
	}

	const result = [...schedule, ...added];
	return {
		schedule: result,
		added,
		unused: pool.length,
		futureDays: result.filter((day) => day.date > today).length
	};
}

/**
 * The 3 questions for the next day, or null when no valid day is left.
 * @param {Question[]} pool
 * @param {Map<string, number>} lastUsed
 */
function bestDay(pool, lastUsed) {
	const find = (/** @type {string} */ category, /** @type {number} */ difficulty) =>
		pool.find((q) => q.category === category && q.difficulty === difficulty);
	/** @type {Question[] | null} */
	let best = null;
	let bestScore = Infinity;
	for (const c1 of CATEGORIES) {
		for (const c2 of CATEGORIES) {
			for (const c3 of CATEGORIES) {
				if (c1 === c2 || c1 === c3 || c2 === c3) continue;
				const day = [find(c1, 1), find(c2, 2), find(c3, 3)];
				if (day.some((q) => !q)) continue;
				const score = [c1, c2, c3].reduce((sum, c) => sum + (lastUsed.get(c) ?? 0), 0);
				if (score < bestScore) {
					best = /** @type {Question[]} */ (day);
					bestScore = score;
				}
			}
		}
	}
	return best;
}
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run scripts/content/schedule.test.js
```

Expected: `Tests  11 passed (11)`.

- [ ] **Step 6: Write the command**

Create `content/schedule.json`:

```json
[]
```

Create `scripts/content/make-schedule.js`:

```js
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadContent } from './load.js';
import { planSchedule } from './schedule.js';
import { validateQuestions } from './validate.js';

const FILE = 'content/schedule.json';
const { countries, questions } = loadContent('content');
const errors = validateQuestions(questions, new Set(countries.map((c) => c.code)));
if (errors.length) {
	for (const error of errors) console.error(error);
	console.error('Fix these errors first. Run npm run content:check.');
	process.exit(1);
}

const schedule = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];
const today = new Date().toISOString().slice(0, 10);
const plan = planSchedule({ schedule, questions, today });
writeFileSync(FILE, `${JSON.stringify(plan.schedule, null, '\t')}\n`);

const range = plan.added.length
	? ` (${plan.added[0].date} to ${plan.added[plan.added.length - 1].date})`
	: '';
console.log(`Added ${plan.added.length} days${range}. ${plan.unused} approved questions are not used.`);
if (plan.futureDays < 7) {
	console.warn(`Warning: only ${plan.futureDays} future days have a puzzle. Approve more questions.`);
}
```

Add this line to `"scripts"` in `package.json`, after `"content:check"`:

```json
"content:schedule": "node scripts/content/make-schedule.js"
```

- [ ] **Step 7: Try the command**

```bash
npm run content:schedule
```

Expected:

```
Added 0 days. 0 approved questions are not used.
Warning: only 0 future days have a puzzle. Approve more questions.
```

Then make sure that `content/schedule.json` still has only `[]`:

```bash
cat content/schedule.json
```

- [ ] **Step 8: Commit**

```bash
git add package.json content/schedule.json scripts/content/schedule.js scripts/content/schedule.test.js scripts/content/make-schedule.js
git commit -m "feat: add the puzzle schedule" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Final checks

- [ ] **Step 1: Run all checks**

```bash
npm test
```

Expected: `Test Files  5 passed (5)` and `Tests  33 passed (33)`.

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

Expected: `0 questions, 0 approved, 0 errors`.

- [ ] **Step 2: Make sure the tree is clean**

```bash
git status --short
```

Expected: no output. `node_modules/`, `.svelte-kit/` and `build/` are in `.gitignore`.

## Changes after review

The code reviews during execution changed some files after the task text above. The files in the repo are the reference.

| Commit | Change |
|---|---|
| `f6109ec` | Task 2: the country test requires real alpha-3 codes and unique labels without accents. |
| `05032de` | Task 3: the search test also checks "korea" and "congo". |
| `860a875` | Task 4: `load.js` names a file with bad JSON and requires each question file to be a list. `validate.js` rejects `answers` that is not a list, prints `(no id)` for a missing id, and says "source must be an http or https link". New tests: missing prompt, bad source, text difficulty, non-list answers, and 2 tests in `load.test.js`. |
