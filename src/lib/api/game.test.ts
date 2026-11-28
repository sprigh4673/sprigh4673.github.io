import { describe, it, expect } from 'vitest';
import { gameApi, toGameError, type RpcClient } from './game';
import { GameError } from './types';

type Result = { data: unknown; error: { message: string } | null };

/** A client that records each call and gives the same result every time. */
function fakeClient(result: Result | Error) {
	const calls: [string, Record<string, unknown> | undefined][] = [];
	const client: RpcClient = {
		rpc(fn, args) {
			calls.push([fn, args]);
			return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
		}
	};
	return { client, calls };
}

describe('gameApi', () => {
	it('calls get_puzzle with no arguments and gives its data', async () => {
		const puzzle = { date: '2026-11-28', number: 1, questions: [] };
		const { client, calls } = fakeClient({ data: puzzle, error: null });
		expect(await gameApi(client).getPuzzle()).toEqual(puzzle);
		expect(calls).toEqual([['get_puzzle', undefined]]);
	});

	it('sends the picks of one question to submit_picks', async () => {
		const { client, calls } = fakeClient({ data: { score: 100 }, error: null });
		await gameApi(client).submitPicks('2026-11-28', 2, ['FRA', 'DEU']);
		expect(calls).toEqual([
			['submit_picks', { p_date: '2026-11-28', p_question: 2, p_picks: ['FRA', 'DEU'] }]
		]);
	});

	it('turns a game error name into a GameError of that kind', async () => {
		const { client } = fakeClient({ data: null, error: { message: 'already_submitted' } });
		await expect(gameApi(client).submitPicks('2026-11-28', 1, ['FRA'])).rejects.toMatchObject({
			name: 'GameError',
			kind: 'already_submitted'
		});
	});

	it('treats every other error as offline', async () => {
		const { client } = fakeClient({ data: null, error: { message: 'TypeError: fetch failed' } });
		await expect(gameApi(client).getMyStats()).rejects.toMatchObject({ kind: 'offline' });
	});

	it('treats a client that throws as offline', async () => {
		const { client } = fakeClient(new Error('network down'));
		await expect(gameApi(client).getPuzzle()).rejects.toMatchObject({ kind: 'offline' });
	});
});

describe('toGameError', () => {
	it('keeps the server message', () => {
		const error = toGameError({ message: 'puzzle_closed' });
		expect(error).toBeInstanceOf(GameError);
		expect([error.kind, error.message]).toEqual(['puzzle_closed', 'puzzle_closed']);
	});
});
