# Product

<!-- impeccable:product-schema 1 -->

## Platform

ios

## Users
Hoy lo usa su creador, Benjamin, en Costa Rica, como app nativa en el iPhone para manejar sus finanzas personales. La meta es que otras personas la usen como producto. El usuario abre Orka para saber cómo va su mes y qué hacer para mejorar sus finanzas.

## Product Purpose
Orka es un asesor financiero personal: lee ingresos, gastos, préstamos y propiedades, y da consejos con IA para eliminar deudas, recortar gastos innecesarios (suscripciones y gastos hormiga) y mejorar los proyectos (propiedades e inversiones). El éxito es que el usuario sepa qué paso tomar y que su situación mejore mes a mes.

## Positioning
No es solo un registro de gastos: convierte los datos del mes en un "próximo paso" concreto y en sugerencias, con reglas transparentes (método avalancha, cuotas sobre salario, regla 50/30/20) y un asistente con IA.

## Operating Context
- Moneda en colones (CRC) y dólares (USD), con tipo de cambio del BCCR vía Hacienda.
- Salario quincenal con rebajas de CCSS y renta; aguinaldo en diciembre.
- Préstamos con cuotas, extrafinanciamientos de tarjeta, hipotecas ligadas a propiedades con alquiler.
- Bancos locales (BAC, Banco Nacional, Promerica, etc.).
- La app se revisa en el teléfono, en momentos cortos, varias veces al mes.

## Capabilities and Constraints
- App Expo Router (React Native) con versión web; backend Express que lee JSON de `backend/data/`.
- Pantallas: Inicio, Análisis, Cuentas, Inversiones (propiedades), Asistente IA, Salario, detalle de movimientos y Más (ajustes).
- Modo claro y oscuro, ocultar montos, filtro de periodo y de moneda.
- Español de Costa Rica.
- Sin decidir: cómo se registran otros usuarios, autenticación y almacenamiento multiusuario.

## Brand Commitments
- Nombre: Orka. Marca: una ballena (glyph geométrico propio).
- Voz: cercana, directa, de asesor que tutea ("Abónalo a tu deuda más cara").

## Evidence on Hand
- Datos reales del usuario en `backend/data/*.json` (privados; no usar en material público).
- No hay testimonios, usuarios externos ni métricas de producto; no inventarlos.

## Product Principles
1. Cada pantalla responde "¿cómo voy?" y "¿qué hago ahora?".
2. Una acción principal por vez; el detalle queda a un toque.
3. Reglas transparentes: cada consejo explica de dónde sale.
4. Los números se leen primero: montos claros, alineados y comparables.
5. Privado por defecto: los montos se pueden ocultar y los datos son del usuario.

## Accessibility & Inclusion
Respetar "reducir movimiento", tamaños de toque de 44 pt, contraste suficiente en claro y oscuro, y etiquetas de accesibilidad en montos y gráficos.
