import { readFileSync } from 'node:fs';
import { feature, merge } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
import { mapFeature } from './mapping.js';

/** The map width in map units. */
const WIDTH = 1000;
/** A country whose largest part is smaller than this, in map units, also gets a dot. */
const DOT_SIZE = 8;
/**
 * Places [longitude, latitude] for the dots of countries that have no shape in the data.
 * @type {Record<string, [number, number]>}
 */
const DOT_PLACES = { TUV: [179.2, -8.5] };
/** Simplification: a point goes away when its triangle is smaller than this, in steradians. */
const MIN_WEIGHT = 1e-6;
/** A place in Crimea [longitude, latitude]. */
const SIMFEROPOL = [34.1, 44.95];

/** @param {any} g a Polygon or MultiPolygon geometry */
const parts = (g) => (g.type === 'MultiPolygon' ? g.arcs : [g.arcs]);

/**
 * Moves Crimea from the Russia shape to the Ukraine shape (spec section 5, item 4).
 * @param {any} topology
 * @param {any[]} geometries
 */
function moveCrimea(topology, geometries) {
	const russia = geometries.find((g) => g.properties.name === 'Russia');
	const ukraine = geometries.find((g) => g.properties.name === 'Ukraine');
	const i = parts(russia).findIndex((arcs) =>
		geoContains(feature(topology, { type: 'Polygon', arcs }), SIMFEROPOL)
	);
	if (i === -1) return geometries;
	const crimea = parts(russia)[i];
	return geometries.map((g) =>
		g === russia
			? { ...g, type: 'MultiPolygon', arcs: parts(g).filter((_, j) => j !== i) }
			: g === ukraine
				? { ...g, type: 'MultiPolygon', arcs: [...parts(g), crimea] }
				: g
	);
}

/**
 * Makes one GeoJSON feature for each country and one for each territory.
 * @param {any} topology the world-atlas countries topology
 * @param {Set<string>} codes the codes of the 197 countries
 */
export function toFeatures(topology, codes) {
	const topo = simplify(presimplify(topology, sphericalTriangleArea), MIN_WEIGHT);
	const geometries = moveCrimea(
		topo,
		topo.objects.countries.geometries.filter((g) => g.properties.name !== 'Antarctica')
	);
	/** @type {Map<string, { mapping: import('./mapping.js').Mapping, geometries: any[] }>} */
	const groups = new Map();
	for (const g of geometries) {
		const mapping = mapFeature(g, codes);
		// A territory keeps its own shape. The parts of a country become one shape.
		const key = mapping.name ?? String(mapping.code);
		const group = groups.get(key) ?? { mapping, geometries: [] };
		group.geometries.push(g);
		groups.set(key, group);
	}
	return [...groups.values()].map(({ mapping, geometries }) => ({
		type: 'Feature',
		properties: mapping,
		geometry: merge(topo, geometries)
	}));
}

/**
 * Projects the features. Adds dots for small countries and for countries with no shape.
 * @param {any[]} features from toFeatures
 * @param {{ code: string }[]} countries
 */
export function drawMap(features, countries) {
	const drawn = new Set(features.filter((f) => !f.properties.name).map((f) => f.properties.code));
	const missing = countries
		.filter((c) => !drawn.has(c.code))
		.map(({ code }) => {
			const place = DOT_PLACES[code];
			if (!place)
				throw new Error(
					`Country ${code} has no shape. Add a place for it to DOT_PLACES in scripts/map/build.js.`
				);
			return {
				type: 'Feature',
				properties: { code },
				geometry: { type: 'Point', coordinates: place }
			};
		});
	// The map box holds the land and the dots of the countries with no shape.
	const collection = { type: 'FeatureCollection', features: [...features, ...missing] };
	const projection = geoNaturalEarth1().fitWidth(WIDTH, collection);
	const path = geoPath(projection).digits(1);
	const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;
	const shapes = features.flatMap((f) => {
		/** @type {import('./mapping.js').Mapping & { d?: string, dot?: number[] }} */
		const shape = { ...f.properties };
		// A path part with fewer than 3 different points has no area, so it shows nothing.
		const d = (path(f) ?? '')
			.split(/(?=M)/)
			.filter((part) => new Set(part.match(/[\d.-]+,[\d.-]+/g)).size >= 3)
			.join('');
		if (d) shape.d = d;
		if (shape.code && !shape.name) {
			const largest = f.geometry.coordinates
				.map((coordinates) => ({ type: 'Polygon', coordinates }))
				.reduce((a, b) => (path.area(a) >= path.area(b) ? a : b));
			const [[x0, y0], [x1, y1]] = path.bounds(largest);
			if (Math.max(x1 - x0, y1 - y0) < DOT_SIZE) shape.dot = path.centroid(largest).map(round);
		}
		return shape.d || shape.dot ? [shape] : [];
	});
	for (const { properties, geometry } of missing) {
		shapes.push({ ...properties, dot: path.centroid(geometry).map(round) });
	}
	const height = Math.ceil(path.bounds(collection)[1][1]);
	return { width: WIDTH, height, shapes };
}

/** Builds the content of static/map/world.json from world-atlas and content/countries.json. */
export function buildWorld() {
	const topology = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
	/** @type {{ code: string }[]} */
	const countries = JSON.parse(readFileSync('content/countries.json', 'utf8'));
	return drawMap(toFeatures(topology, new Set(countries.map((c) => c.code))), countries);
}
