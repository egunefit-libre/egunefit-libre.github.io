// QR del enlace del plan (solo Libre: lo importa libre.js, ADR 0023). Librería qrcode-generator (su dist/qrcode.mjs),
// fijada en vendor/qrcode.js (ADR 1000): en .js porque servir.mjs no da los .mjs como JavaScript. Corrección L, la que
// más admite (unos 2.900 caracteres): un QR en pantalla no se ensucia ni se rompe. Tamaño automático; si el enlace no cabe, la librería lanza y no hay QR.
import qrcode from "../vendor/qrcode.js?v=0.9.3";
import { confiar } from "../comun/html.js?v=0.9.3";

// El SVG del QR de texto, o null si no cabe. Guarda el último: la pantalla de generar se repinta con el mismo enlace.
let ultimo;
export function qrDe(texto) {
  if (ultimo?.texto === texto) return ultimo.svg;
  const q = qrcode(0, "L");
  q.addData(texto);
  let svg = null;
  try {
    q.make();
    // 4 px por módulo (con el margen), 360 como poco: a 360 px, uno cerca del límite costaba leerlo (ADR 0069).
    const ancho = Math.max(360, (q.getModuleCount() + 8) * 4);
    svg = confiar(q.createSvgTag({ cellSize: 1, margin: 4, scalable: true, title: "Código QR del enlace del plan" })
      .replace("<svg ", `<svg style="--qr:${ancho}px" `));
  } catch {}
  ultimo = { texto, svg };
  return svg;
}
