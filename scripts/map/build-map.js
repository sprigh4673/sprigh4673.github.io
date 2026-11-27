import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildWorld } from './build.js';

const json = JSON.stringify(buildWorld());
mkdirSync('static/map', { recursive: true });
writeFileSync('static/map/world.json', json);
const kb = (/** @type {number} */ bytes) => Math.round(bytes / 1024);
console.log(
	`Wrote static/map/world.json: ${kb(json.length)} KB, ${kb(gzipSync(json).length)} KB after gzip.`
);
