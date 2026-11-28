# Wunderlost Phase 1 roadmap

- Date: 2026-11-27
- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md)

Phase 1 has 6 parts. Each part has its own plan. Each plan gives working, tested software.

## Plans

| Plan | Part | Result | Spec sections | Needs |
|---|---|---|---|---|
| 1 | Foundation | SvelteKit app that builds. Country list, country search, `content:check`, `content:schedule`. | 5, 6.2, 7 (steps 1 to 4), 8.1, 12.2 (item 1), 12.3 (items 1 and 2) | Nothing |
| 2 | Database | Supabase migrations: tables, Row Level Security, `get_puzzle`, `submit_picks`, `get_my_stats`. pgTAP tests. `content:upload`. | 4, 7 (step 5), 8.3 to 8.6, 12.1 | Plan 1. Docker. |
| 3 | Map data | Build script for `static/map/world.json`, territory mapping, dots for small countries. | 5 (items 3 to 5), 8.2 (items 1 to 5), 12.2 (item 2), 12.3 (item 3) | Plan 1 |
| 4 | Game UI | All screens, map with zoom, pick slots, reveal, results, share text, countdown, errors, Field Sketchbook look. | 3, 8.1, 8.2 (item 6), 8.3, 9, 10, 11, 12.2 (items 3 to 5) | Plans 1, 2 and 3 |
| 5 | Content | Approximately 60 draft questions. You review them. Schedule for 14 days. | 6, 7 | Plan 1. Your review. |
| 6 | Publishing | GitHub organization and repo, Supabase project, GitHub Actions, GitHub Pages, first upload, manual check. Launched on 2026-11-28. | 12.4, 13, 14 | All plans. Your actions in spec section 14. |

## Order

1. Plan 1.
2. Plans 2, 3 and 5. These do not depend on each other.
3. Plan 4.
4. Plan 6.

Each plan gets its detailed file just before its work starts. Then it can use what the earlier plans made.

## Decisions made during planning

1. The content scripts are plain JavaScript modules with JSDoc types. The local Node 22 build has no TypeScript support. The app code is TypeScript.
2. Each puzzle day has exactly one question of difficulty 1, 2 and 3, in that order. This is how the schedule applies "in order of difficulty" (spec section 7). Approve a balance of difficulties.
3. When `content/schedule.json` is empty, the schedule starts today. Plan 6 resets the file and makes the schedule on launch day.
4. `content:check` also rejects a missing `id` and a `status` that is not `draft` or `approved` (spec section 6.2).

## Notes for later plans

These notes come from the reviews of Plan 1.

### Plan 2: Database

1. Before the upload, make sure that each question id in `content/schedule.json` exists and is approved, and that no date is in the schedule twice.
2. `asOf` and `note` can be empty. The database columns must accept this.
3. Never change a puzzle day that has plays.
4. Add `.env.example` with placeholder values only.
5. `check.js` and `make-schedule.js` both load and validate the content. The upload script will do this too, so move these steps into one shared function.
6. When `content/schedule.json` has bad JSON, the error must name the file.

### Plan 3: Map data

1. Put the map script tests in the same Vitest project as the content tests (`scripts/**/*.test.js`).

### Plan 4: Game UI

1. Replace the template home page, the template favicon and the empty `src/lib/index.ts`.
2. Keep the category ids and their labels in one place for the UI and the scripts.
3. After a playtest, think about a word-start rank in search, and about "st" and "saint".
4. For the local full stack (`npx supabase start`), set `"enable_anonymous_sign_ins": true` in `supabase/config.jsonc`.
5. The JSON shapes of the game functions are in Plan 2, "Decisions in this plan", item 3.
6. The format of `static/map/world.json` is in Plan 3, "Decisions in this plan", item 2. Use `shapeLabel` from `src/lib/game/map.ts` for the labels.
7. Draw the dots at the same screen size at every zoom. After a playtest, change `DOT_SIZE` in `scripts/map/build.js` if too many or too few countries get a dot.
8. Show "Map data: Natural Earth" on the privacy page. The data is in the public domain, so this credit is optional.
9. The map has no shape for 13 very small territories, for example Bermuda. Other small territories are only specks, for example Anguilla and Aruba. 7 very small countries have only a dot, for example Vatican City.
10. The Tuvalu dot is at the right edge of the map (x = 1000), and the Fiji dot is at x = 990.8. Parts of Fiji are near both edges (x = 0.5 and x = 997.8). Keep a margin of at least the dot radius around the map, in the viewBox and in the zoom translate extent. Then these dots are not cut off.
11. These pairs of dots are less than 5 map units apart: VCT and LCA, KNA and ATG, QAT and BHR, RWA and BDI, MNE and XKX, MKD and XKX, VCT and GRD, LCA and BRB, VCT and BRB. In the playtest, check the taps on these dots at 1× zoom.

### Plan 5: Content

1. Write drafts with a balance of difficulty 1, 2 and 3 in each category.
2. When the counts are not balanced, the schedule can leave some approved questions unused. These questions go into later days.

### Plan 6: Publishing

1. Publish with `actions/deploy-pages`. Then `.nojekyll` is not necessary.
2. `/play/` with a trailing slash goes to the `404.html` fallback, and the page still works. GitHub Pages sends HTTP status 404 for the fallback page. Check this on the live site.
3. On launch day, reset `content/schedule.json` to `[]` and make the schedule again.
4. Before that reset, delete the test plays and puzzle days in the live database. The upload refuses to change a day that has plays, and its error lists those days.
5. Make sure that the exposed schemas of the live project are only `public` and `graphql_public`, as in `supabase/config.jsonc`.
6. Keep the PostgREST setting `db-tx-end` at its default (`commit`). Otherwise a player can ask for a rollback and see the answers without a saved play.
7. Plan 5 made a schedule from its own date. On launch day, reset `content/schedule.json` to `[]` and make the schedule again (item 3).
8. `npm test`, `npm run build` and `npm run dev` need `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Plan 4, decision 4). SvelteKit stops at the start when one is not set. Set both as repository variables, and give them to every workflow step that runs Vite or Vitest.
9. `npm run test:api` needs the full local stack (`npx supabase start`) and the countries in the local database. In GitHub Actions, run it after `supabase start` and a local content upload, or leave it out of the workflow.
10. After the first playtest, tune the map height on phones (`min-height` in `src/lib/ui/WorldMap.svelte`), the dot sizes (`DOT_PX`, `TAP_PX`) and the search rank (roadmap note 3 for Plan 4).
11. The controller's browser check of Plan 4 found these points for the first playtest on real phones:
    - At 1× on a 375 px screen, the dots of Qatar and Bahrain overlap, and Serbia (4 px wide) is under the dot of Kosovo. The player must zoom in. Tune `DOT_PX` and `TAP_PX` in `src/lib/ui/WorldMap.svelte`.
    - d3-zoom has no tap-or-drag limit for touch. Check on an iPhone that a short drag does not also pick a country.
    - A finger on the map pans the map and does not scroll the page (`touch-action: none`). The mouse wheel over the map zooms and does not scroll the page. Check that this is acceptable on the reveal screen, which is longer than a phone screen.
    - A tap on a 5th country does nothing and shows no message. The label under the map keeps the last tapped country after its pick is removed.
12. The final review of Plan 4 left these points for Plan 6 and later:
    - The countdown uses the clock of the device. If that clock is fast, the reload at 00:00 can still get the old puzzle, and the page then shows a new 24-hour countdown until the player reloads. Check this after the launch. A fix is to load again after about 10 seconds when the date did not change.
    - The client shows every server failure that is not a game error as "offline", and it logs nothing. On the first live deploy, look at the network panel of the browser for the real error (for example a missing grant).
    - Phase 2: if the site adds OAuth or magic-link sign-in, use `flowType: 'pkce'` and turn `detectSessionInUrl` on only for the callback page.

## Notes for Phase 2

These notes come from the database review of Plan 2.

1. A player can use a second anonymous account to see the answers first. Leaderboards need a rule for this, for example only full accounts on the leaderboard, and a CAPTCHA on anonymous sign-in.
2. Deleting an anonymous user also deletes the plays (`on delete cascade`). A clean-up job for old anonymous users therefore removes leaderboard history.
3. Supabase gives `anon` and `authenticated` rights on every new table and function in `public`. Each new table and function needs explicit `revoke` and `grant` statements, as in Plan 2.
4. A leaderboard function must return only scores and display names, never user ids.
5. Streaks count calendar days. A day with no puzzle ends every streak, so keep a puzzle on every day.
