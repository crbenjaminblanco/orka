# Orka

App de finanzas personales. Marca: ballena oceánica (teal / deep ocean).

```
orka/
├── backend/          # API Node.js — lee JSON de backend/data/
│   └── data/         # ← edita aqui los datos
├── docs/             # Guidelines (diseño, etc.)
├── frontend/         # App Ionic Vue — consume la API
└── .cursor/rules/    # Reglas para Cursor
```

## Inicio

```bash
npm install
npm run dev
```

El backend usa **nodemon**: reinicia solo al cambiar `backend/src/` o `backend/data/*.json`.

- App: http://localhost:5173  
- API: http://localhost:3001/health  

## Diseño

Paleta, tipografía e icono: [docs/design-guidelines.md](./docs/design-guidelines.md).

## Editar datos

Solo modifica archivos en **`backend/data/`**:

| Archivo | Contenido |
|---------|-----------|
| `cuentas.json` | Cuentas |
| `gastos.json` | Gastos |
| `ingresos.json` | Ingresos |
| `prestamos.json` | Préstamos |
| `salary.json` | Perfil de salario (se crea al guardar en la app) |

Guarda el JSON y recarga la app.

## Scripts

```bash
npm run dev           # backend + frontend
npm run dev:backend   # solo API
npm run dev:frontend  # solo app
```

Ver esquema JSON en [backend/data/README.md](./backend/data/README.md).
