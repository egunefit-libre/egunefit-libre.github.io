# 0024. Formato del enlace y llegada de un plan

Estado: aceptada · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
El plan viaja al móvil solo por un enlace, y el mismo plan puede llegar varias veces, cortado, viejo o de otra persona.

## Decisión
- Enlace `#p1.` + JSON comprimido con `deflate` (zlib) en base64url. `deflate` y no `deflate-raw`: su suma de
  comprobación detecta un enlace cortado (E2). `p1` es la versión del formato (0008).
- Las fichas van una sola vez en `plan.fichas`; los días llevan solo id y pauta. Los ids son fijos: enlazan el
  historial entre planes.
- Al llegar un plan (`comparar`): nuevo (C7), igual, anterior (E3) o de otra persona. Igual o anterior por el icono del
  iPhone (siempre su `#` original) se ignora en silencio.
- Plan de otra persona: hoja «Este plan es para X»; si acepta, se aplica conservando el historial (mezclar historiales
  es menos grave que perderlos).

## Consecuencias
Un cambio de forma sube `V_PLAN` y escribe su paso de migración (`PASOS_PLAN`, en `libre/nucleo/formato.js`).
