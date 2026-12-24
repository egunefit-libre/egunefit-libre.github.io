# 0086. Una sola marca de archivo, `plan-entreno`, y el tipo distingue

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

## Contexto
Los archivos `.plan` y las copias llevan `app: "plan-entreno"` (`APP`, `nucleo/archivo.js`), el nombre antiguo del
proyecto. Quedaba por decidir si Libre usaba una marca propia (0070), como hace con sus claves de guardado (0004).

## Decisión
La marca es la misma en todas las versiones de EguneFit y no cambia. Lo que separa una copia de otra es `tipo`: `plan`,
`copia` (móvil), `personal` (editor de Libre) y `editor` (copia de otro editor que usa este núcleo). Cada lector dice
qué tipos acepta y rechaza el resto como ajeno.

## Consecuencias
- Un `.plan` y una copia del móvil se abren en cualquiera de las apps, y los archivos ya guardados siguen valiendo.
- Lo de 0004 («no se confunde») vale para las claves del navegador; en los archivos lo hace `tipo`.
- Un tipo nuevo se añade a `TIPOS`, también en la app que no lo abre, para que lo rechace como ajeno y no como dañado.
- Cambiar la marca sería un cambio incompatible de formato (0008).
