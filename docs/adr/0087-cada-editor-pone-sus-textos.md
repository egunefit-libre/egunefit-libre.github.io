# 0087. Los textos por defecto del editor son los suyos; otro editor pone los propios

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

Sustituye la parte de 0077 sobre `textos`; lo demás de 0077 sigue igual.

## Contexto
Las pantallas de `libre/editor/` llevaban por defecto los textos de otra app que las usa, y el editor de Libre los
cambiaba al arrancar. El editor del móvil tenía además textos, iconos y una pantalla inicial que no eran de Libre. Al
abrir el código, eso confunde a quien lo lee, y en el móvil, donde Libre también tendrá editor (0085), se vería mal.

## Decisión
- `textos` (`libre/editor/estado.js`) lleva los de Libre. Otro editor sobre estas pantallas pone los suyos, todos, con
  `Object.assign` antes de pintar. Se leen al pintar, nunca al cargar el módulo.
- Un texto que cambia según el editor es una clave de `textos`, no una condición en la pantalla. Vacío quiere decir
  «no se enseña» donde lo dice su comentario (`bibPie`, `volverDePlan`).
- `libre/editor/movil.js` funciona sin nadie que le añada pantallas: empieza en el plan (`dia`), y `PADRE.dia`, si
  alguien lo pone, es la pantalla de la que sale el plan. Cada sección de la barra lleva su icono en `SECCIONES`.
- Lo que otro editor mete dentro de una pantalla común va en `extra`, con funciones opcionales: `generado(plan)` y
  `opcionesPlan(b)`.

## Consecuencias
- Una clave nueva hay que ponerla también en los demás editores: si falta, saldría el texto de Libre sin dar error. En
  los de este proyecto lo vigila un test que compara las claves y sus tipos.
- El comportamiento de `libre/editor/movil.js` sin añadidos no lo usa aún ninguna app: se prueba al montar el editor de
  Libre en el móvil.

## Descartado
- Textos neutros que valgan para todos: suenan peor en los dos sitios.
