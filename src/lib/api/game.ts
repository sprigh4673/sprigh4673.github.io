import {
	ERROR_KINDS,
	GameError,
	type GameApi,
	type GameErrorKind,
	type Puzzle,
	type Reveal,
	type Stats
} from './types';

/** The part of the Supabase client that the game uses. */
export type RpcClient = {
	rpc(
		fn: string,
		args?: Record<string, unknown>
	): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

/** A GameError from a Supabase error. A message that is not a game error name means that the server did not answer. */
export function toGameError(error: { message?: string } | null | undefined): GameError {
	const message = error?.message ?? '';
	const known = (ERROR_KINDS as readonly string[]).includes(message);
	return new GameError(known ? (message as GameErrorKind) : 'offline', message);
}

/** The 3 game functions of spec section 8.5. Every failure is a GameError. */
export function gameApi(client: RpcClient): GameApi {
	async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
		let result: { data: unknown; error: { message: string } | null };
		try {
			result = await client.rpc(fn, args);
		} catch (error) {
			throw new GameError('offline', String(error));
		}
		if (result.error) throw toGameError(result.error);
		return result.data as T;
	}

	return {
		getPuzzle: () => call<Puzzle | null>('get_puzzle'),
		submitPicks: (date, question, picks) =>
			call<Reveal>('submit_picks', { p_date: date, p_question: question, p_picks: picks }),
		getMyStats: () => call<Stats>('get_my_stats')
	};
}
