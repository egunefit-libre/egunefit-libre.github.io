# 0049. Biblioteca de referencia: ids fijos y zonas

Estado: aceptada · Fecha: 2026-12-08 · Decide: mantenedor

## Contexto
Para que «U otro ejercicio» no parta historiales («press banca» y «Press de banca») y dé ideas a quien no las tiene.

## Decisión
- `libre/nucleo/biblioteca.js`: 114 ejercicios estándar de gimnasio y de casa, sin rehabilitación, con los nombres
  revisados. Elegir uno crea un propio como el texto libre: no cambia el plan, el enlace ni `validarPlan`.
- Id fijo `b1`…`b114`, escrito en la lista, no sacado del nombre ni de la posición, y nunca reutilizado (la siguiente,
  `b115`): se puede renombrar o mover sin partir el historial. Lo escrito a mano sigue siendo `c-nombre`.
- Agrupada por zona (Pecho, Espalda, Hombros, Brazos, Piernas, Glúteos e isquios, Core, Cardio, Movilidad), no por los
  11 patrones de movimiento (jerga). Las 4 categorías del editor pasan a ser estas zonas.
- Buscador por palabras (cada una, principio de una palabra del nombre o de un sinónimo), hasta 6 filas y «Usar «…» tal
  cual». Si lo elegido es otra ficha del plan, se usa esa, con su peso e historial.

## Consecuencias
Al renombrar una por primera vez, `ficha()` tendrá que tomar el nombre de `BIBLIOTECA`: quien ya la usó lo tiene en
`propios`.
