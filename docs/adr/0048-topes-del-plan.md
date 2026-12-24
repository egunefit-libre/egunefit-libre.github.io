# 0048. Topes del plan

Estado: aceptada · Fecha: 2026-12-08 · Decide: mantenedor

## Contexto
Un plan debe caber en el enlace y en la app. Los topes tienen que ser generosos sin sobrecargarlos; por importancia:
ejercicios, pautas y notas. Antes: 15 ejercicios por día y luego 25, que se quedaron cortos.

## Decisión
Nombre 40, nota 280, 7 días, 30 ejercicios por día, 10 series, 15 pautas de hasta 1000 caracteres, contados en
caracteres. Si un plan se pasa del máximo de 73 KB, «Generar» no lo guarda y dice cuánto ocupa y qué acortar.

## Consecuencias
Las notas pesan (dos por ejercicio): con 400 solo cabrían 25 ejercicios. Subir un tope exige recalcular el margen. La
nota general más la del día pueden sumar 560 en el móvil: es lo decidido.
