import { loadContent } from './load.js';
import { validateQuestions } from './validate.js';

const { countries, questions } = loadContent('content');
const errors = validateQuestions(questions, new Set(countries.map((c) => c.code)));
for (const error of errors) console.error(error);
const approved = questions.filter((q) => q.status === 'approved').length;
console.log(`${questions.length} questions, ${approved} approved, ${errors.length} errors`);
process.exitCode = errors.length ? 1 : 0;
