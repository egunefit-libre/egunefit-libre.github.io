# EguneFit Libre

> **In English:** EguneFit Libre is a free, open source (MIT) workout planner and tracker. Build your own training plan
> on your phone, or on your computer and move it over with a QR code or a link, and log your sessions offline. No
> accounts, no servers, no tracking: your data stays on your devices. The interface is currently in Spanish only; more
> languages are planned. Do you train other people? EguneFit Pro is the version for professionals, now in beta: write
> to egunefit@gmail.com.

Monta tu plan de entreno y síguelo en el móvil. Gratis, sin cuentas y sin servidores.

**Úsalo en [egunefit-libre.github.io](https://egunefit-libre.github.io/).**

> EguneFit Libre no sustituye a un profesional. Si tienes una lesión o dudas, consulta antes; entrenas bajo tu
> responsabilidad.

## Qué hace

**El editor, en el móvil o en el ordenador**
- Un plan con sus días, bloques, ejercicios y pautas.
- Biblioteca de ejercicios que se busca por nombre, sinónimo o zona, y a la que puedes añadir los tuyos con su vídeo de
  YouTube.
- En el móvil, el plan pasa a la app con un toque, y desde ella se vuelve a editar.
- En el ordenador, al acabar te da un QR, un enlace y un archivo `.plan`. Además, abre la copia del móvil para ver tu
  historial mientras preparas el plan siguiente.

**La app, en el móvil**
- El entreno del día, con series, repeticiones, pesos, esfuerzo y notas.
- Temporizador y descansos.
- Cambiar un ejercicio por otro o parar si algo duele.
- Historial con gráfica, copia de seguridad y tabla CSV.
- Se instala desde el navegador, con el editor dentro, y funciona sin conexión, salvo los vídeos.

## Cómo se usa

**Solo con el móvil**
1. Abre la [app](https://egunefit-libre.github.io/app/) e instálala.
2. Toca «Crear mi plan» y móntalo.
3. Toca «Entrenar con este plan».

**Con el ordenador**
1. Abre el [editor](https://egunefit-libre.github.io/editor/) y monta tu plan.
2. Genera el QR y escanéalo con la cámara del móvil. También puedes copiar el enlace y pegarlo en la app.
3. Instala la app y entrena.

## Tus datos
- El plan y el registro se guardan en el navegador de cada dispositivo. No hay sincronización: pasan de uno a otro
  solo cuando tú los mueves.
- El enlace y el QR llevan el plan entero dentro: quien los tenga puede verlo.
- Si borras los datos del navegador, se pierden. Haz copias de vez en cuando, en la app y en el editor.
- No hay analítica, publicidad ni cookies de terceros. La página se carga desde GitHub Pages, que recibe tu IP, y los
  vídeos desde YouTube, solo al abrirlos.

## ¿Entrenas a otras personas?
EguneFit Pro es la versión para profesionales: clientes, planes guardados y trabajo en equipo. Está en beta; si te
interesa, escribe a egunefit@gmail.com.

## El código
Módulos de JavaScript sin compilación ni dependencias que se descarguen al usarla.

- `app/`: la app del móvil.
- `editor/`: el editor.
- `nucleo/`: formato del plan, enlace, archivos y biblioteca, sin interfaz.
- `comun/`: fechas, textos y HTML.
- `docs/adr/`: por qué es como es.

Para arrancarlo, probarlo o proponer cambios, [CONTRIBUTING.md](CONTRIBUTING.md). Lo que viene, en
[ROADMAP.md](ROADMAP.md); lo que cambia en cada versión, en [CHANGELOG.md](CHANGELOG.md).

## Contacto
- Fallos e ideas: una incidencia (*issue*) en este repositorio, que es pública.
- Fallos de seguridad: en privado, con un [aviso](https://github.com/egunefit-libre/egunefit-libre.github.io/security/advisories/new)
  o a egunefit@gmail.com.

## Licencia y marca
El código tiene licencia [MIT](LICENSE): puedes usarlo, cambiarlo y distribuirlo, también con fines comerciales,
conservando el aviso de licencia.

La licencia no incluye el nombre EguneFit, su logo ni sus iconos. Si publicas una versión modificada, ponle otro
nombre, otro logo y tu propio contacto, y no des a entender que es la oficial. Decir que está basada en EguneFit Libre
sí vale.

De terceros, cada uno con su licencia:
- Fuentes Barlow y Barlow Condensed: SIL Open Font License 1.1 (`fuentes/OFL.txt`).
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), de Kazuhiko Arase: MIT
  (`vendor/qrcode-LICENSE.txt`). «QR Code» es una marca registrada de DENSO WAVE INCORPORATED.
