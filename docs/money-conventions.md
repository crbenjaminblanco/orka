# Convenciones de dinero (Orka)

Montos grandes (CRC hipoteca ~₡87M, saldos de préstamo, etc.) se manejan igual en backend y frontend.

## Almacenamiento (`backend/data/*.json`)

- Tipo: **`number`**, nunca string (`"1000.00"` ❌).
- Precisión: **máximo 2 decimales** (centavos).
- Campos típicos: `monto`, `monto_credito`, `saldo_pendiente` (este último **no** se persiste; lo calcula el API).
- Porcentajes (`porcentaje_interes_anual`, `monto_seguro.valor` si es porcentual) **no** son dinero: pueden tener más decimales (ej. `0.1977`).

## Backend

- Tras cualquier cálculo monetario, redondear con [`backend/src/lib/money.js`](../backend/src/lib/money.js):
  - `roundMoney(n)`
  - `addMoney` / `subMoney` / `mulMoney`
- No devolver floats largos en JSON de respuesta (`708333.8000000001` ❌ → `708333.8`).
- El cashflow del periodo sigue usando `monto` (cuota); el saldo pendiente es informativo.

## Frontend

| Contexto | Helper | Ejemplo |
|----------|--------|---------|
| Montos en UI (listas, detalle, balances, chips) | `formatAmount(amount, currency)` | `₡ 87 000 000,00` |
| Alias histórico (mismo resultado) | `formatAmountCompact` | igual que `formatAmount` |
| Cálculos en UI (raro) | `roundMoney(n)` | igual que backend |

- UI principal: componente `AmountDisplay` (usa `formatAmount` + `font-mono-amount`).
- Montos en **USD**: el API calcula `monto_crc` / `total_crc` / `balanceCombinedCrc` con la tasa **venta** BCCR (`backend/src/lib/fxConvert.js`, fuente Hacienda). El frontend solo muestra esos campos.
- Gráfico de flujo: pestaña **Total CRC** usa `balanceCombinedCrc` del periodo.
- Endpoint opcional: `GET /api/v1/fx/usd-crc`.
- Clase tipográfica: `font-mono-amount` para alinear cifras.

## Checklist al tocar montos

1. ¿El JSON guarda `number` con ≤ 2 dp?
2. ¿El backend redondea con `roundMoney` después de la cuenta?
3. ¿La UI usa `formatAmount` / `AmountDisplay` (o compact en chips)?
4. ¿Los % van aparte y no se tratan como moneda?
