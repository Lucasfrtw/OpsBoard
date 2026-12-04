# OpsBoard

![OpsBoard — project workflow](assets/overview.svg)

A compact operations workspace for managing work and testing process changes.

**OpsBoard** combines a persistent Kanban dashboard with light and dark themes with **FlowLab**, an interactive, deterministic queue simulator. Explore staffing and automation scenarios before touching a real workflow.

## Run locally

Node.js 22.13 or later; no runtime dependencies.

```powershell
$env:DEMO_SEED = "1"
npm start
```

- Dashboard: http://127.0.0.1:3000
- FlowLab: http://127.0.0.1:3000/lab/
- Tests: `npm test`

## FlowLab

Choose a sample workflow or adjust request volume, handling time, current and proposed staffing, automation savings, and the experiment horizon. Compare completed requests, average waiting time among started jobs, and unfinished work. Export reproducible inputs and results as JSON. The simulator uses fixed arrival intervals and first-in-first-out assignment; it is not a forecast of real business savings.

The static demo lives in `docs/`. To publish it with GitHub Pages, select **Settings → Pages → Deploy from a branch → main → /docs**.

## Engineering

- Node HTTP REST API, SQLite persistence and explicit static routes
- Validated JSON requests, parameterized queries and cross-site mutation rejection
- DOM rendering without HTML injection, responsive layout
- Automated API and simulation tests

## Limitations

Independent portfolio project with fictional sample data. The dashboard is a local single-user application, not a production multi-tenant service. Do not expose it directly to the internet. The static simulator does not send or store inputs on a server.

## Container

Run `docker compose up --build` to start the dashboard on localhost with a persistent volume. Do not change the loopback port binding for public exposure.

The Browser and container checks workflow exercises task creation, editing and deletion, scenario controls, export and mobile layout. It uploads desktop and mobile screenshots as workflow artifacts.
