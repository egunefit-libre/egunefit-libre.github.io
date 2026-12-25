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
- El sitio de Compartir en Safari cambia con la versión y con los ajustes: en ⋯ (iOS 26), en el menú a la izquierda de la
  dirección (iOS 27, guía de Apple) o a la vista. El paso 1 de C2 nombra los tres, sin dibujar la barra. Descartado
  detectar la versión: no dice qué barra ha elegido cada uno y habría que rehacerlo con cada iOS.
- «Abrir como app web» tiene que quedar activado: si no, el icono solo abre Safari.
- Visto en un iPhone con la barra de iOS 26 (2026-12-25): ⋯, «Ver más» y «Abrir como app web», ya activado. En iOS 27, sin ver.
