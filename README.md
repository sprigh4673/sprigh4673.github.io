# Wunderlost

Wunderlost is a free daily geography game. Each day has 3 questions. For each question, pick the countries that match.

Play at <https://wunderlost-game.github.io/>.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the local development server. |
| `npm test` | Runs the unit tests. |
| `npm run check` | Checks the types. |
| `npm run build` | Builds the static site into `build/`. |
| `npm run content:check` | Checks the questions in `content/questions/` and the schedule. |
| `npm run content:schedule` | Adds puzzle days to `content/schedule.json`. |
| `npx supabase db start` | Starts the local database in Docker. The first start downloads the images. |
| `npx supabase db reset` | Makes the local database empty and applies the migrations again. |
| `npm run test:db` | Runs the database tests. Needs the local database. |
| `npm run content:upload` | Writes the content to the database in `DATABASE_URL`. See `.env.example`. |
| `npm run map:build` | Makes `static/map/world.json` from the Natural Earth data. Run it after a change to `scripts/map/`. |

## Documents

- Design: `docs/specs/`
- Build plans: `docs/plans/`
