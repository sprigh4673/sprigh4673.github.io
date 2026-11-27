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
