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
