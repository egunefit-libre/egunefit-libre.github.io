# 0080. El plan generado lleva solo los campos del formato

Estado: aceptada · Fecha: 2026-12-22 · Decide: mantenedor · Sustituye en parte a 0077

## Contexto
`generarPlan` copiaba el borrador entero menos lo que se sabía que sobraba. Cualquier campo interno del editor llegaba
al enlace si nadie se acordaba de quitarlo, y quien recibe el plan puede leerlo.

## Decisión
- `generarPlan` copia una lista fija de campos (`CAMPOS`, en `libre/nucleo/edicion.js`) en todos los niveles: plan,
  pautas, pesos, días, bloques y ejercicios. Lo demás se queda en el editor.
- `almacen.paraGenerar` queda solo para comprobar lo que cada editor exige antes de generar (p. ej. el nombre).

## Consecuencias
- El formato no cambia: los enlaces, planes y copias de antes siguen valiendo.
- Un campo nuevo del formato hay que añadirlo también a `CAMPOS`; si no, se pierde sin avisar. Al añadirlo, ponerlo
  en el test del borrador con todos los campos (`test/generar.test.js`), que es el que lo detecta.
