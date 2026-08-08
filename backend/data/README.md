# Datos JSON

Fuente de verdad de Orka. El **backend** lee estos archivos; el frontend solo usa la API.

| Archivo | Descripción |
|---------|-------------|
| `cuentas.json` | Cuentas y monedas |
| `gastos.json` | Gastos |
| `ingresos.json` | Ingresos (sin filas de salario) |
| `prestamos.json` | Préstamos e intereses |
| `salary.json` | Perfil de salario (opcional, la app lo crea) |

## Reglas

- `"Loan, interests"` va en `prestamos.json`, no en `gastos.json`
- Tasa anual en `porcentaje_interes_anual`, no en `nota`
- Fechas ISO 8601: `YYYY-MM-DDTHH:mm:ss`
- Montos como número, no texto

Tras editar, recarga la app (el backend lee el archivo en cada request).
