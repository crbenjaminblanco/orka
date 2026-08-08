# Orka — Agent Guide

```
orka/
├── backend/       # Express API — reads backend/data/*.json
│   └── data/      # Source of truth (user edits JSON here)
├── docs/          # Guidelines (design, etc.)
├── frontend/      # Ionic Vue — calls /api/v1/*
└── .cursor/rules/ # Cursor agent rules
```

## Start

```bash
npm install && npm run dev
```

Open **http://localhost:5173/** (not bare `localhost`).

## Edit data

Change files in `backend/data/`. Reload browser.

## Design

See [docs/design-guidelines.md](docs/design-guidelines.md). Brand mark: `frontend/public/favicon.svg`.

## Key paths

- API service: `backend/src/services/financeService.js`
- Frontend fetch: `frontend/src/services/financeApi.js`
- Tokens: `frontend/src/styles/tokens/`
- Salary: saved to `backend/data/salary.json` via API
