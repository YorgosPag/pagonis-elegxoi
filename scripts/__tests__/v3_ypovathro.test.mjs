// 3D-ΟΡΟΦ-04 (#344): υπόβαθρο κάτοψης 2D, όπως το «Underlay» του Revit (ypovathro.js) — γειτονικός όροφος, SVG αχνό και
// χωρίς κλικ, προεπιλογή «Κανένα», αποθήκευση. Ψεύτικο DOM (EventTarget της node), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EPILOGES_YPOVATHROU, CSS_YPOVATHROU, KLEIDI_YPOVATHROU, diavaseYpovathro, orofosYpovathrou, diathesimaYpovathrou, diadromi,
  svgYpovathrou, ypovathroKatopsis, htmlYpovathrou, ypovathroUI,
} from '../../public/v3/ypovathro.js';

const OROFOI = [2, -1, 0, 1, 'R'];   // σε τυχαία σειρά, με έναν μη αριθμητικό

test('diavaseYpovathro: προεπιλογή «Κανένα»', () => {
  assert.deepEqual([...EPILOGES_YPOVATHROU], ['kanena', 'kato', 'panw']);
  assert.equal(diavaseYpovathro(null), 'kanena');
  assert.equal(diavaseYpovathro('xyz'), 'kanena');
  assert.equal(diavaseYpovathro('kato'), 'kato');
  assert.equal(diavaseYpovathro('panw'), 'panw');
});

test('orofosYpovathrou: ο αμέσως από κάτω / από πάνω, αριθμητικά· null στα άκρα, για «Κανένα» ή άγνωστο όροφο', () => {
  const ar = [2, -1, 0, 1, 10];
  assert.equal(orofosYpovathrou(ar, 1, 'kato'), '0');
  assert.equal(orofosYpovathrou(ar, 1, 'panw'), '2');
  assert.equal(orofosYpovathrou(ar, 2, 'panw'), '10', 'αριθμητική σειρά, όχι αλφαβητική');
  assert.equal(orofosYpovathrou(ar, '0', 'kato'), '-1', 'κείμενο ή αριθμός, το ίδιο');
  assert.equal(orofosYpovathrou(ar, -1, 'kato'), null);
  assert.equal(orofosYpovathrou(ar, 10, 'panw'), null);
  assert.equal(orofosYpovathrou(ar, 1, 'kanena'), null);
  assert.equal(orofosYpovathrou(ar, 7, 'kato'), null);
  assert.equal(orofosYpovathrou(null, 1, 'kato'), null);
  assert.equal(orofosYpovathrou([1, 1, 2], 2, 'kato'), '1', 'διπλότυπα αγνοούνται');
  assert.doesNotThrow(() => orofosYpovathrou(OROFOI, 'R', 'kato'));
});

test('diathesimaYpovathrou: ποιες επιλογές έχουν γείτονα', () => {
  assert.deepEqual(diathesimaYpovathrou([0, 1, 2], 0), { kanena: true, kato: false, panw: true });
  assert.deepEqual(diathesimaYpovathrou([0, 1, 2], 1), { kanena: true, kato: true, panw: true });
  assert.deepEqual(diathesimaYpovathrou([0], 0), { kanena: true, kato: false, panw: false });
});

test('diadromi: ίδιος τύπος με το fl της σελίδας (y αντεστραμμένο)· < 2 σημεία → κενό', () => {
  assert.equal(diadromi([0, 0, 3, 4, 5, -1]), 'M0 0L3 -4L5 1');
  assert.equal(diadromi([1, 2]), '');
  assert.equal(diadromi([]), '');
  assert.equal(diadromi(null), '');
  assert.equal(diadromi([0, 0, 1, 1, 9]), 'M0 0L1 -1', 'μονό στοιχείο στο τέλος αγνοείται');
});

const KF = {
  base: [{ k: 'toixos', s: [[0, 0, 10, 0], [10, 0, 10, 5]] }, { k: 'x', s: [[1, 1]] }],
  model: [{ c: 3, rgb: '#f00', id: 'a', s: [[0, 5, 10, 5], [7, 7]] }],
  texts: [{ t: 'ΣΑΛΟΝΙ', x: 1, y: 1 }],
};

test('svgYpovathrou: μία ομάδα, ένα path ανά πηγή, χωρίς κλάσεις επιλογής, χωρίς κείμενα, aria-hidden', () => {
  const s = svgYpovathrou(KF, { orofos: '1' });
  assert.match(s, /^<g class="ypovathro" data-ypovathro="1" aria-hidden="true">/);
  assert.equal((s.match(/<path /g) || []).length, 2);
  assert.match(s, /<path data-yp="base" d="M0 0L10 0M10 0L10 -5"\/>/);
  assert.match(s, /<path data-yp="model" d="M0 -5L10 -5"\/>/);
  assert.doesNotMatch(s, /class="(b|m)\b|data-l=|data-id=|ΣΑΛΟΝΙ|stroke="#f00"/, 'τίποτα από την κανονική κάτοψη');
  assert.equal((svgYpovathrou(KF, { pigi: 'base' }).match(/<path /g) || []).length, 1);
  assert.match(svgYpovathrou(KF, { pigi: 'model' }), /data-yp="model"/);
  assert.equal(svgYpovathrou(null), '');
  assert.equal(svgYpovathrou({ base: [], texts: [], model: [] }), '');
  assert.equal(svgYpovathrou({ base: [{ s: [[1, 1]] }] }), '', 'χωρίς σχεδιάσιμη γεωμετρία → τίποτα');
  assert.match(svgYpovathrou(KF, { orofos: '1"><script>' }), /data-ypovathro="1script"/, 'ο όροφος καθαρίζεται');
});

test('ypovathroKatopsis: «Κανένα» → κενό· «Από κάτω» → ο γειτονικός όροφος· χωρίς δεδομένα → κενό', () => {
  const floors = { 0: KF, 1: { base: [], model: [] } };
  assert.equal(ypovathroKatopsis({ orofoi: [0, 1], f: 1, epilogi: 'kanena', floors }), '');
  assert.match(ypovathroKatopsis({ orofoi: [0, 1], f: 1, epilogi: 'kato', floors }), /data-ypovathro="0"/);
  assert.equal(ypovathroKatopsis({ orofoi: [0, 1], f: 0, epilogi: 'panw', floors }), '');
  assert.equal(ypovathroKatopsis({ orofoi: [0, 1, 2], f: 1, epilogi: 'panw', floors }), '', 'ο 2 δεν έχει δεδομένα');
  assert.equal(ypovathroKatopsis(), '');
});

test('CSS_YPOVATHROU: αχνό 25%, λεπτό, χωρίς γέμισμα, χωρίς κλικ, σταθερό πάχος', () => {
  for (const x of ['fill:none', 'stroke-opacity:.25', 'pointer-events:none', 'vector-effect:non-scaling-stroke', 'stroke-width:.8']) {
    assert.ok(CSS_YPOVATHROU.includes(x), x);
  }
});

test('htmlYpovathrou: ετικέτα + τρία κουμπιά, πατημένο το επιλεγμένο, ανενεργά όσα δεν έχουν γείτονα', () => {
  const h = htmlYpovathrou('kato', { kanena: true, kato: true, panw: false });
  assert.match(h, /^<span>Υπόβαθρο<\/span>/);
  assert.match(h, /data-yp="kanena" aria-pressed="false" title=[^>]*>Κανένα</);
  assert.match(h, /data-yp="kato" aria-pressed="true" title=[^>]*>Από κάτω</);
  assert.match(h, /data-yp="panw" aria-pressed="false" disabled title="Δεν υπάρχει όροφος από πάνω">Από πάνω</);
});

// --- ψεύτικο DOM ---
class Gonios extends EventTarget {
  #html = ''; koumpia = [];
  set innerHTML(h) {
    this.#html = h;
    this.koumpia = [...h.matchAll(/<button ([^>]*)>/g)].map(m => {
      const yp = /data-yp="(\w+)"/.exec(m[1])[1];
      return { dataset: { yp }, disabled: / disabled/.test(m[1]), pressed: /aria-pressed="true"/.test(m[1]), closest() { return this; }, focus() {} };
    });
  }
  get innerHTML() { return this.#html; }
  querySelector(sel) { const yp = /data-yp="(\w+)"/.exec(sel)?.[1]; return this.koumpia.find(k => k.dataset.yp === yp) || null; }
  klik(yp) { const b = this.koumpia.find(k => k.dataset.yp === yp); const e = new Event('click'); Object.defineProperty(e, 'target', { value: b }); this.dispatchEvent(e); }
}
const neaApothiki = (arxiki = {}) => {
  const m = new Map(Object.entries(arxiki));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('ypovathroUI: προεπιλογή «Κανένα»· κλικ → αποθήκευση + otanAllaxei· ίδιο ή ανενεργό κουμπί → τίποτα', () => {
  const g = new Gonios(), ap = neaApothiki(), allages = [];
  const ui = ypovathroUI(g, { apothiki: ap, otanAllaxei: e => allages.push(e) });
  assert.equal(ui.epilogi(), 'kanena');
  assert.equal(g.koumpia.find(k => k.pressed).dataset.yp, 'kanena');
  g.klik('kanena');
  assert.deepEqual(allages, []);
  g.klik('kato');
  assert.deepEqual(allages, ['kato']);
  assert.equal(ap.m.get(KLEIDI_YPOVATHROU), 'kato');
  assert.equal(g.koumpia.find(k => k.pressed).dataset.yp, 'kato');
  ui.diathesima({ kato: true, panw: false });
  g.klik('panw');
  assert.deepEqual(allages, ['kato'], 'ανενεργό');
  assert.equal(ui.epilogi(), 'kato');
  ui.katastrofi();
  g.klik('kanena');
  assert.deepEqual(allages, ['kato']);
  assert.equal(g.innerHTML, '');
});

test('ypovathroUI: θυμάται την επιλογή· αποθήκη με σφάλμα δεν σπάει τίποτα', () => {
  const g = new Gonios();
  assert.equal(ypovathroUI(g, { apothiki: neaApothiki({ x: 'panw' }), kleidi: 'x' }).epilogi(), 'panw');
  const g2 = new Gonios(), allages = [];
  const ap = { getItem() { throw new Error('όχι'); }, setItem() { throw new Error('όχι'); } };
  const ui = ypovathroUI(g2, { apothiki: ap, otanAllaxei: e => allages.push(e) });
  g2.klik('panw');
  assert.deepEqual(allages, ['panw']);
  assert.equal(ui.epilogi(), 'panw');
});
