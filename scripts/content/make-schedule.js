import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadContent } from './load.js';
import { planSchedule } from './schedule.js';
import { validateQuestions } from './validate.js';

const FILE = 'content/schedule.json';
const { countries, questions } = loadContent('content');
const errors = validateQuestions(questions, new Set(countries.map((c) => c.code)));
if (errors.length) {
	for (const error of errors) console.error(error);
	console.error('Fix these errors first. Run npm run content:check.');
	process.exit(1);
}

const schedule = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];
const today = new Date().toISOString().slice(0, 10);
const plan = planSchedule({ schedule, questions, today });
writeFileSync(FILE, `${JSON.stringify(plan.schedule, null, '\t')}\n`);

const range = plan.added.length
	? ` (${plan.added[0].date} to ${plan.added[plan.added.length - 1].date})`
	: '';
console.log(`Added ${plan.added.length} days${range}. ${plan.unused} approved questions are not used.`);
if (plan.futureDays < 7) {
	console.warn(`Warning: only ${plan.futureDays} future days have a puzzle. Approve more questions.`);
}
