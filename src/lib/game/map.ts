import { countries } from './countries';

/** One entry of static/map/world.json. A shape with no code is land that nobody can pick. */
export type MapShape = { code: string | null; name?: string; d?: string; dot?: [number, number] };

const countryNames = new Map(countries.map((c) => [c.code, c.name]));

/** The label of a map shape: "France", or "Greenland (Denmark)" for a territory. */
export function shapeLabel({ code, name }: MapShape): string {
	const country = code ? countryNames.get(code) : undefined;
	return name && country ? `${name} (${country})` : (name ?? country ?? '');
}
