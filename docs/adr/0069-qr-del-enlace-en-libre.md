# 0069. QR del enlace en el editor de Libre

Estado: aceptada (cómo se fija la librería, sustituido por 1000) · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
En Libre el plan se monta en el PC y se pasa al móvil de quien lo monta (0010): un QR en pantalla es lo más directo.
Hacer un codificador propio serían unas 300 líneas delicadas (Reed-Solomon, máscaras) que los tests no pueden
comprobar, porque no hay lector de QR.

## Decisión
- Librería `qrcode-generator` 2.0.4 (MIT, Kazuhiko Arase), fijada en `package.json`. `npm run vendor` copia su
  `dist/qrcode.mjs` a `libre/vendor/qrcode.js`; la licencia va en la cabecera del archivo, porque el paquete no
  trae `LICENSE`. Se guarda como `.js` porque `servir.mjs` no sirve los `.mjs` como JavaScript y el navegador rechaza
  el módulo.
- Solo la carga el editor de Libre (0023): `libre/editor/qr.js` (`qrDe`) la importa y `libre.js` la da al almacén
  como `qr(url)`, que es opcional. `pantGenerar` pinta el QR si el almacén lo tiene y el enlace cabe. Un editor que no
  lo define no cambia su pantalla.
- Corrección L (la que más admite) y tamaño automático: caben hasta 2.953 caracteres, unos 25 ejercicios. Con más,
  la nota «Demasiado largo para un QR: usa el enlace». El QR mide 4 px por módulo (360 px como poco), con el
  ancho disponible como tope: a 360 px, uno de 161 módulos costaba leerlo con la cámara; hacía falta acercar el móvil
  a menos de 10 cm. A 644 px se lee de frente a casi 1 m; en ángulo, peor (vale para la primera versión).

## Consecuencias
- No se puede comprobar en los tests que el QR se lea: se prueba con un móvil.
- Un QR cerca del límite es muy denso (177 módulos, unos 2 px por módulo a 360 px). Si cuesta leerlo, hay que bajar el
  límite o agrandarlo.
- Actualizar la librería: cambiar la versión en `package.json`, `npm install`, `npm run vendor` y revisar el diff de
  `vendor/qrcode.js`.
