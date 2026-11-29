# Datos JSON

Fuente de verdad de Orka. El **backend** lee estos archivos; el frontend solo usa la API.

| Archivo | Descripción |
|---------|-------------|
| `cuentas.json` | Cuentas y monedas (`tipo`: `efectivo` \| `debito` \| `credito`; `color` opcional: `rojo`) |
| `gastos.json` | Gastos |
| `ingresos.json` | Ingresos (sin filas de salario) |
| `prestamos.json` | Préstamos e intereses |
| `propiedades.json` | Activos inmobiliarios (`id`, `nombre`, `uso`) |
| `salary.json` | Perfil de salario + aguinaldo (opcional, la app lo crea). Al guardar incluye `rebajas` y `desglose`. |
| `usuario.json` | Perfil de usuario (`nombre` para saludo en Inicio) |

## Reglas

- `"Loan, interests"` va en `prestamos.json`, no en `gastos.json`
- Hipoteca / casa usa categoría `"Realty"`
- Tasa anual en `porcentaje_interes_anual`, no en `nota`
- Fechas ISO 8601: `YYYY-MM-DDTHH:mm:ss` (o `YYYY-MM-DD` en `fecha_inicio` / `fecha_ultima_cuota` aceptado)
- Montos como **número** con máximo **2 decimales** (ver [docs/money-conventions.md](../../docs/money-conventions.md))
- Porcentajes no son dinero (pueden llevar más decimales)

## Gastos — título y prioridad

| Campo | Uso |
|-------|-----|
| `label` | Etiqueta de agrupación (Ella, Fuerteventura, Spotify). Vacío si no aporta |
| `nota` | Título corto visible (Agua, Luz, Condominio) |
| `categoria` | Tipo de gasto (Realty, TV Streaming…) — aparte del título |
| `prioridad` | `must` \| `need` \| `want` (presupuesto; útil para gráficos) |
| `dias_pago` | Días del mes que **cierran** cada ventana (ej. `[14, 28]`). Con quincena o semanal, el checkbox «por fecha de pago» agrupa en esos cargos |
| `dias_laborales` | Opcional: días de la semana que se pagan (`lun` `mar` `mie` `jue` `vie` `sab` `dom`) |
| `monto_dia` | Opcional: monto por cada día laboral. Si hay `dias_laborales`, el API calcula `monto` = días × `monto_dia` |
| `pago_unico` | `true`: un cargo por ventana (Erika: suma lun/mie/vie). `false`: cada ocurrencia (deporte semanal); igual se agrupa el 14 y el 28 si hay `dias_pago` |

Ventana de `dias_laborales`: **después del pago anterior, hasta este pago inclusive**. El 28 cubre lun/mie/vie entre el 14 y el 28; el 14 cubre los que cayeron **después del 28 del mes pasado** hasta el 14 (aunque la emisión sea del mes anterior). Agrupado, esos días entran en el cargo del 14.

No duplicar `categoria` en `label`. La UI muestra **título** = nota corta o label; **categoría** y **prioridad** van en chips.

## Propiedades (inversión vs personal)

[`propiedades.json`](propiedades.json) lista activos inmobiliarios:

| Campo | Valores | Uso |
|-------|---------|-----|
| `id` | slug estable | Clave de enlace |
| `nombre` | texto UI | p. ej. Fuerteventura |
| `uso` | `alquiler` \| `vivienda` | `alquiler` entra al P&L de inversión en **Tu presupuesto** |

En `ingresos.json` / `gastos.json` / `prestamos.json`, campo opcional:

| Campo | Uso |
|-------|-----|
| `propiedad` | `id` de `propiedades.json`. Ausente = movimiento **personal** |

Ejemplo: hipoteca y opex del apto alquilado → `"propiedad": "fuerteventura"`.  
Starlink / opex de Zarcero → `"propiedad": "zarcero"`.  
El alquiler que **pagas** de un inmueble ajeno **no** lleva `propiedad`.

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
| `fecha_inicio` | Mes del **primer pago** (base para `cuota_numero`) |
| `auto_pago` | `true` por defecto. Si es `true`, `fecha_ultima_cuota` se calcula con la fecha de hoy. Si es `false`, se usa el valor persistido. |
| `fecha_ultima_cuota` | Último cargo del estado. Solo hace falta persistirlo cuando `auto_pago` es `false`. |
| `monto_seguro` | `{ "valor": number, "es_porcentual": boolean }` o `null` |
| `fecha_cancelacion` | `YYYY-MM-DD`. Préstamo pagado antes de tiempo (o ya terminado): no se cobra ninguna cuota con fecha de pago posterior, el saldo queda en 0 y se conserva el historial. No usar `activo: false` para esto: borra también las cuotas pasadas. |

**No persistir** `cuota_numero`, `saldo_pendiente` ni `fecha_fin`: el API los calcula al servir.

- `fecha_fin` = fecha del **último pago** (`fecha_inicio` + `cuotas_totales` − 1 meses, en el día de pago)
- Con `auto_pago` (default): cuota y saldo = cuotas cuya **fecha de pago** ya pasó. `fecha_ultima_cuota` = último **cargo** (corte) ya emitido. `fecha_limite_ultima` = vencimiento de ese cargo. Promerica: corte el 19, se paga el 1. Inicio en junio de 6 meses → pagos 1 jun … 1 nov; hoy 4/6, el 1 oct es 5/6, último pago 1 nov.
- Al proyectar un periodo **futuro**, las cuotas recurrentes (y el `monto_seguro` que va en esa cuota) **no** se expanden después de la última cuota
- En tarjetas (`cuentas.json`), opcionales: `tarjeta` (`{ red, ultimos4 }`) y `saldo_actual` (`{ CRC, USD, fecha }`): el saldo real que muestra el banco a esa fecha. Ya incluye los cobros automáticos de gastos y cuotas del corte; Orka lo muestra tal cual, aparte de lo que calcula de los financiamientos. Actualízalo cuando revises la app del banco.
- En tarjetas (`cuentas.json`): `fecha_pago` = día en que **pagas**; `fecha_limite` = vencimiento real de la tarjeta. El API proyecta ambas después del corte para **gastos y préstamos** de esa cuenta. El calendario usa `fecha_pago`.
- Hipoteca (Banco Nacional): se paga el **28**; `fecha_limite` es el **1** del mes siguiente.
- **No persistir** `interes_cuota`: el API lo calcula (interés de la cuota = saldo previo × tasa mensual)

Tras editar, recarga la app (el backend lee el archivo en cada request).
