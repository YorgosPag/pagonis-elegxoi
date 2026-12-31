// ΘΕΜ-ΕΠΙΛ-01: «+ Νέο θέμα» δίπλα στην επιλογή, «Νέο θέμα» στο δεξί κλικ, πλήκτρο N — στο 3D της Κάτοψης μελέτης.
// Μικρό ψεύτικο DOM (χωρίς jsdom): ακροατές, ορθογώνια, εστίαση, contains / closest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grigoroThemaV3, THESI_PANEL_PX, KEIMENA } from '../../public/v3/themata_meleti.js';
import { einaiPliktroNeouThematos, PLIKTRO_NEOU_THEMATOS } from '../../public/v3/grigoro_thema.js';
import { energeiaPliktrou } from '../../public/v3/pliktra.js';
import { DEXIA_STYL_PX } from '../../public/v3/meleti3d_selida.js';
import { enosi } from '../../public/v3/koutia_modelou.js';

function stoixeio(doc, tag) {
  const L = {};
  const e = {
    tagName: tag.toUpperCase(), style: {}, dataset: {}, children: [], parentNode: null, hidden: false, attrs: {}, textContent: '',
    rect: null, onclick: null,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    append(...c) { for (const x of c) { x.parentNode = this; this.children.push(x); } },
    replaceChildren(...c) { this.children = []; this.append(...c); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); this.parentNode = null; },
    contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; },
    closest(sel) { for (let n = this; n; n = n.parentNode) if (sel.split(',').some(s => s.trim().toUpperCase() === n.tagName)) return n; return null; },
    getBoundingClientRect() { return this.rect || (this.hidden ? { left: 0, top: 0, width: 0, height: 0 } : { left: 0, top: 0, width: 90, height: 24 }); },
    focus() { doc.activeElement = this; },
    addEventListener(t, f) { (L[t] ||= []).push(f); }, removeEventListener(t, f) { L[t] = (L[t] || []).filter(x => x !== f); },
    fire(t, ev = {}) { const e2 = { type: t, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...ev }; for (const f of L[t] || []) f(e2); return e2; },
    plithos: t => (L[t] || []).length,
    click() { this.onclick?.({ stopPropagation() {} }); },
  };
  return e;
}

function stise({ epilegmena = [], stoSimeio = null } = {}) {
  const L = {};
  const doc = {
    activeElement: null,
    defaultView: { setTimeout: f => { f(); return 1; }, clearTimeout() {}, addEventListener() {}, removeEventListener() {} },
    createElement: t => stoixeio(doc, t),
    addEventListener(t, f) { (L[t] ||= []).push(f); }, removeEventListener(t, f) { L[t] = (L[t] || []).filter(x => x !== f); },
    fire(t, ev = {}) { const e = { type: t, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...ev }; for (const f of L[t] || []) f(e); return e; },
    plithos: t => (L[t] || []).length,
  };
  const goneas = stoixeio(doc, 'div'); goneas.rect = { left: 0, top: 0, width: 800, height: 600 };
  const cv = stoixeio(doc, 'canvas'); cv.rect = { left: 0, top: 0, width: 800, height: 600 };
  goneas.append(cv);
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const G = {}, kliseis = [];
  let sel = epilegmena;
  const v3 = {
    on(t, f) { (G[t] ||= []).push(f); return () => { G[t] = G[t].filter(x => x !== f); }; },
    emit(t, ...a) { for (const f of G[t] || []) f(...a); },
    plithos: t => (G[t] || []).length,
    stoixeia: () => ({ 7: { bb: [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1] }, 8: { bb: [0.2, 0.2, 0, 0.3, 0.3, 0.1] } }),
    epilogi: {
      epilegmena: () => sel,
      stoSimeio: () => stoSimeio,
      stoixeio: async (orofos, id) => { kliseis.push(['stoixeio', orofos, id]); sel = [{ orofos, id }]; },
      estiasi: () => { kliseis.push(['estiasi-epilogis']); return true; },
      kouti: () => sel.map(x => v3.stoixeia(x.orofos)[x.id]?.bb || null).reduce(enosi, null),
    },
    kamera: { estiasi: () => kliseis.push(['estiasi-olon']) },
    eswteriko: { renderer: { domElement: cv }, camera: { matrixWorldInverse: { elements: I }, projectionMatrix: { elements: I }, updateMatrixWorld() {} } },
    orise(s) { sel = s; },
  };
  let anoixtike = 0, energo = true;
  const g = grigoroThemaV3(doc, { goneas, v3, anoixe: () => { anoixtike++; }, energo: () => energo, kathysterisi: 0 });
  const koumpi = goneas.children.find(x => x.className === 'meleti-v3-grigoro');
  const menou = goneas.children.find(x => x.className?.includes('meleti-v3-menou'));
  return { doc, goneas, cv, v3, g, koumpi, menou, kliseis, anoixtike: () => anoixtike, orisEnergo: x => { energo = x; } };
}

test('το πλωτό «+ Νέο θέμα» φαίνεται μόνο όταν υπάρχει επιλογή, δίπλα της, και ανοίγει τη φόρμα', () => {
  const S = stise();
  assert.ok(S.koumpi, 'υπάρχει πλωτό κουμπί');
  assert.equal(S.koumpi.textContent, KEIMENA.grigoro);
  assert.equal(S.koumpi.getAttribute('aria-keyshortcuts'), 'N');
  assert.equal(S.koumpi.hidden, true, 'χωρίς επιλογή: κρυφό');
  S.v3.orise([{ orofos: 'Ισόγειο', id: 7 }]);
  S.v3.emit('epilogi');
  assert.equal(S.koumpi.hidden, false, 'με επιλογή: φαίνεται');
  // κουτί επιλογής στην οθόνη: 360…440 × 270…330 → πάνω δεξιά του
  assert.equal(S.koumpi.style.left, '446px');   // 440 + KENO 6
  assert.equal(S.koumpi.style.top, `${270 - 24 - 6}px`);
  S.koumpi.click();
  assert.equal(S.anoixtike(), 1);
  assert.equal(S.koumpi.hidden, true, 'μετά το κλικ φεύγει');
});

test('το κουμπί κρύβεται όσο κινείται η κάμερα και όσο η φόρμα είναι ανοιχτή', () => {
  const S = stise({ epilegmena: [{ orofos: 'Ισόγειο', id: 7 }] });
  S.v3.emit('epilogi');
  assert.equal(S.koumpi.hidden, false);
  S.v3.emit('kinisi', true);
  assert.equal(S.koumpi.hidden, true);
  S.v3.emit('kinisi', false);
  assert.equal(S.koumpi.hidden, false);
  S.cv.fire('pointerdown', { button: 0 });
  assert.equal(S.koumpi.hidden, true);
  S.cv.fire('pointerup', { button: 0 });
  assert.equal(S.koumpi.hidden, false);
  S.orisEnergo(false);
  S.v3.emit('kamera');
  assert.equal(S.koumpi.hidden, true, 'φόρμα ανοιχτή: όχι κουμπί');
  S.v3.orise([]); S.orisEnergo(true); S.v3.emit('epilogi');
  assert.equal(S.koumpi.hidden, true, 'καμία επιλογή: όχι κουμπί');
});

test('δεξί κλικ σε μη επιλεγμένο στοιχείο: πρώτα επιλογή, μετά μενού με «Νέο θέμα»', async () => {
  const S = stise({ stoSimeio: { orofos: 'Ισόγειο', id: 8 } });
  S.cv.fire('pointerdown', { button: 2, clientX: 100, clientY: 100 });
  const ev = S.cv.fire('contextmenu', { clientX: 101, clientY: 100 });
  assert.equal(ev.defaultPrevented, true, 'όχι το μενού του φυλλομετρητή πάνω στον καμβά');
  await new Promise(r => setImmediate(r));
  assert.deepEqual(S.kliseis[0], ['stoixeio', 'Ισόγειο', 8]);
  assert.equal(S.menou.hidden, false);
  assert.equal(S.menou.getAttribute('role'), 'menu');
  const neo = S.menou.children.find(b => b.dataset.id === 'neo-thema');
  assert.ok(neo && neo.getAttribute('role') === 'menuitem' && neo.getAttribute('aria-disabled') === null);
  assert.equal(S.doc.activeElement, neo, 'η εστίαση μπαίνει στο πρώτο ενεργό');
  neo.click();
  assert.equal(S.anoixtike(), 1);
  assert.equal(S.menou.hidden, true);
});

test('δεξί κλικ στο κενό: «Νέο θέμα» ανενεργό, «Εστίαση σε όλα» και Esc κλείνει', async () => {
  const S = stise();
  S.cv.fire('contextmenu', { clientX: 10, clientY: 10 });
  await new Promise(r => setImmediate(r));
  const neo = S.menou.children.find(b => b.dataset.id === 'neo-thema');
  assert.equal(neo.getAttribute('aria-disabled'), 'true');
  neo.click();
  assert.equal(S.anoixtike(), 0);
  S.g.menou(10, 10, false);
  S.menou.fire('keydown', { key: 'Enter' });   // η εστίαση είναι στο «Εστίαση σε όλα»
  assert.deepEqual(S.kliseis.at(-1), ['estiasi-epilogis']);
  S.g.menou(10, 10, false);
  S.menou.fire('keydown', { key: 'Escape' });
  assert.equal(S.menou.hidden, true);
  assert.equal(S.doc.activeElement, S.cv, 'Esc: η εστίαση γυρίζει στο 3D');
});

test('δεξί σύρσιμο (μετακίνηση) δεν ανοίγει μενού', async () => {
  const S = stise({ stoSimeio: { orofos: 'Ισόγειο', id: 7 } });
  S.cv.fire('pointerdown', { button: 2, clientX: 100, clientY: 100 });
  S.cv.fire('contextmenu', { clientX: 160, clientY: 140 });
  await new Promise(r => setImmediate(r));
  assert.equal(S.menou.hidden, true);
  assert.equal(S.kliseis.length, 0);
});

test('πλήκτρο N: ανοίγει τη φόρμα μόνο με την εστίαση στο 3D, όχι σε πεδίο κειμένου, όχι με Ctrl', () => {
  const S = stise({ epilegmena: [{ orofos: 'Ισόγειο', id: 7 }] });
  S.doc.fire('keydown', { key: 'n', code: 'KeyN' });
  assert.equal(S.anoixtike(), 0, 'εστίαση έξω από το 3D');
  S.cv.focus();
  S.doc.fire('keydown', { key: 'n', code: 'KeyN', ctrlKey: true });
  assert.equal(S.anoixtike(), 0, 'Ctrl+N = του φυλλομετρητή');
  const ev = S.doc.fire('keydown', { key: 'ν', code: 'KeyN' });
  assert.equal(S.anoixtike(), 1, 'ελληνικό πληκτρολόγιο');
  assert.equal(ev.defaultPrevented, true);
  const pedio = S.doc.createElement('input'); S.goneas.append(pedio); pedio.focus();
  S.doc.fire('keydown', { key: 'n', code: 'KeyN' });
  assert.equal(S.anoixtike(), 1, 'σε πεδίο κειμένου το N γράφεται');
});

test('katastrofi: φεύγουν κουμπί, μενού και όλοι οι ακροατές', () => {
  const S = stise();
  assert.ok(S.v3.plithos('epilogi') > 0 && S.doc.plithos('keydown') > 0 && S.cv.plithos('contextmenu') > 0);
  S.g.katastrofi();
  assert.equal(S.v3.plithos('epilogi'), 0);
  assert.equal(S.v3.plithos('kinisi'), 0);
  assert.equal(S.doc.plithos('keydown'), 0);
  assert.equal(S.cv.plithos('contextmenu'), 0);
  assert.ok(!S.goneas.children.includes(S.koumpi) && !S.goneas.children.includes(S.menou));
});

test('einaiPliktroNeouThematos: N / ν μόνο χωρίς τροποποιητές και χωρίς επανάληψη', () => {
  assert.equal(PLIKTRO_NEOU_THEMATOS.aria, 'N');
  assert.equal(einaiPliktroNeouThematos({ key: 'n', code: 'KeyN' }), true);
  assert.equal(einaiPliktroNeouThematos({ key: 'Ν' }), true);
  assert.equal(einaiPliktroNeouThematos({ key: 'n', code: 'KeyN', shiftKey: true }), false);
  assert.equal(einaiPliktroNeouThematos({ key: 'n', code: 'KeyN', metaKey: true }), false);
  assert.equal(einaiPliktroNeouThematos({ key: 'n', code: 'KeyN', repeat: true }), false);
  assert.equal(einaiPliktroNeouThematos({ key: 'm', code: 'KeyM' }), false);
  assert.equal(einaiPliktroNeouThematos(), false);
});

test('το N δεν συγκρούεται με τα πλήκτρα του 3D (pliktra.js)', () => {
  assert.equal(energeiaPliktrou({ key: 'n', code: 'KeyN' }), null);
  assert.equal(energeiaPliktrou({ key: 'ν', code: 'KeyN' }), null);
});

test('θέσεις: πάνελ κάτω από τον κύβο, ομάδα στυλ αριστερά του (όχι πάνω του)', () => {
  assert.ok(THESI_PANEL_PX >= 122, 'κύβος 112 + 10 px');
  assert.ok(DEXIA_STYL_PX >= 122);
  const pigi = readFileSync(new URL('../../public/v3/themata_meleti.js', import.meta.url), 'utf8');
  assert.match(pigi, /G = grigoroThemaV3\(doc, \{ goneas, v3, anoixe: anoixeForma/);
  assert.match(pigi, /G\.katastrofi\(\)/);
  assert.doesNotMatch(pigi, /position:absolute;right:12px;bottom:/, 'όχι κάτω δεξιά (το σκέπαζαν #tpanel / #tdockb)');
  const selida = readFileSync(new URL('../../public/v3/meleti3d_selida.js', import.meta.url), 'utf8');
  assert.doesNotMatch(selida, /koumpiGoneas: omadaStyl/, 'το «+ Νέο θέμα» όχι ανάμεσα στα κουμπιά στυλ');
  assert.match(selida, /c\.tabIndex = 0/);
});
