// ΘΕΜ-ΦΟΡΜΑ-01 (#535): ΜΙΑ φόρμα «Νέο θέμα» (public/v3/forma_thematos.js) για τη σελίδα ελέγχων και τη σελίδα μελέτης.
// Μικρό ψεύτικο DOM (χωρίς jsdom): στοιχεία, select με value, form.reset, ακροατές.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  formaThematos, idsFormas, epilogesYpefthynou, thesiFormas, SEIRA_FORMAS, KEIMENA_FORMAS, SOVAROTITA_PROEPILOGI,
} from '../../public/v3/forma_thematos.js';
import { EIDIKOTITES, SOVAROTITES, TYPOI_XEIROKINITON, onomaEidikotitas } from '../../public/v3/themata.js';
import { protinomenosTitlos } from '../../public/v3/plaisio_thematos.js';
import { prosthetaPediaMeletis, ONOMATA_STYL } from '../../public/v3/themata_meleti.js';

const riza = new URL('../../', import.meta.url);
const diavase = p => readFileSync(new URL(p, riza), 'utf8');

function stoixeio(doc, tag) {
  const L = {};
  const e = {
    tagName: tag.toUpperCase(), attrs: {}, dataset: {}, style: {}, children: [], parentNode: null, hidden: false, textContent: '',
    id: '', className: '', placeholder: '', maxLength: -1, selectionStart: 0, selectionEnd: 0, onclick: null, onchange: null, onsubmit: null,
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'maxlength') this.maxLength = Number(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    removeAttribute(k) { delete this.attrs[k]; },
    contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; },
    append(...c) { for (const x of c) { x.parentNode = this; this.children.push(x); } },
    replaceChildren(...c) { for (const x of this.children) x.parentNode = null; this.children = []; this.append(...c); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); this.parentNode = null; },
    focus() { doc.activeElement = this; }, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
    addEventListener(t, f) { (L[t] ||= []).push(f); }, removeEventListener(t, f) { L[t] = (L[t] || []).filter(x => x !== f); },
    fire(t, ev = {}) { const e2 = { type: t, target: this, defaultPrevented: false, propagation: true, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.propagation = false; }, ...ev }; for (const f of L[t] || []) f(e2); return e2; },
  };
  if (tag === 'select') {
    let v = null;
    Object.defineProperty(e, 'value', {
      get() { const o = this.children; return v ?? (o.find(x => x.selected) || o[0])?.value ?? ''; },
      set(x) { v = null; for (const o of this.children) o.selected = o.value === x; },
    });
  } else if (tag === 'input' || tag === 'textarea') e.value = '';
  else if (tag === 'option') { e.value = ''; e.selected = false; e.defaultSelected = false; }
  if (tag === 'form') {
    e.reset = function () {
      const pane = n => { for (const c of n.children) {
        if (c.tagName === 'INPUT' || c.tagName === 'TEXTAREA') c.value = '';
        if (c.tagName === 'SELECT') for (const o of c.children) o.selected = o.defaultSelected;
        pane(c);
      } };
      pane(this);
    };
  }
  return e;
}

function stiseDoc() {
  const doc = { activeElement: null, defaultView: null, createElement: t => stoixeio(doc, t) };
  doc.head = stoixeio(doc, 'head');
  doc.getElementById = id => doc.head.children.find(x => x.id === id) || null;
  return doc;
}
const ola = n => n.children.flatMap(c => [c, ...ola(c)]);
const meId = (fo, id) => ola(fo).find(x => x.id === id);
const epiloges = s => s.children.map(o => [o.value, o.textContent]);

test('ίδια φόρμα παντού: σειρά, ετικέτες, κουμπιά, ίδια λίστα «Υπεύθυνος» (onomaEidikotitas)', () => {
  const doc = stiseDoc();
  const F = formaThematos(doc, {});
  const P = F.pedia;
  // σειρά των μερών στο <form> (prostheta: κενό div όταν η σελίδα δεν δίνει)
  const thesi = k => ola(F.forma).indexOf(P[k]);
  const seira = SEIRA_FORMAS.map(thesi);
  assert.ok(seira.every(i => i >= 0), 'όλα τα μέρη υπάρχουν');
  assert.deepEqual([...seira].sort((a, b) => a - b), seira, 'η σειρά είναι η SEIRA_FORMAS');
  assert.deepEqual(epiloges(P.typos), TYPOI_XEIROKINITON.map(t => [t, t]));
  assert.deepEqual(epiloges(P.sovarotita), SOVAROTITES.map(t => [t, t]));
  assert.equal(P.sovarotita.value, SOVAROTITA_PROEPILOGI);
  assert.deepEqual(epiloges(P.ypefthynos), EIDIKOTITES.map(k => [k, onomaEidikotitas(k)]));
  assert.deepEqual(epilogesYpefthynou().map(x => x.onoma), ['Αρχιτεκτονικό', 'Στατικό', 'Η/Μ']);
  assert.equal(P.apothikefsi.textContent, KEIMENA_FORMAS.apothikefsi);
  assert.equal(P.apothikefsi.attrs.type, 'submit');
  assert.equal(P.akyro.textContent, KEIMENA_FORMAS.akyro);
  assert.equal(F.forma.hidden, true, 'ξεκινά κλειστή');
  assert.equal(P.foni.hidden, true, 'χωρίς υποστήριξη φωνής: κρυφό κουμπί');
  assert.equal(doc.head.children.filter(x => x.id === 'forma-thematos-styl').length, 1);
  formaThematos(doc, {});
  assert.equal(doc.head.children.filter(x => x.id === 'forma-thematos-styl').length, 1, 'το στυλ μπαίνει μία φορά');
});

test('πρόθεμα «v3th» = ακριβώς τα id της στατικής φόρμας της σελίδας ελέγχων (σύνδεση 1:1)', () => {
  const html = diavase('public/index.html');
  const I = idsFormas('v3th');
  for (const id of Object.values(I)) assert.match(html, new RegExp(`id="${id}"`), `υπάρχει #${id} στη σελίδα ελέγχων`);
  const F = formaThematos(stiseDoc(), { prothema: 'v3th' });
  assert.equal(F.forma.id, 'v3thf');
  for (const k of ['perilipsi', 'titlos', 'entoli', 'proigoumeno', 'foni', 'typos', 'sovarotita', 'ypefthynos', 'akyro'])
    assert.ok(meId(F.forma, I[k]), `πεδίο #${I[k]}`);
  // γεμίζει υπάρχον κενό <form id="v3thf">
  const doc = stiseDoc(), fo = doc.createElement('form'); fo.className = 'v3th-forma';
  const G = formaThematos(doc, { forma: fo });
  assert.equal(G.forma, fo);
  assert.match(fo.className, /\bv3th-forma\b/); assert.match(fo.className, /\bforma-thematos\b/);
});

test('πλαίσιο + πρόταση τίτλου (Tab), «Από προηγούμενο», αποθήκευση, Esc', async () => {
  const doc = stiseDoc(), apoth = [], minimata = [];
  let akyra = 0;
  const F = formaThematos(doc, { pes: m => minimata.push(m), apothikefsi: async t => { apoth.push(t); return true; }, akyro: () => akyra++ });
  const plaisio = { apo: '3d', orofos: 'Ισόγειο', xoros: 'Κουζίνα', stoixeia: [{ guid: '0aBcDeFgHiJkLmNoPqRsTu', klasi: 'IfcWall', onoma: 'Τοίχος' }] };
  const pt = protinomenosTitlos(plaisio);
  F.anoixe({ perilipsi: '1 στοιχείο', plaisio, prosfata: ['Να μετακινηθεί', 'Να ελεγχθεί'] });
  const P = F.pedia;
  assert.equal(F.anoixti(), true);
  assert.equal(P.perilipsi.textContent, '1 στοιχείο');
  assert.equal(P.proigoumeno.parentNode.hidden, false, '«Από προηγούμενο» φαίνεται με πρόσφατα');
  assert.equal(P.proigoumeno.children.length, 3);
  assert.equal(doc.activeElement, P.titlos, 'εστίαση στον τίτλο');
  if (pt) {
    assert.ok(P.plaisio.children.length, 'φαίνεται το πλαίσιο');
    assert.equal(P.titlos.placeholder, KEIMENA_FORMAS.protasi(pt));
    const ev = P.titlos.fire('keydown', { key: 'Tab' });
    assert.equal(ev.defaultPrevented, true);
    assert.equal(P.titlos.value, pt.slice(0, 200));
  } else P.titlos.value = 'Τίτλος';
  P.proigoumeno.value = 'Να ελεγχθεί'; P.proigoumeno.onchange();
  assert.equal(P.entoli.value, 'Να ελεγχθεί');
  assert.equal(P.proigoumeno.value, '');
  P.ypefthynos.value = 'S';
  await F.forma.onsubmit({ preventDefault() {} });
  assert.equal(apoth.length, 1);
  assert.deepEqual({ ...apoth[0], plaisio: !!apoth[0].plaisio }, {
    titlos: pt ? pt.slice(0, 200) : 'Τίτλος', entoli: 'Να ελεγχθεί', typos: TYPOI_XEIROKINITON[0], sovarotita: SOVAROTITA_PROEPILOGI,
    ypefthynos: 'S', plaisio: true });
  assert.equal(F.anoixti(), false, 'κλείνει μετά την αποθήκευση');
  assert.equal(P.ypefthynos.value, EIDIKOTITES[0], 'reset');
  // κενός τίτλος χωρίς πρόταση → μήνυμα, καμία αποθήκευση
  F.anoixe({});
  await F.forma.onsubmit({ preventDefault() {} });
  assert.deepEqual(minimata, [KEIMENA_FORMAS.xorisTitlo]);
  assert.equal(apoth.length, 1);
  // πλήκτρα μέσα στη φόρμα δεν φτάνουν στη σελίδα· Esc κλείνει + akyro
  const k = F.forma.fire('keydown', { key: 'n' });
  assert.equal(k.propagation, false);
  F.forma.fire('keydown', { key: 'Escape' });
  assert.equal(F.anoixti(), false); assert.equal(akyra, 1);
});

test('η φόρμα δεν σκεπάζει ποτέ τη γραμμή εργαλείων (thesiFormas)', () => {
  const vp = { vw: 1200, vh: 800 }, mg = { w: 340, h: 420 };
  for (const [x, y] of [[10, 0], [600, 20], [1190, 5], [100, 790], [600, 400]]) {
    const t = thesiFormas({ x, y }, mg, vp, { pano: 56 });
    assert.ok(t.top >= 60, `top ${t.top} κάτω από τη γραμμή εργαλείων (${x},${y})`);
    assert.ok(t.left >= 4 && t.left + mg.w <= vp.vw - 4, 'μέσα στο πλάτος');
    assert.ok(t.top + Math.min(mg.h, t.maxHeight) <= vp.vh - 4, 'μέσα στο ύψος');
  }
  const mikro = thesiFormas({ x: 0, y: 0 }, { w: 300, h: 2000 }, { vw: 800, vh: 500 }, { pano: 100 });
  assert.equal(mikro.top, 104); assert.equal(mikro.maxHeight, 392, 'δεν χωρά: κυλά μέσα της');
});

test('η σελίδα μελέτης χτίζει τα ίδια πεδία από το ίδιο module· προσθέτει μόνο ακίνητο και όψη', () => {
  const src = diavase('public/v3/themata_meleti.js');
  assert.match(src, /import \{ formaThematos \} from '\.\/forma_thematos\.js';/);
  assert.match(src, /formaThematos\(doc, \{ prothema: 'meleti-th', prostheta: prosthetaPediaMeletis\(/);
  assert.doesNotMatch(src, /createElement\('(select|textarea)'\)|el\('(select|textarea)'/, 'κανένα δικό της πεδίο φόρμας');
  assert.doesNotMatch(src, /onomaEidikotitas|TYPOI_XEIROKINITON|SOVAROTITES/, 'καμία δική της λίστα επιλογών');
  // ίδια πεδία με τη σελίδα ελέγχων: ίδιο module, άλλο πρόθεμα, ίδιες επιλογές
  const K = formaThematos(stiseDoc(), { prothema: 'v3th' }), M = formaThematos(stiseDoc(), {
    prothema: 'meleti-th', prostheta: prosthetaPediaMeletis({ kwd: 'A-DI-1.01', styl: () => 'realistiko' }) });
  assert.deepEqual(Object.keys(M.pedia), Object.keys(K.pedia));
  for (const k of ['typos', 'sovarotita', 'ypefthynos', 'proigoumeno']) assert.deepEqual(epiloges(M.pedia[k]), epiloges(K.pedia[k]), k);
  for (const k of ['titlos', 'entoli', 'apothikefsi', 'akyro']) assert.equal(M.pedia[k].parentNode?.textContent ?? '', K.pedia[k].parentNode?.textContent ?? '', k);
  M.anoixe({});
  const dd = ola(M.pedia.prostheta).filter(x => x.tagName === 'DD');
  assert.deepEqual(dd.map(x => [x.dataset.pedio, x.textContent]), [['akinito', 'A-DI-1.01'], ['styl', ONOMATA_STYL.realistiko]]);
  K.anoixe({});
  assert.equal(K.pedia.prostheta.children.length, 0, 'η σελίδα ελέγχων δεν έχει πρόσθετα');
});

test('κρυφά πεδία κρύβονται, προσβασιμότητα, επιστροφή εστίασης, φύλαξη από διπλή υποβολή', async () => {
  const doc = stiseDoc();
  let telos, kliseis = 0;
  const F = formaThematos(doc, { apothikefsi: () => { kliseis++; return new Promise(r => { telos = r; }); } });
  const P = F.pedia;
  // το [hidden] νικά το «label{display:grid}» (η σελίδα ελέγχων δεν έχει γενικό [hidden])
  const styl = doc.head.children.find(x => x.id === 'forma-thematos-styl').textContent;
  assert.match(styl, /\.forma-thematos \[hidden\][^{]*\{display:none!important\}/);
  assert.equal(F.forma.attrs['aria-label'], KEIMENA_FORMAS.forma);
  // εστίαση: επιστρέφει εκεί που ήταν μετά από Άκυρο / Esc
  const koumpi = doc.createElement('button'); koumpi.focus();
  F.anoixe({}); assert.equal(doc.activeElement, P.titlos);
  P.akyro.onclick(); assert.equal(doc.activeElement, koumpi, 'Άκυρο: εστίαση πίσω');
  koumpi.focus(); F.anoixe({});
  F.forma.fire('keydown', { key: 'Escape' }); assert.equal(doc.activeElement, koumpi, 'Esc: εστίαση πίσω');
  // κενός τίτλος ⇒ aria-invalid· φεύγει με την πληκτρολόγηση
  F.anoixe({});
  await F.forma.onsubmit({ preventDefault() {} });
  assert.equal(P.titlos.attrs['aria-invalid'], 'true');
  P.titlos.value = 'Α'; P.titlos.fire('input');
  assert.equal(P.titlos.attrs['aria-invalid'], undefined);
  // διπλή υποβολή όσο περιμένει η αποθήκευση ⇒ μία κλήση
  const a = F.forma.onsubmit({ preventDefault() {} });
  const b = F.forma.onsubmit({ preventDefault() {} });
  assert.equal(kliseis, 1); assert.equal(P.apothikefsi.disabled, true);
  telos(true); await a; await b;
  assert.equal(P.apothikefsi.disabled, false); assert.equal(F.anoixti(), false);
});
