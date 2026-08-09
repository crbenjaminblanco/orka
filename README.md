# Orka

App de finanzas personales. Marca: ballena oceánica (teal / deep ocean).

```
orka/
├── backend/          # API Express — lee JSON de backend/data/
│   └── data/         # ← edita aquí los datos
├── docs/             # Guidelines (diseño, dinero, etc.)
├── frontend/         # App Ionic Vue — consume /api/v1/*
└── .cursor/rules/    # Reglas para Cursor
```

## Inicio

```bash
npm install
npm run dev
```

El backend usa **nodemon**: reinicia solo al cambiar `backend/src/` o `backend/data/*.json`.

- App: http://localhost:5173/
- API: http://localhost:3001/health

## App shell

| Viewport | Comportamiento |
|----------|----------------|
| **Mobile** (`<1024px`) | Sin header sticky. Título + filtros en el scroll. Tab bar flotante (dock glass). **Configuración** en el footer abre un sheet (tema + idioma). Periodo y moneda en un sheet (“Mostrar filtros”). |
| **Desktop** (`≥1024px`) | Nav superior sticky con marca + tabs + tema/idioma. Periodo y moneda en panel inline. |

Filtro de moneda: **Total / CRC / USD** (compartido entre tabs vía provide/inject). El periodo (día/semana/mes/…) aplica a home, gastos, ingresos y préstamos.

Diseño y tokens: [docs/design-guidelines.md](./docs/design-guidelines.md).  
Dinero (2 decimales, redondeo API, formato UI): [docs/money-conventions.md](./docs/money-conventions.md).

## Editar datos

Solo modifica archivos en **`backend/data/`**:

| Archivo | Contenido |
|---------|-----------|
| `cuentas.json` | Cuentas |
| `gastos.json` | Gastos |
| `ingresos.json` | Ingresos |
| `prestamos.json` | Préstamos |
| `salary.json` | Perfil de salario (se crea al guardar en la app) |

Guarda el JSON y recarga la app. Esquema: [backend/data/README.md](./backend/data/README.md).

## FX (USD ↔ CRC)

Incluido en `GET /api/v1/finance/period` (`fx`, `balanceCombinedCrc`, `monto_crc`). También `GET /api/v1/fx/usd-crc` (BCCR vía Hacienda).

## Scripts

```bash
npm run dev           # backend + frontend
npm run dev:backend   # solo API
npm run dev:frontend  # solo app
```

## Ver en el teléfono

Con `npm run dev` corriendo, expón el frontend (puerto 5173) con un túnel, por ejemplo:

```bash
npx cloudflared tunnel --url http://localhost:5173
```

Abre la URL HTTPS del túnel en el móvil. Si el host es bloqueado por Vite, `frontend/vite.config.js` admite `.trycloudflare.com` de forma temporal — quítalo cuando ya no lo necesites.
