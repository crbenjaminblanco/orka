# Datos JSON

Fuente de verdad de Orka. El **backend** lee estos archivos; el frontend solo usa la API.

| Archivo | Descripción |
|---------|-------------|
| `cuentas.json` | Cuentas y monedas (`tipo`: `efectivo` \| `debito` \| `credito`) |
| `gastos.json` | Gastos |
| `ingresos.json` | Ingresos (sin filas de salario) |
| `prestamos.json` | Préstamos e intereses |
| `salary.json` | Perfil de salario + aguinaldo (opcional, la app lo crea) |
| `usuario.json` | Perfil de usuario (`nombre` para saludo en Inicio) |

## Reglas

- `"Loan, interests"` va en `prestamos.json`, no en `gastos.json`
- Hipoteca / casa usa categoría `"Realty"`
- Tasa anual en `porcentaje_interes_anual`, no en `nota`
- Fechas ISO 8601: `YYYY-MM-DDTHH:mm:ss` (o `YYYY-MM-DD` en `fecha_ultima_cuota` / `fecha_inicio` aceptado)
- Montos como **número** con máximo **2 decimales** (ver [docs/money-conventions.md](../../docs/money-conventions.md))
- Porcentajes no son dinero (pueden llevar más decimales)

## Gastos — título y prioridad

| Campo | Uso |
|-------|-----|
| `label` | Etiqueta de agrupación (Avalon, Fuerteventura, Spotify). Vacío si no aporta |
| `nota` | Título corto visible (Agua, Luz, Condominio) |
| `categoria` | Tipo de gasto (Realty, TV Streaming…) — aparte del título |
| `prioridad` | `must` \| `need` \| `want` (presupuesto; útil para gráficos) |
| `dias_pago` | Opcional con `frecuencia_recurrencia: "quincenal"`: días del mes (ej. `[14, 28]`) |

No duplicar `categoria` en `label`. La UI muestra **título** = nota corta o label; **categoría** y **prioridad** van en chips.

## Préstamos — clasificación (hubs)

`label` es el tipo de producto. La UI agrupa con `classifyLoanKind()`:

| Kind | `label` (convención) | Señales |
|------|----------------------|---------|
| **zero** | `Tasa 0` | label con “tasa 0” / `0%`, o `porcentaje_interes_anual` ≤ 0 |
| **consumer** | `Extrafinanciamiento` (u otros con interés) | resto de créditos al consumo |
| **mortgage** | `Hipoteca` | label Hipoteca, o `categoria: "Realty"` |

Orden en Inicio: Tasa 0 → Estado actual (consumer) → Hipoteca.

## Préstamos — campos opcionales

| Campo | Uso |
|-------|-----|
| `label` | Tipo de producto: `Hipoteca` \| `Tasa 0` \| `Extrafinanciamiento` |
| `nota` | Detalle corto (comercio, XF #, plazo) |
| `origen` | Comercio / banco en texto legible (no ALL CAPS) |
| `monto_credito` | Monto original del crédito |
| `cuotas_totales` | Total de cuotas |
| `fecha_inicio` | Mes de la **primera cuota** (base para `cuota_numero`) |
| `fecha_ultima_cuota` | Último cargo/pago del estado (opcional) |
| `monto_seguro` | `{ "valor": number, "es_porcentual": boolean }` o `null` |

**No persistir** `cuota_numero`, `saldo_pendiente` ni `fecha_fin`: el API los calcula al servir.

- `fecha_fin` = `fecha_inicio` + (`cuotas_totales` − 1) meses (fecha de la última cuota del plan)
- `fecha_pago` / `fecha_limite`: día de pago de la **cuenta** asociada (`cuentas.json`)
- **No persistir** `interes_cuota`: el API lo calcula (interés de la cuota = saldo previo × tasa mensual)

Tras editar, recarga la app (el backend lee el archivo en cada request).
