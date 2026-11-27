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
