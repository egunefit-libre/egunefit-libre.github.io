# 0092. Esfuerzo de 5 a 9 en la app, con zona y aviso fijos

Estado: aceptada · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
Quien entrena apunta el esfuerzo de cada ejercicio. Los diez números no caben en una fila del móvil con botones que se
puedan tocar bien.

## Decisión
- Una sola fila, de 5 a 9. La zona 6-7 va marcada y lo que pasa de 7, en color de aviso.
- La zona y el tope son fijos (`ESFUERZO` en `libre/app/app.js`), no vienen en el plan.
- La escala se explica en las pautas, no en la pantalla del ejercicio.

## Consecuencias
El plan admite un esfuerzo de 1 a 10 (0050), pero quien entrena solo puede apuntar de 5 a 9. Que la zona y el tope los
ponga quien prepara el plan queda para otra revisión; entonces, los diez números o una fila que se desplace.

## Descartado
- De 1 a 10 en dos filas de cinco: no convence en pantalla.
