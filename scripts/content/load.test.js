import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from './load.js';

/** @type {string} */
let dir;

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'wunderlost-content-'));
	writeFileSync(join(dir, 'countries.json'), '[{"code":"FRA","name":"France","aliases":[]}]');
	mkdirSync(join(dir, 'questions'));
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('loadContent', () => {
	it('names the file that has bad JSON', () => {
		writeFileSync(join(dir, 'questions', 'food.json'), '[{"id":');
		expect(() => loadContent(dir)).toThrow(/food\.json: /);
	});

	it('rejects a file that is not a list of questions', () => {
		writeFileSync(join(dir, 'questions', 'food.json'), '{"id":"f1"}');
		expect(() => loadContent(dir)).toThrow(/food\.json: must be a list of questions/);
	});
});
