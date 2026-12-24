# 0056. Datos de una versión más nueva: la app vieja no los pisa

Estado: aceptada · Fecha: 2026-12-15 · Decide: mantenedor

## Contexto
Con la app en dos versiones a la vez (service worker, otra pestaña), una vieja podría sobrescribir datos que escribió
una nueva.

## Decisión
`cargar()` marca `datosMasNuevos` y `guardar()` no escribe: avisa «No se ha guardado: cierra y vuelve a abrir la app
para actualizarla.». «Borrar mis datos» lo quita. Lo ilegible se aparta en `<data-claves>-rescate-*`, una sola copia por
texto, y la vista previa ni lo lee. La app pide actualizarse con `ErrorVersion`.

## Consecuencias
Un cambio de forma de los datos sube su `v` y escribe su paso (0024).
