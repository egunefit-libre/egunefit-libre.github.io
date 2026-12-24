# 0094. Vídeos de YouTube, solo con conexión

Estado: aceptada · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
La app funciona sin conexión, pero un vídeo de YouTube no. Que también se vieran sin ella pedía vídeos propios
alojados y guardados en el móvil.

## Decisión
- Los vídeos son enlaces de YouTube y se ven dentro del ejercicio, solo con conexión. El reproductor se carga al tocar
  «Ver vídeo» (seguridad del enlace, en 0035).
- Sin conexión se dice que el vídeo la necesita y quedan las indicaciones en texto.

## Consecuencias
No hay vídeos que alojar ni que guardar en el móvil. Un ejercicio se tiene que entender solo con sus indicaciones.

## Descartado
- Vídeos propios guardados en el móvil: hay que alojarlos y publicarlos.
- Foto de respaldo: no cabe en el enlace y, alojada, solo se vería con conexión, como el vídeo.
