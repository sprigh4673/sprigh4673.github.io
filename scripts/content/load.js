import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Reads and parses a JSON file. An error names the file.
 * @param {string} path
 */
function readJson(path) {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch (error) {
		throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
	}
}

/**
 * Reads content/countries.json, every file in content/questions/ and content/schedule.json.
 * @param {string} dir The content folder.
 */
export function loadContent(dir) {
	/** @type {{ code: string, name: string, aliases: string[] }[]} */
	const countries = readJson(join(dir, 'countries.json'));
	const questionDir = join(dir, 'questions');
	const files = existsSync(questionDir)
		? readdirSync(questionDir).filter((f) => f.endsWith('.json')).sort()
		: [];
	/** @type {import('./validate.js').Question[]} */
	const questions = files.flatMap((f) => {
		const path = join(questionDir, f);
		const list = readJson(path);
		if (!Array.isArray(list)) throw new Error(`${path}: must be a list of questions`);
		return list;
	});
	const schedulePath = join(dir, 'schedule.json');
	/** @type {import('./schedule.js').Day[]} */
	const schedule = existsSync(schedulePath) ? readJson(schedulePath) : [];
	if (!Array.isArray(schedule)) throw new Error(`${schedulePath}: must be a list of days`);
	return { countries, questions, schedule };
}
