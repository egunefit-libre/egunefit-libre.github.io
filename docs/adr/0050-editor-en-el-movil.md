# 0050. Editor en el móvil: el mismo editor con otra vista

Estado: aceptada · Fecha: 2026-12-08 · Decide: mantenedor

## Contexto
Preparar un plan también desde un móvil, en vertical y en horizontal.

## Decisión
- Es el mismo editor, con `movil.js` y sus estilos aparte; `pintar()` elige la vista con
  `(max-width:699px), (pointer:coarse) and (max-height:699px)`. iPad y tablets grandes usan la de PC.
- Notas: general del ejercicio (`borrador.notas[id]`, todos los días) y específica del día (`ej.nota`), 280 cada una.
  Se guardan aparte; solo llegan juntas a quien entrena (`planParaEnviar`).
- «Plan N» es el plan generado; «revisar» es solo la fecha prevista para cambiarlo.
- La biblioteca se agrupa por zonas del cuerpo, no por categorías.
- Mover ejercicios con pulsación larga (450 ms) y arrastre, o ⋯ → Mover → Ordenar.
- Peso por plan, no por día; esfuerzo entero de 1 a 10; varias alternativas, como en el PC.

## Consecuencias
Libre lo activará en la misma PWA que la app (0085); hasta entonces no lo carga. Falta probarlo en un iPhone real.
