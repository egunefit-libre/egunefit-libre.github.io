# 0070. Abrir un plan y copia del editor en Libre

Estado: aceptada (que el editor rechace la copia del móvil, sustituido por 0071; qué pasa con los ejercicios al abrir un plan, por 0104) · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
El editor de Libre guarda un solo plan en el navegador (0009, 0010). Si se borran sus datos o se cambia de
ordenador, hace falta volver a abrir el plan (de su enlace o su archivo `.plan`) o restaurarlo todo, también los
ejercicios propios. Otro editor que use este núcleo tiene su propia copia, de tipo `editor` (0016).

## Decisión
- «Abrir…» en el menú: un diálogo que acepta el enlace pegado o un archivo (`.plan` o copia del editor).
- Abrir un plan (`abrirPlan` de `editor/almacen.js`): pasa a ser el último generado **con su id**, para que el
  móvil siga con su historial; sin borrador, así que el editor enseña su revisión siguiente (`revisarDesde` del
  núcleo, como tras generar). Sus ejercicios propios que faltan van a la biblioteca; si ya hay uno con ese id, se
  queda el de este navegador.
- Copia del editor: `exportarPersonal` y `leerPersonal` en `nucleo/archivo.js`, tipo `personal`, misma marca `APP`
  (0086) y versión propia (`V_PERSONAL = 1`). Lleva todo lo del almacén (`{ id, biblioteca, borrador, enviado }`) y
  abrirla lo sustituye. «Guardar copia», en el menú.
- Si hay algo que se perdería (plan, borrador o cambios en la biblioteca), se pregunta antes de sustituir, con la
  opción de guardar antes una copia.
- `personal` es un tipo conocido para todos: la app y otros editores lo rechazan como ajeno («No es un archivo de
  EguneFit»), igual que el de Libre rechaza la copia del móvil y la de otro editor.

## Consecuencias
- El enlace lleva la nota general de cada ejercicio junta con la del día (`planParaEnviar`): al abrirlo, queda
  como nota del día.
- Los cambios a ejercicios de base (vídeo, nota) que trae el plan no se recuperan al abrirlo: para eso está la copia.
