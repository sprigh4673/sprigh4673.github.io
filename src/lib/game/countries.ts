import data from '../../../content/countries.json';

export type Country = { code: string; name: string; aliases: string[] };

/** The 197 countries of the game, from content/countries.json. */
export const countries: readonly Country[] = data;
