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
