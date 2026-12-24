# 0090. Una PWA para la app y el editor: se abre en entrenar y la portada queda fuera

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor
Sustituye a la parte de 0073 sobre dónde están `sw.js` y la lista y cuál es el `scope`.

## Contexto
Libre se instala una sola vez, con la app y el editor dentro y sin conexión (0085). El service worker y el manifiesto
estaban en `libre/app/`, y su ámbito no cubría el editor.

## Decisión
- El icono abre la app de entrenar, que es lo de cada día; al editor se va con un botón de la app.
- `libre/sw.js` y `libre/archivos.js` cubren `app/` y `editor/`, con el prefijo de siempre (`libre-`). La app y el editor
  registran el mismo service worker; en la app, su ruta llega por `arrancar()` (`sw`, 0074).
- El manifiesto sigue en `libre/app/`, con `scope: "../"`, `start_url: "./"` e `id: "egunefit-libre"`. El `id` es fijo
  para que mover la carpeta no la convierta en otra app. El editor enlaza el mismo, salvo en iOS (0046).
- La portada no se guarda: es la página web de presentación, no parte de lo instalado. Sin conexión no abre.
- Pasar de la app al editor cuenta como una apertura y vuelve a comprobar todos los archivos (0038). Se deja así: medido
  con las cabeceras de GitHub Pages, la página carga en ~30 ms desde lo guardado y las 39 respuestas son 304, sin
  descargar nada.

## Consecuencias
- También en el ordenador, el editor abre desde lo guardado: una versión nueva se ve en la segunda apertura.
- Un archivo nuevo de `libre/` va a `libre/archivos.js`; lo vigila `test/publicar.test.js`.
- Un navegador con el service worker antiguo de `libre/app/` seguiría usándolo en la app: se quita a mano, sin código,
  porque Libre no se había publicado.
