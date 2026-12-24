// Prueba del service worker sin Playwright: servidor propio en 8091 (se apaga para simular sin red) + Chrome headless por CDP.
// Uso: node test/probar-sw.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };
const FALLA = ["/editor/qr.js"];   // con versión 3
const CAMBIAN = ["/app/app.js", "/editor/libre.js"];
let version = 1, sockets = new Set(), server;

function arrancar() {
  server = http.createServer((req, res) => {
    let p = new URL(req.url, "http://x").pathname;
    if (p.endsWith("/")) p += "index.html";
    const ruta = path.join(RAIZ, p);
    if (!fs.existsSync(ruta)) { res.writeHead(404).end(); return; }
    if (version === 3 && FALLA.includes(p)) { res.writeHead(500).end(); return; }
    let cuerpo = fs.readFileSync(ruta);
    if (CAMBIAN.includes(p) && version > 1) cuerpo = Buffer.concat([cuerpo, Buffer.from(`\n// version ${version}\n`)]);
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(ruta)] || "application/octet-stream", "Cache-Control": "no-store" }).end(cuerpo);
  });
  server.on("connection", s => { sockets.add(s); s.on("close", () => sockets.delete(s)); });
  return new Promise(r => server.listen(8091, r));
}
const parar = () => new Promise(r => { server.close(r); for (const s of sockets) s.destroy(); });

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
if (!fs.existsSync(CHROME)) { console.error(`No está Chrome en ${CHROME}: pon su ruta en la variable CHROME.`); process.exit(1); }
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "sw-"));
const chrome = spawn(CHROME,
  ["--headless=new", "--remote-debugging-port=9333", `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const espera = ms => new Promise(r => setTimeout(r, ms));

let ws, n = 0; const pend = new Map();
function send(method, params = {}, sessionId) {
  const id = ++n; ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((ok, mal) => pend.set(id, m => m.error ? mal(new Error(method + ": " + m.error.message)) : ok(m.result)));
}

const res = {};
try {
  await arrancar();
  let ver; for (let i = 0; i < 50 && !ver; i++) { await espera(200); ver = await fetch("http://127.0.0.1:9333/json/version").then(r => r.json(), () => null); }
  ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };

  async function pestana() {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId: s } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, s);
    const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    return {
      ev,
      ir: async ruta => { await send("Page.navigate", { url: `http://localhost:8091${ruta}` }, s).catch(e => e.message); await espera(1500); },
      recargar: async () => { await send("Page.reload", {}, s); await espera(1500); },
      instalable: async () => (await send("Page.getInstallabilityErrors", {}, s)).installabilityErrors.map(e => e.errorId),
      // Qué versión de un archivo recibe la página abierta (pasa por el service worker: de la caché o de la red).
      versionDe: f => ev(`fetch(${JSON.stringify(f)}).then(r => r.text()).then(t => +(t.match(/\\/\\/ version (\\d+)/)?.[1] ?? 1))`),
      texto: async (id, n) => (await ev(`document.getElementById("${id}").innerText`)).slice(0, n),
      activar: async () => {
        for (let i = 0; i < 20; i++) { if (await ev("navigator.serviceWorker.getRegistration().then(r => !!r?.active)")) return true; await espera(250); }
        throw new Error("sin activar");
      },
    };
  }
  const p = await pestana();
  // Se entra por el editor: tiene que bastar para que la app quede guardada también.
  await p.ir("/editor/");
  res.activo = await p.activar();
  await p.recargar();
  res.ambito = await p.ev("navigator.serviceWorker.getRegistration().then(r => new URL(r.scope).pathname)");
  res.editorControlado = await p.ev("!!navigator.serviceWorker.controller");
  res.editorInstalable = await p.instalable();
  await p.ir("/app/");
  res.appControlada = await p.ev("!!navigator.serviceWorker.controller");
  res.appInstalable = await p.instalable();

  await parar();   // sin red
  await p.recargar();
  res.appSinRed = await p.texto("app", 80);
  await p.ir("/app/?vista#p1.abc");
  res.vistaSinRed = await p.texto("app", 80);
  await p.ir("/editor/");
  res.editorSinRed = await p.texto("ed", 80);

  version = 2; await arrancar();   // versión nueva publicada
  await p.ir("/app/");
  res.mismaApertura = await p.versionDe("app.js");
  await p.ir("/editor/");   // pasar de la app al editor es otra apertura: los dos, ya nuevos
  res.siguienteApertura = [await p.versionDe("../app/app.js"), await p.versionDe("libre.js")];

  version = 3;   // nueva versión que llega a medias
  await p.recargar(); await p.ir("/app/");
  res.aMedias = [await p.versionDe("app.js"), await p.versionDe("../editor/libre.js")];
  res.appTrasFallo = await p.texto("app", 40);
  res.caches = await p.ev("caches.keys()");
} catch (e) { res.error = e.stack; }
finally {
  console.log(JSON.stringify(res, null, 2));
  ws?.close(); chrome.kill(); await parar().catch(() => {});
  await espera(500); fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 3 });
  const esperado = { activo: true, ambito: "/", editorControlado: true, editorInstalable: [], appControlada: true, appInstalable: [],
    mismaApertura: 1, siguienteApertura: [2, 2], aMedias: [2, 2] };
  const fallos = Object.entries(esperado).filter(([k, v]) => JSON.stringify(res[k]) !== JSON.stringify(v))
    .map(([k, v]) => `${k} (esperaba ${JSON.stringify(v)})`);
  if (!res.appSinRed?.includes("NO TIENES PLAN")) fallos.push("appSinRed (esperaba la app sin plan)");
  if (!res.vistaSinRed?.includes("INCOMPLETO")) fallos.push("vistaSinRed (esperaba «enlace incompleto»)");
  if (!res.editorSinRed?.includes("Mi plan")) fallos.push("editorSinRed (esperaba el editor)");
  if (!res.appTrasFallo?.includes("NO TIENES PLAN")) fallos.push("appTrasFallo (esperaba la app sin plan)");
  const n = res.caches?.filter(c => c.startsWith("libre-")).length;
  if (!(n >= 1 && n <= 2)) fallos.push(`caches (hay ${n}; esperaba 1 o 2)`);
  if (res.error) fallos.push("error");
  console.log(fallos.length ? `FALLA: ${fallos.join(", ")}` : "Todo bien.");
  process.exit(fallos.length ? 1 : 0);
}
