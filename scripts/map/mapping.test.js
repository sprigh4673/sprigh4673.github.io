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

	it('maps the Chagos Archipelago to Mauritius', () => {
		expect(mapFeature(f('Br. Indian Ocean Ter.', '086'), codes)).toEqual({
			code: 'MUS',
			name: 'Chagos Archipelago'
		});
	});

	it('maps Western Sahara and the Siachen Glacier to no country', () => {
		expect(mapFeature(f('W. Sahara', '732'), codes)).toEqual({
			code: null,
			name: 'Western Sahara'
		});
		expect(mapFeature(f('Siachen Glacier'), codes)).toEqual({
			code: null,
			name: 'Siachen Glacier'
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
