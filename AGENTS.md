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

## Money

See [docs/money-conventions.md](docs/money-conventions.md): numbers with 2 dp, `roundMoney` on the API, `formatAmount` / `formatAmountCompact` on the UI.

## Key paths

- API service: `backend/src/services/financeService.js`
- Frontend fetch: `frontend/src/services/financeApi.js`
- Money helpers: `backend/src/lib/money.js`, `frontend/src/utils/format.js`
- FX USD/CRC (BCCR via Hacienda): incluido en `GET /api/v1/finance/period` (`fx`, `balanceCombinedCrc`, `monto_crc`). También `GET /api/v1/fx/usd-crc` — `backend/src/lib/bccrFx.js` / `fxConvert.js`
- Tokens: `frontend/src/styles/tokens/`
- Salary: saved to `backend/data/salary.json` via API; aguinaldo (Ley 2412 / MTSS) on Dec 31 — `backend/src/lib/mtssAguinaldo.js`
