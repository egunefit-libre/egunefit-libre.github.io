// Maneja un Chrome headless por CDP para recorrer estados de la app (#app) o del editor (#ed): cada uno, en un contexto
// limpio, sin red, con el reloj parado y el azar fijo, y una foto (HTML, campos, lo guardado, errores…) tras cada paso.
// Un estado: { nombre, url, ua, semilla (localStorage), enLinea, pasos, sale?, pantalla?, corto?, globales?, sin? }.
//   const nav = await abrirNavegador({ hoy: "2026-12-22" });
//   try { const res = await nav.recorrerTodos(estados, deCarpeta("web")); } finally { await nav.cerrar(); }
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };
const espera = ms => new Promise(r => setTimeout(r, ms));

// De dónde salen los archivos: función de ruta (dentro de la carpeta) → contenido, o null si no existe.
export const deCarpeta = carpeta => ruta => { const f = path.join(carpeta, ruta); return fs.existsSync(f) ? fs.readFileSync(f) : null; };

// ---------- Lo que se mete en la página (como texto: no pueden usar nada de fuera de ellas) ----------

// Antes de sus scripts: reloj parado (se adelanta con el paso `reloj`), navegador fijo y localStorage de partida.
// globales: lo que se pone en window. retener: los ms del temporizador que no salta solo y se queda en __p.retenido.
// sin: lo que este navegador no tiene o no deja («compartir», «portapapeles», «ventanas»).
function preparar({ hoy, semilla, enLinea, corto, globales, retener, sin = [] }) {
  const D = Date, t0 = D.parse(`${hoy}T10:00:00+01:00`);
  const real = window.setTimeout.bind(window);
  const p = window.__p = { mas: 0, errores: [], real, fuera: [], retenido: null };
  Object.assign(window, globales);
  window.Date = class extends D {
    constructor(...a) { a.length ? super(...a) : super(t0 + p.mas); }
    static now() { return t0 + p.mas; }
  };
  // El aviso (3,5 s) y el fin del descanso (4 s) no se quitan solos: si no, dependería de cuándo se mira. Y los 600 ms
  // sin toques tras generar en el móvil (mGenerar) se quedan en nada: se tragarían el paso siguiente.
  const quitar = window.clearTimeout.bind(window), RETENIDO = -1;
  window.setTimeout = (f, ms, ...a) => {
    if (retener && ms === retener) { p.retenido = f; return RETENIDO; }
    return ms >= 3000 ? 0 : real(f, ms === 600 ? 0 : ms, ...a);
  };
  window.clearTimeout = t => { if (t === RETENIDO) p.retenido = null; else quitar(t); };
  // Al azar, pero siempre lo mismo: los ids de plan y lo cifrado del enlace corto.
  let azar = 0;
  crypto.getRandomValues = b => { for (let i = 0; i < b.length; i++) b[i] = (azar = (azar * 73 + 41) % 65521); return b; };
  crypto.randomUUID = () => "00000000-0000-4000-8000-000000000000";
  addEventListener("error", e => p.errores.push(String(e.message)));
  addEventListener("unhandledrejection", e => p.errores.push(String(e.reason)));
  // Lo que la CSP no deja (un onerror inyectado, p. ej.) y lo que el código da por error sin lanzarlo.
  addEventListener("securitypolicyviolation", e => p.errores.push(`CSP: ${e.violatedDirective} ${e.blockedURI}`));
  const deConsola = console.error.bind(console);
  console.error = (...x) => { p.errores.push(`console.error: ${x.map(String).join(" ")}`); deConsola(...x); };
  addEventListener("beforeinstallprompt", e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true);
  const poner = (k, value) => Object.defineProperty(Navigator.prototype, k, { configurable: true, get: () => value });
  poner("serviceWorker", undefined);
  poner("onLine", enLinea);
  if (globales?.__standalone) poner("standalone", true);   // iPhone con la app instalada
  poner("wakeLock", undefined);
  poner("vibrate", () => true);
  poner("canShare", () => true);
  poner("share", sin.includes("compartir") ? undefined : async x => { p.fuera.push(`compartir ${JSON.stringify(x)}`); });
  poner("clipboard", { writeText: async t => { if (sin.includes("portapapeles")) throw new Error("no deja"); p.fuera.push(`copiar ${t}`); } });
  // Ventanas y descargas: se apunta qué se abre y qué se guarda, sin hacerlo.
  window.open = url => {
    if (sin.includes("ventanas")) return null;
    if (url) p.fuera.push(`abrir ${url}`);
    return { close() { p.fuera.push("cerrar ventana"); }, location: { set href(u) { p.fuera.push(`abrir ${u}`); } } };
  };
  const pulsar = HTMLAnchorElement.prototype.click, blobs = new Map(), crear = URL.createObjectURL;
  URL.createObjectURL = b => { const u = crear.call(URL, b); blobs.set(u, b); return u; };
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download) return pulsar.call(this);
    const nombre = this.download;
    blobs.get(this.href)?.text().then(t => p.fuera.push(`descargar ${nombre}: ${t}`));
  };
  poner("storage", { persisted: async () => true, persist: async () => true });
  window.AudioContext = undefined;
  // Lo que contesta la red al enlace corto. corto: "red" (sin conexión), null (caducado) o el plan cifrado.
  window.fetch = async () => {
    if (corto === "red") throw new TypeError("sin red");
    return new Response(JSON.stringify(corto), { status: 200 });
  };
  if (location.protocol === "http:") for (const [k, v] of Object.entries(semilla)) localStorage.setItem(k, v);

  // Se da por quieta cuando el DOM lleva 80 ms sin cambiar.
  p.quieta = () => new Promise(r => {
    let t;
    const fin = () => { ob.disconnect(); r(); };
    const otra = () => { clearTimeout(t); t = real(fin, 80); };
    const ob = new MutationObserver(otra);
    ob.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    otra();
    real(fin, 3000);
  });
  p.hasta = async sel => {
    for (let i = 0; i < 100; i++) { const e = document.querySelector(sel); if (e) return e; await new Promise(r => real(r, 30)); }
    throw new Error(`no sale ${sel}`);
  };
  p.foto = () => {
    // .sheet: la hoja de la app; .dlg: el diálogo del editor, con su clase (hoja del móvil, menú…).
    const q = s => document.querySelector(s), visible = (caja, s = caja) => !q(caja) || q(caja).hidden ? null : q(s).innerHTML;
    const dlg = q("#capa .dlg");
    return {
      app: q("#app, #ed").innerHTML, hoja: dlg ? (q("#capa").hidden ? null : dlg.outerHTML) : visible("#capa", "#capa .sheet"),
      crono: visible("#crono"), descanso: visible("#descanso"),
      vista: q(".vista")?.outerHTML ?? null, aviso: q("#aviso").innerHTML, persistente: q("#persistente")?.textContent ?? null,
      cabeza: [...document.querySelectorAll("link[rel=manifest]")].map(x => x.outerHTML).join(""),
      tema: document.documentElement.dataset.tema ?? null,
      campos: [...document.querySelectorAll("input:not([type=file]), textarea, select")]
        .map(x => `${x.id || x.dataset.c || x.name}=${x.value}${x.checked ? " ✓" : ""}`).join("\n"),
      fuera: p.fuera.join("\n"),
      guardado: Object.keys(localStorage).sort().map(k => `${k}=${localStorage[k]}`).join("\n"),
      errores: p.errores.join("\n"),
    };
  };
}

// Un paso: un selector (clic) o { js (si da una promesa, se espera) | escribe: [sel, texto] | tecla: [sel, tecla] |
// archivo: texto | reloj: ms }, o uno de `propios`. `escribe` lanza input y change, como al salir del campo.
async function hacer(paso, propios) {
  const p = window.__p, propio = Object.keys(propios).find(k => paso[k]);
  if (typeof paso === "string") (await p.hasta(paso)).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  else if (propio) await propios[propio](paso[propio], p);
  else if (paso.js) await (0, eval)(paso.js);
  else if (paso.escribe) {
    const e = await p.hasta(paso.escribe[0]);
    e.value = paso.escribe[1];
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (paso.tecla) (await p.hasta(paso.tecla[0])).dispatchEvent(new KeyboardEvent("keydown", { key: paso.tecla[1], bubbles: true, cancelable: true }));
  else if (paso.archivo) {
    const dt = new DataTransfer(), e = document.querySelector("#archivo");
    dt.items.add(new File([paso.archivo], "prueba.plan"));
    e.files = dt.files;
    e.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (paso.reloj) { p.mas += paso.reloj; await new Promise(r => p.real(r, 400)); }   // los relojes van cada 200-250 ms
  else throw new Error(`paso desconocido: ${JSON.stringify(paso)}`);
  await p.quieta();
}

// ---------- Chrome por CDP ----------

// hoy: la fecha del reloj parado. contextos: cuántos estados a la vez. pasos: { nombre: async (valor, p) => … }, pasos de
// más, que van como texto. retener: ver preparar. cobertura: cada resultado lleva la del código. limite: ms que se espera a
// Chrome en cada orden; si una página se cuelga, ese estado falla y se sigue con el siguiente.
export async function abrirNavegador({ hoy, contextos = 1, pasos = {}, retener, cobertura = false, limite = 30000 }) {
  const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
  if (!fs.existsSync(CHROME)) throw new Error(`No está Chrome en ${CHROME}: pon su ruta en la variable CHROME.`);
  os.setPriority(os.constants.priority.PRIORITY_LOW);   // Chrome la hereda: que no le quite el PC a quien lo está usando
  const propios = `{${Object.entries(pasos).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(", ")}}`;

  let sirve = () => null;   // lo cambia recorrerTodos: siempre en el mismo puerto (Libre escribe su dirección en la llegada)
  const server = http.createServer((req, res) => {
    let p = new URL(req.url, "http://x").pathname.slice(1);
    if (p.endsWith("/")) p += "index.html";
    const cuerpo = sirve(p);
    if (!cuerpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" }).end(cuerpo);
  });
  await new Promise((ok, mal) => server.once("error", mal).listen(0, ok));   // el puerto que esté libre, y el de Chrome igual
  const puerto = server.address().port;

  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "navegador-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run",
    // Sin internet: las páginas solo llegan a localhost, y con un perfil nuevo Chrome se baja sus componentes cada vez.
    "--disable-background-networking", "--disable-component-update", "--disable-sync", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });

  let ws, n = 0;
  const pend = new Map();
  function send(method, params = {}, sessionId) {
    const id = ++n;
    return new Promise((ok, mal) => {
      const t = setTimeout(() => { pend.delete(id); mal(new Error(`${method}: sin respuesta en ${limite / 1000} s`)); }, limite);
      pend.set(id, m => { clearTimeout(t); m.error ? mal(new Error(`${method}: ${m.error.message}`)) : ok(m.result); });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  async function cerrar() {
    // Que Chrome se cierre él: matarlo deja procesos suyos un rato con el perfil abierto, y no se puede borrar.
    const cerrado = new Promise(r => chrome.once("exit", r));
    if (ws?.readyState === 1) send("Browser.close").catch(() => {}); else chrome.kill();
    await Promise.race([cerrado, espera(5000)]);
    chrome.kill(); ws?.close(); server.close(); server.closeAllConnections();
    try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); }
    catch (e) { console.log(`Queda por borrar ${perfil} (${e.code})`); }
  }

  // Recorre un estado en un contexto limpio. Devuelve { fotos, fallo?, cobertura? }.
  async function recorrer(e) {
    const { browserContextId } = await send("Target.createBrowserContext");
    let s;
    const ev = async expression => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split("\n")[0]);
      return r.result.value;
    };
    const r = { fotos: [] };
    try {
      const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, width: 390, height: 800 });
      s = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
      await send("Page.enable", {}, s);
      const { ancho = 390, alto = 800, tactil = true } = e.pantalla ?? {};
      await send("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: 1, mobile: tactil }, s);
      if (e.pantalla) await send("Emulation.setTouchEmulationEnabled", { enabled: tactil }, s);
      await send("Emulation.setTimezoneOverride", { timezoneId: "Europe/Madrid" }, s);
      await send("Emulation.setLocaleOverride", { locale: "es-ES" }, s);
      await send("Emulation.setUserAgentOverride", { userAgent: e.ua, platform: "Prueba" }, s);
      if (cobertura) {
        await send("Profiler.enable", {}, s);
        await send("Profiler.startPreciseCoverage", { callCount: true, detailed: true }, s);
      }
      const datos = { hoy, semilla: e.semilla, enLinea: e.enLinea, corto: e.corto, globales: e.globales, retener, sin: e.sin };
      await send("Page.addScriptToEvaluateOnNewDocument", { source: `(${preparar})(${JSON.stringify(datos)})` }, s);
      await send("Page.navigate", { url: `http://localhost:${puerto}${e.url}` }, s);
      const limiteAbrir = Date.now() + limite;
      for (let i = 0; !await ev("document.readyState === 'complete' && !!document.querySelector('#app, #ed')?.innerHTML").catch(() => false); i++) {
        if (i > 100 || Date.now() > limiteAbrir) throw new Error(`la página no pinta nada: ${await ev("__p.errores.join(' | ')").catch(x => x.message)}`);
        await espera(50);
      }
      await ev("document.fonts.ready.then(() => __p.quieta())");
      r.fotos.push(await ev("__p.foto()"));
      for (const [i, paso] of e.pasos.entries()) {
        try { await ev(`(${hacer})(${JSON.stringify(paso)}, ${propios})`); }
        catch (x) { throw new Error(`paso ${i + 1} (${JSON.stringify(paso).slice(0, 80)}): ${x.message}`); }
        r.fotos.push(await ev("__p.foto()"));
      }
      if (e.sale && !JSON.stringify(r.fotos).includes(e.sale)) throw new Error(`no sale «${e.sale}»`);
      if (r.fotos.at(-1).errores) throw new Error(r.fotos.at(-1).errores);
      if (cobertura) r.cobertura = (await send("Profiler.takePreciseCoverage", {}, s)).result;
    } catch (x) { r.fallo = x.message; }
    // Con la página colgada puede no contestar: que no tumbe el resto del recorrido.
    await send("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
    return r;
  }

  // Recorre la lista con los archivos que da `deDonde` (deCarpeta o parecida). Devuelve Map de nombre → resultado.
  async function recorrerTodos(lista, deDonde) {
    sirve = deDonde;
    const res = new Map(), cola = [...lista];
    await Promise.all(Array.from({ length: contextos }, async () => {
      for (let e; (e = cola.shift());) res.set(e.nombre, await recorrer(e));
    }));
    return res;
  }

  try {
    // Chrome apunta en su perfil el puerto que le ha tocado y la ruta: dos líneas.
    let dir;
    for (let i = 0; i < 50 && !dir; i++) {
      await espera(200);
      try { const [suyo, ruta] = fs.readFileSync(path.join(perfil, "DevToolsActivePort"), "utf8").split("\n"); if (ruta) dir = `ws://127.0.0.1:${suyo}${ruta}`; } catch { /* aún no */ }
    }
    if (!dir) throw new Error("Chrome no responde");
    ws = new WebSocket(dir);
    await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = () => mal(new Error("Chrome no acepta la conexión")); });
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  } catch (e) { await cerrar(); throw e; }
  return { recorrerTodos, cerrar };
}
