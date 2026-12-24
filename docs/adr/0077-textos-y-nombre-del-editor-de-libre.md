# 0077. Nombre del plan opcional en Libre

Estado: aceptada (lo que copia `generarPlan`, sustituido por 0080; los textos por defecto, por 0087) · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
En Libre quien prepara el plan es quien lo entrena: pedirle nombre y apellidos sobra. `generarPlan` exigía el nombre, y
las pantallas del editor hablaban como si el plan fuera para otra persona.

## Decisión
- Los textos que cambian según el editor están en `textos` (`libre/editor/estado.js`). `textos.libre` cambia Nombre y
  Apellidos por un campo «Nombre del plan (opcional)».
- `generarPlan` no exige el nombre. Un editor que lo necesite lo comprueba antes con `almacen.paraGenerar`, opcional.
- Sin nombre, el plan viaja con `cli` vacío: el editor y la app dicen «Mi plan» en vez de «Plan de X», la app no enseña
  la fila «Para» y el archivo se descarga como `mi-plan.plan`.
- El aviso «Sin conexión no se ha podido hacer el enlace corto» solo sale si el almacén sabe hacerlo (`corto`).

## Consecuencias
Un plan sin nombre vale para cualquier app que use este núcleo: `validarPlan` solo pide que `cli` sea texto.
