// Archivos que el service worker de Libre guarda para abrir sin cobertura la app y el editor; los lee también
// test/publicar.test.js. La portada (index.html de esta carpeta) no va: es de la web, no de lo instalado.
const ARCHIVOS = ["app/", "app/app.css", "app/app.js", "app/tema.js", "app/libre.js", "app/manifest.webmanifest",
  "app/iconos/icono-192.png", "app/iconos/icono-512.png", "app/iconos/icono-maskable-512.png", "app/iconos/apple-touch-icon.png",
  "editor/", "editor/editor.css", "editor/libre.js", "editor/almacen.js", "editor/armazon.js", "editor/biblioteca.js",
  "editor/entrenar.js", "editor/estado.js", "editor/generar.js", "editor/movil.css", "editor/movil.js", "editor/movil-libre.js", "editor/plan.js",
  "editor/qr.js", "vendor/qrcode.js",
  "comun/texto.js", "comun/html.js", "comun/fechas.js",
  "nucleo/formato.js", "nucleo/enlace.js", "nucleo/archivo.js", "nucleo/estado.js", "nucleo/edicion.js", "nucleo/biblioteca.js",
  "fuentes/barlow-400.woff2", "fuentes/barlow-500.woff2", "fuentes/barlow-600.woff2",
  "fuentes/barlow-condensed-600.woff2", "fuentes/barlow-condensed-700.woff2"];
