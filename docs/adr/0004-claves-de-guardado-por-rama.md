# 0004. Claves de guardado propias en cada rama

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Libre y otras apps que usan este núcleo están en orígenes distintos (0003), pero un plan o una copia exportada pasa de
mano en mano.

## Decisión
Libre usa sus propias claves y nombres de archivo, no `plan-entreno-*`. Cada app las fija en
`<html data-claves="…">` (0017).

## Consecuencias
Las claves de una app no se confunden con las de otra. Dentro de los archivos, lo que los separa es `tipo` (0086).
