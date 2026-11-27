import { CATEGORIES } from './validate.js';

/** @typedef {{ date: string, number: number, questions: string[] }} Day */
/** @typedef {import('./validate.js').Question} Question */

const DAY_MS = 86_400_000;

/**
 * @param {string} date YYYY-MM-DD
 * @param {number} days
 */
export function addDays(date, days) {
	return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Adds days to the schedule until the approved questions cannot fill another day.
 * Each new day has questions of difficulty 1, 2 and 3, in that order, from 3 different categories.
 * It prefers the categories that were used least recently.
 * @param {{ schedule: Day[], questions: Question[], today: string }} input
 * @returns {{ schedule: Day[], added: Day[], unused: number, futureDays: number }}
 */
export function planSchedule({ schedule, questions, today }) {
	const used = new Set(schedule.flatMap((day) => day.questions));
	const pool = questions
		.filter((q) => q.status === 'approved' && !used.has(q.id))
		.sort((a, b) => a.id.localeCompare(b.id));

	// The number of the last day that used each category. 0 means never.
	const categoryOf = new Map(questions.map((q) => [q.id, q.category]));
	/** @type {Map<string, number>} */
	const lastUsed = new Map();
	for (const day of schedule) {
		for (const id of day.questions) lastUsed.set(categoryOf.get(id) ?? '', day.number);
	}

	const next = schedule.length ? addDays(schedule[schedule.length - 1].date, 1) : today;
	let date = next > today ? next : today;
	const first = schedule[0]?.date ?? date;
	/** @type {Day[]} */
	const added = [];

	for (;;) {
		const best = bestDay(pool, lastUsed);
		if (!best) break;
		const number = Math.round((Date.parse(date) - Date.parse(first)) / DAY_MS) + 1;
		added.push({ date, number, questions: best.map((q) => q.id) });
		for (const q of best) {
			pool.splice(pool.indexOf(q), 1);
			lastUsed.set(q.category, number);
		}
		date = addDays(date, 1);
	}

	const result = [...schedule, ...added];
	return {
		schedule: result,
		added,
		unused: pool.length,
		futureDays: result.filter((day) => day.date > today).length
	};
}

/**
 * The 3 questions for the next day, or null when no valid day is left.
 * @param {Question[]} pool
 * @param {Map<string, number>} lastUsed
 */
function bestDay(pool, lastUsed) {
	const find = (/** @type {string} */ category, /** @type {number} */ difficulty) =>
		pool.find((q) => q.category === category && q.difficulty === difficulty);
	/** @type {Question[] | null} */
	let best = null;
	let bestScore = Infinity;
	for (const c1 of CATEGORIES) {
		for (const c2 of CATEGORIES) {
			for (const c3 of CATEGORIES) {
				if (c1 === c2 || c1 === c3 || c2 === c3) continue;
				const day = [find(c1, 1), find(c2, 2), find(c3, 3)];
				if (day.some((q) => !q)) continue;
				const score = [c1, c2, c3].reduce((sum, c) => sum + (lastUsed.get(c) ?? 0), 0);
				if (score < bestScore) {
					best = /** @type {Question[]} */ (day);
					bestScore = score;
				}
			}
		}
	}
	return best;
}
