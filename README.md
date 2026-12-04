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

Choose a sample workflow or adjust request volume, handling time, current and proposed staffing, automation savings, and the experiment horizon. Every slider has a synchronized numeric input; invalid or incomplete values keep the last valid results visible and prevent export. Compare completed requests, average waiting time among started jobs, and unfinished work. Inspect any hour with the mouse or keyboard to compare waiting, active and completed requests. Compare offered load, actual agent utilization and the 90th percentile waiting time. Export versioned, reproducible inputs and results as JSON. The simulator uses fixed arrival intervals and first-in-first-out assignment; it is not a forecast of real business savings.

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

## Model verification

Demand is an integer number of evenly spaced arrivals per hour. The simulation assigns each arrival to the next available agent in FIFO order. Hourly snapshots count arrivals and starts strictly before the boundary, and completions through it. Every snapshot reconciles arrivals = completed + queued + in service.

Offered load is nominal demand divided by capacity and may exceed 100%; realized utilization is occupied agent-minutes divided by available agent-minutes. Wait statistics cover only requests that started during the experiment, not requests still waiting at its end. The 90th percentile uses the nearest-rank method. These assumptions deliberately exclude variability, outages, breaks and real cost estimates.

Unit tests exercise boundary completion, conservation of requests, overload, invalid inputs and identical scenarios. Browser tests cover numeric input synchronization, invalid-value recovery, keyboard chart navigation, hover inspection, exports and mobile layouts.
