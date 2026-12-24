# 0091. Moverse por el editor en el móvil y qué trae del ordenador

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

## Contexto
La app y el editor van en la misma PWA (0090). En el móvil, el editor abría en el plan sin forma de ir a la biblioteca
ni a la app, y le faltaban acciones que en el ordenador están en el menú lateral.

## Decisión
- Barra «Mi plan» y «Biblioteca», también dentro del plan. El «atrás» del sistema va de Biblioteca a Mi plan y de ahí a
  la app.
- «‹» de Mi plan lleva a la app sin perder el borrador: el iPhone instalado no tiene «atrás». Si se vino de la app,
  vuelve atrás; si no, la app sustituye al editor en el historial, para que el «atrás» no vaya y venga entre los dos.
- Del ordenador llegan, en el ⋯ del plan: nombre, abrir, guardar copia y descartar cambios. Descartar solo sale si hay un
  plan generado al que volver: sin él, borraría el plan entero.
- El historial importado (0071) no llega: en el mismo móvil ya está en la app. La copia de la app no se abre aquí, y se
  dice dónde.
- Sin plan (ni generado ni borrador; una biblioteca con cambios no cuenta) sale una pantalla para empezar uno o abrir el
  que ya se tiene. Empezar crea «Día A» con los bloques de siempre, igual que «+» y que en el ordenador.
- Abrir un plan sin tener otro no pregunta, aunque la biblioteca tenga cambios: se conserva. También en el ordenador.

## Consecuencias
- Lo propio de Libre está en `libre/editor/movil-libre.js`, que se suma a `movil.js`.

## Descartado
- «Día 1» con un solo bloque al empezar: el siguiente sería «Día B», y cada pantalla crearía los días de una forma.
