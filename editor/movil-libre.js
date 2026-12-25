// Lo propio de Libre en el editor del móvil: la barra con «Mi plan», la vuelta a la app, pasarle el plan, la pantalla sin
// plan y el ⋯ del plan. Se suma a movil.js; lo carga libre.js, que pone aquí abrirSi, editarSi, descartarSi, guardarCopia
// y elegirArchivo y atiende el formulario de abrir (#l-form-abrir).
import { TOPES, ErrorPlan } from "../nucleo/formato.js?v=0.9.2";
import { cambiarNombre, generarPlan, nombreDe } from "../nucleo/edicion.js?v=0.9.2";
import { mismoPlan } from "../nucleo/enlace.js?v=0.9.2";
import { plural } from "../comun/texto.js?v=0.9.2";
import { html } from "../comun/html.js?v=0.9.2";
import { $, hoy, fecha, pintar, abrirDialogo, cerrarDialogo, A } from "./armazon.js?v=0.9.2";
import { almacen, bib, borrador, textos } from "./estado.js?v=0.9.2";
import { planParaGenerar, urlDe } from "./generar.js?v=0.9.2";
import { planDeLaApp, planAPasar, marcarDelEditor, pideInstalar, seguirEnSafari } from "./entrenar.js?v=0.9.2";
import { PANT, PADRE, SECCIONES, acc, extra, m, barra, cabecera, hojaEnlace, sinDobleToque } from "./movil.js?v=0.9.2";

export const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

// Ni plan generado ni borrador guardado; una biblioteca con cambios no cuenta como plan.
export const sinPlan = () => !almacen.enviado() && !almacen.descartable();

// ---------- Navegación ----------

SECCIONES.unshift(["dia", "Mi plan",
  html`<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6"/></svg>`]);
PADRE.bib = "dia";   // el «atrás» del sistema va de Biblioteca a Mi plan

// De Biblioteca a Mi plan por la barra es volver: quita su paso del historial.
const irSeccion = acc.mIr, atras = acc.mAtras;
acc.mIr = b => (PADRE[m.p] === b.dataset.p ? atras() : irSeccion(b));
acc.mAtras = () => (m.p === "dia" ? aLaApp() : atras());

// Si se vino de la app, atrás; si no (o si se ha recargado, que puede dejar pasos de más), la app sustituye al editor.
// Así el «atrás» del sistema no va y viene entre los dos.
function aLaApp() {
  const app = new URL("../app/", location.href).href;
  const directo = performance.getEntriesByType("navigation")[0]?.type === "navigate";
  if (!directo || !document.referrer.startsWith(app)) return location.replace(app);
  // Abierto desde la app en otra pestaña no hay atrás: si no se ha salido, se sustituye.
  const t = setTimeout(() => location.replace(app), 500);
  addEventListener("pagehide", () => clearTimeout(t), { once: true });
  history.back();
}

// ---------- Pasar el plan ----------
// A la app de este móvil, por su enlace, sin escribir en sus datos (ADR 0098), o a otro dispositivo.

const claves = () => document.documentElement.dataset.claves;   // el prefijo de la app y del editor (index.html)
let leido = {};   // lo último que se leyó de la app: el botón se recalcula con cada tecla y sus datos llevan el historial
export function planApp() {
  const texto = localStorage.getItem(claves());
  if (texto !== leido.texto) leido = { texto, plan: planDeLaApp(texto) };
  return leido.plan;
}

// ¿Entrena ya la app con lo que hay en el editor? Si al plan le falta algo, no.
function alDia() {
  const app = planApp();
  try { return !!app && mismoPlan(generarPlan(borrador(), bib(), hoy()), app); }
  catch (e) { if (e instanceof ErrorPlan) return false; throw e; }
}
const textoPie = igual => (igual ? "Volver a entrenar" : "Entrenar con este plan");
extra.pie = () => { const igual = alDia();
  return html`<button class="btn ${igual ? "alt" : ""}" id="l-entrenar" data-a="mEntrenar">${textoPie(igual)}</button>`; };
// Tras un cambio que no repinta (al escribir), al volver a esta página o si cambia el plan de la app.
export function actualizarPie() {
  const b = $("l-entrenar");
  if (!b) return document.querySelector(".l-ini") && pintar();   // sin plan: ofrece el de la app
  const igual = alDia();
  b.classList.toggle("alt", igual);
  b.textContent = textoPie(igual);
}

let seguir;   // lo que hace el botón de seguir de la hoja de preparar
acc.mSeguirSi = () => seguir();
// Prepara el plan y, si es una revisión nueva, la guarda; pasar(plan) lo manda. Pregunta antes de sustituir una versión
// de la app que el editor no conoce.
async function preparar(b, aLaApp, pasar) {
  b.disabled = true;
  sinDobleToque();
  try {
    const listo = await planParaGenerar("Al plan le falta algo");
    if (!listo) return;
    const app = planApp(), { plan, nuevo, pregunta } = planAPasar(listo, almacen.enviado(), app, aLaApp, almacen.enApp());
    seguir = () => {
      if (app && !pregunta) almacen.compartido(app);   // el que se genera ahora puede no llegar a ella
      if (nuevo) almacen.generado(plan);
      return pasar(plan);
    };
    if (!pregunta) return await seguir();
    abrirDialogo(html`<h3>Entrenas con otra versión de este plan</h3>
      <p>${aLaApp ? "No está en el editor. Si sigues, la cambias por la que tienes aquí. Tu historial se conserva."
        : "No está en el editor, así que se pasará la que tienes aquí. En este móvil sigues entrenando con la otra."}</p>
      <button class="btn" data-a="mSeguirSi">${aLaApp ? "Entrenar con la del editor" : "Pasar la del editor"}</button><button class="btn alt" data-a="cerrar">Cancelar</button>`);
  } finally { b.disabled = false; }
}

// La app sustituye al editor en el historial, como en aLaApp.
acc.mEntrenar = b => (alDia() ? aLaApp() : preparar(b, true, async plan => {
  const url = await urlDe(plan);
  almacen.compartido(plan);
  try { marcarDelEditor(claves(), plan); } catch { /* la app preguntará */ }
  await cerrarDialogo();
  location.replace(url);
}));

acc.mPasar = b => preparar(b, false, plan => {
  pintar();
  abrirDialogo(html`<h3>Plan ${plan.rev}</h3><p class="note" id="m-espera">Creando el enlace…</p>`);
  return hojaEnlace(plan, `Plan ${plan.rev} listo`, $("m-espera"));
});

// ---------- Mi plan ----------

// simbolo: el de Libre (libre.js).
export function ponerMiPlan(simbolo) {
  const dia = PANT.dia;
  PANT.dia = () => (ios && !navigator.standalone && pideInstalar(claves()) ? pantInstalar(simbolo)
    : html`${sinPlan() ? pantSinPlan(simbolo) : dia()}${barra()}`);
}
// Se instala desde la app y sin nada en el #: el icono abre la dirección con la que se instaló.
const pantInstalar = simbolo => html`<main class="m-sc l-ini" id="m-sc">${simbolo}<h2>Antes de empezar, instálala</h2>
    <p>En iPhone, Safari puede borrar tu plan tras unos días sin abrirlo. En la app instalada no pasa.</p>
    <a class="btn" href="../app/">Ver cómo se instala</a>
    <button class="btn alt" data-a="mEnSafari">Seguir en Safari</button>
    <p class="note l-c">¿Ya la tienes? Ábrela desde su icono: lo que hagas en Safari no aparece en ella.</p></main>`;
acc.mEnSafari = () => { seguirEnSafari(claves()); pintar(); };
const pantSinPlan = simbolo => { const app = planApp();
  return html`${cabecera(textos.sinNombre, textos.volverDePlan)}
  <main class="m-sc l-ini" id="m-sc">${app ? html`<h2>Ya tienes un plan</h2><p>Es con el que entrenas en la app.</p>
    <div class="m-card"><p class="m-exn">${textos.titulo(app.cli.trim())}</p><p class="m-rx">Plan ${app.rev} · ${fecha(app.fecha)} · ${plural(app.dias.length, "día", "días")}</p></div>
    <button class="btn" data-a="editarSi">Editar este plan</button>
    <button class="btn alt" data-a="mDiaNuevo">Empezar otro</button>
    <p class="note l-c">Si empiezas otro, sigues entrenando con este hasta que lo cambies.</p>` : html`${simbolo}<h2>Crea tu plan</h2>
    <p>Añade días y ponles ejercicios. Se guarda solo, en este móvil.</p>
    <button class="btn" data-a="mDiaNuevo">Empezar un plan</button>
    <button class="btn alt" data-a="mAbrir">Abrir un plan que ya tengo</button>`}</main>`; };

// ---------- ⋯ del plan ----------

const opcion = (accion, texto, detalle) => html`<button class="m-op" data-a="${accion}"><span class="g">${texto}<small>${detalle}</small></span><span class="ch">›</span></button>`;
// Con el plan de la app cambiado aquí: el número que tendrá al usarlo. Si al plan le falta algo, sin número.
function sinUsar(b) {
  const app = planApp();
  if (app?.id !== b.id || alDia()) return "";
  let rev;
  try { rev = planAPasar(generarPlan(b, bib(), hoy()), almacen.enviado(), app, true, almacen.enApp()).plan.rev; }
  catch (e) { if (!(e instanceof ErrorPlan)) throw e; }
  return html`<p class="note">${rev ? `Plan ${rev}, con` : "Con"} cambios que aún no usas</p>`;
}
extra.opcionesPlan = b => html`${sinUsar(b)}${opcion("mNombrePlan", "Nombre del plan", nombreDe(b))}`;
// Descartar vuelve al último plan generado: sin ninguno, borraría el plan entero.
extra.opcionesDespues = () => html`${opcion("mPasar", "Pasar a otro dispositivo", "Con un enlace")}
  ${opcion("mAbrir", "Abrir otro plan", "Con un enlace o un archivo")}
  ${opcion("mGuardarCopia", "Guardar copia", "El plan y tus ejercicios, en un archivo")}
  ${almacen.enviado() && almacen.descartable() ? html`<button class="m-op peligro" data-a="mDescartar">Descartar cambios</button>` : ""}`;

acc.mNombrePlan = () => abrirDialogo(html`<h3>Nombre del plan</h3><form class="m-form" id="l-form-nombre" novalidate>
    <div class="m-f"><label class="lbl" for="l-nom">Nombre (opcional)</label>
      <input class="inp" id="l-nom" maxlength="${TOPES.nombre}" value="${borrador().cli}" placeholder="Mi plan" autocomplete="off"></div>
    <button class="btn">Guardar</button><button type="button" class="btn alt" data-a="cerrar">Cancelar</button></form>`);
document.addEventListener("submit", ev => {
  if (ev.target.id !== "l-form-nombre") return;
  ev.preventDefault();
  const b = borrador(), nombre = $("l-nom").value.trim();
  if (nombre !== b.cli) almacen.guardarBorrador(cambiarNombre(b, nombre, ""));
  pintar();
  cerrarDialogo();
});

acc.mAbrir = () => abrirDialogo(html`<h3>${sinPlan() ? "Abrir un plan" : "Abrir otro plan"}</h3><form class="m-form" id="l-form-abrir" novalidate>
    <div class="m-f"><label class="lbl" for="l-enlace">Enlace del plan</label>
      <input class="inp" id="l-enlace" autocomplete="off" spellcheck="false"></div>
    <button class="btn">Abrir enlace</button><button type="button" class="btn alt" data-a="elegirArchivo">Elegir archivo…</button>
    <button type="button" class="btn alt" data-a="cerrar">Cancelar</button>
    <p class="note">Sirven un archivo .plan y una copia del editor.</p></form>`);

acc.mGuardarCopia = () => { A.guardarCopia(); cerrarDialogo(); };

acc.mDescartar = () => abrirDialogo(html`<h3>¿Descartar los cambios?</h3>
    <p>Vuelves al último plan que usaste o enviaste. Lo que has cambiado desde entonces se pierde.</p>
    <button class="btn peligro" data-a="descartarSi">Descartar</button><button class="btn alt" data-a="cerrar">Cancelar</button>`);
