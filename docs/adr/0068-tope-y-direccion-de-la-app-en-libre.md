# 0068. Tope del plan y dirección de la app en Libre

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Se planteó que el almacén diera `MAX_PLAN` (73 KB; 0048) y `APP_URL` de `libre/editor/generar.js`, con el tope de
Libre en lo que cabe en un enlace largo.

## Decisión
- Ninguno pasa al almacén. `APP_URL` sale de la página (`../app/`): `/libre/editor/` → `/libre/app/`, y con Libre en
  la raíz, `/app/`.
- En Libre sigue el tope de 73 KB: con los topes de 0048 no se alcanza. Lo que limita es cómo se pasa: enlace hasta
  7 KB (`MAX_ENLACE`), QR hasta unos 2,9 KB (0069) y, por encima, el archivo `.plan`, que la app de Libre abre.

## Consecuencias
- Un tope de 7 KB en Libre habría impedido generar planes grandes y perdido el paso por `.plan`.
- Si se sube algún tope de 0048, recalcular también si un plan lleno pasa de 73 KB.
