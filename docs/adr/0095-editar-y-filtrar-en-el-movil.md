# 0095. Editar en la tarjeta y filtrar por zonas en el móvil

Estado: aceptada · Fecha: 2026-12-08 · Decide: mantenedor

## Contexto
El editor en el móvil (0050) tiene poco sitio, y menos con el teclado abierto.

## Decisión
- El ejercicio se edita en su misma tarjeta, que se abre en su sitio, con campos para escribir, como en el ordenador.
- Las acciones de un ⋯ salen en una hoja desde abajo.
- La biblioteca se filtra por zonas (0049) con una fila que se desliza y un solo filtro a la vez. Con ratón, la fila
  baja de línea.
- Las zonas van por número de ejercicios, sin las vacías, y no se recolocan al escribir. El número de cada una cuenta lo
  que encuentra la búsqueda.
- La búsqueda mira siempre en toda la biblioteca: el filtro solo recorta lo que se ve («N más en otras zonas ›»).

## Consecuencias
Con ratón y muchas zonas, los filtros pueden ocupar tres filas; se acepta.

## Descartado
- Ruedas como la del temporizador y atajos de descanso o esfuerzo: el editor se usa igual en móvil, tablet y ordenador,
  y la rueda no vale en el ordenador.
- Una fila con los cinco campos: demasiado justa a 360 px.
- Editar en una hoja aparte: con el teclado queda poco sitio.
- Menús desplegados bajo el ⋯: se prefiere la hoja de abajo.
- Filtros en varias filas en el móvil: con el teclado no caben.
- Un botón «Zona ▾» con lista: esconde las zonas y pide dos toques.
- Varios filtros a la vez.
