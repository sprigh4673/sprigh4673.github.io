# Plan 6: Publishing

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the game at <https://wunderlost-game.github.io/> with a live Supabase project.

**Architecture:** A GitHub Actions workflow runs every check on each push to `main`, against a local Supabase stack in Docker. Then it publishes the static site with `actions/deploy-pages`. The live database gets its migrations and content from the owner's machine, never from the workflow.

**Tech Stack:** GitHub Actions, GitHub Pages, the Supabase CLI, the Supabase free plan.

- Date: 2026-11-28
- Spec: [Phase 1 design](../specs/2026-11-27-wunderlost-phase-1-design.md), sections 12.4, 13 and 14
- Roadmap: [Phase 1 roadmap](2026-11-27-phase-1-roadmap.md), notes for Plan 6

## Work rules

1. Work in the repository root on the `main` branch.
2. Each commit message ends with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
3. Never run the tests against the live project.
4. Never print `.env` or a secret key. The publishable key is public by design.
5. Push only `main`. Never push `refs/backup/*`, and never use `git push --all` or `--mirror`.

## Decisions in this plan

1. Before the first push, a rewrite of the local history removed an absolute local folder path from the plan documents (`git filter-repo --replace-text`). Each commit got a new hash. The local ref `refs/backup/pre-publish` keeps the old history.
2. One workflow, `.github/workflows/publish.yml`, has 2 jobs. The `build` job runs all the checks and the build. The `deploy` job publishes the site, and it starts only when the `build` job passes.
3. The workflow pins each action to a full commit hash. A comment gives the version.
4. The workflow starts only the database, sign-in (`gotrue`), PostgREST and Kong. The tests need no other service.
5. The unit tests and the build use the repository variables. The API tests use the values of the local stack from `npx supabase status -o env`, so they never reach the live project.
6. The workflow also runs `npm run check`. Spec section 13, item 5 does not name it, but it is fast, and Plan 4 requires 0 type errors.
7. The workflow never writes to the live database. The README section "Publish" gives the steps for migrations and content.
8. Privacy limit: for a public repository, GitHub shows the account that pushes. The Actions page and the public events API show it for each push. The organization membership stays private, but a push from a personal account shows that account. The owner decides before the first push (Task 5, step 1).
9. Supabase can pause a free project after 1 week with no activity. Then the site shows the offline message until the owner restores the project in the dashboard. Phase 1 accepts this.

## Task 1: Remove the local folder path from the history (done)

- [x] Make a bundle of all refs and the ref `refs/backup/pre-publish`.
- [x] Replace the absolute local path of the repository with `/path/to/wunderlost` in all of `main` with `git filter-repo --replace-text --refs main`.
- [x] Check that no commit on `main` has the old path, and that every commit has the author `Wunderlost <wunderlost-game@users.noreply.github.com>`.
- [x] Change the 10 commit hashes in the plan documents to the new hashes (commit `836fb02`).

## Task 2: The workflow (done)

**Files:** Create `.github/workflows/publish.yml`.

- [x] Write the workflow. Its steps: `npm ci`, `content:check`, `check`, `npm test`, `supabase start` with the other services left out, `test:db`, a content upload to the local database, `test:api`, the build and `upload-pages-artifact`. The `deploy` job runs `deploy-pages`.
- [x] Run the same steps in a clean clone, with stand-in values for the repository variables. Result: 0 content errors, 0 type errors, 114 unit tests, 65 pgTAP tests and 4 db tests, 5 API tests, and a build with all 5 pages.

## Task 3: The README section "Publish" (done)

**Files:** Modify `README.md`.

- [x] Say what the workflow does and which repository variables it reads.
- [x] Give the steps for new migrations (`npx supabase db push --remote ...`) and new content (`npm run content:upload`).

## Task 4: The owner's actions (spec section 14)

The controller cannot do these steps. They need the owner's accounts.

- [x] **Step 1: GitHub organization.** Create the free organization `wunderlost-game`. Keep your membership private (this is the default).
- [x] **Step 2: GitHub CLI access.** New organizations limit OAuth apps. In the organization, open Settings > Third-party Access > OAuth app policy. Approve "GitHub CLI", or remove the limit.
- [x] **Step 3: Supabase project.** Create a free account and a project with the name `wunderlost`. Choose the region nearest to most players. Keep the Data API on. Keep the database password in your password manager.
- [x] **Step 4: Anonymous sign-ins.** In the project, open Authentication > Sign In / Providers. Turn on "Allow anonymous sign-ins", and click "Save changes". The switch alone does not save the setting.
  The controller checks it with `curl -s "$URL/auth/v1/settings" -H "apikey: $KEY" | jq .external.anonymous_users`. Expected: `true`.
- [x] **Step 5: CLI login.** Run `npx supabase login` in the repository root.
- [x] **Step 6: Connection string.** In the dashboard, open Connect > Session pooler. Put the string in `.env` as `DATABASE_URL`, with the real password. Follow `.env.example`. Keep the 2 local `PUBLIC_` lines in `.env` as they are. Do not paste the string in the chat.

## Task 5: The live database

- [x] **Step 1: The push account.** Ask the owner which account pushes (decision 8): the owner's own account, or a separate machine account.
- [x] **Step 2: Find the project.** Run `npx supabase projects list`. Note the reference id as `REF`.
- [x] **Step 3: Get the publishable key.** Print only the publishable key, never the secret keys:

  ```bash
  npx supabase projects api-keys --project-ref REF -o json | jq -r '.[] | select(.type == "publishable") | .api_key'
  ```

  If the JSON has other field names, look at the names only (`jq '.[0] | keys'`). Do not print the values.
- [x] **Step 4: Apply the migrations.** Run:

  ```bash
  npx supabase db push --dry-run --remote "$(grep '^DATABASE_URL=' .env | cut -d= -f2-)"
  ```

  Expected: the 4 migrations in `supabase/migrations/`. Then run the same command with `--yes` in place of `--dry-run`. The CLI changes a hosted database only with `--yes`.
- [x] **Step 5: Exposed schemas (roadmap note 5).** With `URL=https://REF.supabase.co` and `KEY` = the publishable key, run:

  ```bash
  curl -s "$URL/rest/v1/countries?limit=1" -H "apikey: $KEY" -H "Accept-Profile: private"
  ```

  Expected: code `PGRST106` and the hint `Only the following schemas are exposed: public, graphql_public`.
- [x] **Step 6: No rollback on request (roadmap note 6).** Run:

  ```bash
  curl -s -D - -o /dev/null "$URL/rest/v1/countries?limit=1" -H "apikey: $KEY" -H "Prefer: tx=rollback"
  ```

  Expected: `HTTP/2 200` and no `Preference-Applied` header with `tx=rollback`. The local stack gave the same result.
- [x] **Step 7: The schedule (roadmap notes 3 and 7).** Launch day is the day of the first upload (UTC). If the first date in `content/schedule.json` is not launch day, write `[]` to the file, and run `npm run content:schedule` and `npm run content:check`. Commit the file with the subject `content: start the schedule on launch day`. A new project has no test plays, so roadmap note 4 needs no action.
- [x] **Step 8: Upload the content.** Run `npm run content:upload`. Expected: `Uploaded 197 countries, ... questions and ... puzzle days.`

## Task 6: The repository and the first publish

- [x] **Step 1: Check the access.** Run `gh api orgs/wunderlost-game --jq .login`. Expected: `wunderlost-game`.
- [x] **Step 2: Create the repository.**

  ```bash
  gh repo create wunderlost-game/wunderlost-game.github.io --public --description "A free daily geography game" --homepage https://wunderlost-game.github.io/
  ```

- [x] **Step 3: Set the repository variables.**

  ```bash
  gh variable set PUBLIC_SUPABASE_URL -R wunderlost-game/wunderlost-game.github.io --body "https://REF.supabase.co"
  gh variable set PUBLIC_SUPABASE_PUBLISHABLE_KEY -R wunderlost-game/wunderlost-game.github.io --body "THE_PUBLISHABLE_KEY"
  ```

- [x] **Step 4: Publish from GitHub Actions.**

  ```bash
  gh api -X POST repos/wunderlost-game/wunderlost-game.github.io/pages -f build_type=workflow
  ```

- [x] **Step 5: Push `main` only.**

  ```bash
  git remote add origin git@github.com:wunderlost-game/wunderlost-game.github.io.git
  git push -u origin main
  ```

  If the push account has no SSH key, use `https://github.com/wunderlost-game/wunderlost-game.github.io.git` and run `gh auth setup-git` first.
- [x] **Step 6: Watch the run.** `gh run watch` needs a run id when no one can choose a run interactively. The run can take a few seconds to show. Run:

  ```bash
  R=wunderlost-game/wunderlost-game.github.io
  gh run watch "$(gh run list -R $R -L 1 --json databaseId -q '.[0].databaseId')" -R $R --exit-status
  ```

  Both jobs must pass.

## Task 7: The check on the live site

- [x] **Step 1: Spec section 12.4.** On <https://wunderlost-game.github.io/>, play a full puzzle at 375 px and at desktop width. This makes a real play for today.
- [x] **Step 2: Roadmap note 2.** Open `/play/` with the trailing slash. The page must work. GitHub Pages sends status 404 for the fallback page, and this is expected.
- [x] **Step 3: Roadmap note 12.** In the network panel, look for failed requests to Supabase. There must be none.
- [x] **Step 4: Other pages.** Open "How to play" and "Privacy".

## Changes after the review

An independent review of Tasks 1 to 3 found these points:

1. The build accepts empty `PUBLIC_` values, so a missing repository variable gave a broken site with no failed step. The workflow now stops at the start unless the URL starts with `https://` and the key starts with `sb_publishable_`. This also stops a secret key that someone puts in the variable by mistake.
2. `gh run watch` with no run id asks for a choice, and this fails in a session that cannot answer. Task 6, step 6 now gives the id.
3. A `DATABASE_URL` in the shell wins over the value in `.env`. The README now runs the upload with `env -u DATABASE_URL`, so both live steps use `.env`.
4. Task 6, step 5 now says what to do when the push account has no SSH key.

## Task 8: Record the launch

- [x] Add a section "Launch" at the end of this plan with the date, the run, and the results of Tasks 5 to 7.
- [x] In the roadmap, add the date of the launch to the Plan 6 row.
- [x] Commit with the subject `docs: record the launch` and push `main`.

## Launch

- Date: 2026-11-28. Puzzle #1 is on 2026-11-28.
- Site: <https://wunderlost-game.github.io/>
- Push account: the owner's own GitHub account, for now (decision 8). A machine account can take over later.
- Supabase project: region `eu-west-1`, Postgres 17.

Results:

1. Task 5: the live database has the 4 migrations. Only `public` and `graphql_public` are exposed. A rollback request gets status 200 and no `Preference-Applied` header. Signed-out users can read `countries`, and they cannot call `get_my_stats`. The first upload wrote 197 countries, 56 questions and 15 puzzle days.
2. Task 6: the first run passed in 1 minute 43 seconds. It found 0 content errors and 0 type errors. 114 unit tests, 65 pgTAP tests, 4 db tests and 5 API tests passed. Then it published the site.
3. Task 7: at 375 px, a full puzzle gave 600, 150 and 1,200 points (1,950 in total, streak 1). Each Supabase call returned status 200, and the console had no errors. `/play/` got status 404, and the fallback page worked. At 1024 px, the results page showed the same score with no horizontal scroll.
4. Each player gets 1 play each day, so the live check did not play the questions again at desktop width. The Plan 4 check played them at desktop width on the same build.
5. The Supabase CLI deprecates `--db-url`. The README and this plan use `--remote` and `--yes`.

Still open:

- The playtest on real phones (roadmap note 11).
- The countdown at 00:00 UTC on the live site (roadmap note 12).
