import postgres from 'postgres';
import { loadContent } from './load.js';
import { uploadContent } from './upload.js';
import { validateContent } from './validate.js';

const content = loadContent('content');
const errors = validateContent(content);
if (errors.length) {
	for (const error of errors) console.error(error);
	console.error('Fix these errors first. Run npm run content:check.');
	process.exit(1);
}
if (!process.env.DATABASE_URL) {
	console.error('DATABASE_URL is not set. Put the session pooler connection string in .env.');
	process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
try {
	const counts = await sql.begin((tx) => uploadContent(tx, content));
	console.log(
		`Uploaded ${counts.countries} countries, ${counts.questions} questions and ${counts.puzzles} puzzle days.`
	);
} finally {
	await sql.end();
}
