# 0018. Editor abierto: armazón, estado y almacén

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Las pantallas del editor de PC y del móvil se importaban entre sí, y el código del plan guardaba directamente en los
datos de una app concreta: no se podía montar otro editor con él.

## Decisión
- `libre/editor/armazon.js`: lo común de pantallas (`$`, capa, diálogos, aviso, `A`/`C` con sus escuchas, historial,
  `pintar` con el pintor que pone quien monta, fechas). Sin imports de fuera de `libre/`.
- `libre/editor/estado.js`: `v` con lo del plan (quien monta le añade lo suyo con `Object.assign`), el almacén
  (`ponerAlmacen`), `bib()` y `borrador()`.
- Almacén: lo pone quien monta el editor, sobre `localStorage` (Libre, 0066) o sobre un servidor. Las pantallas solo
  hablan con él. Su interfaz, con lo obligatorio y lo opcional, en la cabecera de `estado.js`. Sin `corto`, se envía el
  enlace largo.
- `generarPlan(borrador, fichas, fecha)`, con `fichas` = biblioteca completa.

## Consecuencias
- «Deshacer» tras quitar un ejercicio solo vale en el borrador abierto.
- Un ejercicio nuevo en el móvil se guarda aunque la hoja se cierre mientras el almacén da el id, que puede tardar.
