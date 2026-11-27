import { feature, merge } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { geoContains } from 'd3-geo';
import { mapFeature } from './mapping.js';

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
