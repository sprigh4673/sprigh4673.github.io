import { loadContent } from './load.js';
import { validateContent } from './validate.js';

const content = loadContent('content');
const errors = validateContent(content);
for (const error of errors) console.error(error);
const approved = content.questions.filter((q) => q.status === 'approved').length;
console.log(
	`${content.questions.length} questions, ${approved} approved, ${content.schedule.length} days, ${errors.length} errors`
);
process.exitCode = errors.length ? 1 : 0;
