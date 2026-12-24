# 0039. Valores de partida de un ejercicio en C4

Estado: aceptada · Fecha: 2026-11-29 · Decide: mantenedor

## Contexto
La progresión (más reps, más tiempo, más peso) exige que cada sesión parta de lo último que hizo quien entrena, sin
pisar lo que cambia a propósito quien prepara el plan.

## Decisión
- Peso, reps, tiempo y series arrancan en lo último que hizo quien entrena en un día entrenado; la primera vez, la
  pauta; sin nada, «—». Con rango de reps («8-12»): las últimas, limitadas al rango; sin historial, lo menos del rango.
- Si un plan nuevo cambia la pauta de un ejercicio (reps o duración), sus campos arrancan con la pauta nueva
  (`estado.desde[id]` = revisión del cambio); desde la siguiente sesión, otra vez lo registrado. Series, esfuerzo y
  nota no cuentan como cambio. Con rango, siempre lo menos del rango nuevo.
- La pauta de C4 es de solo lectura con lo que puso quien prepara el plan (peso de `plan.pesos`, no el último
  registrado).
- «Series» fija cuántas tiene el ejercicio (1-10); `ps` guarda las de la pauta cuando quien entrena puso las suyas.
- Tiempo ajustable en ejercicios de tiempo; la tarjeta de C3 enseña lo que traerá C4 (reps registradas, no la pauta;
  con rango su número).

## Consecuencias
La cabecera de C4 y su pauta siguen con lo del plan.
