# CohortTracker

CohortTracker is a self-hosted GitHub contribution intelligence dashboard for small engineering teams, cohorts, hackathons, and OSS programs.

It exists for one reason:

**make meaningful contribution visible across multiple repositories without rewarding commit theater**

## Why This Exists

GitHub makes activity visible.

It does not make accountability clear.

Small teams still end up asking the same weekly questions:

- Who is actually shipping?
- Who is reviewing and unblocking others?
- Who closed real work?
- Who looks active only because they made noise?

CohortTracker answers those questions with a weighted weekly scoreboard built around meaningful signals instead of raw commit volume.

## What It Tracks

- pull requests opened
- pull requests merged
- issues closed
- reviews submitted
- commits, with intentionally low weight

The scoring model is configurable through JSON so teams can tune the weights without changing code.

## What Ships Today

- weekly leaderboard ranked by weighted contribution score
- contributor detail view with historical activity
- cross-repo contribution sync through the GitHub API
- daily snapshot storage in SQLite
- scheduled sync with `node-cron`
- manual sync endpoint for local and server-side triggering
- GitHub Actions snapshot export for static frontend deployments
- React dashboard UI plus Express backend

## Who It Is For

- founders managing a small engineering team
- cohort or bootcamp operators
- hackathon and fellowship organizers
- OSS program leads who want a simple accountability layer

## What It Is Not

- not a commit-count vanity board
- not employee monitoring software
- not a giant engineering intelligence platform

This repo is strongest when used for small teams that want a fair, visible view of shipped work.

## Quickstart

```bash
npm install
npm run dev
```

Frontend runs through Vite on `http://localhost:5173`. The API runs through `server/index.mjs` on `http://localhost:3001`.

Copy `.env.example` to `.env` and set at least:

```bash
GITHUB_REPOSITORIES=owner-one/repo-one,owner-two/repo-two
GITHUB_TOKEN=github_pat_xxx
```

If the frontend is served from a different origin than the API, also set:

```bash
VITE_API_BASE_URL=https://your-api-host.example.com
```

If `VITE_API_BASE_URL` is missing in a split deploy, the frontend will call `/api/...` on itself and fail with `404`.

If you want a GitHub-only frontend data path, leave `VITE_API_BASE_URL` unset and set:

```bash
VITE_CONTRIBUTION_DATA_MODE=static
```

## Configuration

Main config files:

- `server/config/contribution-intelligence.json`
- `server/config/contribution-intelligence.local.json`

Useful environment variables:

- `GITHUB_REPOSITORIES`
- `GITHUB_TOKEN`
- `CONTRIBUTION_SYNC_CRON`
- `CONTRIBUTION_SYNC_TIMEZONE`
- `CONTRIBUTION_LOOKBACK_DAYS`
- `CONTRIBUTION_SYNC_SECRET`
- `ALLOWED_ORIGINS`
- `VITE_CONTRIBUTION_DATA_MODE`
- `VITE_CONTRIBUTION_SNAPSHOT_BASE_URL`

## Backend Architecture

The backend (`server/`) is an Express.js API designed to aggregate, score, store, and serve GitHub contribution data efficiently without relying on a large external database. It runs inside a Node.js process and stores data locally.

### Core Files

- **`server/index.mjs`**: The main entry point. Sets up the Express server, applies CORS policies, defines all `/api/...` routes, and bootstraps the background sync service.
- **`server/lib/contribution-intelligence/service.mjs`**: The core application logic. It orchestrates syncing data, queries the datastore, and formats payloads for the leaderboard summary, history graphs, and user details.
- **`server/lib/contribution-intelligence/github-sync.mjs`**: The external scraper. Responsible for calling the GitHub REST API (with proper pagination and auth tokens) to pull in new Pull Requests, Reviews, Commits, and Issues.
- **`server/lib/contribution-intelligence/database.mjs`**: The persistence layer. It uses the native `node:sqlite` (DatabaseSync API) to synchronously maintain contribution snapshots and logging runs in a local `data/*.sqlite` file.
- **`server/lib/contribution-intelligence/scoring.mjs`**: The scoring brain. Contains the logic determining a contributor's final score by applying configurable weight multipliers to specific activities.
- **`server/lib/contribution-intelligence/scheduler.mjs`**: The CRON worker logic. It uses `node-cron` to schedule the background syncing jobs (e.g. daily at 6 AM UTC) that keep the database fresh.
- **`server/lib/contribution-intelligence/config.mjs`**: Configuration loader. Merges settings seamlessly from the `server/config/*.json` flatfiles alongside `.env` variable overrides.
- **`server/lib/contribution-intelligence/export-snapshot.mjs`**: The static builder. Reads from the SQLite database and generates static `.json` files inside `public/`, allowing the application to be deployed without an active backend hitting GitHub entirely.
- **`server/lib/contribution-intelligence/dates.mjs`**: Date utilities holding logic regarding uniform UTC date calculations, bounds, and formatting required throughout the backend workflow.

## API Surface

Current contribution endpoints:

- `GET /api/health`
- `GET /api/contribution-intelligence/summary`
- `GET /api/contribution-intelligence/config`
- `GET /api/contribution-intelligence/users/:username`
- `POST /api/contribution-intelligence/sync`

In production, protect the manual sync route with `CONTRIBUTION_SYNC_SECRET`.

## Deploy

Recommended split:

- Vercel for the frontend
- Render or Railway for the Express API and scheduled sync

The repo includes `render.yaml` for backend deployment scaffolding.

Important deployment note:

- this project is not a Vercel-only full-stack deploy while it still relies on Express, scheduled sync, and SQLite persistence
- the frontend works well on Vercel
- the backend should run on a persistent host such as Render or Railway
- set `VITE_API_BASE_URL` in Vercel to the deployed backend URL
- set `ALLOWED_ORIGINS` on the backend to your Vercel domain

## GitHub Actions Snapshot Mode

If you want the frontend to work without a live backend, this repo supports static contribution snapshots generated by `.github/workflows/contribution-snapshot.yml`.

Setup:

1. In GitHub repo settings, add a repository variable:
   - `GITHUB_REPOSITORIES=owner-one/repo-one,owner-two/repo-two`
2. Add a repository secret:
   - `CONTRIBUTION_GITHUB_TOKEN=github_pat_xxx`
3. Make sure GitHub Actions can write back to the branch where you run the workflow:
   - repo `Settings -> Actions -> General -> Workflow permissions`
   - enable `Read and write permissions`
4. Deploy the frontend with:
   - `VITE_CONTRIBUTION_DATA_MODE=static`
5. Optionally set:
   - `VITE_CONTRIBUTION_SNAPSHOT_BASE_URL=/contribution-data/latest`
6. Run the `Contribution Snapshot` workflow once to generate `public/contribution-data/latest/*.json`

How to manually trigger it:

1. Open your repository on GitHub
2. Click `Actions`
3. Click `Contribution Snapshot`
4. Click `Run workflow`
5. Select the branch
6. Click `Run workflow` again

What happens when it runs:

- the workflow syncs GitHub contribution data
- it exports fresh JSON snapshots into `public/contribution-data/latest/`
- it commits those generated files back to the same branch
- your frontend then reads those files in `static` mode

Recommended production usage:

- merge the workflow into `main`
- run the workflow on `main`
- let Vercel deploy from `main`

That gives you a GitHub-native update loop:

- trigger workflow manually or wait for the schedule
- snapshot JSON updates in the repo
- Vercel redeploys
- the frontend shows the latest completed sync

## Validation

```bash
npm test
npm run build
```

## Honest Product Gaps

Current known gap:

- the dashboard is strongest as a cohort-wide leaderboard, but it does not yet provide a full repo-first ownership view

That means it can answer:

- "who is leading this week?"

Better than:

- "show me everyone contributing inside this single repo first"

## Repo Notes

- The primary product is the contribution dashboard at `/`
- Older `Sunny` and `supratikspace` references should be treated as legacy copy, not the active product story
