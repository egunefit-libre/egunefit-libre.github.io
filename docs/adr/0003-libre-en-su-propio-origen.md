# 0003. Libre en su propio origen: egunefit-libre.github.io

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Se pensó en publicarlo en una ruta de un origen compartido con otra app (`…github.io/<repo>/`). El navegador separa los
datos por origen, no por ruta: en el mismo origen, el código abierto leería la sesión y los datos de la otra app, y el
service worker de esa app borra las cachés con su prefijo en todo el origen.

## Decisión
Libre va en `egunefit-libre.github.io` (organización `egunefit-libre`, repo `egunefit-libre.github.io`), para
siempre.

## Consecuencias
- Los datos de otras apps quedan aislados de lo abierto.
- El origen no se cambia después: los usuarios perderían su historial.

## Descartado
- Una ruta de un origen compartido: mismo origen (ver Contexto).
