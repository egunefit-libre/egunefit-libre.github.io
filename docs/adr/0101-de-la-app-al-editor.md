# 0101. De la app al editor, en el mismo móvil

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor

## Contexto
El plan pasaba del editor a la app (0098), pero no al revés: con un plan llegado del ordenador, el editor del móvil salía
vacío. Además, los dos comparten almacenamiento (0090): borrar los datos en la app dejaba los del editor, y dos ventanas
abiertas del editor se pisaban.

## Decisión
- «Editar mi plan» está al final de cada día y de Pautas, y en Ajustes. Es un enlace normal, en la misma pestaña, con
  `#editar`: el editor lo lee una vez y lo quita.
- Desde el 2026-12-25, también «Editar plan» en la cabecera, en todas las pestañas: los otros obligan a bajar hasta el final
  o a entrar en Ajustes, y no se encontraban. Con cambios sin usar lleva un punto.
- El editor abre el plan que tiene la app, sin que ella le mande nada. Si lo suyo ya parte de ese plan, sigue con sus
  cambios. Si se perdería otro plan, o unos cambios hechos sobre otra versión, pregunta y deja guardar antes una copia.
- Si el editor tiene cambios de ese plan que la app no usa, el botón dice «Seguir editando mi plan» y lo explica debajo.
- Con el editor vacío y un plan en la app, se ofrece editar ese antes que empezar otro. Conserva el `id`: al volver es una
  actualización y no otro plan.
- «Borrar mis datos de este móvil» borra también lo del editor, y dice qué hay. La copia de la app no lo lleva, y se avisa.
- Si otra ventana guarda o borra, el editor vuelve a leer y empieza desde el plan.

## Consecuencias
- `#editar` en un enlace recibido solo puede abrir el plan que ya está en el móvil, y nunca sustituye nada sin preguntar.
- La app lee los datos del editor, pero solo escribe en ellos para borrarlos.
- Al releer se pierde la pantalla en la que se estaba, no lo escrito: se guarda con cada tecla.

## Descartado
- Una pestaña junto a los días: las pestañas cambian de vista dentro de la app, y esto sale de ella.
- Solo el lápiz, sin texto: se confunde con el «Editar» de lo entrenado.
- Pasar el plan en el enlace, como al revés: los dos leen el mismo almacenamiento.
- Preguntar solo si hay cambios sin usar: otro plan ya generado se sustituiría sin decirlo.
- Guardar los dos planes en el editor: es de un solo plan (0009).
