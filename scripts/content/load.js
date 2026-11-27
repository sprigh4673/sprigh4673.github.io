import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Reads content/countries.json and every file in content/questions/.
 * @param {string} dir The content folder.
 */
export function loadContent(dir) {
	/** @type {{ code: string, name: string, aliases: string[] }[]} */
	const countries = JSON.parse(readFileSync(join(dir, 'countries.json'), 'utf8'));
	const questionDir = join(dir, 'questions');
	const files = existsSync(questionDir)
		? readdirSync(questionDir).filter((f) => f.endsWith('.json')).sort()
		: [];
	/** @type {import('./validate.js').Question[]} */
	const questions = files.flatMap((f) => JSON.parse(readFileSync(join(questionDir, f), 'utf8')));
	return { countries, questions };
}
