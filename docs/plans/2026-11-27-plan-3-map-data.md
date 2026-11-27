# Plan 3: Map Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `static/map/world.json`: a projected world map with one shape for each country and each territory, dots for small countries, and a label function for the game screens.

**Architecture:** A build script reads the Natural Earth 1:50m countries from the `world-atlas` package. It simplifies the shapes, removes Antarctica, maps each feature to a game country, moves Crimea to Ukraine and joins the parts of each country. Then it projects the shapes with the Natural Earth 1 projection into SVG path strings. The output file is in Git. A test fails when the file is not the same as the build output.

**Tech Stack:** `world-atlas` 2.0.2 (Natural Earth 4.1.0), `topojson-client` 3.1.0, `topojson-simplify` 3.0.3, `d3-geo` 3.1.1, `i18n-iso-countries`, Node 22, Vitest 5.

- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md), sections 5 (items 3 to 5), 8.2 (items 1 to 5), 12.2 (item 2) and 12.3 (item 3)
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md), "Notes for later plans", Plan 3
- Plan 1: [Foundation](2026-11-27-plan-1-foundation.md)

---

## Rules for this plan

1. Work in `/path/to/wunderlost` on the `main` branch. Run every command from this folder.
2. The local Git config already sets the author to `Wunderlost <wunderlost-game@users.noreply.github.com>`. Do not change it.
3. End every commit message with this line, after a blank line:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. Node 22 on this machine cannot run TypeScript files. Write scripts in `scripts/` as `.js` ES modules with JSDoc types.
5. Each test must fail on an assertion before you write the code. A missing function or a syntax error does not count. For this reason, each task first makes a stub that has the right name and the wrong result.
6. Use `rm` only with the full absolute path.
7. Do not use sudo. This plan does not need Docker or the database.

## Decisions in this plan

1. The map file `static/map/world.json` is in Git. `npm run map:build` makes it. A test fails when the file is not the same as the build output. Thus a change to `scripts/map/` or to the map packages needs a new build.
2. The map file has this format:
   - `{ "width": 1000, "height": 443, "shapes": [...] }`. The numbers are map units.
   - A shape is `{ code, name?, d?, dot? }`.
   - `code` is the country that the shape counts for. It is `null` for land that nobody can pick.
   - `name` is only on a territory or on land that nobody can pick, for example `"Greenland"` or `"Western Sahara"`.
   - `d` is an SVG path string.
   - `dot` is `[x, y]`. It is on a country that is too small to tap, and on a country that has no shape in the data.
3. The build finds the country of a feature in 2 steps. First it looks for the feature name in `FEATURES` in `scripts/map/mapping.js`. Then it changes the ISO numeric code of the feature to an alpha-3 code with `i18n-iso-countries`. A feature that matches neither step stops the build with an error.
4. A territory keeps its own shape and its own label, for example "Greenland (Denmark)". The parts of one country become one shape with no inner border: Northern Cyprus and Cyprus, Somaliland and Somalia, Crimea and Ukraine.
5. In Natural Earth 4.1.0, Crimea is part of the Russia shape. The build moves the Russia polygon that contains Simferopol to Ukraine.
6. Two areas need a decision that the spec does not have. Task 7 adds both to spec section 5:
   - The Chagos Archipelago (`Br. Indian Ocean Ter.`) counts as Mauritius. This follows UN General Assembly resolution 73/295 (2019).
   - Nobody can pick the Siachen Glacier, the same as Western Sahara. The UN has no position on it.
7. Simplification uses `topojson-simplify` with the spherical triangle area and a minimum weight of `1e-6` steradians. The file is then 431 KB, and 146 KB after gzip. With no simplification, the file is 291 KB after gzip, which is more than the 250 KB limit.
8. A country gets a dot when the longer side of its largest part is less than 8 map units. 54 countries get a dot. The dot is at the centre of the largest part. Tuvalu has no shape in the data, so it has only a dot.
9. The projection fits a width of 1000 map units. The map box holds the land and the dots of the countries with no shape. Coordinates have 1 decimal.
10. `d3-geo` is fixed at exactly 3.1.1. Version 3.1.2 came out on 2026-11-03, after 2.5 years with no release. Do not change to it in this plan.
11. The map tests are in `scripts/map/`. The `server` Vitest project already runs `scripts/**/*.test.js` (roadmap note 1 for Plan 3).

## File structure

| File | Responsibility |
|---|---|
| `scripts/map/mapping.js` | `FEATURES` table and `mapFeature`: the country of each Natural Earth feature |
| `scripts/map/mapping.test.js` | Tests for `mapFeature` |
| `scripts/map/build.js` | `toFeatures`, `drawMap` and `buildWorld`: simplify, map, join, project, add dots |
| `scripts/map/build.test.js` | Tests for `toFeatures` and `drawMap` on the real data |
| `scripts/map/build-map.js` | Command for `npm run map:build` |
| `scripts/map/world.test.js` | The map file is the build output and is less than 250 KB after gzip |
| `static/map/world.json` | The map file. The site serves it at `/map/world.json`. |
| `src/lib/game/map.ts` | `MapShape` type and `shapeLabel` for the game screens |
| `src/lib/game/map.test.ts` | Tests for `shapeLabel` |
| `package.json`, `package-lock.json` | 4 new dev packages and the `map:build` script |

---

### Task 1: Map packages

**Files:**
- Modify: `package.json`, `package-lock.json`

- [ ] **Step 1: Add the packages**

```bash
npm install --save-dev --save-exact d3-geo@3.1.1
npm install --save-dev world-atlas@2.0.2 topojson-client@3.1.0 topojson-simplify@3.0.3
```

Expected: `found 0 vulnerabilities` after each command.

```bash
git diff package.json
```

Expected: 4 new lines in `devDependencies`: `"d3-geo": "3.1.1"`, `"topojson-client": "^3.1.0"`, `"topojson-simplify": "^3.0.3"` and `"world-atlas": "^2.0.2"`.

- [ ] **Step 2: Check the data and the old tests**

```bash
ls node_modules/world-atlas/countries-50m.json
npm test
```

Expected: the file exists. `Tests  41 passed (41)`.

The licences: `world-atlas`, `topojson-client`, `topojson-simplify` and `d3-geo` use the ISC licence. Natural Earth data is in the public domain.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add the map data packages" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.

---

### Task 2: Feature mapping

Spec section 5 (items 3 to 5), section 8.2 (item 3) and section 12.3 (item 3). Each Natural Earth feature maps to a country, to the country of a territory, or to nobody. An unknown feature stops the build.

**Files:**
- Create: `scripts/map/mapping.js`, `scripts/map/mapping.test.js`

- [ ] **Step 1: Write the test**

Create `scripts/map/mapping.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { mapFeature } from './mapping.js';

const codes = new Set(['FRA', 'DNK', 'XKX', 'CYP']);
/** @param {string} name @param {string} [id] */
const f = (name, id) => ({ id, properties: { name } });

describe('mapFeature', () => {
	it('maps a country by its numeric code', () => {
		expect(mapFeature(f('France', '250'), codes)).toEqual({ code: 'FRA' });
	});

	it('maps a territory to its country and keeps its name', () => {
		expect(mapFeature(f('Greenland', '304'), codes)).toEqual({ code: 'DNK', name: 'Greenland' });
	});

	it('maps a feature with no numeric code by its name', () => {
		expect(mapFeature(f('Kosovo'), codes)).toEqual({ code: 'XKX' });
	});

	it('makes a disputed area part of its UN country', () => {
		expect(mapFeature(f('N. Cyprus'), codes)).toEqual({ code: 'CYP' });
	});

	it('maps Western Sahara to no country', () => {
		expect(mapFeature(f('W. Sahara', '732'), codes)).toEqual({
			code: null,
			name: 'Western Sahara'
		});
	});

	it('fails on a feature with no mapping', () => {
		expect(() => mapFeature(f('Atlantis'), codes)).toThrow(
			'Map feature "Atlantis" (id none) has no mapping'
		);
		expect(() => mapFeature(f('Nowhere', '999'), codes)).toThrow(
			'Map feature "Nowhere" (id 999) has no mapping'
		);
	});
});
```

- [ ] **Step 2: Write a stub**

Create `scripts/map/mapping.js`:

```js
/** @typedef {{ code: string | null, name?: string }} Mapping */

export const FEATURES = {};

/**
 * Stub: maps nothing.
 * @returns {Mapping}
 */
export function mapFeature() {
	return { code: null };
}
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server scripts/map/mapping.test.js
```

Expected: `Tests  6 failed (6)`. Each failure is an `AssertionError`, for example `expected { code: null } to deeply equal { code: 'FRA' }` and `expected [Function] to throw an error`.

- [ ] **Step 4: Write the mapping**

Replace `scripts/map/mapping.js` with:

```js
import iso from 'i18n-iso-countries';

/**
 * Natural Earth features that are not simply one of the 197 countries, by feature name.
 * The value is [the country it counts for, its label]. A null country means that nobody can pick it.
 * A feature with no label becomes part of its country's shape.
 * @type {Record<string, [string | null, string?]>}
 */
export const FEATURES = {
	// No numeric code in the data, or a disputed area (spec section 5, items 1 and 4).
	Kosovo: ['XKX'],
	'N. Cyprus': ['CYP'],
	Somaliland: ['SOM'],
	// Nobody can pick these.
	'W. Sahara': [null, 'Western Sahara'],
	'Siachen Glacier': [null, 'Siachen Glacier'],
	// Territories.
	'American Samoa': ['USA', 'American Samoa'],
	Guam: ['USA', 'Guam'],
	'N. Mariana Is.': ['USA', 'Northern Mariana Islands'],
	'Puerto Rico': ['USA', 'Puerto Rico'],
	'U.S. Virgin Is.': ['USA', 'U.S. Virgin Islands'],
	Anguilla: ['GBR', 'Anguilla'],
	Bermuda: ['GBR', 'Bermuda'],
	'British Virgin Is.': ['GBR', 'British Virgin Islands'],
	'Cayman Is.': ['GBR', 'Cayman Islands'],
	'Falkland Is.': ['GBR', 'Falkland Islands'],
	Guernsey: ['GBR', 'Guernsey'],
	'Isle of Man': ['GBR', 'Isle of Man'],
	Jersey: ['GBR', 'Jersey'],
	Montserrat: ['GBR', 'Montserrat'],
	'Pitcairn Is.': ['GBR', 'Pitcairn Islands'],
	'S. Geo. and the Is.': ['GBR', 'South Georgia and the South Sandwich Islands'],
	'Saint Helena': ['GBR', 'Saint Helena'],
	'Turks and Caicos Is.': ['GBR', 'Turks and Caicos Islands'],
	'Br. Indian Ocean Ter.': ['MUS', 'Chagos Archipelago'],
	'Fr. Polynesia': ['FRA', 'French Polynesia'],
	'Fr. S. Antarctic Lands': ['FRA', 'French Southern and Antarctic Lands'],
	'New Caledonia': ['FRA', 'New Caledonia'],
	'St-Barthélemy': ['FRA', 'Saint Barthélemy'],
	'St-Martin': ['FRA', 'Saint Martin'],
	'St. Pierre and Miquelon': ['FRA', 'Saint Pierre and Miquelon'],
	'Wallis and Futuna Is.': ['FRA', 'Wallis and Futuna'],
	Aruba: ['NLD', 'Aruba'],
	Curaçao: ['NLD', 'Curaçao'],
	'Sint Maarten': ['NLD', 'Sint Maarten'],
	'Faeroe Is.': ['DNK', 'Faroe Islands'],
	Greenland: ['DNK', 'Greenland'],
	Åland: ['FIN', 'Åland'],
	'Cook Is.': ['NZL', 'Cook Islands'],
	Niue: ['NZL', 'Niue'],
	'Hong Kong': ['CHN', 'Hong Kong'],
	Macao: ['CHN', 'Macao'],
	'Ashmore and Cartier Is.': ['AUS', 'Ashmore and Cartier Islands'],
	'Heard I. and McDonald Is.': ['AUS', 'Heard Island and McDonald Islands'],
	'Indian Ocean Ter.': ['AUS', 'Christmas Island and Cocos Islands'],
	'Norfolk Island': ['AUS', 'Norfolk Island']
};

/** @typedef {{ code: string | null, name?: string }} Mapping */

/**
 * Finds the country that a Natural Earth feature counts for.
 * @param {{ id?: string, properties: { name: string } }} feature
 * @param {Set<string>} codes the codes of the 197 countries
 * @returns {Mapping}
 */
export function mapFeature(feature, codes) {
	const name = feature.properties.name;
	const entry = FEATURES[name];
	if (entry) return entry[1] ? { code: entry[0], name: entry[1] } : { code: entry[0] };
	const code = feature.id && iso.numericToAlpha3(feature.id);
	if (code && codes.has(code)) return { code };
	throw new Error(
		`Map feature "${name}" (id ${feature.id ?? 'none'}) has no mapping. Add it to FEATURES in scripts/map/mapping.js.`
	);
}
```

- [ ] **Step 5: Run the tests and see them pass**

```bash
npx vitest run --project server scripts/map/mapping.test.js
npm test
```

Expected: `Tests  6 passed (6)`. Then `Test Files  6 passed (6)` and `Tests  47 passed (47)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/map/mapping.js scripts/map/mapping.test.js
git commit -m "feat: map each Natural Earth feature to a country" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Country shapes

Spec section 5 (items 3 and 4) and section 8.2 (items 2 to 4). `toFeatures` simplifies the shapes, removes Antarctica, maps each feature, moves Crimea to Ukraine and joins the parts of each country. The tests use the real Natural Earth data.

**Files:**
- Create: `scripts/map/build.js`, `scripts/map/build.test.js`

- [ ] **Step 1: Write the test**

Create `scripts/map/build.test.js`:

```js
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { geoContains } from 'd3-geo';
import { toFeatures } from './build.js';

/** @type {{ code: string }[]} */
const countries = JSON.parse(readFileSync('content/countries.json', 'utf8'));
/** @type {any[]} */
let features;

beforeAll(() => {
	const topology = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
	features = toFeatures(topology, new Set(countries.map((c) => c.code)));
});

/** The codes of the shapes that contain a place. @param {[number, number]} place */
const codesAt = (place) =>
	features.filter((f) => geoContains(f, place)).map((f) => f.properties.code);

describe('toFeatures', () => {
	it('removes Antarctica', () => {
		expect(codesAt([0, -89])).toEqual([]);
	});

	it('counts Crimea as Ukraine', () => {
		expect(codesAt([34.1, 44.95])).toEqual(['UKR']);
	});

	it('counts Northern Cyprus as Cyprus and Somaliland as Somalia', () => {
		expect(codesAt([33.6, 35.25])).toEqual(['CYP']);
		expect(codesAt([44.06, 9.56])).toEqual(['SOM']);
	});

	it('keeps a territory as its own shape with its name', () => {
		const greenland = features.find((f) => f.properties.name === 'Greenland');
		expect(greenland?.properties).toEqual({ code: 'DNK', name: 'Greenland' });
		expect(codesAt([-42, 72])).toEqual(['DNK']);
	});

	it('gives each country one shape, except Tuvalu, which has none in the data', () => {
		const shapes = features.filter((f) => !f.properties.name).map((f) => f.properties.code);
		expect(shapes.length).toBe(new Set(shapes).size);
		expect(countries.filter((c) => !shapes.includes(c.code)).map((c) => c.code)).toEqual(['TUV']);
	});
});
```

- [ ] **Step 2: Write a stub**

The stub gives the features with no changes and no country.

Create `scripts/map/build.js`:

```js
import { feature } from 'topojson-client';

/**
 * Stub: makes the features with no mapping and no changes.
 * @param {any} topology
 */
export function toFeatures(topology) {
	return feature(topology, topology.objects.countries).features.map((f) => ({
		...f,
		properties: { code: null, name: f.properties.name }
	}));
}
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server scripts/map/build.test.js
```

Expected: `Tests  5 failed (5)`. Each failure is an `AssertionError`, for example `expected [ null ] to deeply equal [ 'UKR' ]`.

- [ ] **Step 4: Write `toFeatures`**

Replace `scripts/map/build.js` with:

```js
import { feature, merge } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { geoContains } from 'd3-geo';
import { mapFeature } from './mapping.js';

/** Simplification: a point goes away when its triangle is smaller than this, in steradians. */
const MIN_WEIGHT = 1e-6;
/** A place in Crimea [longitude, latitude]. */
const SIMFEROPOL = [34.1, 44.95];

/** @param {any} g a Polygon or MultiPolygon geometry */
const parts = (g) => (g.type === 'MultiPolygon' ? g.arcs : [g.arcs]);

/**
 * Moves Crimea from the Russia shape to the Ukraine shape (spec section 5, item 4).
 * @param {any} topology
 * @param {any[]} geometries
 */
function moveCrimea(topology, geometries) {
	const russia = geometries.find((g) => g.properties.name === 'Russia');
	const ukraine = geometries.find((g) => g.properties.name === 'Ukraine');
	const i = parts(russia).findIndex((arcs) =>
		geoContains(feature(topology, { type: 'Polygon', arcs }), SIMFEROPOL)
	);
	if (i === -1) return geometries;
	const crimea = parts(russia)[i];
	return geometries.map((g) =>
		g === russia
			? { ...g, type: 'MultiPolygon', arcs: parts(g).filter((_, j) => j !== i) }
			: g === ukraine
				? { ...g, type: 'MultiPolygon', arcs: [...parts(g), crimea] }
				: g
	);
}

/**
 * Makes one GeoJSON feature for each country and one for each territory.
 * @param {any} topology the world-atlas countries topology
 * @param {Set<string>} codes the codes of the 197 countries
 */
export function toFeatures(topology, codes) {
	const topo = simplify(presimplify(topology, sphericalTriangleArea), MIN_WEIGHT);
	const geometries = moveCrimea(
		topo,
		topo.objects.countries.geometries.filter((g) => g.properties.name !== 'Antarctica')
	);
	/** @type {Map<string, { mapping: import('./mapping.js').Mapping, geometries: any[] }>} */
	const groups = new Map();
	for (const g of geometries) {
		const mapping = mapFeature(g, codes);
		// A territory keeps its own shape. The parts of a country become one shape.
		const key = mapping.name ?? String(mapping.code);
		const group = groups.get(key) ?? { mapping, geometries: [] };
		group.geometries.push(g);
		groups.set(key, group);
	}
	return [...groups.values()].map(({ mapping, geometries }) => ({
		type: 'Feature',
		properties: mapping,
		geometry: merge(topo, geometries)
	}));
}
```

- [ ] **Step 5: Run the tests and see them pass**

```bash
npx vitest run --project server scripts/map/build.test.js
npm test
```

Expected: `Tests  5 passed (5)`. Then `Test Files  7 passed (7)` and `Tests  52 passed (52)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/map/build.js scripts/map/build.test.js
git commit -m "feat: make one map shape for each country and territory" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Projection and dots

Spec section 8.2 (items 2 and 5). `drawMap` projects the shapes with the Natural Earth 1 projection into SVG paths. It adds a dot to each small country and to each country with no shape.

**Files:**
- Modify: `scripts/map/build.js`, `scripts/map/build.test.js`

- [ ] **Step 1: Add the tests**

In `scripts/map/build.test.js`, change the import from `./build.js` to:

```js
import { toFeatures, drawMap } from './build.js';
```

Add this block at the end of `scripts/map/build.test.js`, after a blank line:

```js
describe('drawMap', () => {
	/** @type {ReturnType<typeof drawMap>} */
	let map;
	beforeAll(() => {
		map = drawMap(features, countries);
	});

	it('makes a map 1000 units wide with the land inside it', () => {
		expect(map.width).toBe(1000);
		expect(map.height).toBeGreaterThan(400);
		for (const { dot } of map.shapes.filter((s) => s.dot)) {
			expect(dot?.[0]).toBeGreaterThanOrEqual(0);
			expect(dot?.[0]).toBeLessThanOrEqual(map.width);
			expect(dot?.[1]).toBeGreaterThanOrEqual(0);
			expect(dot?.[1]).toBeLessThanOrEqual(map.height);
		}
	});

	it('shows every country as a shape or a dot', () => {
		const shown = new Set(map.shapes.filter((s) => !s.name).map((s) => s.code));
		expect(countries.filter((c) => !shown.has(c.code))).toEqual([]);
	});

	it('gives a dot to a small country and to a country with no shape', () => {
		const shape = (/** @type {string} */ code) =>
			map.shapes.find((s) => s.code === code && !s.name);
		expect(shape('MLT')?.dot).toHaveLength(2);
		expect(shape('TUV')).toEqual({ code: 'TUV', dot: expect.any(Array) });
		expect(shape('RUS')?.dot).toBeUndefined();
	});

	it('fails on a country with no shape and no dot place', () => {
		expect(() => drawMap(features, [...countries, { code: 'ZZZ' }])).toThrow(
			'Country ZZZ has no shape'
		);
	});
});
```

- [ ] **Step 2: Write a stub**

Add this to the end of `scripts/map/build.js`, after a blank line:

```js
/** Stub: an empty map. */
export function drawMap() {
	return { width: 0, height: 0, shapes: [] };
}
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server scripts/map/build.test.js
```

Expected: `Tests  4 failed | 5 passed (9)`. The 4 failures are in `drawMap`, and each one is an `AssertionError`, for example `expected +0 to be 1000` and `Target cannot be null or undefined`.

- [ ] **Step 4: Write `drawMap`**

Replace `scripts/map/build.js` with:

```js
import { feature, merge } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
import { mapFeature } from './mapping.js';

/** The map width in map units. */
const WIDTH = 1000;
/** A country whose largest part is smaller than this, in map units, also gets a dot. */
const DOT_SIZE = 8;
/**
 * Places [longitude, latitude] for the dots of countries that have no shape in the data.
 * @type {Record<string, [number, number]>}
 */
const DOT_PLACES = { TUV: [179.2, -8.5] };
/** Simplification: a point goes away when its triangle is smaller than this, in steradians. */
const MIN_WEIGHT = 1e-6;
/** A place in Crimea [longitude, latitude]. */
const SIMFEROPOL = [34.1, 44.95];

/** @param {any} g a Polygon or MultiPolygon geometry */
const parts = (g) => (g.type === 'MultiPolygon' ? g.arcs : [g.arcs]);

/**
 * Moves Crimea from the Russia shape to the Ukraine shape (spec section 5, item 4).
 * @param {any} topology
 * @param {any[]} geometries
 */
function moveCrimea(topology, geometries) {
	const russia = geometries.find((g) => g.properties.name === 'Russia');
	const ukraine = geometries.find((g) => g.properties.name === 'Ukraine');
	const i = parts(russia).findIndex((arcs) =>
		geoContains(feature(topology, { type: 'Polygon', arcs }), SIMFEROPOL)
	);
	if (i === -1) return geometries;
	const crimea = parts(russia)[i];
	return geometries.map((g) =>
		g === russia
			? { ...g, type: 'MultiPolygon', arcs: parts(g).filter((_, j) => j !== i) }
			: g === ukraine
				? { ...g, type: 'MultiPolygon', arcs: [...parts(g), crimea] }
				: g
	);
}

/**
 * Makes one GeoJSON feature for each country and one for each territory.
 * @param {any} topology the world-atlas countries topology
 * @param {Set<string>} codes the codes of the 197 countries
 */
export function toFeatures(topology, codes) {
	const topo = simplify(presimplify(topology, sphericalTriangleArea), MIN_WEIGHT);
	const geometries = moveCrimea(
		topo,
		topo.objects.countries.geometries.filter((g) => g.properties.name !== 'Antarctica')
	);
	/** @type {Map<string, { mapping: import('./mapping.js').Mapping, geometries: any[] }>} */
	const groups = new Map();
	for (const g of geometries) {
		const mapping = mapFeature(g, codes);
		// A territory keeps its own shape. The parts of a country become one shape.
		const key = mapping.name ?? String(mapping.code);
		const group = groups.get(key) ?? { mapping, geometries: [] };
		group.geometries.push(g);
		groups.set(key, group);
	}
	return [...groups.values()].map(({ mapping, geometries }) => ({
		type: 'Feature',
		properties: mapping,
		geometry: merge(topo, geometries)
	}));
}

/**
 * Projects the features. Adds dots for small countries and for countries with no shape.
 * @param {any[]} features from toFeatures
 * @param {{ code: string }[]} countries
 */
export function drawMap(features, countries) {
	const drawn = new Set(features.filter((f) => !f.properties.name).map((f) => f.properties.code));
	const missing = countries
		.filter((c) => !drawn.has(c.code))
		.map(({ code }) => {
			const place = DOT_PLACES[code];
			if (!place)
				throw new Error(
					`Country ${code} has no shape. Add a place for it to DOT_PLACES in scripts/map/build.js.`
				);
			return {
				type: 'Feature',
				properties: { code },
				geometry: { type: 'Point', coordinates: place }
			};
		});
	// The map box holds the land and the dots of the countries with no shape.
	const collection = { type: 'FeatureCollection', features: [...features, ...missing] };
	const projection = geoNaturalEarth1().fitWidth(WIDTH, collection);
	const path = geoPath(projection).digits(1);
	const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;
	const shapes = features.map((f) => {
		/** @type {import('./mapping.js').Mapping & { d?: string, dot?: number[] }} */
		const shape = { ...f.properties, d: path(f) };
		if (shape.code && !shape.name) {
			const largest = f.geometry.coordinates
				.map((coordinates) => ({ type: 'Polygon', coordinates }))
				.reduce((a, b) => (path.area(a) >= path.area(b) ? a : b));
			const [[x0, y0], [x1, y1]] = path.bounds(largest);
			if (Math.max(x1 - x0, y1 - y0) < DOT_SIZE) shape.dot = path.centroid(largest).map(round);
		}
		return shape;
	});
	for (const { properties, geometry } of missing) {
		shapes.push({ ...properties, dot: path.centroid(geometry).map(round) });
	}
	const height = Math.ceil(path.bounds(collection)[1][1]);
	return { width: WIDTH, height, shapes };
}
```

- [ ] **Step 5: Run the tests and see them pass**

```bash
npx vitest run --project server scripts/map/build.test.js
npm test
```

Expected: `Tests  9 passed (9)`. Then `Test Files  7 passed (7)` and `Tests  56 passed (56)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/map/build.js scripts/map/build.test.js
git commit -m "feat: project the map and add dots for small countries" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Map file

Spec section 8.2 (items 1 and 4). `npm run map:build` writes `static/map/world.json`. A test makes sure that the file is the build output and is less than 250 KB after gzip.

**Files:**
- Modify: `scripts/map/build.js`, `package.json`
- Create: `scripts/map/build-map.js`, `scripts/map/world.test.js`, `static/map/world.json`

- [ ] **Step 1: Add `buildWorld` and the command**

Add this line at the top of `scripts/map/build.js`, before the other imports:

```js
import { readFileSync } from 'node:fs';
```

Add this to the end of `scripts/map/build.js`, after a blank line:

```js
/** Builds the content of static/map/world.json from world-atlas and content/countries.json. */
export function buildWorld() {
	const topology = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
	/** @type {{ code: string }[]} */
	const countries = JSON.parse(readFileSync('content/countries.json', 'utf8'));
	return drawMap(toFeatures(topology, new Set(countries.map((c) => c.code))), countries);
}
```

Create `scripts/map/build-map.js`:

```js
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildWorld } from './build.js';

const json = JSON.stringify(buildWorld());
mkdirSync('static/map', { recursive: true });
writeFileSync('static/map/world.json', json);
const kb = (/** @type {number} */ bytes) => Math.round(bytes / 1024);
console.log(
	`Wrote static/map/world.json: ${kb(json.length)} KB, ${kb(gzipSync(json).length)} KB after gzip.`
);
```

```bash
npm pkg set scripts.map:build="node scripts/map/build-map.js"
```

Expected: `package.json` has `"map:build": "node scripts/map/build-map.js"` as the last script.

- [ ] **Step 2: Write the test**

Create `scripts/map/world.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildWorld } from './build.js';

const FILE = 'static/map/world.json';

describe(FILE, () => {
	const built = JSON.stringify(buildWorld());

	it('is the output of the map build', () => {
		const file = existsSync(FILE) && readFileSync(FILE, 'utf8');
		expect(file === built, 'Run npm run map:build').toBe(true);
	});

	it('is smaller than 250 KB after gzip', () => {
		expect(gzipSync(built).length).toBeLessThan(250 * 1024);
	});
});
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server scripts/map/world.test.js
```

Expected: `Tests  1 failed | 1 passed (2)`. The failure is `AssertionError: Run npm run map:build: expected false to be true`, because the file does not exist yet.

- [ ] **Step 4: Make sure that the size test can fail**

The size test passes now. Make sure that it finds a file that is too large. In `scripts/map/build.js`, change `const MIN_WEIGHT = 1e-6;` to `const MIN_WEIGHT = 0;`. Then run:

```bash
npx vitest run --project server scripts/map/world.test.js
```

Expected: `Tests  2 failed (2)`. One failure is `AssertionError: expected 298408 to be less than 256000`.

Change the line back to `const MIN_WEIGHT = 1e-6;`. Then run:

```bash
git diff scripts/map/build.js
```

Expected: only the 2 additions from Step 1 (`readFileSync` and `buildWorld`). The `MIN_WEIGHT` line has no change.

- [ ] **Step 5: Build the map**

```bash
npm run map:build
```

Expected: `Wrote static/map/world.json: 431 KB, 146 KB after gzip.`

- [ ] **Step 6: Run the tests and the site build**

```bash
npx vitest run --project server scripts/map/world.test.js
npm test
npm run build
ls build/map/world.json
```

Expected: `Tests  2 passed (2)`. Then `Test Files  8 passed (8)` and `Tests  58 passed (58)`. Then `Wrote site to "build"`, and `build/map/world.json` exists.

- [ ] **Step 7: Commit**

```bash
git add scripts/map/build.js scripts/map/build-map.js scripts/map/world.test.js static/map/world.json package.json
git commit -m "feat: build the map file" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.

---

### Task 6: Map labels

Spec section 3.2 (item 6) and section 12.2 (item 2). The game screens show "Greenland (Denmark)" on a territory.

**Files:**
- Create: `src/lib/game/map.ts`, `src/lib/game/map.test.ts`

- [ ] **Step 1: Write the test**

Create `src/lib/game/map.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { shapeLabel } from './map';

describe('shapeLabel', () => {
	it('gives the country name for a country', () => {
		expect(shapeLabel({ code: 'FRA' })).toBe('France');
	});

	it('gives the territory and its country for a territory', () => {
		expect(shapeLabel({ code: 'DNK', name: 'Greenland' })).toBe('Greenland (Denmark)');
	});

	it('gives only the name for land that nobody can pick', () => {
		expect(shapeLabel({ code: null, name: 'Western Sahara' })).toBe('Western Sahara');
	});
});
```

- [ ] **Step 2: Write a stub**

Create `src/lib/game/map.ts`:

```ts
import { countries } from './countries';

/** One entry of static/map/world.json. A shape with no code is land that nobody can pick. */
export type MapShape = { code: string | null; name?: string; d?: string; dot?: [number, number] };

const countryNames = new Map(countries.map((c) => [c.code, c.name]));

/** Stub: no label. */
export function shapeLabel(shape: MapShape): string {
	return '';
}
```

- [ ] **Step 3: Run the test and see it fail**

```bash
npx vitest run --project server src/lib/game/map.test.ts
```

Expected: `Tests  3 failed (3)`. Each failure is an `AssertionError`, for example `expected '' to be 'Greenland (Denmark)'`.

- [ ] **Step 4: Write `shapeLabel`**

Replace `src/lib/game/map.ts` with:

```ts
import { countries } from './countries';

/** One entry of static/map/world.json. A shape with no code is land that nobody can pick. */
export type MapShape = { code: string | null; name?: string; d?: string; dot?: [number, number] };

const countryNames = new Map(countries.map((c) => [c.code, c.name]));

/** The label of a map shape: "France", or "Greenland (Denmark)" for a territory. */
export function shapeLabel({ code, name }: MapShape): string {
	const country = code ? countryNames.get(code) : undefined;
	return name && country ? `${name} (${country})` : (name ?? country ?? '');
}
```

- [ ] **Step 5: Run the tests and the type check**

```bash
npx vitest run --project server src/lib/game/map.test.ts
npm test
npm run check
```

Expected: `Tests  3 passed (3)`. Then `Test Files  9 passed (9)` and `Tests  61 passed (61)`. Then `0 ERRORS 0 WARNINGS`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/game/map.ts src/lib/game/map.test.ts
git commit -m "feat: add the map shape label" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Documents and final checks

**Files:**
- Modify: `README.md`, `docs/specs/2026-11-27-wunderlost-phase-1-design.md`, `docs/plans/2026-11-27-phase-1-roadmap.md`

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
| `npm run map:build` | Makes `static/map/world.json` from the Natural Earth data. Run it after a change to `scripts/map/`. |

## Documents

- Design: `docs/specs/`
- Build plans: `docs/plans/`
````

- [ ] **Step 2: Update the spec**

In `docs/specs/2026-11-27-wunderlost-phase-1-design.md`, section 5, replace items 4 and 5 with:

```markdown
4. For disputed areas, the game follows the UN. Crimea counts as Ukraine, Northern Cyprus as Cyprus, Somaliland as Somalia, and the Chagos Archipelago as Mauritius.
5. Western Sahara and the Siachen Glacier belong to no country. The player cannot pick them.
```

In section 8.2, replace item 3 with:

```markdown
3. The script maps every Natural Earth feature to one of three things: a country code, a sovereign country code (for a territory), or "none" (for Western Sahara and the Siachen Glacier). The script fails on a feature with no mapping.
```

- [ ] **Step 3: Add notes for Plan 4 to the roadmap**

In `docs/plans/2026-11-27-phase-1-roadmap.md`, add these items at the end of the list under "### Plan 4: Game UI":

```markdown
6. The format of `static/map/world.json` is in Plan 3, "Decisions in this plan", item 2. Use `shapeLabel` from `src/lib/game/map.ts` for the labels.
7. Draw the dots at the same screen size at every zoom. After a playtest, change `DOT_SIZE` in `scripts/map/build.js` if too many or too few countries get a dot.
8. Show "Map data: Natural Earth" on the privacy page. The data is in the public domain, so this credit is optional.
9. The map has no shape for 13 very small territories, for example Bermuda. Other small territories are only specks, for example Anguilla and Aruba. 7 very small countries have only a dot, for example Vatican City.
10. The Tuvalu dot is at the right edge of the map (x = 1000), and the Fiji dot is at x = 990.8. Parts of Fiji and Kiribati touch both edges (x = 0 and x = 1000). Keep a margin of at least the dot radius around the map, in the viewBox and in the zoom translate extent. Then these dots are not cut off.
11. These pairs of dots are less than 5 map units apart: VCT and LCA, KNA and ATG, QAT and BHR, RWA and BDI, MNE and XKX, MKD and XKX, VCT and GRD, LCA and BRB, VCT and BRB. In the playtest, check the taps on these dots at 1× zoom.
```

- [ ] **Step 4: Run all checks**

```bash
npm test
```

Expected: `Test Files  9 passed (9)` and `Tests  63 passed (63)`.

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
npm run map:build
git status --short
```

Expected: `Wrote static/map/world.json: 421 KB, 144 KB after gzip.` Then only `M README.md`, `M docs/plans/2026-11-27-phase-1-roadmap.md` and `M docs/specs/2026-11-27-wunderlost-phase-1-design.md`. The map file does not change.

- [ ] **Step 5: Commit**

```bash
git add README.md docs/specs/2026-11-27-wunderlost-phase-1-design.md docs/plans/2026-11-27-phase-1-roadmap.md
git commit -m "docs: add the map build and the map decisions" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Expected: `git status --short` shows nothing.

## Changes after review

The code review during execution changed some files after the task text above. The files in the repo are the reference.

| Commit | Change |
|---|---|
| `0e13eeb` | `drawMap` removes each path part that has fewer than 3 different points, because it has no area. It also removes a shape that then has no path and no dot. 13 very small territories are no longer on the map, and 7 very small countries have only a dot. The map is 421 KB, 144 KB after gzip, with 226 shapes. New tests: path parts with no area, and the Chagos Archipelago and Siachen Glacier rows. The test total is 63. |
