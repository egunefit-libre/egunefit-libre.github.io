# 0099. Al cambiar a otro plan, se aplican todos sus pesos

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

## Contexto
Un peso del plan solo se aplica si su revisión es posterior a la que tiene el móvil (0025). Con un plan de otro `id`, esa
comparación no significa nada: cambiar de uno en la revisión 9 a otro en la 2 dejaba fuera los pesos del segundo.

## Decisión
Con otro `id`, se aplican todos los pesos que trae el plan. Con el mismo, sigue valiendo 0025.

## Consecuencias
Un ejercicio que está en los dos planes pasa al peso del nuevo, aunque quien entrena hubiera progresado. Sin peso en el
plan nuevo, se queda el del móvil.
