/**
 * Debug mode, local database only: today's puzzle gets the questions of another scheduled day,
 * and today's plays are removed, so that the owner can play that day again.
 * @param {import('postgres').TransactionSql} tx
 * @param {{ date: string, questions: string[] }[]} schedule
 * @param {string} target A date (YYYY-MM-DD) in the schedule, or "today".
 * @returns {Promise<{ today: string, questions: string[] }>}
 */
export async function debugDay(tx, schedule, target) {
	const [{ today }] =
		await tx`select to_char((now() at time zone 'utc')::date, 'YYYY-MM-DD') as today`;
	const date = target === 'today' ? today : target;
	const day = schedule.find((d) => d.date === date);
	if (!day) throw new Error(`${date} is not in content/schedule.json.`);
	const found = await tx`select id from private.questions where id = any(${day.questions})`;
	if (found.length !== day.questions.length) {
		throw new Error(`A question of ${date} is not in the local database. Run the local content upload first.`);
	}
	const updated =
		await tx`update private.puzzles set question_ids = ${day.questions} where date = ${today} returning date`;
	if (!updated.length) {
		throw new Error(
			`The local database has no puzzle for today (${today}). Make sure that today is in content/schedule.json, then run the local content upload.`
		);
	}
	// Remove the plays only after the puzzle changed, so a failed call never loses plays.
	await tx`delete from private.plays where date = ${today}`;
	return { today, questions: day.questions };
}
