import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameApi } from './types';

const fake = vi.hoisted(() => ({
	session: null as object | null,
	signIns: 0,
	options: undefined as { auth?: { detectSessionInUrl?: boolean } } | undefined
}));

vi.mock('@supabase/supabase-js', () => ({
	createClient: (_url: string, _key: string, options: typeof fake.options) => {
		fake.options = options;
		return {
			auth: {
				getSession: async () => ({ data: { session: fake.session }, error: null }),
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

beforeEach(async () => {
	// client.ts keeps module state, so each test loads a fresh copy.
	vi.resetModules();
	({ api } = await import('./client'));
	fake.session = null;
	fake.signIns = 0;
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
