# 0046. Instalar: iOS sin manifiesto y aviso en Android tras guardar

Estado: aceptada · Fecha: 2026-11-30 · Decide: mantenedor

## Contexto
En iPhone el icono abre la dirección con la que se instaló; en Android, Chrome y la app instalada comparten
`localStorage`.

## Decisión
- El manifiesto se añade solo fuera de iOS (Android lo necesita para instalar). En iOS, sin él, el icono abre la
  dirección con el plan en el `#`; `apple-touch-icon` y `apple-mobile-web-app-capable`.
- En Android el aviso sale después de guardar, no antes (al revés que C2 en iPhone): el plan guardado en Chrome ya
  está dentro al abrir el icono. Botón «Instalar» si hay `beforeinstallprompt` o pasos a mano con la línea de
  WhatsApp; recordatorio en C3 con 1 y con 3 sesiones, calculado al abrir.
- Ya instalada: `<data-claves>-instalar` = `{ instalada: true }`, clave aparte del estado (no viaja en la copia).

## Consecuencias
- Los pasos de C2 siguen el Safari de iOS 27: Compartir, en el menú a la izquierda de la dirección (guía de Apple), y
  «Abrir como app web» activado (si no, el icono solo abre Safari). En iOS 26, ⋯ > Compartir: lo dice la línea de ayuda.
- Sin comprobar en un iPhone de verdad: el dibujo del menú y el orden de la barra en iOS 27.
