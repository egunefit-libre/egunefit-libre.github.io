# 0025. Pesos entre planes: solo los de revisión posterior

Estado: aceptada · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
Un plan nuevo puede traer pesos puestos por quien lo prepara, pero quien entrena ya tiene su propio progreso.

## Decisión
Cada peso del plan va en `plan.pesos[id] = { kg, rev }` con la revisión en que se puso (el editor la conserva si no lo
toca). Vacío, se queda el del móvil; puesto, se aplica solo si su `rev` es posterior a la que el móvil ya tiene.

## Consecuencias
No se deshace el progreso de quien entrena y sirve aunque se salten revisiones.
