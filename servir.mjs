// Sirve esta carpeta en local, como hará la web, solo a este ordenador y sin lo oculto (.git). Sin dependencias.
// Uso: npm run servir   →   http://localhost:8096/  (en un Android por USB: adb reverse tcp:8096 tcp:8096)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  let pedida;
  try { pedida = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  let ruta = path.join(RAIZ, pedida);
  if (!ruta.startsWith(RAIZ + path.sep) || path.relative(RAIZ, ruta).split(path.sep).some(p => p.startsWith("."))) { res.writeHead(403).end(); return; }
  if (fs.existsSync(ruta) && fs.statSync(ruta).isDirectory()) {
    // /editor → /editor/: si no, sus rutas relativas (editor.css, libre.js) apuntan a la raíz
    if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: url.pathname + "/" + url.search }).end(); return; }
    ruta = path.join(ruta, "index.html");
  }
  if (!fs.existsSync(ruta)) { res.writeHead(404).end("no existe"); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(ruta)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(ruta).pipe(res);
}).listen(8096, "127.0.0.1", () => console.log("http://localhost:8096/"));
