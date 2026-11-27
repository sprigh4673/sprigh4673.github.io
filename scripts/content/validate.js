/**
 * @typedef {{ id: string, category: string, difficulty: number, prompt: string, answers: string[],
 *   note: string, source: string, asOf: string, status: string }} Question
 */

export const CATEGORIES = ['food', 'animals', 'sports', 'nature', 'culture', 'landmarks'];

/**
 * Applies the rejection rules of spec section 7.
 * @param {Question[]} questions
 * @param {Set<string>} countryCodes
 * @returns {string[]} One message for each problem. Empty when all questions pass.
 */
export function validateQuestions(questions, countryCodes) {
	/** @type {string[]} */
	const errors = [];
	const ids = new Set();
	const prompts = new Set();
	for (const q of questions) {
		const name = q.id || '(no id)';
		const fail = (/** @type {string} */ message) => errors.push(`${name}: ${message}`);
		if (!q.id) fail('id is missing');
		else if (ids.has(q.id)) fail('id is not unique');
		ids.add(q.id);
		const prompt = String(q.prompt ?? '').trim().toLowerCase();
		if (!prompt) fail('prompt is missing');
		else if (prompts.has(prompt)) fail('prompt is not unique');
		prompts.add(prompt);
		if (!CATEGORIES.includes(q.category)) fail(`category ${q.category} is not valid`);
		if (![1, 2, 3].includes(q.difficulty)) fail('difficulty must be 1, 2 or 3');
		if (!['draft', 'approved'].includes(q.status)) fail('status must be draft or approved');
		if (!/^https?:\/\/\S+$/.test(q.source ?? '')) fail('source must be an http or https link');
		if (!Array.isArray(q.answers)) {
			fail('answers must be a list');
			continue;
		}
		const answers = q.answers;
		if (answers.length < 4 || answers.length > 20) fail(`needs 4 to 20 answers, has ${answers.length}`);
		const seen = new Set();
		for (const code of answers) {
			if (!countryCodes.has(code)) fail(`answer ${code} is not a country code`);
			if (seen.has(code)) fail(`answer ${code} appears twice`);
			seen.add(code);
		}
	}
	return errors;
}
