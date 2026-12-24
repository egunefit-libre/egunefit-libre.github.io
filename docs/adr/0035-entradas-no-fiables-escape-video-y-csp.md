# 0035. Entradas no fiables: escape, vídeo y CSP

Estado: aceptada (el escapado con `esc()`, sustituido por 0083) · Fecha: 2026-11-24 · Decide: mantenedor

## Contexto
Un plan puede llegar manipulado por un enlace, y la app guarda datos de salud de quien entrena.

## Decisión
- Todo lo que viene del plan se escapa antes de pintarlo.
- Solo se abre un enlace de YouTube (rehecho desde su id) o http(s) (`urlVideo`). Se comprueba al mostrarlo, no en
  `validarPlan`, para no rechazar planes con enlaces sin `https://`. El reproductor (`youtube-nocookie`) se carga solo
  al tocar «Ver vídeo».
- CSP en `<meta>`, en la app y el editor: `default-src 'self'`, sin script en línea; la app añade YouTube-nocookie en
  `frame-src`.

## Consecuencias
La app no puede conectarse a ningún servidor que no sea el suyo: una función que lo necesite obliga a cambiar la CSP.
