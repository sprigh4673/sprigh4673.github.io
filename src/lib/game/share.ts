import type { Puzzle } from '../api/types';
import { category } from './categories';
import { formatScore } from './score';

export const SITE = 'wunderlost-game.github.io';

export type ResultLine = { label: string; marks: string; multiplier: string; score: number };

/** One line for each answered question, in question order. */
export function resultLines(puzzle: Puzzle): ResultLine[] {
	return puzzle.questions.flatMap((q) => {
		if (!q.reveal) return [];
		const { picks, multiplier, score } = q.reveal;
		return [
			{
				label: category(q.category).short,
				marks: picks.map((p) => (p.correct ? '✓' : '✗')).join(''),
				multiplier: multiplier === 1 ? '' : `×${multiplier}`,
				score
			}
		];
	});
}

/** The sum of the scores of the answered questions. */
export function totalScore(puzzle: Puzzle): number {
	return puzzle.questions.reduce((sum, q) => sum + (q.reveal?.score ?? 0), 0);
}

/** A line score has no thousands separator ("1200"), as in spec section 3.3. */
function lineScore(score: number): string {
	return score < 0 ? `−${-score}` : String(score);
}

/** The text that the Share button copies (spec section 3.3 and decision 2 of this plan). */
export function shareText(puzzle: Puzzle): string {
	const lines = resultLines(puzzle).map(
		(l) =>
			`${l.label.padEnd(10)}${l.marks.padEnd(8)}${l.multiplier.padEnd(2)}${lineScore(l.score).padStart(6)}`
	);
	return [`Wunderlost #${puzzle.number} · ${formatScore(totalScore(puzzle))}`, ...lines, SITE].join(
		'\n'
	);
}
