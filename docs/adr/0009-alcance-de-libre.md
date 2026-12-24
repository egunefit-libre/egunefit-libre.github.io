# 0009. Alcance de Libre: editor en el PC y funciones apagadas

Estado: aceptada (lo de dejar apagado el editor del móvil, sustituido por 0085) · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Libre es para quien se monta su propio plan.

## Decisión
- Editor en el PC. Libre no activa el editor del móvil: los ajustes en el gimnasio (peso, reps, cambiar ejercicio) ya
  los hace C4.
- Funciones apagadas: lo abierto que pueda valer a una rama pero aún no se integra va en ella apagado, si no afecta a
  la carga ni a la fluidez (módulos ES sin empaquetador: lo no activado no se descarga). Así, el editor del móvil es
  abierto y va apagado.
- Sin nube, equipo ni Excel.
- Biblioteca de ejercicios, sí; sus vídeos, más adelante.

## Consecuencias
El código de editar el plan (PC y móvil) va en `libre/editor/`, y Libre solo arranca el del PC.
