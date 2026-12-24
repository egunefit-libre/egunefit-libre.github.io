# 0037. Historial: evolución por ejercicio, no tabla de días

Estado: aceptada · Fecha: 2026-11-26 · Decide: mantenedor

## Contexto
Una sola tabla mezclaba los días del plan y se llenaba de huecos.

## Decisión
- Cuadrícula anual de 26 semanas (o más) y, debajo, una lista por ejercicio (agrupado por `por ?? id`, orden del plan):
  una fila por sesión, las 3 últimas y «Ver las N». Lo hecho en lugar de otro va aparte («X en lugar de A»).
- Con un año de datos: cada ejercicio abre su pantalla con gráfica y sesiones por mes; las notas, 5 y «Ver las N».
  Gráfica en SVG a mano, sin librerías, escalón del peso (sin peso, reps; sin reps, segundos); descartados el doble eje
  y la gráfica de reps (se leía como ir a peor).
- El registro guarda `dia` (nombre corto de la pestaña desde la que se anotó), no el índice, para valer aunque cambie
  el plan. Sin trato especial para registros sin día.
- Fechas d/m con una fila de año por cada año anterior («dic 25» se lee como 25 de diciembre).

## Consecuencias
Una columna de día de 32 px da para «Día A»; con nombres más largos, ensancharla.
