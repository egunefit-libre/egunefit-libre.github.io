# 0098. Del editor a la app, en el mismo móvil: por su enlace y con una marca

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

## Contexto
La app y el editor comparten móvil y almacenamiento (0090), pero cada uno guarda lo suyo. Generar un enlace para abrirlo
al lado sobra, y por enlace la app pregunta antes de usar un plan e ignora en silencio uno de revisión igual o anterior
(0024).

## Decisión
- El botón de abajo del plan es «Entrenar con este plan» o, si la app ya entrena con lo mismo, «Volver a entrenar», que
  no genera otra revisión. Sustituye a «Vista previa» y «Generar enlace»; el enlace se saca del ⋯, con «Pasar a otro
  dispositivo».
- Se compara el contenido, no la revisión: los dos planes como viajan en el enlace, sin revisión, fecha ni revisión de los
  pesos. Un cambio en la biblioteca que llega al plan también cuenta.
- El plan pasa por su enlace de siempre: el editor lee los datos de la app, pero no escribe en ellos. Si no los entiende,
  como si no tuviera plan.
- Una marca en `sessionStorage`, de un solo uso y ligada a ese plan y revisión, dice que viene del editor. Con ella, la app
  usa el plan sin preguntar, salvo que sea otro: entonces confirma el cambio.
- Revisión nueva: la mayor de editor y app, más uno. Si el último generado ya es lo que se ve, se manda ese tal cual.
- Si la app tiene una versión del mismo plan que el editor no ha visto, se pregunta antes de generar otra, también para
  otro dispositivo. Si se sustituye, los pesos distintos de los de esa versión cuentan como nuevos.
- La app sustituye al editor en el historial del navegador, y relee sus datos al volver con «atrás»: una página con el plan
  viejo podría guardar encima del nuevo.

## Consecuencias
- Los bloques y días sin ejercicios no van en el enlace y, al volver al editor, ya no están. Se deja así: se crean de nuevo
  con «+ Bloque nuevo» y «+» (2026-12-24).
- En el mismo móvil no hay dos planes con igual revisión y distinto contenido. Entre dos dispositivos, sí puede haberlos.
- Tras usarlo, la dirección se queda sin el plan, para que recargar no lo traiga otra vez; en iPhone no, porque el icono
  se instala con él.

## Descartado
- La marca en el enlace: cualquiera podría mandar uno que se saltara la confirmación.
- Escribir el plan en los datos de la app: se saltaría sus comprobaciones.
- Mirar solo si hay cambios sin generar: no ve los de la biblioteca.
