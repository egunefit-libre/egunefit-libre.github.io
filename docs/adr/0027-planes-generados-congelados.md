# 0027. Planes generados congelados; editar uno sube la revisión

Estado: aceptada (que haga falta un nombre para generar, sustituido por 0077) · Fecha: 2026-11-19 · Decide: mantenedor

## Contexto
Un plan se manda y se puede reenviar, pero la biblioteca y las pautas siguen cambiando.

## Decisión
- Cada plan generado se guarda congelado, con sus fichas: volver a enviarlo da el mismo enlace aunque cambie la
  biblioteca.
- «Volver a editar» sube la revisión: con la misma, el móvil ignoraría el corregido.
- Un ejercicio solo una vez por día: el registro de quien entrena es por ejercicio y día; el buscador no ofrece «Crear»
  si ya hay una ficha con ese nombre (dos ids partirían el historial).
- Viaja solo lo vivo (`generarPlan`): fichas de los días con sus alternativas existentes y con nombre; fuera, bloques
  y días vacíos, pautas en blanco y pesos sin uso. No se genera sin ejercicios, con uno sin nombre o fuera de topes
  (0048).

## Consecuencias
Saltarse revisiones no rompe nada. Mismo ejercicio en dos días: límite conocido (el registro va por fecha).
