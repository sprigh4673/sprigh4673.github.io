import postgres from 'postgres';
import { loadContent } from './load.js';
import { debugDay } from './debug.js';

// The local Supabase database only. This script never reads DATABASE_URL, so it cannot change the live project.
const LOCAL_DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

const target = process.argv[2] ?? '';
if (target !== 'today' && !/^\d{4}-\d{2}-\d{2}$/.test(target)) {
	console.error('Usage: npm run debug:day -- YYYY-MM-DD, or: npm run debug:day -- today');
	process.exit(1);
}

const { schedule } = loadContent('content');
const sql = postgres(LOCAL_DB, { max: 1, onnotice: () => {} });
try {
	const result = await sql.begin((tx) => debugDay(tx, schedule, target));
	console.log(
		`Today's local puzzle (${result.today}) now has ${result.questions.join(', ')}. Its local plays are removed.`
	);
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await sql.end();
}
