# ResQGrid — Unified Operations Dashboard

Prototype disaster-response electricity command centre. All data is simulated.

## Run locally

Requires Node.js 20+ (or Bun).

```sh
npm install
npm run dev
```

Open http://localhost:8080 (or the URL shown in the terminal).

## Pages

- Unified Dashboard — summary cards, department management, charts, priority controls, latest AI results
- City Monitoring — simulated zone loads
- AI Negotiation — priority-based negotiation simulation
- Reports & History — simulation runs, activity log, CSV export
- Admin Settings — grid supply, disaster scenario, reset

## Tests

```sh
npm test
```
