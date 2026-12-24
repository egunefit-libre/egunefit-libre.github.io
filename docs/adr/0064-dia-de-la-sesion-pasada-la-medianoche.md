# 0064. Entrenar pasada la medianoche cuenta como el día de la sesión

Estado: aceptada · Fecha: 2026-12-16 · Decide: mantenedor

## Contexto
Los registros no llevan hora; entrenar a las 00:30 anotaba en otro día. Es un supuesto, sin consultar.

## Decisión
`hoy()` devuelve el día de la sesión si lo último anotado (`ajustes.sesion`, de cada móvil, fuera de la copia) fue
antes de hoy y hace menos de 3 h (`SIGUE`). `hoy()` no cambia para copia, nombres de archivo ni `plan.revisar`:
`ultimaCopia` debe llevar la fecha de los registros para que el aviso de copia cuente bien.

## Consecuencias
No hay otra forma sin hora en los registros.
