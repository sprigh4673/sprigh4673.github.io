import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildWorld } from './build.js';

const FILE = 'static/map/world.json';

describe(FILE, () => {
	const built = JSON.stringify(buildWorld());

	it('is the output of the map build', () => {
		const file = existsSync(FILE) && readFileSync(FILE, 'utf8');
		expect(file === built, 'Run npm run map:build').toBe(true);
	});

	it('is smaller than 250 KB after gzip', () => {
		expect(gzipSync(built).length).toBeLessThan(250 * 1024);
	});
});
