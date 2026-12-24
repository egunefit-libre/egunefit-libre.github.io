# 0036. Registro por ejercicio y día; tabla CSV con ese grano

Estado: aceptada · Fecha: 2026-11-25 · Decide: mantenedor

## Contexto
Se pidió exportar por serie, pero el registro de quien entrena guarda cuántas series se hicieron y un peso y unas reps,
no cada serie.

## Decisión
- El registro es por ejercicio y día; las series se cuentan (tocar el círculo n deja n hechas).
- «Exportar tabla» en «Copia y datos» (solo con sesiones): `.csv` de solo lectura, una fila por ejercicio y día, con la
  revisión del plan que tenía el móvil. Para Excel en español: `;`, coma decimal, BOM UTF-8, `\r\n`, fechas ISO; un
  texto que empieza por `= + - @` lleva un espacio delante. No cuenta como copia hecha.
- El plan ya tiene las columnas que usan los entrenadores. La fila por serie (lo recomendado en plantillas) queda para
  cuando el registro guarde cada serie.

## Consecuencias
La copia JSON sigue siendo la que restaura.
