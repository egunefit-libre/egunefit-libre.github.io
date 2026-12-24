# 0104. Qué versión del plan ha visto el editor

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor

Precisa 0098 y 0101 (cuándo se pregunta) y sustituye en 0070 lo que pasa con los ejercicios al abrir un plan.

## Contexto
El editor daba por vista una versión de la app con revisión menor que su último plan generado. No siempre es así: si ese
plan se pasó a otro dispositivo y la app aceptó otro, hecho en el ordenador, la revisión no dice nada. Se sustituía sin
preguntar, y un peso podía no llegar. Además, abrir el plan de la app perdía el nombre, el vídeo o la nota que otro
dispositivo había puesto a un ejercicio de base; con «Editar mi plan» (0101), abrirlo es lo de cada día.

## Decisión
- El editor guarda `enApp`, el último plan que compartió con la app: el que abrió de ella o el que le mandó. Ha visto el de
  la app si dice lo mismo que `enApp` o que el último generado. Se compara el contenido, nunca la revisión.
- Si no lo ha visto, pregunta antes de sustituirlo, también para pasarlo a otro dispositivo sin cambios.
- «Editar mi plan» pregunta también si se perdería un plan generado que la app no ha llegado a usar.
- Hacia la app, un peso distinto del de su plan cuenta como nuevo, sea de la revisión que sea.
- Al abrir un plan, la biblioteca toma el nombre, el vídeo, la nota y las alternativas que traen sus ejercicios, propios o
  de base. Si aquí se ha cambiado un campo después de la versión anterior de ese plan, se queda el de aquí.

## Consecuencias
- `enApp` no va en la copia del editor: solo vale en ese navegador. Tras abrir una copia puede preguntar de más.
- Lo que el plan ya no trae (un vídeo quitado en el otro dispositivo) no se quita aquí: sale como cambio sin usar.

## Descartado
- Preguntar siempre que la app no tenga el último generado: preguntaría cada vez que se pasa el plan a otro dispositivo.
- Que en los ejercicios mande siempre lo de aquí: un vídeo cambiado dos veces en el ordenador volvería al primero.
