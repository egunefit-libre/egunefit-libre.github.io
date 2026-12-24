# 1000. El repositorio es la web

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor · Sustituye en parte a 0023 y 0069

## Contexto
EguneFit Libre vivía dentro de otro repositorio, en la carpeta `libre/` de `web/`, y solo se publicaba `web/`. Al tener
repositorio propio, su dirección (0003) sirve la rama principal desde GitHub Pages.

## Decisión
- Lo que estaba en `libre/` pasa a la raíz y se sirve tal cual, sin copiar ni compilar nada al publicar. También quedan
  accesibles los tests y los documentos, que ya son públicos.
- `.nojekyll`, para que Pages no transforme los archivos.
- `package.json` sin dependencias: ni para usarla ni para probarla hay que instalar nada. La librería del QR
  (`qrcode-generator` 2.0.4) queda guardada en `vendor/`.

## Consecuencias
- Lo que entra en la rama principal se publica: nada a medias en ella.
- Un archivo nuevo de la app o del editor va a `archivos.js`, o no se abre sin conexión; lo vigila
  `test/publicar.test.js`.
- Actualizar la librería del QR: bajarla con `npm pack qrcode-generator@<versión>`, copiar su `dist/qrcode.mjs` a
  `vendor/qrcode.js` y revisar el diff.
