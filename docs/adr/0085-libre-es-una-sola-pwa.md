# 0085. Libre es una sola PWA: editor sencillo y app de entrenar

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor
Sustituye a la parte de 0009 que dejaba apagado el editor del móvil.

## Contexto
Libre tiene la app en `app/` y el editor, solo para el ordenador, en `editor/`. Se instala solo la app: el editor queda
fuera del ámbito del manifiesto y del service worker (0073). El editor del móvil (`libre/editor/movil.js`) es abierto,
pero Libre no lo carga (0009).

## Decisión
- Libre es un todo en uno: se instala una vez y dentro están el editor sencillo y la app de entrenar, también en el
  móvil.
- El editor del móvil se queda en `libre/editor/` y Libre lo activará.
- Se hace antes de publicar Libre: el ámbito y la dirección de inicio de una PWA son difíciles de cambiar cuando ya hay
  quien la tiene instalada.

## Consecuencias
- Es un trabajo aparte, previo a publicar. Hasta entonces, en pantalla estrecha sigue el aviso de abrir el editor en el
  ordenador (0066).
- El QR y el enlace siguen haciendo falta para pasar el plan del ordenador al móvil.
