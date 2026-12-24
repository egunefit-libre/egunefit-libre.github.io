# 0067. Ejercicios propios del editor de Libre: el nombre da el id

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
En Libre los ids de los ejercicios propios salen del nombre (`c-…`, `idPropio`; 0011), como los que pone quien entrena
en la app. Pero la pantalla de Biblioteca creaba la ficha sin nombre y lo pedía después, y un nombre se puede cambiar.

## Decisión
- Al crear, el nombre se pide antes (Biblioteca: un diálogo; el plan ya lo trae).
- El mismo nombre (sin mayúsculas, tildes ni espacios de más) es el mismo ejercicio: se usa el que ya está, y vuelve a
  la biblioteca si estaba oculto. El nombre o un sinónimo de uno de base da ese de base, no una propia.
- El id no cambia al renombrar: cambiarlo rompería el plan y el historial que lo usan. Si un nombre nuevo da el id de
  una propia que se renombró, se avisa del choque y se pide otro nombre.
- Lógica en `datosLibre().nuevaFicha` (`almacen.js`, con tests); el diálogo y los avisos en `libre.js`.

## Consecuencias
Tras renombrar, un plan compartido con el nombre nuevo no sigue el historial del renombrado (otro id): se acepta.
