# 0017. La app abierta recibe una rama; claves en `data-claves`

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
La misma app sirve a Libre y a otras apps que la usan, cada una con sus claves de guardado (0004) y sus textos.

## Decisión
- Lo común, en `libre/app/` (`app.js`, `tema.js`, `app.css`) y `libre/fuentes/`. Cada app pone su `index.html`, su
  módulo de arranque, `sw.js`, `archivos.js`, manifiesto e iconos.
- Rama: el módulo de cada app llama a `arrancar()` con lo suyo (campos, en 0074 y 0075).
- Claves: `<html data-claves="…">` es la única fuente (claves de `app.js` y `tema.js` y nombres de los archivos
  exportados). No pasan por la rama: `tema.js` corre antes que cualquier módulo.
- Service worker: el `sw.js` de cada app carga su lista y `libre/sw-base.js`, con su propio prefijo de caché (0073).

## Consecuencias
`app.js` no sabe qué app lo ha arrancado: lo que cambie de una a otra es un campo de la rama, no una condición.
