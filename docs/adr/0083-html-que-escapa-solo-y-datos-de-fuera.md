# 0083. El HTML escapa solo y los datos de fuera se comprueban al leerlos

Estado: aceptada · Fecha: 2026-12-23 · Decide: mantenedor

## Contexto
Los enlaces y los archivos los puede fabricar cualquiera. Las pantallas se hacían con plantillas de texto y `esc()` a
mano: bastaba un olvido para inyectar HTML (pasaba con series, pesos e ids). Aparte, un dato de un tipo imposible no
inyectaba nada, pero dejaba la pantalla rota o colgada.

## Decisión
**HTML** (`libre/comun/html.js`)
- `html` escapa todo lo que se interpola y devuelve un objeto marcado, no un texto. `pon` es el único sitio que escribe
  HTML y no acepta nada sin marca. `confiar` marca sin escapar: solo lo usa `qr.js`.
- Dos tests lo vigilan, junto con la CSP de cada página (`seguridad-html.test.js`).

**Ids y tipos** (`libre/nucleo/formato.js`)
- `exigirIds` y `exigirTipos` se pasan al leer un enlace o un archivo, después de `validar*` y nunca dentro: `validar*`
  sirve también para lo ya guardado, y ser más estricto dejaría a alguien sin su historial.
- Ids: solo letras, números, `_` y `-`, sin tope de longitud, y ningún nombre de `Object.prototype`. Uno raro invalida
  el archivo entero, con los mensajes de siempre.
- Campos opcionales: `null` o ausente valen. Números, finitos (`1e999` se lee como infinito).
- En un plan, `series` es un entero de 100 como mucho, y `reps` y duración no llevan 10 cifras seguidas.
- En un borrador o en los valores por defecto de una ficha no hay topes: el editor deja escribir cualquier cosa y una
  errata haría irrecuperable la copia. Lo avisa `fueraDeTopes` al generar.
- Un plan ya generado dentro de una copia del editor puede llevar un número largo (`tiposDePlanGuardado`): las versiones
  anteriores no lo avisaban, y no puede invalidar la copia entera.
- Copia del móvil: `tot` de 100 como mucho y fechas desde el 2000, porque el historial pinta una celda por día.

## Consecuencias
- Un campo nuevo con ids va a su `idsDe…`; cualquier campo nuevo, a su `tiposDe…`. Si se rechaza algo que el editor
  deja escribir, hay que avisarlo al generar, o daría enlaces que la app no abre.
- Lo malo ya guardado en el navegador puede seguir rompiendo una pantalla; no se borra. Sí se rechaza un plan
  manipulado al releerlo del `#` del icono instalado o en la vista previa.
- Un móvil con el reloj en 1970 que registre algo hace una copia que no se puede abrir (aceptado).
- Un archivo hecho a mano puede traer un borrador con series decimales o un bloque sin nombre, y dar un enlace que la
  app no abre. El editor no los produce (aceptado).
- `detector-html.js` lee el código como texto: no caza nombres construidos (`a["inner" + "HTML"]`), `Object.assign`,
  `setAttribute("on…")` ni direcciones `javascript:`.
- Los recorridos `probar-maliciosos.mjs` abren cada entrada de datos en Chrome con datos maliciosos. No van en
  `npm test`: tardan varios minutos.

## Descartado
- Seguir con `esc()` a mano y revisar: el fallo es olvidarlo.
- Comprobar ids y tipos en `validar*`: perdería lo ya guardado.
- Quitar del archivo solo lo malo: abriría un plan o un historial incompleto sin que se note.
