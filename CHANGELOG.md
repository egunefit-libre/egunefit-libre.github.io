# Changelog

Lo que cambia para quien usa EguneFit Libre, por versión
([Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), versiones con [SemVer](https://semver.org/lang/es/): un
cambio de formato que las apps anteriores no puedan abrir sube la versión mayor).

## [Sin publicar]

## [0.9.3] - 2026-12-25

### Añadido
- El editor avisa si en la duración de un ejercicio falta el tiempo (`10`, `30-60`), porque la app no pondría temporizador, y
  lo completa con un toque: «10 min» o «10 s». El plan se puede generar igual.

### Cambiado
- En iPhone, los pasos para instalar la app llevan dibujos, dicen dónde puede estar «Compartir» según el Safari de cada uno
  y que hay que dejar activado «Abrir como app web».

## [0.9.2] - 2026-12-25

### Añadido
- En la app, «Editar plan» está siempre a la vista, arriba. Un punto avisa de que tienes cambios en el editor sin usar.

### Corregido
- La app entiende más formas de escribir la duración de un ejercicio: `30"`, `10'`, `1:30`, `1 h`, «segs» y «mins»; y
  «1 min 30 s» ya no se queda en 1 min.
- Sin conexión y con la letra grande, el punto del aviso ya no sale aplastado.

## [0.9.1] - 2026-12-25

### Corregido
- El editor usa el tema claro u oscuro que eliges en los Ajustes de la app; antes seguía siempre al del sistema.
- En pantallas táctiles, el número de los filtros de la biblioteca ya no sale pegado al nombre («Todos 114»).

## [0.9.0] - 2026-12-24

Primera versión, en beta.

### Añadido
- Editor, en el móvil o en el ordenador: un plan con días, bloques, ejercicios y pautas, y una biblioteca de ejercicios a
  la que puedes añadir los tuyos.
- Del ordenador, el plan pasa al móvil con un QR, un enlace o un archivo `.plan`.
- En el móvil, «Entrenar con este plan» lo pasa a la app y «Editar mi plan» lo abre en el editor, sin enlaces de por medio.
- «Borrar mis datos de este móvil» borra lo de la app y lo del editor.
- Si llega una versión anterior de tu plan, u otra con la misma revisión que has cambiado en otro dispositivo, la app avisa
  y te deja elegir viendo qué cambia.
- En iPhone, en Safari, te enseña cómo instalarla antes de empezar un plan: la app instalada no ve lo que hagas en Safari.
- App para el móvil: entreno del día, registro de series, pesos y notas, temporizador, descansos, historial y gráfica.
- La app y el editor se instalan juntos, una sola vez, y funcionan sin conexión, salvo los vídeos.
- Copias de seguridad en la app y en el editor, y tabla CSV con tus sesiones.
- El editor abre la copia del móvil y enseña tu historial.
