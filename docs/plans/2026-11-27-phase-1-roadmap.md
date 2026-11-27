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
| 6 | Publishing | GitHub organization and repo, Supabase project, GitHub Actions, GitHub Pages, first upload, manual check. | 12.4, 13, 14 | All plans. Your actions in spec section 14. |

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
