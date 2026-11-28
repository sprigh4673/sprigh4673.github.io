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
