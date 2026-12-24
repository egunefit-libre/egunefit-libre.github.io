import { test } from "node:test";
import assert from "node:assert/strict";
import { html, esc, pon } from "../comun/html.js";
import * as copia from "../comun/html.js?copia=2";

const IMG = "<img src=x onerror=alert(1)>";
const IMG_ESC = "&#60;img src=x onerror=alert(1)&#62;";

// Elemento mínimo: apunta lo que recibe.
function falso() {
  const e = {
    asignado: [],
    insertado: [],
    set innerHTML(v) { e.asignado.push(v); },
    insertAdjacentHTML(pos, v) { e.insertado.push([pos, v]); },
  };
  return e;
}

const esMarcado = x => {
  assert.equal(typeof x, "object");
  assert.doesNotThrow(() => pon(falso(), x));
};

test("esc: texto marcado con & < > \" ' escapados", () => {
  const r = esc(`&<>"'`);
  esMarcado(r);
  assert.equal(String(r), "&#38;&#60;&#62;&#34;&#39;");
});

test("esc: null y undefined → «»; números y booleanos, su texto", () => {
  assert.equal(String(esc(null)), "");
  assert.equal(String(esc(undefined)), "");
  assert.equal(String(esc(0)), "0");
  assert.equal(String(esc(5)), "5");
  assert.equal(String(esc(true)), "true");
  assert.equal(String(esc(false)), "false");
  esMarcado(esc(null));
});

test("esc: lo ya marcado se devuelve tal cual", () => {
  const h = html`<b>${"a&b"}</b>`;
  assert.equal(esc(h), h);
  assert.equal(String(esc(esc("<"))), "&#60;");
});

test("html: lo fijo va tal cual y lo interpolado se escapa", () => {
  const r = html`<p title="a&amp;b">${"<i>&</i>"}</p>`;
  esMarcado(r);
  assert.equal(String(r), '<p title="a&amp;b">&#60;i&#62;&#38;&#60;/i&#62;</p>');
});

test("html: una etiqueta maliciosa en texto queda inerte", () => {
  assert.equal(String(html`<p>${IMG}</p>`), `<p>${IMG_ESC}</p>`);
});

test("html: unas comillas maliciosas no salen del atributo", () => {
  const v = '" onmouseover="x';
  assert.equal(String(html`<input value="${v}">`), '<input value="&#34; onmouseover=&#34;x">');
  assert.equal(String(html`<input value='${"' autofocus='"}'>`), "<input value='&#39; autofocus=&#39;'>");
});

test("html: lo marcado no se escapa otra vez", () => {
  const dentro = html`<b>${"<"}</b>`;
  assert.equal(String(html`<p>${dentro}</p>`), "<p><b>&#60;</b></p>");
  assert.equal(String(html`<p>${esc("&")}</p>`), "<p>&#38;</p>");
});

test("html: null, undefined y «» → nada; true, false y 0 se escriben", () => {
  assert.equal(String(html`[${null}${undefined}${""}]`), "[]");
  assert.equal(String(html`${true} ${false} ${0}`), "true false 0");
});

test("html: las listas se unen sin comas, también anidadas, con la misma regla", () => {
  const lis = ["a", "<b>"].map(x => html`<li>${x}</li>`);
  assert.equal(String(html`<ul>${lis}</ul>`), "<ul><li>a</li><li>&#60;b&#62;</li></ul>");
  assert.equal(String(html`${[1, [2, [html`<hr>`, IMG]], []]}`), `12<hr>${IMG_ESC}`);
  assert.equal(String(html`[${[null, undefined, "", false, true, 0]}]`), "[falsetrue0]");
});

test("html: admite trozos sin cerrar", () => {
  const abre = html`<ol>`;
  const cierra = html`</ol>`;
  assert.equal(String(abre), "<ol>");
  assert.equal(String(cierra), "</ol>");
  assert.equal(String(html`${abre}<li>x</li>${cierra}`), "<ol><li>x</li></ol>");
});

test("html: las secuencias de escape de la plantilla se interpretan", () => {
  assert.equal(String(html`a\nb\t${"c"}\u00e9`), "a\nb\tcé");
});

test("marca: la de una segunda copia del módulo se reconoce", () => {
  assert.notEqual(copia.html, html);
  for (const ajeno of [copia.html`<b>x</b>`, copia.html`<b>${"x"}</b>`]) {
    assert.equal(String(html`<p>${ajeno}</p>`), "<p><b>x</b></p>");
    assert.equal(String(html`${[ajeno]}`), "<b>x</b>");
    assert.equal(esc(ajeno), ajeno);
    const e = falso();
    pon(e, ajeno);
    assert.deepEqual(e.asignado, ["<b>x</b>"]);
  }
  assert.equal(String(html`${copia.esc("<")}`), "&#60;");
});

test("marca: un objeto normal o venido de JSON no cuenta", () => {
  const objetos = [
    JSON.parse('{"html":"<b>"}'),
    JSON.parse('{"Symbol(html)":true,"html":"<b>"}'),
    { toString: () => "<b>" },
  ];
  for (const o of objetos) {
    const esperado = String(o).replace("<b>", "&#60;b&#62;");
    assert.equal(String(esc(o)), esperado);
    assert.equal(String(html`${o}`), esperado);
    assert.equal(String(html`${[o]}`), esperado);
    assert.throws(() => pon(falso(), o), TypeError);
  }
});

test("marca: un «toString» que viene de JSON nunca mete HTML", () => {
  // String() de este objeto lanza TypeError: vale lanzar o escapar, pero no colar el HTML.
  const o = JSON.parse('{"toString":"<b>","html":"<b>"}');
  for (const f of [() => esc(o), () => html`${o}`]) {
    let r;
    try { r = String(f()); } catch (err) { assert.ok(err instanceof TypeError); continue; }
    assert.doesNotMatch(r, /<b>/);
  }
  assert.throws(() => pon(falso(), o), TypeError);
});

test("unir lo marcado con +, plantilla normal o join() pierde la marca", () => {
  const b = html`<b>`;
  for (const s of [b + "", b + b, `${b}`, [b, b].join("")]) {
    assert.equal(typeof s, "string");
    assert.match(String(html`${s}`), /^(&#60;b&#62;)+$/);
    assert.throws(() => pon(falso(), s), TypeError);
  }
});

test("pon: sin posición escribe innerHTML con un string", () => {
  const e = falso();
  pon(e, html`<p>${"<"}</p>`);
  assert.equal(typeof e.asignado[0], "string");
  assert.deepEqual(e.asignado, ["<p>&#60;</p>"]);
  assert.deepEqual(e.insertado, []);
});

test("pon: con posición inserta sin tocar innerHTML", () => {
  for (const pos of ["beforebegin", "afterbegin", "beforeend", "afterend"]) {
    const e = falso();
    pon(e, html`<li></li>`, pos);
    assert.equal(typeof e.insertado[0][1], "string");
    assert.deepEqual(e.insertado, [[pos, "<li></li>"]]);
    assert.deepEqual(e.asignado, []);
  }
});

test("pon: la cadena vacía vale para vaciar", () => {
  const e = falso();
  pon(e, "");
  assert.deepEqual(e.asignado, [""]);
});

test("pon: sin marca lanza TypeError y no toca el elemento", () => {
  for (const h of ["<b>", IMG, " ", 0, 5, null, undefined, false, true, [], [html`<b>`], {}]) {
    for (const pos of [undefined, "beforeend"]) {
      const e = falso();
      assert.throws(() => pon(e, h, pos), TypeError);
      assert.deepEqual(e.asignado, []);
      assert.deepEqual(e.insertado, []);
    }
  }
});
