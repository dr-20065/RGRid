# ResQGrid unified site

The entry flow is `index.html` (Start) → `login.html` → `sections.html`. Each section opens its own app on a separate local port, so the other two apps are not rendered inside it.

## Run locally

Install dependencies in the root and in each React app, then start the four local servers:

```powershell
npm install
npm --prefix apps/operations/ResQGrid-dashboard install
npm --prefix apps/city-monitoring/ResQGrid install
npm --prefix apps/admin install
npm run dev
```

Open `http://localhost:5173`. Operations Dashboard is served at port 5174, City Monitoring at 5175, and Administration & Reports at 5176. The three application projects remain separate so their pages and navigation do not leak into one another. `apps/admin/src/ResQGridAdminReports.jsx` is the supplied Administration & Reports component.

## AI agent flagging

The Operations Dashboard runs rule-based monitoring agents (power, resources, cascade risk, triage) over a simulated live feed. A coordinator recommends allocations from the open flags; apply it manually or enable Auto-respond. Pause the feed to edit values by hand. Logic: `apps/operations/ResQGrid-dashboard/src/lib/agents.ts`.
