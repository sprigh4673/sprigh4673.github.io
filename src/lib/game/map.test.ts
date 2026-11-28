import { describe, it, expect } from 'vitest';
import { pinPoints, shapeLabel, type MapShape } from './map';
import world from '../../../static/map/world.json';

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
		expect(pinPoints(world.shapes as unknown as MapShape[]).size).toBe(197);
	});
});
