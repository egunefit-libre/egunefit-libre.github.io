# 0074. Lo propio de cada app llega por `arrancar()`

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
`libre/app/app.js` es común a Libre y a otras apps que lo usan (0017), pero llevaba dentro cosas de una sola: el nombre
en los pasos de instalar, el logo, el contacto y la pantalla de error de su enlace corto.

## Decisión
- Cada app tiene su módulo (en Libre, `libre/app/libre.js`), que pasa a `arrancar()` su `nombre` (el del icono),
  `logo`, `contacto` (HTML de la tarjeta de Ajustes) y `privacidad`.
- Opcionales, para una app con enlace corto: `corto(texto)`, que da el enlace largo, y `noAbre(error, otra)`, que pinta
  su pantalla si el error es suyo. `app.js` exporta `pintar`, `hayPlan` y `volverAlPlan` para ella. Libre no los
  define.
- El contacto de Libre es solo el correo de la app.
- YouTube y la vista previa (`?vista`) se quedan en lo común.

## Consecuencias
- Un texto nuevo que dependa de quién prepara el plan va al gancho, no a `app.js`.
- En Libre, un enlace corto `c1.` da «Enlace incompleto» (no lo sabe leer).
