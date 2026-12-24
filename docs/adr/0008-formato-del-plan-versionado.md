# 0008. Formato del plan versionado, con tests de compatibilidad

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Con lo abierto, el formato del enlace y de la copia lo usarán apps que el mantenedor no controla y versiones distintas
de la suya.

## Decisión
Un cambio incompatible del formato (enlace y copia) es versión mayor. El repo abierto lleva tests de compatibilidad
con datos inventados.

## Consecuencias
Los datos de esos tests están congelados en `test/fixtures/v1` y no se regeneran.
