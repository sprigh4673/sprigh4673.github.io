import { countries } from './countries';

/** One entry of static/map/world.json. A shape with no code is land that nobody can pick. */
export type MapShape = { code: string | null; name?: string; d?: string; dot?: [number, number] };

const countryNames = new Map(countries.map((c) => [c.code, c.name]));

/** The label of a map shape: "France", or "Greenland (Denmark)" for a territory. */
export function shapeLabel({ code, name }: MapShape): string {
	const country = code ? countryNames.get(code) : undefined;
	return name && country ? `${name} (${country})` : (name ?? country ?? '');
}

/** The centre of the box around the largest part of an SVG path ("M1,2L3,4Z" parts). */
// shortcut: on a concave country (Norway, Croatia) the box centre can be outside the land; use a pole of inaccessibility if the playtest shows this.
function largestPartCentre(d: string): [number, number] {
	let best: [number, number] = [0, 0];
	let bestArea = -1;
	for (const part of d.split(/(?=M)/)) {
		const points = (part.match(/-?[\d.]+,-?[\d.]+/g) ?? []).map((p) => p.split(',').map(Number));
		if (!points.length) continue;
		const xs = points.map(([x]) => x);
		const ys = points.map(([, y]) => y);
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
		const area = (x1 - x0) * (y1 - y0);
		if (area > bestArea) {
			bestArea = area;
			best = [(x0 + x1) / 2, (y0 + y1) / 2];
		}
	}
	return best;
}

/**
 * Where the pin goes for each country: its dot, or the centre of the largest part of its main shape.
 * A territory and land that nobody can pick have a name, so they get no pin.
 */
export function pinPoints(shapes: readonly MapShape[]): Map<string, [number, number]> {
	const points = new Map<string, [number, number]>();
	for (const shape of shapes) {
		if (!shape.code || shape.name) continue;
		points.set(shape.code, shape.dot ?? largestPartCentre(shape.d ?? ''));
	}
	return points;
}
