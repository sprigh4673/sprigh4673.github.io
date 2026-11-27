import { describe, it, expect } from 'vitest';
import { validateQuestions } from './validate.js';

const codes = new Set(['FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'GBR']);

/** @param {Partial<import('./validate.js').Question>} [changes] */
function question(changes = {}) {
	return {
		id: 'food-test',
		category: 'food',
		difficulty: 1,
		prompt: 'Pick countries that test the check',
		answers: ['FRA', 'DEU', 'ITA', 'ESP'],
		note: '',
		source: 'https://example.org/source',
		asOf: '2026-11-27',
		status: 'draft',
		...changes
	};
}

describe('validateQuestions', () => {
	it('accepts a valid question', () => {
		expect(validateQuestions([question()], codes)).toEqual([]);
	});

	it('rejects fewer than 4 or more than 20 answers', () => {
		const many = Array.from({ length: 21 }, (_, i) => `C${i}`);
		expect(validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA'] })], codes)).toEqual([
			'food-test: needs 4 to 20 answers, has 3'
		]);
		expect(validateQuestions([question({ answers: many })], new Set(many))).toEqual([
			'food-test: needs 4 to 20 answers, has 21'
		]);
	});

	it('rejects an answer that is not a country code', () => {
		expect(validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA', 'XXX'] })], codes)).toEqual([
			'food-test: answer XXX is not a country code'
		]);
	});

	it('rejects an answer that appears twice', () => {
		expect(
			validateQuestions([question({ answers: ['FRA', 'DEU', 'ITA', 'ESP', 'FRA'] })], codes)
		).toEqual(['food-test: answer FRA appears twice']);
	});

	it('rejects a source that is missing or not an http or https link', () => {
		expect(validateQuestions([question({ source: '' })], codes)).toEqual([
			'food-test: source must be an http or https link'
		]);
		expect(validateQuestions([question({ source: 'example.org' })], codes)).toEqual([
			'food-test: source must be an http or https link'
		]);
	});

	it('rejects a missing id, and an id or a prompt that is not unique', () => {
		expect(validateQuestions([question({ id: '' })], codes)).toEqual(['(no id): id is missing']);
		const first = question({ id: 'food-a', prompt: 'Same prompt' });
		expect(validateQuestions([first, question({ id: 'food-a', prompt: 'Other' })], codes)).toEqual([
			'food-a: id is not unique'
		]);
		expect(validateQuestions([first, question({ id: 'food-b', prompt: 'same PROMPT ' })], codes)).toEqual([
			'food-b: prompt is not unique'
		]);
	});

	it('rejects a category or a difficulty that is not valid', () => {
		expect(validateQuestions([question({ category: 'music' })], codes)).toEqual([
			'food-test: category music is not valid'
		]);
		expect(validateQuestions([question({ difficulty: 4 })], codes)).toEqual([
			'food-test: difficulty must be 1, 2 or 3'
		]);
		expect(validateQuestions([question({ difficulty: '1' })], codes)).toEqual([
			'food-test: difficulty must be 1, 2 or 3'
		]);
	});

	it('rejects a status that is not draft or approved', () => {
		expect(validateQuestions([question({ status: 'aproved' })], codes)).toEqual([
			'food-test: status must be draft or approved'
		]);
	});

	it('rejects a missing prompt', () => {
		expect(validateQuestions([question({ prompt: ' ' })], codes)).toEqual([
			'food-test: prompt is missing'
		]);
	});

	it('rejects answers that are not a list', () => {
		expect(validateQuestions([question({ answers: 'FRA' })], codes)).toEqual([
			'food-test: answers must be a list'
		]);
	});
});
