// Arranque del editor de Libre (el script de index.html): un solo plan, guardado en el navegador (ADR 0009). Las
// pantallas están en biblioteca.js, plan.js, generar.js y, en pantalla estrecha, movil.js; aquí, el menú, el almacén (almacen.js, sobre
// localStorage con las claves de la rama: data-claves de index.html) y las acciones que define quien monta el editor
// (ADR 0019).
import { $, raiz, MOVIL, ponerPintor, pintar, aviso, abrirDialogo, cerrarDialogo, desapilar, A, descargar, hoy, fecha } from "./armazon.js?v=0.9.2";
import { ErrorPlan } from "../nucleo/formato.js?v=0.9.2";
import { deEnlace } from "../nucleo/enlace.js?v=0.9.2";
import { leerArchivo, leerPersonal, exportarPersonal } from "../nucleo/archivo.js?v=0.9.2";
import { historialDe, textoSesion } from "../nucleo/estado.js?v=0.9.2";
import { plural } from "../comun/texto.js?v=0.9.2";
import { html, pon } from "../comun/html.js?v=0.9.2";
import { v, ponerAlmacen, textos } from "./estado.js?v=0.9.2";
import { pantBiblioteca, filtrarLista } from "./biblioteca.js?v=0.9.2";
import { pantPlan, notaPlan } from "./plan.js?v=0.9.2";
import { pantGenerar } from "./generar.js?v=0.9.2";
import { pintarMovil, iniciarMovil, m, PADRE } from "./movil.js?v=0.9.2";
import { ponerMiPlan, sinPlan, actualizarPie, planApp, ios } from "./movil-libre.js?v=0.9.2";
import { alEditar } from "./entrenar.js?v=0.9.2";
import { datosLibre } from "./almacen.js?v=0.9.2";
import { qrDe } from "./qr.js?v=0.9.2";

const CLAVES = document.documentElement.dataset.claves, CLAVE = `${CLAVES}-editor`;   // la de la app y la del editor
const datos = datosLibre(localStorage, CLAVE,
  () => aviso("No se ha podido guardar en este navegador. Puede que esté lleno o en modo privado."));
v.cli = datos.id();

// ---------- Pintar ----------

const NAV = [["bib", "Biblioteca"], ["plan", "Mi plan"]];

// Símbolo de Libre, con su fondo: el mismo que los iconos de la app.
const SIMBOLO = html`<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#0d6b5b"/>
  <path d="M38 26 H26 V74 H38 M62 26 H74 V74 H62" fill="none" stroke="#e8efe9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="50" cy="50" r="10" fill="#f2b705"/></svg>`;

function pintarLibre() {
  raiz.className = MOVIL.matches ? "m" : "ed";
  if (MOVIL.matches) return pintarMovil(raiz);
  const pantallas = { bib: () => pantBiblioteca(), plan: pantPlan, gen: pantGenerar };
  const activa = v.pant === "gen" ? "plan" : v.pant;
  const scrollLista = $("items")?.scrollTop;   // la lista de la biblioteca no vuelve arriba al repintar
  const movil = datos.movil();
  pon(raiz, html`<nav class="side" aria-label="Editor">
      <div class="brand l-brand">${SIMBOLO}<span><b>EguneFit Libre</b><small>Tu plan de entreno</small></span></div>
      ${NAV.map(([p, t]) => html`<button class="nav" data-a="ir" data-p="${p}" ${p === activa ? html`aria-current="page"` : ""}>${t}</button>`)}
      <div class="grow"></div>
      ${movil ? html`<p class="note l-movil">Historial del móvil: copia del ${fecha(movil.fecha)}.
        <button class="lnk" data-a="quitarMovil">Quitar</button></p>` : ""}
      <button class="nav" data-a="abrir">Abrir…</button>
      <button class="nav" data-a="guardarCopia">Guardar copia</button>
    </nav>
    <main class="pane">${pantallas[v.pant]()}</main>`);
  if ($("items")) { filtrarLista(); if (scrollLista) $("items").scrollTop = scrollLista; }
}
ponerPintor(pintarLibre);

A.ir = b => {
  v.pant = b.dataset.p;
  v.fichaDia = false;
  pintar();
  scrollTo(0, 0);
};

// «Volver a editar», del plan generado: sin borrador guardado, borrador() ya es la revisión siguiente del plan generado.
A.volverEditar = () => {
  v.pant = "plan";
  pintar();
};

// «Descartar los cambios», del plan: vuelve al último plan generado.
A.descartar = () => abrirDialogo(html`<h3>¿Descartar los cambios?</h3>
    <p>Vuelves al último plan que generaste; se pierden los cambios hechos desde entonces.</p>
    <div class="btns"><button class="btn peligro" data-a="descartarSi">Descartar</button>
    <button class="btn alt" data-a="cerrar">Cancelar</button></div>`);
A.descartarSi = () => {
  datos.descartar();
  cerrarDialogo();
  pintar();
  aviso("Cambios descartados");
};

// ---------- Abrir un plan y copia del editor ----------

// Un diálogo para todo: el enlace pegado, el archivo .plan, la copia del editor o la del móvil (archivo.js).
A.abrir = () => {
  abrirDialogo(html`<h3>Abrir</h3><form id="l-form-abrir" novalidate>
      <label class="lbl" for="l-enlace">Enlace del plan</label>
      <input class="inp" id="l-enlace" autocomplete="off" spellcheck="false">
      <p class="note">O elige un archivo: el .plan que descargaste, una copia del editor o la copia del móvil (para ver
      tus últimas sesiones en el plan).</p>
      <div class="btns"><button class="btn">Abrir enlace</button>
      <button type="button" class="btn alt" data-a="elegirArchivo">Elegir archivo…</button>
      <button type="button" class="btn alt" data-a="cerrar">Cancelar</button></div></form>`);
  $("l-enlace").focus();
};
A.elegirArchivo = () => $("archivo").click();
const frase = m => (m.endsWith(".") ? m : m + ".");   // el mensaje de ErrorPlan, como frase

document.addEventListener("input", ev => { if (ev.target.id === "l-enlace") ev.target.setCustomValidity(""); });
document.addEventListener("submit", async ev => {
  if (ev.target.id !== "l-form-abrir") return;
  ev.preventDefault();
  const campo = $("l-enlace");
  try {
    abrir({ tipo: "plan", plan: await deEnlace(campo.value) });
  } catch (e) {
    if (!(e instanceof ErrorPlan)) throw e;
    campo.setCustomValidity(campo.value.trim() ? `${frase(e.message)} Cópialo entero y vuelve a pegarlo.` : "Pega el enlace del plan.");
    campo.reportValidity();
  }
});

$("archivo").onchange = async ev => {
  const f = ev.target.files[0];
  ev.target.value = "";
  if (!f) return;
  try {
    abrir(leerArchivo(await f.text(), ["plan", "personal", "copia"], { personal: leerPersonal }));
  } catch (e) {
    if (!(e instanceof ErrorPlan)) throw e;
    abrirDialogo(html`<h3>No se puede abrir</h3>
      <p>«${f.name}»: ${frase(e.message)} No se ha cambiado nada.</p>
      <p class="note">${MOVIL.matches ? "Sirven un archivo .plan y una copia del editor." : "Sirven el archivo .plan que descarga el editor, la copia del editor y la del móvil."}</p>
      <div class="btns"><button class="btn" data-a="cerrar">Entendido</button></div>`);
  }
};

// leido: { tipo: "plan", plan } o { tipo: "personal", datos, fecha }. Si hay algo que se perdería, pregunta antes.
// La copia del móvil ({ tipo: "copia", estado, fecha }) no sustituye nada: trae el historial (ADR 0071). En el editor
// del móvil no se importa: el historial ya está en la app.
let leido;
function abrir(l) {
  if (l.tipo === "copia" && MOVIL.matches) {
    return abrirDialogo(html`<h3>No se puede abrir aquí</h3>
      <p>Es la copia de la app, con tu historial. Se abre en la app: Ajustes → Importar copia.</p>
      <button class="btn" data-a="cerrar">Entendido</button>`);
  }
  if (l.tipo === "copia") {
    const n = datos.importarMovil(l.estado, l.fecha ?? hoy());
    cerrarDialogo();
    pintar();
    return aviso(n ? `Historial del móvil: ${plural(n, "sesión", "sesiones")}` : "La copia del móvil no tiene sesiones entrenadas");
  }
  leido = l;
  // Abrir un plan conserva la biblioteca: sin otro plan, no se pierde nada.
  if (datos.vacio() || l.tipo === "plan" && sinPlan()) return A.abrirSi();
  const que = l.tipo === "plan"
    ? html`el plan ${l.plan.rev}${l.plan.cli.trim() ? html` de «${l.plan.cli}»` : ""}`
    : html`la copia${l.fecha ? ` del ${fecha(l.fecha)}` : ""}`;
  abrirDialogo(html`<h3>¿Sustituir tu plan?</h3>
    <p>Se abre ${que} en lugar del que tienes ahora${l.tipo === "personal" ? ", con su biblioteca" : ""}.</p>
    <p class="note">${l.tipo === "plan" ? "Tus ejercicios propios se quedan. " : ""}Si quieres conservar lo de ahora, guarda antes una copia.</p>
    <div class="btns"><button class="btn peligro" data-a="abrirSi">Sustituir</button>
    <button class="btn alt" data-a="guardarCopia">Guardar copia</button>
    <button class="btn alt" data-a="cerrar">Cancelar</button></div>`);
}
A.abrirSi = () => {
  if (leido.tipo === "plan") datos.abrirPlan(leido.plan);
  else datos.abrirCopia(leido.datos);
  desdeElPlan();
  aviso(leido.tipo === "plan" ? `Plan ${leido.plan.rev} abierto: lo que cambies será el plan ${leido.plan.rev + 1}` : "Copia abierta");
};

// Con otro plan en el almacén, la vista empieza de nuevo: sin lo abierto en el anterior ni sus pasos en el historial.
async function desdeElPlan() {
  let pasos = 0;
  for (let p = m.p; PADRE[p]; p = PADRE[p]) pasos++;
  Object.assign(v, { cli: datos.id(), pant: "plan", dia: 0, fichaDia: false });
  Object.assign(m, { p: "dia", pautas: false, ej: null });
  m.especifica.clear();
  const cerrado = cerrarDialogo();
  pintar();
  await cerrado;
  while (pasos--) await desapilar();
}

// ---------- El plan de la app ----------

// «Editar mi plan», de la app: llega con #editar (ADR 0101).
function editarDeLaApp() {
  const app = planApp();
  if (!app) return;
  const que = alEditar(datos.copia(), app);
  if (que === "abre") return A.editarSi();
  v.pant = "plan";
  pintar();
  if (que === "sigue") return;
  const de = textos.titulo(app.cli.trim()), aqui = textos.titulo(datos.borrador().cli.trim()), mismo = app.id === datos.id();
  const hay = datos.descartable() ? "hay cambios sin usar" : mismo ? "tienes una que no has usado" : "tienes otro";
  abrirDialogo(html`<h3>¿Qué plan quieres editar?</h3>
    ${de === aqui ? html`<p>Entrenas con ${mismo ? "otra versión de este plan" : "otro plan"}, y en el editor ${hay}.</p>`
      : html`<p>Entrenas con «${de}», pero en el editor ${datos.descartable() ? html`${hay} de «${aqui}»` : html`tienes «${aqui}»`}.</p>`}
    <p class="note">Si editas ${de === aqui ? "el de la app" : html`«${de}»`}, sustituye al del editor. Para conservarlo, guarda antes una copia.</p>
    <div class="btns"><button class="btn" data-a="editarSi">Editar ${de === aqui ? "el de la app" : html`«${de}»`}</button>
    <button class="btn alt" data-a="cerrar">Seguir con ${de === aqui ? "el del editor" : html`«${aqui}»`}</button>
    <button class="btn alt" data-a="guardarCopia">Guardar copia</button></div>`);
}
A.editarSi = () => {
  const app = planApp();
  if (app) datos.abrirPlan(app, true);
  desdeElPlan();
};

// La pestaña y la app instalada comparten los datos, y cada ventana tiene los suyos en memoria: si otra ha guardado, se
// sigue desde lo suyo para no pisarlo.
function alCambiarFuera() {
  if (!datos.releer()) return actualizarPie();
  desdeElPlan();
  aviso(localStorage.getItem(CLAVE) === null ? "Has borrado los datos en otra ventana" : "Plan actualizado: lo has cambiado en otra ventana");
}

A.quitarMovil = () => {
  datos.quitarMovil();
  pintar();
  aviso("Historial del móvil quitado");
};

// Últimas sesiones de un ejercicio del plan en el historial del móvil (plan.js), con su fecha.
function historial(e) {
  const m = datos.movil();
  if (!m) return [];
  const nombre = id => m.nombres[id] ?? datos.fichas()[id]?.n ?? "otro ejercicio";
  return historialDe(m, e.id).map(r => `${fecha(r.fecha)}: ${textoSesion(r, e.series, nombre)}`);
}

// Desde el diálogo de sustituir, la copia se descarga sin cerrarlo.
A.guardarCopia = () => {
  descargar(`copia-editor-${hoy()}.json`, exportarPersonal(datos.copia(), hoy()));
  aviso(`Copia descargada. Guárdala en tu nube${MOVIL.matches ? "" : " o en un pendrive"}.`);
};

// ---------- Ejercicios propios ----------

// El id sale del nombre (ADR 0011, 0067): crear desde el plan trae el nombre; desde Biblioteca («Nuevo ejercicio»,
// sin nombre), se pide antes en un diálogo. Devuelve el id (el de uno que ya estaba si es el mismo nombre) o null.
function crearFicha(ficha, campo) {
  const r = datos.nuevaFicha(ficha);
  const error = r.vacio ? "Ponle un nombre con letras o números."
    : r.choque !== undefined ? `Choca con «${r.choque}», que se llamaba así al crearlo. Ponle otro nombre.` : "";
  if (error) {
    if (!campo) { aviso(error); return null; }
    campo.setCustomValidity(error);
    campo.reportValidity();
    return null;
  }
  if (r.ya) aviso(`«${ficha.n}» ya está en la biblioteca`);
  return r.id;
}

let pendiente;   // { ficha, listo }: la del diálogo abierto y cómo devolver su id a nuevaFicha
function pedirNombre(ficha) {
  abrirDialogo(html`<h3>Ejercicio nuevo</h3><form id="l-form-ficha" novalidate>
      <label class="lbl" for="l-fn">Nombre</label>
      <input class="inp" id="l-fn" autocomplete="off" autocapitalize="sentences">
      <p class="note">El mismo nombre es el mismo ejercicio: sigue su historial. El vídeo y las indicaciones, después en su ficha.</p>
      <div class="btns"><button class="btn">Crear</button><button type="button" class="btn alt" data-a="cerrar">Cancelar</button></div></form>`);
  $("l-fn").focus();
  return new Promise(listo => { pendiente = { ficha, listo }; });   // al cancelar no se resuelve: no hay nada que hacer
}
document.addEventListener("input", ev => { if (ev.target.id === "l-fn") ev.target.setCustomValidity(""); });
document.addEventListener("submit", ev => {
  if (ev.target.id !== "l-form-ficha") return;
  ev.preventDefault();
  const campo = $("l-fn"), id = crearFicha({ ...pendiente.ficha, n: campo.value.trim() }, campo);
  if (!id) return;
  cerrarDialogo();
  pendiente.listo(id);
});

// ---------- Almacén ----------

ponerAlmacen({
  fichas: datos.fichas,
  guardarFicha: datos.guardarFicha,
  nuevaFicha: async ficha => (ficha.n.trim() ? crearFicha(ficha) : pedirNombre(ficha)),
  borrador: datos.borrador,
  guardarBorrador: (b, repintar) => {
    const primero = !datos.descartable();
    datos.guardarBorrador(b);
    if (repintar) return pintar();
    if (primero && $("p-plan")) pon($("p-plan"), notaPlan(b));   // «Descartar los cambios», en su sitio
    actualizarPie();
  },
  enviado: datos.enviado,
  enApp: datos.enApp,
  compartido: datos.compartido,
  generado: datos.generado,
  qr: qrDe,
  historial,
  estadoGuardado: corto => (corto ? "" : "Guardado en este navegador"),   // en el móvil, solo si algo va mal
  descartable: datos.descartable,
});

// ---------- Inicio ----------

ponerMiPlan(SIMBOLO);
iniciarMovil();
MOVIL.addEventListener("change", () => { cerrarDialogo(); pintar(); });
addEventListener("storage", ev => { if (!ev.key || [CLAVES, CLAVE].includes(ev.key)) alCambiarFuera(); });
// Al volver, la app o la otra ventana pueden haber guardado con esta página parada, sin que le llegue su «storage».
addEventListener("pageshow", ev => { if (ev.persisted) alCambiarFuera(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) alCambiarFuera(); });
navigator.storage?.persist?.();   // que el navegador no borre el plan por falta de espacio
// La misma PWA que la app (mismo manifiesto y service worker): instalada desde aquí, el icono abre la app. En iOS, sin
// manifiesto, como la app (app.js).
if (!ios) pon(document.head, html`<link rel="manifest" href="../app/manifest.webmanifest">`, "beforeend");
navigator.serviceWorker?.register("../sw.js", { updateViaCache: "none" }).catch(() => {});
pintar();
if (location.hash === "#editar") {
  history.replaceState(null, "", location.pathname + location.search);   // una vez: recargar no vuelve a preguntar
  editarDeLaApp();
}
