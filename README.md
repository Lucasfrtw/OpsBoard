# OpsBoard — Work management dashboard

A local-first workflow dashboard for small teams, with persistent SQLite storage, a responsive Kanban board, priority filters and live metrics.

## Quick start
Requires Node.js 22.13+. No npm dependencies.

```powershell
$env:DEMO_SEED = "1"
npm start
```

Open http://127.0.0.1:3000. Run `npm test` for the API integration tests.

## Architecture
Browser UI → Node HTTP REST API → SQLite. Parameterized SQL, bounded request bodies, explicit static routes, text-safe DOM rendering and a restrictive Content Security Policy.

| Method | Path | Action |
| --- | --- | --- |
| GET | /api/tasks | List tasks |
| POST | /api/tasks | Create task |
| PATCH | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |

## Scope
Independent, AI-assisted portfolio demonstration using fictional sample data. Local single-user application; authentication, authorization, deployment hardening and browser testing are future work. Do not expose directly to the public internet.
