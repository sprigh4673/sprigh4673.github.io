import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameApi } from './types';

const fake = vi.hoisted(() => ({
	session: null as object | null,
	signIns: 0,
	signOutOptions: [] as unknown[],
	signOutError: null as { message: string } | null,
	options: undefined as { auth?: { detectSessionInUrl?: boolean } } | undefined
}));

vi.mock('@supabase/supabase-js', () => ({
	createClient: (_url: string, _key: string, options: typeof fake.options) => {
		fake.options = options;
		return {
			auth: {
				getSession: async () => ({ data: { session: fake.session }, error: null }),
				signOut: async (options: unknown) => {
					fake.signOutOptions.push(options);
					if (!fake.signOutError) fake.session = null;
					return { error: fake.signOutError };
				},
				signInAnonymously: async () => {
					fake.signIns++;
					fake.session = { user: {} };
					return { data: {}, error: null };
				}
			},
			rpc: async () => ({
				data: { finished: 0, currentStreak: 0, bestStreak: 0 },
				error: null
			})
		};
	}
}));

let api: GameApi;
let newPlayer: () => Promise<void>;

beforeEach(async () => {
	// client.ts keeps module state, so each test loads a fresh copy.
	vi.resetModules();
	({ api, newPlayer } = await import('./client'));
	fake.session = null;
	fake.signIns = 0;
	fake.signOutOptions = [];
	fake.signOutError = null;
});

describe('the sign-in of client.ts', () => {
	it('signs in once for calls at the same time', async () => {
		await Promise.all([api.getMyStats(), api.getMyStats(), api.getMyStats()]);
		expect(fake.signIns).toBe(1);
	});

	it('signs in again when the session is gone', async () => {
		await api.getMyStats();
		fake.session = null;
		await api.getMyStats();
		expect(fake.signIns).toBe(2);
	});

	it('never reads a session from the page URL', async () => {
		await api.getMyStats();
		expect(fake.options?.auth?.detectSessionInUrl).toBe(false);
	});
});

describe('newPlayer', () => {
	it('signs out only this browser, and the next call signs in again', async () => {
		await api.getMyStats();
		await newPlayer();
		await api.getMyStats();
		expect(fake.signOutOptions).toEqual([{ scope: 'local' }]);
		expect(fake.signIns).toBe(2);
	});

	it('fails as offline when the sign-out fails', async () => {
		fake.signOutError = { message: 'down' };
		const error = await newPlayer().catch((e: unknown) => e);
		// resetModules gives client.ts its own GameError class, so the test checks the name.
		expect(error).toMatchObject({ name: 'GameError', kind: 'offline' });
	});
});
