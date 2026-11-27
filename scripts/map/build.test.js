import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { geoContains } from 'd3-geo';
import { toFeatures, drawMap } from './build.js';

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

	it('draws only path parts that cover an area, and drops shapes that show nothing', () => {
		const points = (/** @type {string} */ part) => new Set(part.match(/[\d.-]+,[\d.-]+/g)).size;
		const flat = map.shapes.filter((s) => s.d?.split(/(?=M)/).some((part) => points(part) < 3));
		expect(flat.map((s) => s.name ?? s.code)).toEqual([]);
		expect(map.shapes.filter((s) => !s.d && !s.dot)).toEqual([]);
		expect(map.shapes.find((s) => s.name === 'Bermuda')).toBeUndefined();
	});

	it('fails on a country with no shape and no dot place', () => {
		expect(() => drawMap(features, [...countries, { code: 'ZZZ' }])).toThrow(
			'Country ZZZ has no shape'
		);
	});
});
