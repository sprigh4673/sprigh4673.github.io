import { describe, it, expect, afterAll } from 'vitest';
import postgres from 'postgres';
import { debugDay } from './debug.js';

// The local Supabase database only (npx supabase start). Never the live project.
const sql = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', {
	max: 1,
	onnotice: () => {}
});
afterAll(() => sql.end());

class Rollback extends Error {}

const OTHER = '2000-01-01';

/**
 * Runs the test body in a transaction that starts with empty game tables and always rolls back.
 * The body gets today's UTC date, a puzzle for today (q1, q2, q3) unless `withToday` is false,
 * a puzzle for another date (q4, q5, q6) and the schedule of both days.
 * @param {(tx: import('postgres').TransactionSql, today: string, schedule: { date: string, questions: string[] }[]) => Promise<void>} body
 * @param {{ withToday?: boolean }} [options]
 */
async function inRollback(body, { withToday = true } = {}) {
	try {
		await sql.begin(async (tx) => {
			await tx`delete from private.plays`;
			await tx`delete from private.puzzles`;
			await tx`delete from private.questions`;
			const [{ today }] =
				await tx`select to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') as today`;
			for (const id of ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']) {
				await tx`
					insert into private.questions (id, category, difficulty, prompt, answers, note, source, status)
					values (${id}, 'food', 1, ${`Prompt ${id}`}, ${['FRA', 'DEU', 'ITA', 'ESP']}, '', 'https://example.org', 'approved')`;
			}
			if (withToday) {
				await tx`insert into private.puzzles (date, number, question_ids) values (${today}, 1, ${['q1', 'q2', 'q3']})`;
			}
			await tx`insert into private.puzzles (date, number, question_ids) values (${OTHER}, 2, ${['q4', 'q5', 'q6']})`;
			const schedule = [
				{ date: today, questions: ['q1', 'q2', 'q3'] },
				{ date: OTHER, questions: ['q4', 'q5', 'q6'] }
			];
			await body(tx, today, schedule);
			throw new Rollback();
		});
	} catch (error) {
		if (!(error instanceof Rollback)) throw error;
	}
}

/** @param {import('postgres').TransactionSql} tx @param {string} date */
async function questionIds(tx, date) {
	const rows = await tx`select question_ids from private.puzzles where date = ${date}`;
	return rows.map((r) => r.question_ids);
}

/** @param {import('postgres').TransactionSql} tx @param {string} date */
async function addPlay(tx, date) {
	const [user] = await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
	await tx`
		insert into private.plays (user_id, date, question, picks, results, score)
		values (${user.id}, ${date}, 1, ${['FRA']}, ${[true]}, 100)`;
}

describe('debugDay', () => {
	it('gives today the questions of another day and removes today\'s plays only', () =>
		inRollback(async (tx, today, schedule) => {
			await addPlay(tx, today);
			await addPlay(tx, OTHER);
			const result = await debugDay(tx, schedule, OTHER);
			expect(result).toEqual({ today, questions: ['q4', 'q5', 'q6'] });
			expect(await questionIds(tx, today)).toEqual([['q4', 'q5', 'q6']]);
			expect([...(await tx`select date::text from private.plays`)]).toEqual([{ date: OTHER }]);
		}));

	it('gives today the scheduled questions of today for the target "today"', () =>
		inRollback(async (tx, today, schedule) => {
			await tx`update private.puzzles set question_ids = ${['q4', 'q5', 'q6']} where date = ${today}`;
			await debugDay(tx, schedule, 'today');
			expect(await questionIds(tx, today)).toEqual([['q1', 'q2', 'q3']]);
		}));

	it('rejects a date that is not in the schedule, and changes nothing', () =>
		inRollback(async (tx, today, schedule) => {
			await addPlay(tx, today);
			await expect(debugDay(tx, schedule, '1999-09-09')).rejects.toThrow('1999-09-09 is not in content/schedule.json.');
			expect(await questionIds(tx, today)).toEqual([['q1', 'q2', 'q3']]);
			expect([...(await tx`select count(*)::int as n from private.plays`)]).toEqual([{ n: 1 }]);
		}));

	it('rejects a day with a question that is not in the database', () =>
		inRollback(async (tx, today, schedule) => {
			const bad = [...schedule, { date: '2001-01-01', questions: ['q4', 'q5', 'missing'] }];
			await expect(debugDay(tx, bad, '2001-01-01')).rejects.toThrow('A question of 2001-01-01 is not in the local database.');
			expect(await questionIds(tx, today)).toEqual([['q1', 'q2', 'q3']]);
		}));

	it('rejects the call when the database has no puzzle for today', () =>
		inRollback(
			async (tx, today, schedule) => {
				await expect(debugDay(tx, schedule, OTHER)).rejects.toThrow(`The local database has no puzzle for today (${today}).`);
			},
			{ withToday: false }
		));
});
