import { defineEnvVars } from '@sveltejs/kit/env';

/** The 2 public settings of the site. "static": the build puts the values into the site. */
export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, static: true },
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: { public: true, static: true }
});
