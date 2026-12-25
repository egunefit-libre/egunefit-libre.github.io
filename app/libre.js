// App de Libre: sin enlace corto (todo va en el enlace largo o en el .plan); su nombre, logo, contacto y texto de
// privacidad (ADR 0074). El prefijo de las claves lo pone index.html.
import { arrancar } from "./app.js?v=0.9.2";
import { sinUsar, vieneDelEditor, pideInstalar, seguirEnSafari, sigueEnSafari } from "../editor/entrenar.js?v=0.9.2";
import { html } from "../comun/html.js?v=0.9.2";

// Logo de las pantallas de llegada: el símbolo de Libre con su propio fondo, que no cambia con el tema
// (el --accent de .logo, sí).
const LOGO = html`<div class="logo" style="background:none" aria-hidden="true"><svg viewBox="0 0 100 100" style="width:58px;height:58px">
  <rect width="100" height="100" rx="22" fill="#0d6b5b"/>
  <path d="M38 26 H26 V74 H38 M62 26 H74 V74 H62" fill="none" stroke="#e8efe9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="50" cy="50" r="10" fill="#f2b705"/></svg></div>`;

const AVISO = "EguneFit Libre no sustituye a un profesional. Si tienes una lesión o dudas, consulta antes; entrenas bajo tu responsabilidad.";

const CLAVES = document.documentElement.dataset.claves;

// ---------- El editor de este móvil (ADR 0101) ----------
// La app lee sus datos (editor/almacen.js) pero no escribe en ellos, salvo para borrarlos. Los enlaces, normales y en la
// misma pestaña: así el «‹» del editor sabe que se vino de aquí.
const EDITOR = `${CLAVES}-editor`;
function datosEditor() {
  try { return JSON.parse(localStorage.getItem(EDITOR)) ?? {}; } catch { return {}; }
}
function aMedias(plan) {
  try { return sinUsar(datosEditor(), plan); } catch { return false; }   // datos dañados: el editor dirá
}
const LAPIZ = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.500 19z"/><path d="M14.500 6l3.500 3.500"/></svg>`;
const cabecera = plan => html`<a class="edp" href="../editor/#editar"${aMedias(plan)
  ? html` data-medias aria-label="Editar plan. Tienes cambios sin usar"` : ""}>${LAPIZ}Editar plan</a>`;
function finPlan(plan) {
  const medias = aMedias(plan);
  return html`<a class="mbtn alt" href="../editor/#editar">${medias ? "Seguir editando mi plan" : "Editar mi plan"}</a>${medias
    ? html`<p class="note c">Tienes cambios en el editor que aún no usas.</p>` : ""}`;
}
const crear = () => { const { borrador, enviado } = datosEditor();
  return html`<a class="mbtn" href="../editor/">${borrador || enviado ? "Seguir editando mi plan" : "Crear mi plan"}</a>
    <div class="o">o trae uno que ya tengas</div>`; };
const otros = {
  que: conPlan => { const { borrador, enviado, biblioteca } = datosEditor();
    return [(borrador || enviado) && (conPlan ? "el del editor" : "el plan del editor"), Object.keys(biblioteca ?? {}).length && "tus ejercicios"].filter(Boolean); },
  borrar: () => localStorage.removeItem(EDITOR),
};

arrancar({ nombre: "EguneFit Libre", sw: "../sw.js", logo: LOGO, delEditor: plan => vieneDelEditor(CLAVES, plan), versiones: true,
  cabecera, finPlan, crear, otros,
  enSafari: { pide: () => pideInstalar(CLAVES), seguir: () => seguirEnSafari(CLAVES), sigue: () => sigueEnSafari(CLAVES) },
  alCambiar: "Si has creado ejercicios, guarda también una copia desde el editor.",
  llegada: html`<p>Si lo hiciste en el ordenador, escanea su QR con la cámara o pega aquí el enlace.</p>`,
  reenviar: html`<div>Vuelve a escanear el QR o a copiar el enlace en el editor.</div>
      <div>O abre el archivo <code>.plan</code> que guardaste desde el editor.</div>`,
  aviso: html`<p class="note c">${AVISO}</p>`,
  contacto: html`
      <div class="note">Problemas con la app: escribe a <b class="sel">egunefit@gmail.com</b></div>`,
  privacidad: sec => html`
    ${sec("Entrenar por tu cuenta", html`<p>${AVISO}</p>`)}
    ${sec("Dónde están tus datos", html`<p>Tu plan y tu registro (pesos, series, tiempos, notas y cuándo paraste por dolor) se guardan solo en este móvil. No hay cuentas ni servidores: nadie más puede verlos, salvo que exportes una copia y la compartas.</p>`)}
    ${sec("Otros servicios", html`<p>La app se carga desde GitHub Pages (GitHub, EE. UU.), que recibe tu IP. Los vídeos se cargan desde YouTube (youtube-nocookie.com) solo al pulsar «Vídeo», y entonces Google recibe tu IP. No hay analítica, publicidad ni cookies de terceros.</p>`)}
    ${sec("Borrar tus datos", html`<p>Ajustes → «Borrar mis datos de este móvil», o borra los datos del navegador.</p>`)}` });
