# 0038. Service worker: lo guardado primero, versión nueva en la segunda apertura

Estado: aceptada · Fecha: 2026-11-26 · Decide: mantenedor

## Contexto
La app debe abrir sin cobertura y no mezclar un `app.js` nuevo con un módulo viejo.

## Decisión
- Sirve siempre lo guardado, al momento; en cada apertura baja todos los archivos de la app a una caché nueva
  (`app-<hora>`), marcada completa solo si llegan todos. La caché en uso cambia solo al abrir la app.
- Solo las páginas de la app usan lo guardado: lo que pide una página que no está en su lista (el editor) va a la red.
  `?vista` va primero a la red.
- No hace falta subir un número de versión al publicar. Se guarda solo el cuerpo, sin cabeceras del hosting.

## Consecuencias
Una versión nueva se ve en la segunda apertura (también en `localhost`). Todo el JS se carga al abrir: un `import()`
tardío podría traer otra versión. Archivo nuevo de la app: a la lista de `archivos.js`.
