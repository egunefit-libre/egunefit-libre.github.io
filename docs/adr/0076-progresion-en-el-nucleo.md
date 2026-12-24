# 0076. Progresión de la app en el núcleo

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
Lo que la app rellena y cuenta (series, reps, tiempo, peso, si un ejercicio está hecho, el día que toca) vivía en
`libre/app/app.js`, leyendo `estado` y `hoy()` de su módulo: sin tests y mezclado con las pantallas. El historial de
C4 (`lineaHistorial`) repetía `textoSesion` del editor con un texto algo distinto («2/3» frente a «2/3 series»).

## Decisión
- Pasan a `libre/nucleo/estado.js` como funciones puras que reciben el estado y la fecha de la sesión (`f`, el
  `hoy()` de la app): `recientes`, `registroDe`, `fichaDe`, `actualDe`, `seriesDe`, `conPautaActual`, `segDe`,
  `repsDe`, `rellenoDe`, `estaHecho` y `diaQueToca`. `app.js` se queda con envoltorios de una línea con sus nombres
  de antes (`regHoy`, `actual`, `ficha`, `nSeries`, `tiempo`, `deLaPauta`, `hecho`, `diaSugerido`).
- `duracion` («45 s», «2 min», «1:30 min») pasa a `comun/fechas.js`, junto a `minSeg`; la usan la app y `textoSesion`.
- El historial de C4 se escribe con `textoSesion`: dice «2/3 series», como el del editor.

## Consecuencias
- La progresión tiene tests en Node (`test/nucleo.test.js`).
- Único cambio visible: «series» en las últimas sesiones de C4.
