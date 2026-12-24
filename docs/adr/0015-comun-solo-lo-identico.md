# 0015. `libre/comun/` solo con lo idéntico entre app y editor

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
App y editor repetían utilidades, y `nucleo.js ↔ biblioteca.js` se importaban entre sí.

## Decisión
- `comun/texto.js` y `comun/fechas.js` (`minSeg` sustituye a `mmss` y `mss`). Sin reexportar desde el núcleo: cada uno
  importa de `comun/`.
- El aviso y los diálogos no van a `comun/`: la app y el editor los tienen distintos (hoja y aviso simple; diálogo con
  pila del «atrás» y aviso con botón). Van con sus pantallas.
- `hoy` y `diasDesde` se quedan en cada lado: la app tiene la regla de la sesión que cruza medianoche.

## Consecuencias
Sin el ciclo, el índice por nombre de `biblioteca.js` se hace al cargar.
