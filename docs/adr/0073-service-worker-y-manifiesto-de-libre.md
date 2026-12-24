# 0073. Service worker y manifiesto propios de la app de Libre

Estado: aceptada (dónde están `sw.js` y la lista, y el `scope`, sustituido por 0090) · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
La app de Libre (`libre/app/`) pedía `sw.js` y `manifest.webmanifest`, que daban 404: no se instalaba ni abría sin
conexión. Con otra app en el mismo origen, las dos borraban las cachés `app-…` de la otra (0017).

## Decisión
- `libre/sw-base.js` usa el prefijo `CACHE` que define el `sw.js` de cada rama antes de `importScripts`. La app que ya
  usaba `app-` sigue con él (sin descargarlo todo otra vez ni dejar cachés viejas tras publicar); Libre, `libre-`.
- `libre/app/sw.js`, `archivos.js` (su lista) y `manifest.webmanifest` («EguneFit Libre», `start_url` y `scope`
  relativos).
- Iconos propios en `libre/app/iconos/` (0079), no enlazados a los de otra app, porque `libre/` no apunta fuera.

## Consecuencias
- Un archivo nuevo de la app se añade a la lista de cada app que lo cargue.
