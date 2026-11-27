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

	it('reads the schedule, or gives an empty schedule when the file is missing', () => {
		expect(loadContent(dir).schedule).toEqual([]);
		writeFileSync(join(dir, 'schedule.json'), '[{"date":"2026-12-01","number":1,"questions":["a","b","c"]}]');
		expect(loadContent(dir).schedule).toEqual([{ date: '2026-12-01', number: 1, questions: ['a', 'b', 'c'] }]);
	});

	it('names the schedule file when it has bad JSON or is not a list', () => {
		writeFileSync(join(dir, 'schedule.json'), '[{');
		expect(() => loadContent(dir)).toThrow(/schedule\.json: /);
		writeFileSync(join(dir, 'schedule.json'), '{}');
		expect(() => loadContent(dir)).toThrow(/schedule\.json: must be a list of days/);
	});
});
