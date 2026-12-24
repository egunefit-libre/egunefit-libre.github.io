# 0020. Meses abreviados como los da Intl es-ES («sept»)

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
El 2026-12-09 se cambió «sept» por «sep» solo en el editor; la app siguió con «sept». Al unificar fechas en
`comun/fechas.js` había que elegir una.

## Decisión
La salida de Intl es-ES tal cual (CLDR y RAE), en app y editor. Sustituye a la decisión del 2026-12-09.

## Consecuencias
Cambio visible. Si «sept» no cabe en la cuadrícula del historial (C5) a 360 px, se revisa.
