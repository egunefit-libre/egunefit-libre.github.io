# 0100. Otra versión del mismo plan, aunque llegue sola

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor

## Contexto
Un plan que llega por su enlace con una revisión igual o anterior se ignoraba en silencio (0024), porque el icono del
iPhone reabre siempre el enlace con el que se instaló. Pero quien se hace su plan lo puede cambiar en el ordenador y en el
móvil: quedan dos planes con la misma revisión y distinto contenido (0098), y la app callaba.

## Decisión
- Si llega por su enlace un plan con revisión anterior, o igual con otro contenido, se avisa y se deja usarlo. Con el mismo
  contenido (`mismoPlan`), silencio. En el iPhone instalado, silencio siempre.
- Al usarlo o rechazarlo, la dirección se queda sin el enlace, para que recargar no pregunte otra vez. Rechazar es también
  cerrar la hoja; que la cierre otra ventana al guardar, no: se vuelve a preguntar.
- En iPhone el enlace se queda, porque con él se instala. En Android se queda mientras se ofrece instalar la app, porque
  uno de los pasos es abrir la misma dirección en Chrome.
- Al usar una revisión igual o anterior se aplican los pesos que son distintos en los dos planes; los demás siguen siendo
  los del móvil. Por revisión (0025) no se aplicaba ninguno, y sin decirlo.
- La revisión desde la que el historial rellena repeticiones y tiempo no puede quedar por delante de la aceptada.

## Consecuencias
- En Safari sin instalar, el aviso puede repetirse al recargar.
- Quien vuelve a una revisión anterior ve rellenas las repeticiones de la que deja, si la pauta es otra.

## Descartado
- Comparar la fecha: dos cambios del mismo día pasarían por iguales.
