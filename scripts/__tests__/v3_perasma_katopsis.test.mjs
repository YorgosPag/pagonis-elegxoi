// ΚΑΤ-HOVER-01 (#263): φωτισμός στο πέρασμα στην κάτοψη, όπως στο 3D και στο Revit. Καθαρή λογική + ελεγκτής με ψεύτικο
// DOM και ψεύτικο χρόνο, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  XROMA_PERASMATOS_KATOPSIS, INFO_MS, ORIO_MNIMIS, CSS_PERASMATOS, valeStylPerasmatos, kleidiPerasmatos,
  apotypomaPerasmatos, svgPerasmatos, perasmaKatopsis,
} from '../../public/v3/perasma_katopsis.js';
import { keimenoPerasmatos, PERASMA_MS } from '../../public/v3/logiki.js';

const pigi = f => readFileSync(new URL(`../../public/v3/${f}`, import.meta.url), 'utf8');

// --- ψεύτικο DOM: μόνο ό,τι χρειάζεται ο ελεγκτής και η ypodeixi.js
function stoixeio(tag) {
  const e = {
    tagName: tag, children: [], attrs: {}, style: {}, hidden: false, innerHTML: '', textContent: '', parentNode: null, akroates: {},
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    append(...x) { for (const c of x) { c.parentNode = this; this.children.push(c); } },
    insertBefore(c, ref) { c.parentNode = this; const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, c); },
    remove() { if (this.parentNode) { this.parentNode.children = this.parentNode.children.filter(c => c !== this); this.parentNode = null; } },
    addEventListener(t, f) { (this.akroates[t] ||= []).push(f); },
    removeEventListener(t, f) { this.akroates[t] = (this.akroates[t] || []).filter(g => g !== f); },
    fire(t, ev = {}) { for (const f of [...(this.akroates[t] || [])]) f(ev); },
    getBoundingClientRect() { return { width: 100, height: this.ypsos || 20 }; },
    closest() { return null; },
    get className() { return this.attrs.class || ''; }, set className(v) { this.attrs.class = v; },
  };
  return e;
}
function egrafo() {
  const doc = stoixeio('#document');
  doc.head = stoixeio('head'); doc.body = stoixeio('body'); doc.documentElement = { clientWidth: 1200, clientHeight: 800 };
  doc.createElement = t => { const e = stoixeio(t); e.ownerDocument = doc; return e; };
  doc.createElementNS = (_, t) => doc.createElement(t);
  doc.head.querySelector = sel => doc.head.children.find(c => `style#${c.id}` === sel) || null;
  doc.querySelector = sel => doc.body.children.find(c => !c.hidden && c.className.split(' ').includes(sel.replace(/^\./, ''))) || null;
  return doc;
}
function roloi() {
  let tora = 1000, n = 0; const ouro = new Map();
  return {
    setTimeout: (f, ms) => { const id = ++n; ouro.set(id, { f, t: tora + ms }); return id; },
    clearTimeout: id => ouro.delete(id),
    tora: () => tora,
    proxora(ms) {
      const telos = tora + ms;
      for (;;) {
        const epom = [...ouro.entries()].filter(([, x]) => x.t <= telos).sort((a, b) => a[1].t - b[1].t)[0];
        if (!epom) break;
        ouro.delete(epom[0]); tora = epom[1].t; epom[1].f();
      }
      tora = telos;
    },
  };
}

// τετράγωνο 1×1 μ. (x 0..1, κάτοψη y 0..1) ως πλέγμα: 2 τρίγωνα πάνω όψης, 3D x = x, z = −y
const attr = (arr, size) => ({ count: arr.length / size, getX: i => arr[i * size], getY: i => arr[i * size + 1], getZ: i => arr[i * size + 2] });
const PLEGMA = {
  position: attr([0, 3, 0, 1, 3, -1, 0, 3, -1, 0, 3, 0, 1, 3, 0, 1, 3, -1], 3),
  fid: attr([7, 7, 7, 7, 7, 7], 1), index: null, matrix: null,
};
const FEATS = { 7: { kod: 'Κ1', n: 'ΚΟΛΩΝΑ', ly: 'ΦΕΡΩΝ', bb: [0, 0, -1, 1, 3, 0] }, 9: { n: 'ΤΟΙΧΟΣ', bb: [2, 0, -1, 3, 3, 0] } };

function stisimo(epiloges = {}) {
  const doc = egrafo(), svg = doc.createElement('svg'), gE = doc.createElement('g');
  svg.ownerDocument = doc; svg.append(gE); doc.body.append(svg);
  const xr = roloi(), klisis = [], fota = [];
  let energo = true;
  const pk = perasmaKatopsis({
    svg, prin: gE, xronos: xr,
    simeio: (x, y) => [x / 100, y / 100],
    orofos: () => '5',
    energo: () => energo,
    vres: (x, y, f) => { klisis.push([x, y, f]); return x < 1 ? { orofos: f, id: 7, simeio: {} } : x < 2 ? null : { orofos: f, id: 9 }; },
    stoixeia: () => FEATS,
    plegmata: () => [PLEGMA],
    onomaOrofou: () => '5ος',
    fotise3d: k => fota.push(k),
    kato: '.ypodeixi-katopsis',
    ...epiloges,
  });
  return { doc, svg, gE, xr, klisis, fota, pk, setEnergo: v => { energo = v; }, omada: () => svg.children[0] };
}
const kinise = (s, x, y, extra = {}) => s.svg.fire('pointermove', { clientX: x, clientY: y, buttons: 0, pointerType: 'mouse', target: null, ...extra });

test('χρώμα και χρόνος ετικέτας ΙΔΙΑ με το 3D (ylika.js / perasma.js)', () => {
  assert.match(pigi('ylika.js'), new RegExp(`XROMA_PERASMATOS = \\{ value: new THREE\\.Color\\('${XROMA_PERASMATOS_KATOPSIS}'\\)`));
  assert.match(pigi('perasma.js'), new RegExp(`export const INFO_MS = ${INFO_MS};`));
  assert.ok(CSS_PERASMATOS.includes(XROMA_PERASMATOS_KATOPSIS) && CSS_PERASMATOS.includes('pointer-events:none'));
  assert.ok(CSS_PERASMATOS.includes('vector-effect:non-scaling-stroke'), 'σταθερό πάχος σε κάθε ζουμ');
});

test('keimenoPerasmatos: ίδιο κείμενο από logiki.js και perasma.js', async () => {
  const { keimenoPerasmatos: apo3d } = await import('../../public/v3/perasma.js').catch(() => ({}));
  if (apo3d) assert.equal(apo3d, keimenoPerasmatos);
  assert.equal(keimenoPerasmatos(FEATS[7], '5ος'), 'Κ1 · ΦΕΡΩΝ · 5ος');
  assert.equal(keimenoPerasmatos(FEATS[9], ''), 'ΤΟΙΧΟΣ');
  assert.equal(keimenoPerasmatos(null, '5ος'), '');
});

test('kleidiPerasmatos / svgPerasmatos / apotypomaPerasmatos', () => {
  assert.equal(kleidiPerasmatos({ orofos: '5', id: 7 }), '5#7');
  assert.equal(kleidiPerasmatos({ orofos: '5', id: 0 }), '5#0');
  assert.equal(kleidiPerasmatos(null), '');
  assert.equal(svgPerasmatos(null), '');
  const ap = apotypomaPerasmatos([PLEGMA], FEATS, 7);
  assert.equal(ap.pigi, 'geometria');
  const s = svgPerasmatos(ap);
  assert.match(s, /^<path class="k2-perasma-g" d="M[^"]+Z"\/><path class="k2-perasma-a" d="M[^"]+"\/>$/);
  const kouti = apotypomaPerasmatos([PLEGMA], FEATS, 9);
  assert.equal(kouti.pigi, 'kouti', 'χωρίς γεωμετρία: το κουτί του στοιχείου');
  assert.equal(apotypomaPerasmatos([PLEGMA], {}, 99), null);
  assert.equal(apotypomaPerasmatos([PLEGMA], FEATS, null), null);
});

test('valeStylPerasmatos: μία φορά ανά έγγραφο', () => {
  const doc = egrafo();
  valeStylPerasmatos(doc); valeStylPerasmatos(doc);
  assert.equal(doc.head.children.filter(c => c.id === 'v3-perasma-katopsis-styl').length, 1);
});

test('η ομάδα μπαίνει ΠΡΙΝ από την επιλογή (η επιλογή ζωγραφίζεται από πάνω) και δεν πιάνει τον δείκτη', () => {
  const s = stisimo();
  assert.equal(s.svg.children[0].attrs.class, 'k2-perasma');
  assert.equal(s.svg.children[1], s.gE);
  assert.equal(s.omada().attrs['aria-hidden'], 'true');
});

test('πέρασμα: φωτίζει στοιχείο στην κάτοψη και στο 3D, αλλάζει DOM μόνο όταν αλλάζει στοιχείο', () => {
  const s = stisimo();
  kinise(s, 50, 50); s.xr.proxora(0);
  assert.deepEqual(s.klisis, [[0.5, 0.5, '5']]);
  assert.match(s.omada().innerHTML, /k2-perasma-g/);
  assert.deepEqual(s.fota, [{ orofos: '5', id: 7 }]);
  assert.deepEqual(s.pk.trexon(), { orofos: '5', id: 7 });
  const prin = s.omada().innerHTML;
  s.omada().innerHTML = 'ΑΓΓΙΧΤΟ';
  s.xr.proxora(PERASMA_MS); kinise(s, 60, 60); s.xr.proxora(PERASMA_MS);
  assert.equal(s.omada().innerHTML, 'ΑΓΓΙΧΤΟ', 'ίδιο στοιχείο: κανένα ξαναγράψιμο');
  assert.equal(s.fota.length, 1);
  s.omada().innerHTML = prin;
  kinise(s, 150, 50); s.xr.proxora(PERASMA_MS);
  assert.equal(s.omada().innerHTML, '');
  assert.deepEqual(s.fota.at(-1), null);
  kinise(s, 250, 50); s.xr.proxora(PERASMA_MS);
  assert.deepEqual(s.fota.at(-1), { orofos: '5', id: 9 });
  assert.match(s.omada().innerHTML, /k2-perasma-a/, 'κουτί όταν δεν υπάρχει γεωμετρία');
});

test('όριο ρυθμού: το πολύ ένα ερώτημα ανά PERASMA_MS, με την τελευταία θέση', () => {
  const s = stisimo();
  for (let i = 0; i < 20; i++) kinise(s, 10 + i, 10);
  s.xr.proxora(0);
  assert.equal(s.klisis.length, 1);
  assert.deepEqual(s.klisis[0], [0.29, 0.1, '5']);
  for (let i = 0; i < 20; i++) { kinise(s, 30 + i, 10); s.xr.proxora(5); }   // 100 ms κίνησης
  assert.ok(s.klisis.length <= 1 + Math.ceil(100 / PERASMA_MS), `ερωτήματα: ${s.klisis.length}`);
});

test('ετικέτα μετά από INFO_MS ακινησίας, κάτω από την ετικέτα της περιοχής· κρύβεται στην κίνηση', () => {
  const s = stisimo();
  const perioxi = s.doc.createElement('div'); perioxi.className = 'ypodeixi-katopsis'; perioxi.ypsos = 30; s.doc.body.append(perioxi);
  kinise(s, 50, 50); s.xr.proxora(0);
  const Y = s.doc.body.children.find(c => c.className.includes('ypodeixi-stoixeiou-katopsis'));
  assert.ok(Y, 'δική της ετικέτα, με το κοινό στυλ');
  assert.ok(Y.className.includes('v3-ypodeixi'));
  s.xr.proxora(INFO_MS - 1);
  assert.equal(Y.hidden, true);
  s.xr.proxora(1);
  assert.equal(Y.hidden, false);
  assert.equal(Y.textContent, 'Κ1 · ΦΕΡΩΝ · 5ος');
  assert.equal(Y.style.top, `${50 + 30 + 22}px`, 'κάτω από την ετικέτα της περιοχής');
  kinise(s, 51, 50);
  assert.equal(Y.hidden, true);
  perioxi.hidden = true;
  s.xr.proxora(INFO_MS + PERASMA_MS);
  assert.equal(Y.hidden, false);
  assert.equal(Y.style.top, `${50 + 18}px`);
});

test('σβήνει: Esc, έξοδος, pointerdown, ροδέλα, σύρσιμο, αφή, εργαλείο, καρφίτσα', () => {
  const s = stisimo();
  const anapse = () => { kinise(s, 50, 50); s.xr.proxora(PERASMA_MS + INFO_MS); assert.ok(s.pk.trexon()); };
  const sbisto = (pos) => { assert.equal(s.pk.trexon(), null, pos); assert.equal(s.omada().innerHTML, '', pos); assert.equal(s.fota.at(-1), null, pos); };
  anapse(); s.doc.fire('keydown', { key: 'Escape' }); sbisto('Esc');
  anapse(); s.doc.fire('keydown', { key: 'a' }); assert.ok(s.pk.trexon(), 'άλλο πλήκτρο: μένει');
  anapse(); s.svg.fire('pointerleave'); sbisto('έξοδος');
  anapse(); s.svg.fire('pointerdown'); sbisto('pointerdown');
  anapse(); s.svg.fire('wheel'); sbisto('ροδέλα');
  anapse(); kinise(s, 50, 50, { buttons: 1 }); sbisto('σύρσιμο');
  anapse(); kinise(s, 50, 50, { pointerType: 'touch' }); sbisto('αφή');
  anapse(); kinise(s, 50, 50, { target: { closest: sel => (sel === '.k2-karfitsa' ? {} : null) } }); sbisto('καρφίτσα');
  anapse(); s.setEnergo(false); const n = s.klisis.length; kinise(s, 60, 60); s.xr.proxora(PERASMA_MS); sbisto('εργαλείο');
  assert.equal(s.klisis.length, n, 'καμία αναζήτηση όσο δεν επιτρέπεται');
  const Y = s.doc.body.children.find(c => c.className.includes('ypodeixi-stoixeiou-katopsis'));
  assert.equal(Y.hidden, true);
});

test('το κλικ μένει ανέγγιχτο: κανένας ακροατής click, κανένα preventDefault / stopPropagation', () => {
  const s = stisimo();
  assert.equal((s.svg.akroates.click || []).length, 0);
  let stamatise = false;
  const ev = { clientX: 50, clientY: 50, buttons: 0, pointerType: 'mouse', target: null, preventDefault() { stamatise = true; }, stopPropagation() { stamatise = true; } };
  s.svg.fire('pointermove', ev); s.svg.fire('pointerdown', ev); s.xr.proxora(1000);
  assert.equal(stamatise, false);
  assert.doesNotMatch(pigi('perasma_katopsis.js'), /epilexe|apoKatopsi\(|preventDefault|stopPropagation/);
});

test('σφάλματα από vres / fotise3d / simeio δεν σπάνε τίποτα', () => {
  const s = stisimo({ vres: () => { throw new Error('x'); }, fotise3d: () => { throw new Error('y'); } });
  kinise(s, 50, 50); s.xr.proxora(PERASMA_MS);
  assert.equal(s.pk.trexon(), null);
  const t = stisimo({ simeio: () => null });
  kinise(t, 50, 50); t.xr.proxora(PERASMA_MS);
  assert.equal(t.pk.trexon(), null);
  const u = stisimo({ fotise3d: () => { throw new Error('y'); } });
  kinise(u, 50, 50); u.xr.proxora(PERASMA_MS);
  assert.deepEqual(u.pk.trexon(), { orofos: '5', id: 7 }, 'η κάτοψη φωτίζει κι αν το 3D αποτύχει');
});

test('μνήμη αποτυπωμάτων: ίδιο στοιχείο → χωρίς νέο υπολογισμό· όριο ORIO_MNIMIS', () => {
  let ypologismoi = 0;
  const s = stisimo({ plegmata: () => { ypologismoi++; return [PLEGMA]; } });
  kinise(s, 50, 50); s.xr.proxora(PERASMA_MS);
  kinise(s, 150, 50); s.xr.proxora(PERASMA_MS);
  kinise(s, 50, 50); s.xr.proxora(PERASMA_MS);
  assert.equal(ypologismoi, 1, 'το 7 (γεωμετρία) μένει στη μνήμη');
  kinise(s, 250, 50); s.xr.proxora(PERASMA_MS); kinise(s, 150, 50); s.xr.proxora(PERASMA_MS); kinise(s, 250, 50); s.xr.proxora(PERASMA_MS);
  assert.equal(ypologismoi, 3, 'το 9 (κουτί, προσωρινό) δεν μένει');
  assert.ok(ORIO_MNIMIS >= 16 && ORIO_MNIMIS <= 256);
});

test('katastrofi: βγάζει ομάδα, ακροατές, ετικέτα· σβήνει το 3D', () => {
  const s = stisimo();
  kinise(s, 50, 50); s.xr.proxora(PERASMA_MS);
  s.pk.katastrofi();
  assert.equal(s.svg.children.includes(s.omada()) && s.omada().attrs.class === 'k2-perasma', false);
  assert.equal((s.svg.akroates.pointermove || []).length, 0);
  assert.equal(s.fota.at(-1), null);
  assert.equal(s.doc.body.children.some(c => c.className.includes('ypodeixi-stoixeiou-katopsis')), false);
});

test('χωρίς svg: null', () => {
  assert.equal(perasmaKatopsis({}), null);
  assert.equal(perasmaKatopsis(), null);
});

test('epilogi.js: stinKatopsi βρίσκει χωρίς επιλογή, το apoKatopsi το χρησιμοποιεί', () => {
  const s = pigi('epilogi.js');
  const soma = s.slice(s.indexOf('function stinKatopsi('), s.indexOf('function apoKatopsi('));
  assert.ok(soma.length > 0);
  assert.doesNotMatch(soma, /epilexe\(/, 'το stinKatopsi δεν αλλάζει την επιλογή');
  assert.match(s, /function apoKatopsi\([^)]*\)[^]*?const h = stinKatopsi\(x, y, orofos\);/);
  assert.match(s, /stinKatopsi\(x, y, orofos\) \{ const h = stinKatopsi\(/, 'εκτίθεται στο API');
});

test('infoMs: η ακινησία πριν από την ετικέτα αλλάζει ανά σελίδα (προεπιλογή INFO_MS)', () => {
  const s = stisimo({ infoMs: 50 });
  kinise(s, 50, 50); s.xr.proxora(0);
  const Y = s.doc.body.children.find(c => c.className.includes('ypodeixi-stoixeiou-katopsis'));
  s.xr.proxora(49);
  assert.equal(Y.hidden, true);
  s.xr.proxora(1);
  assert.equal(Y.hidden, false, 'μετά από 50 ms, όχι μετά από INFO_MS');
});
