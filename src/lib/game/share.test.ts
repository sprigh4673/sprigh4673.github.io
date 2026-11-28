import { describe, it, expect } from 'vitest';
import type { Puzzle, Reveal } from '../api/types';
import { resultLines, shareText, totalScore } from './share';

function reveal(question: number, results: boolean[], multiplier: number, score: number): Reveal {
	return {
		question,
		picks: results.map((correct, i) => ({ code: `C${i}`, correct })),
		multiplier,
		score,
		answers: [],
		note: '',
		source: '',
		asOf: null
	};
}

function puzzle(reveals: (Reveal | null)[], categories = ['sports', 'food', 'animals']): Puzzle {
	return {
		date: '2026-11-28',
		number: 12,
		questions: reveals.map((r, i) => ({
			question: i + 1,
			category: categories[i],
			difficulty: i + 1,
			prompt: `Question ${i + 1}`,
			reveal: r
		}))
	};
}

describe('shareText', () => {
	it('gives the text of spec section 3.3, with a 10-character label column', () => {
		const day = puzzle([
			reveal(1, [true, true, true], 2, 600),
			reveal(2, [true, true, false], 1, 150),
			reveal(3, [true, true, true, true], 3, 1200)
		]);
		expect(shareText(day).split('\n')).toEqual([
			'Wunderlost #12 · 1,950',
			'Sports    ✓✓✓     ×2   600',
			'Food      ✓✓✗          150',
			'Animals   ✓✓✓✓    ×3  1200',
			'wunderlost-game.github.io'
		]);
	});

	it('shows a lost gamble as ×0 with its negative score', () => {
		const day = puzzle([
			reveal(1, [true, true, true, false], 0, -50),
			reveal(2, [false], 1, -50),
			reveal(3, [true], 1, 100)
		]);
		expect(shareText(day).split('\n')).toEqual([
			'Wunderlost #12 · 0',
			'Sports    ✓✓✓✗    ×0   −50',
			'Food      ✗            −50',
			'Animals   ✓            100',
			'wunderlost-game.github.io'
		]);
	});

	it('keeps the 9-letter label "Landmarks" apart from the marks', () => {
		const day = puzzle([reveal(1, [true, true, true], 2, 600)], ['landmarks']);
		expect(shareText(day).split('\n')[1]).toBe('Landmarks ✓✓✓     ×2   600');
	});
});

describe('totalScore and resultLines', () => {
	it('count only the answered questions', () => {
		const half = puzzle([reveal(1, [true], 1, 100), null, null]);
		expect(totalScore(half)).toBe(100);
		expect(resultLines(half)).toEqual([{ label: 'Sports', marks: '✓', multiplier: '', score: 100 }]);
	});
});
