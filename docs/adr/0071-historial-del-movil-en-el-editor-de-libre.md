# 0071. Historial del móvil en el editor de Libre

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
En Libre los datos pasan entre dispositivos a mano (0010): el historial del móvil llega al PC importando la copia de
la app, para ajustar el plan viendo cómo va cada ejercicio. El editor guarda un solo plan en el navegador (0066).

## Decisión
- La copia del móvil (tipo `copia`) se abre desde el mismo «Abrir…» que el plan y la copia del editor. No sustituye
  nada ni pregunta: carga el historial, y otra copia del móvil sustituye a la anterior.
- Se guarda aparte del plan, en `movil: { fecha, registros, nombres }` de los datos del editor (`importarMovil` de
  `editor/almacen.js`): solo los registros entrenados (`cuenta`) y el nombre de lo hecho en lugar de otro (`por`).
  Abrir un plan lo conserva; abrir una copia del editor lo sustituye por el suyo si lo trae y, si no, lo conserva.
  Entra en «Guardar copia» como campo opcional (`leerPersonal`), sin cambiar `V_PERSONAL`.
- Se acepta aunque sea de otro plan: los ids salen del nombre (0011), así que el historial cuadra igual.
- En el plan, bajo cada ejercicio, sus 3 últimas sesiones (`historialDe`), una línea cada una (`textoSesion` del
  núcleo, el mismo texto que en la app; 0076). En el menú, la fecha de la copia y «Quitar».
- `historial(e)` es opcional en el almacén: un editor sin él no enseña nada.

## Consecuencias
- Sin evolución completa ni gráficas en el editor (las tiene la app en C5).
- Las notas de las sesiones no se importan.
