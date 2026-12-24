# 0066. Almacén del editor de Libre: un plan en una clave del navegador

Estado: aceptada (el nombre obligatorio, sustituido por 0077; que no se cargue en el móvil, por 0085) · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
El editor de Libre tiene un solo plan y ningún servidor (0009, 0010). Sus pantallas hablan con un almacén (0018):
borrador, último plan generado, biblioteca y las acciones `volverEditar` y `descartar` (0019).

## Decisión
- Una clave de `localStorage`, `<data-claves>-editor` (`egunefit-libre-editor`, 0004), con
  `{ id, biblioteca, borrador, enviado }`: el id del plan (fijo, de `nuevoId`), las fichas propias y los cambios a las
  de base, el borrador (`null` si no ha cambiado) y el último plan generado.
- Al generar, el plan pasa a `enviado` y el borrador se borra. Sin borrador, el que se edita es la revisión siguiente
  del enviado (`revisarDesde`), que no se guarda hasta el primer cambio; así «Volver a editar» solo cambia de pantalla y
  «Descartar los cambios» borra el borrador.
- `revisarDesde` está en `libre/nucleo/edicion.js`, común a cualquier editor (0016).
- Un JSON roto no se pisa: se copia a `<clave>-rescate-<fecha>` y el editor empieza vacío.
- Mientras el editor del móvil no se cargue, en una pantalla estrecha sale solo el aviso de abrirlo en el ordenador.

## Consecuencias
- Datos del editor en `libre/editor/almacen.js` (sin pantallas, con tests); menú y acciones en `libre.js`.
- Borrar los datos del navegador borra el plan y los ejercicios propios: lo cubre la copia del editor (0070).
