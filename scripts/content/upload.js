/**
 * Writes the content to the database. Call it inside a transaction.
 * A puzzle day that has plays must stay the same. The schedule replaces all other puzzle days.
 * @param {import('postgres').TransactionSql} tx
 * @param {{ countries: { code: string, name: string }[], questions: import('./validate.js').Question[],
 *   schedule: import('./schedule.js').Day[] }} content
 * @returns {Promise<{ countries: number, questions: number, puzzles: number }>}
 */
export async function uploadContent(tx, { countries, questions, schedule }) {
	if (countries.length) {
		await tx`
			insert into public.countries ${tx(countries.map(({ code, name }) => ({ code, name })))}
			on conflict (code) do update set name = excluded.name`;
	}
	if (questions.length) {
		const rows = questions.map((q) => ({
			id: q.id,
			category: q.category,
			difficulty: q.difficulty,
			prompt: q.prompt,
			answers: q.answers,
			note: q.note ?? '',
			source: q.source,
			as_of: q.asOf || null,
			status: q.status
		}));
		await tx`
			insert into private.questions ${tx(rows)}
			on conflict (id) do update set
				category = excluded.category, difficulty = excluded.difficulty, prompt = excluded.prompt,
				answers = excluded.answers, note = excluded.note, source = excluded.source,
				as_of = excluded.as_of, status = excluded.status`;
	}

	const played = await tx`
		select date::text as date, number, question_ids from private.puzzles z
		where exists (select 1 from private.plays p where p.date = z.date)`;
	const byDate = new Map(schedule.map((day) => [day.date, day]));
	for (const old of played) {
		const day = byDate.get(old.date);
		if (!day || day.number !== old.number || day.questions.join() !== old.question_ids.join()) {
			throw new Error(`${old.date} has plays, so the schedule must keep it the same`);
		}
	}

	await tx`delete from private.puzzles z where not exists (select 1 from private.plays p where p.date = z.date)`;
	const playedDates = new Set(played.map((old) => old.date));
	const days = schedule
		.filter((day) => !playedDates.has(day.date))
		.map((day) => ({ date: day.date, number: day.number, question_ids: day.questions }));
	if (days.length) await tx`insert into private.puzzles ${tx(days)}`;
	return { countries: countries.length, questions: questions.length, puzzles: schedule.length };
}
