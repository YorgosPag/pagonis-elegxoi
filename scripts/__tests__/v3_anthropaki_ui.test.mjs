// 3D-ΜΕΣΑ-01, φάση 2: το ανθρωπάκι μέσα στο 3D (anthropaki_ui.js) — διαθεσιμότητα από τους χώρους, κλικ = μεγαλύτερος
// χώρος, «Έξοδος», κουμπιά κίνησης (api.pata), τέλος με το σήμα του viewer. Ψεύτικο DOM (EventTarget της node), χωρίς browser.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { anthropakiUI, plithosXoron, orofoiAnazitisis, KEIMENA, KOUMPIA_KINISIS } = await import('../../public/v3/anthropaki_ui.js');
const { minima3d } = await import('../../public/v3/minima_3d.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const THREE = await import('three');

const L = 3;
const XOROI = [
  { n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', bb: [0, L, -8, 6, L + 2.9, -3] },
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', ifc: 'IfcSpace', bb: [6.2, L, -8, 9, L + 2.9, -5] },
  { n: 'ΤΟΙΧΟΣ', ifc: 'IfcWall', bb: [6, L, -8, 6.2, L + 3, -3] },
];
const XORIS = [{ n: 'ΚΟΛΩΝΑ', ifc: 'IfcColumn', bb: [-1, 0, -6, 1, 3, -4] }, { n: 'ΧΩΡΟΣ ΧΩΡΙΣ bb', ifc: 'IfcSpace' }];

test('plithosXoron: μόνο IfcSpace με κουτί · orofoiAnazitisis: ο τρέχων πρώτα', () => {
  assert.equal(plithosXoron(XOROI), 2);
  assert.equal(plithosXoron(XORIS), 0);
  assert.equal(plithosXoron(null), 0);
  assert.deepEqual(orofoiAnazitisis('2', ['0', '1', '2']), ['2', '0', '1']);
  assert.deepEqual(orofoiAnazitisis(2, [0, 1]), ['2', '0', '1'], 'ο τρέχων και όταν δεν είναι στη λίστα');
  assert.deepEqual(orofoiAnazitisis(null, ['0']), ['0']);
  assert.deepEqual(KOUMPIA_KINISIS.map(k => k[0]).sort(), ['aristera', 'dexia', 'mpros', 'piso']);
});

// --- ψεύτικο DOM
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, hidden: false, parentElement: null, className: '', textContent: '', title: '' }); }
  append(...c) { for (const x of c) if (typeof x === 'object') { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
  focus() { this.egg.activeElement = this; }
  setPointerCapture() {}
  get classList() { return { add() {}, remove() {} }; }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
}

function neo({ fs = XOROI, fortomenos = true, r = undefined } = {}) {
  const raf = [];
  const dv = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }), requestAnimationFrame: f => (raf.push(f), raf.length), cancelAnimationFrame() {} });
  const egg = { defaultView: dv, activeElement: null, createElement: t => new Stoixeio(egg, t) };
  const goneas = new Stoixeio(egg, 'div');
  const canvas = new Stoixeio(egg, 'canvas');
  goneas.append(canvas);
  egg.elementFromPoint = () => null;
  const kliseis = [];
  let tora = { provoli: 'orthografiki', thesi: [20, 30, 20], stoxos: [4, 4, -5], ypsos: 25 };
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  const ak = new AbortController();
  const ctx = {
    r, canvas, ev: new Gegonota(), signal: ak.signal, camera, FL: new Map(), orofos: '1', oratoi: () => ['1'], anaFortosi: [],
    ploigisi: { api: { katastasi: () => structuredClone(tora), orise: (k, omala = true) => { kliseis.push({ ...structuredClone(k), omala }); tora = { ...tora, ...structuredClone(k) }; } } },
  };
  const fortose = () => { ctx.FL.set('1', { id: '1', feats: fs }); ctx.anaFortosi.forEach(f => f()); };
  if (fortomenos) fortose();
  const ui = anthropakiUI(ctx);
  const vres = cls => goneas.ola().find(e => e.className.split(' ').includes(cls));
  const olaCls = cls => goneas.ola().filter(e => e.className.split(' ').includes(cls));
  return { ctx, ui, goneas, egg, ak, kliseis, raf, fortose, vres, olaCls, lavi: vres('v3-mesa-anthropaki'), tora: () => tora };
}
const gegonos = (typos, extra = {}) => Object.assign(new Event(typos), { button: 0, pointerId: 1, clientX: 0, clientY: 0, ...extra });

test('χωρίς χώρους: ορατό αλλά ανενεργό (aria-disabled), με tooltip που λέει γιατί· το κλικ δεν κάνει τίποτα', () => {
  const t = neo({ fs: XORIS });
  assert.equal(t.lavi.hidden, false);
  assert.equal(t.lavi.getAttribute('aria-disabled'), 'true');
  assert.equal(t.lavi.title, KEIMENA.xoris);
  assert.match(t.lavi.title, /IfcSpace/);
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.kliseis.length, 0);
  assert.equal(t.ui.mesa, false);
  t.ak.abort();
});

test('ενεργοποιείται μόνο του όταν φορτωθεί όροφος με χώρους (anaFortosi / orofoi)', () => {
  const t = neo({ fortomenos: false });
  assert.equal(t.lavi.getAttribute('aria-disabled'), 'true');
  t.fortose();
  assert.equal(t.lavi.getAttribute('aria-disabled'), 'false');
  assert.equal(t.lavi.title, KEIMENA.laviT);
  assert.equal(t.ui.diathesimo, true);
  t.ctx.FL.clear(); t.ctx.ev.emit('orofoi', {});
  assert.equal(t.ui.diathesimo, false, 'κάθε αλλαγή ορόφων ξαναμετρά');
  t.ak.abort();
});

test('κλικ = μέσα στον μεγαλύτερο χώρο· «Έξοδος» και κουμπιά κίνησης· έξοδος γυρίζει την όψη και το ανθρωπάκι', () => {
  const t = neo();
  const prin = t.tora();
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, true);
  const mesa = t.kliseis.at(-1);
  assert.equal(mesa.provoli, 'prooptiki');
  assert.ok(mesa.thesi[0] > 0 && mesa.thesi[0] < 6 && mesa.thesi[2] > -8 && mesa.thesi[2] < -3, 'στο ΣΑΛΟΝΙ (το μεγαλύτερο)');
  assert.ok(Math.abs(mesa.thesi[1] - (L + 1.7)) < 1e-9, 'ύψος ματιού');
  assert.equal(t.lavi.hidden, true);
  const omada = t.vres('v3-mesa-mesa');
  assert.equal(omada.hidden, false);
  assert.equal(t.egg.activeElement, t.vres('v3-mesa-exodos'), 'η εστίαση στην «Έξοδο»');

  // κουμπί «Μπροστά» κρατημένο ⇒ περπάτημα στο επόμενο καρέ (api.pata)· άφημα ⇒ σταματά
  const mpros = t.olaCls('v3-mesa-kinisi').find(b => b.dataset.kat === 'mpros');
  const z0 = t.kliseis.at(-1).thesi;
  mpros.dispatchEvent(gegonos('pointerdown'));
  assert.equal(t.raf.length, 1, 'ζητήθηκε καρέ');
  t.raf.shift()(1000); t.raf.shift()?.(1100);
  const z1 = t.kliseis.at(-1).thesi;
  assert.ok(Math.hypot(z1[0] - z0[0], z1[2] - z0[2]) > 0.05, 'μετακινήθηκε');
  mpros.dispatchEvent(gegonos('pointerup'));
  const n = t.kliseis.length;
  t.raf.splice(0).forEach(f => f(1200));
  assert.equal(t.kliseis.length, n, 'μετά το άφημα δεν κινείται');
  // πληκτρολόγιο (click με detail 0): ένα βήμα
  t.olaCls('v3-mesa-kinisi').find(b => b.dataset.kat === 'dexia').dispatchEvent(Object.assign(new Event('click'), { detail: 0 }));
  assert.equal(t.kliseis.length, n + 1);

  t.vres('v3-mesa-exodos').dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, false);
  assert.deepEqual(t.kliseis.at(-1).thesi, prin.thesi, 'πίσω στην όψη πριν');
  assert.equal(t.lavi.hidden, false);
  assert.equal(omada.hidden, true);
  t.ak.abort();
});

test('σύρσιμο: το κλικ που ακολουθεί το σύρσιμο δεν ξαναμπαίνει· άφημα έξω από τον καμβά = τίποτα', () => {
  const t = neo();
  t.lavi.dispatchEvent(gegonos('pointerdown', { clientX: 0, clientY: 0 }));
  t.lavi.dispatchEvent(gegonos('pointermove', { clientX: 40, clientY: 30 }));
  t.lavi.dispatchEvent(gegonos('pointerup', { clientX: 40, clientY: 30 }));   // elementFromPoint = null: όχι ο καμβάς
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, false);
  assert.equal(t.kliseis.length, 0);
  t.ak.abort();
});

test('τέλος του viewer (signal): φεύγει από τη σελίδα, βγαίνει από το «μέσα» χωρίς κίνηση κάμερας', () => {
  const t = neo();
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, true);
  const n = t.kliseis.length;
  t.ak.abort();
  assert.equal(t.vres('v3-mesa'), undefined, 'το στοιχείο αφαιρέθηκε');
  assert.equal(t.kliseis.length, n, 'καμία επαναφορά κάμερας στην καταστροφή');
  t.ctx.canvas.dispatchEvent(gegonos('pointerdown'));
  t.egg.defaultView.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }));
  assert.equal(t.raf.length, 0, 'η περιήγηση έκλεισε: τα πλήκτρα δεν κινούν πια');
});

test('ΣΥΓ-06 metakinise (μικρός χάρτης): στον μικρότερο χώρο που περιέχει το σημείο, εκεί, χωρίς να κλέβει την εστίαση', () => {
  const t = neo();
  const mesa = [];
  t.ctx.ev.on('mesa', m => mesa.push(m));
  t.egg.activeElement = 'χάρτης';
  assert.equal(t.ui.metakinise([7, -6]), true);
  assert.equal(t.ui.mesa, true);
  assert.equal(mesa[0]?.energo, true);
  assert.equal(mesa[0].xoros, 1, 'το ΥΠΝΟΔΩΜΑΤΙΟ (όχι ο τοίχος, όχι το σαλόνι)');
  const k = t.kliseis.at(-1);
  assert.ok(Math.abs(k.thesi[0] - 7) < 1e-9 && Math.abs(k.thesi[2] + 6) < 1e-9, 'στο σημείο του χάρτη');
  assert.equal(k.provoli, 'prooptiki');
  assert.equal(t.egg.activeElement, 'χάρτης', 'η εστίαση μένει στον χάρτη');
  // ήδη μέσα: ξανά, σε άλλον χώρο· η έξοδος γυρνά στην όψη πριν από την ΠΡΩΤΗ είσοδο
  assert.equal(t.ui.metakinise([2, -5]), true);
  assert.equal(mesa.at(-1).xoros, 0);
  assert.equal(t.ui.metakinise([20, 20]), false, 'έξω από χώρο: όχι');
  assert.equal(t.ui.metakinise([NaN, 0]), false);
  t.vres('v3-mesa-exodos').dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, false);
  assert.deepEqual(t.tora().stoxos, [4, 4, -5], 'επαναφορά στην αρχική όψη');
  t.ak.abort();
});

test('ΣΥΓ-06 metakinise χωρίς χώρους: false', () => {
  const t = neo({ fs: XORIS });
  assert.equal(t.ui.metakinise([0, -5]), false);
  assert.equal(t.kliseis.length, 0);
  t.ak.abort();
});

test('ΣΥΓ-06 metakinise: χώρος μέσα σε χώρο ⇒ ο μικρότερος · έξω κατά z ⇒ όχι', () => {
  const t = neo({ fs: [...XOROI, { n: 'ΔΙΑΜΕΡΙΣΜΑ', ifc: 'IfcSpace', bb: [0, L, -8, 9, L + 2.9, -3] }] });
  const mesa = [];
  t.ctx.ev.on('mesa', m => mesa.push(m));
  assert.equal(t.ui.metakinise([7, 5]), false, 'x μέσα, z έξω');
  assert.equal(t.ui.metakinise([7, -6]), true);
  assert.equal(mesa.at(-1).xoros, 1, 'το ΥΠΝΟΔΩΜΑΤΙΟ, όχι το ΔΙΑΜΕΡΙΣΜΑ που το περιέχει');
  t.ak.abort();
});

// ΜΕΣΑ-ΜΕΛ-01: στη σελίδα μελέτης το κλικ μένει στο διαμέρισμα, ακόμη κι όταν ο όροφος έχει μεγαλύτερους χώρους αλλού
const OROFOS_MELETIS = [
  { n: 'ΜΕΓΑΛΟΣ ΚΟΙΝΟΧΡΗΣΤΟΣ', kod: 'K-QQ-ΚΧ', ifc: 'IfcSpace.INTERNAL', bb: [20, L, -30, 50, L + 2.9, 0] },
  { n: 'Διαμέρισμα', kod: 'K-QQ-1.01', ifc: 'IfcSpace.INTERNAL', bb: [0, L, -8, 10, L + 2.9, 0] },
];
const DOMATIA_MELETIS = [
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', kod: 'K-QQ-1.01-02', f: '1', ifc: 'IfcSpace.INTERNAL', bb: [6.2, L, -7.8, 9.8, L + 2.9, -5] },
  { n: 'ΣΑΛΟΝΙ', kod: 'K-QQ-1.01-01', f: '1', ifc: 'IfcSpace.INTERNAL', bb: [0.2, L, -7.8, 6, L + 2.9, -2] },
  { n: 'ΣΑΛΟΝΙ ΠΑΝΩ', kod: 'K-QQ-1.01-03', f: '2', ifc: 'IfcSpace.INTERNAL', bb: [0, L, -8, 10, L + 2.9, 0] },
];
const mesaStoBb = (thesi, bb) => thesi[0] > bb[0] && thesi[0] < bb[3] && thesi[2] > bb[2] && thesi[2] < bb[5];

test('ΜΕΣΑ-ΜΕΛ-01 κλικ στη μελέτη: το μεγαλύτερο δωμάτιο του διαμερίσματος, όχι ο μεγαλύτερος χώρος του ορόφου', () => {
  let domatia = [];
  const t = neo({ fs: OROFOS_MELETIS, r: { akinito: { kwd: 'K-QQ-1.01', domatia: () => domatia } } });
  assert.equal(t.lavi.title, KEIMENA.laviTAkinito);
  assert.match(t.lavi.title, /του διαμερίσματος/);
  t.lavi.dispatchEvent(gegonos('click'));
  assert.ok(mesaStoBb(t.kliseis.at(-1).thesi, OROFOS_MELETIS[1].bb), 'πριν έρθουν τα δωμάτια: στον χώρο του διαμερίσματος');
  t.vres('v3-mesa-exodos').dispatchEvent(gegonos('click'));
  domatia = DOMATIA_MELETIS;   // έρχονται μετά το άνοιγμα του 3D
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, true);
  assert.deepEqual(t.kliseis.at(-1).thesi, [0.5, L + 1.7, -4.9], 'στο ΣΑΛΟΝΙ του ίδιου ορόφου');
  t.ak.abort();
});

test('ΜΕΣΑ-ΜΕΛ-01: διαμέρισμα που δεν είναι σε ορατό όροφο ⇒ καμία είσοδος σε ξένο χώρο· μεζονέτα ⇒ το ορατό επίπεδο', () => {
  const t = neo({ fs: [OROFOS_MELETIS[0]], r: { akinito: { kwd: 'K-QQ-1.01' } } });
  const pano = { ...OROFOS_MELETIS[1], bb: [0, 6, -8, 10, 8.9, 0] };
  t.ctx.FL.set('2', { id: '2', feats: [pano] });   // φορτωμένος αλλά κρυμμένος
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, false);
  assert.equal(t.kliseis.length, 0);
  t.ctx.orofos = '2'; t.ctx.oratoi = () => ['2'];
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.kliseis.at(-1).thesi[1], 6 + 1.7);
  t.ak.abort();
});

test('ΜΕΣΑ-ΜΕΛ-01: κλικ στη μελέτη χωρίς χώρο του διαμερίσματος ⇒ μήνυμα του 3D με την αιτία· με χώρο κανένα', () => {
  const akinito = { kwd: 'K-QQ-9.99', domatia: () => [] };
  const t = neo({ fs: OROFOS_MELETIS, r: { akinito } });
  t.ctx.minima = minima3d(t.goneas, { xronometra: { setTimeout: () => 1, clearTimeout() {} } });
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ui.mesa, false);
  assert.equal(t.ctx.minima.keimeno(), KEIMENA.xorisAkinito);
  t.ctx.minima.krypse();
  akinito.kwd = 'K-QQ-1.01';
  const m = neo({ fs: OROFOS_MELETIS, r: { akinito } });
  m.ctx.minima = minima3d(m.goneas, { xronometra: { setTimeout: () => 1, clearTimeout() {} } });
  m.lavi.dispatchEvent(gegonos('click'));
  assert.equal(m.ui.mesa, true);
  assert.equal(m.ctx.minima.orato(), false);
  t.ak.abort(); m.ak.abort();
});

test('ΜΕΣΑ-ΜΕΛ-01: όροφος χωρίς χώρους ⇒ η μελέτη λέει την αιτία στο κλικ, η σελίδα ελέγχων μένει όπως ήταν', () => {
  for (const [r, keimeno] of [[{ akinito: { kwd: 'K-QQ-1.01', domatia: () => [] } }, KEIMENA.xoris], [{}, '']]) {
    const t = neo({ fs: XORIS, r });
    t.ctx.minima = minima3d(t.goneas, { xronometra: { setTimeout: () => 1, clearTimeout() {} } });
    t.lavi.dispatchEvent(gegonos('click'));
    assert.equal(t.ctx.minima.keimeno(), keimeno);
    assert.equal(t.ui.mesa, false);
    t.ak.abort();
  }
});

test('ΜΕΣΑ-ΜΕΛ-01: οι χώροι δεν φορτώθηκαν ⇒ η μελέτη το λέει, η σελίδα ελέγχων μένει όπως ήταν', async () => {
  for (const [r, keimeno] of [[{ akinito: { kwd: 'K-QQ-1.01', domatia: () => [] } }, KEIMENA.denFortosan], [{}, '']]) {
    const t = neo({ fs: XORIS, r });
    t.ctx.xoroi = { energo: true, katastasi: () => 'sfalma', fortose: async () => false, featsOrofou: () => [] };
    t.ctx.minima = minima3d(t.goneas, { xronometra: { setTimeout: () => 1, clearTimeout() {} } });
    t.ctx.ev.emit('xoroi', {});
    t.lavi.dispatchEvent(gegonos('click'));
    await new Promise(f => setImmediate(f));
    assert.equal(t.ctx.minima.keimeno(), keimeno);
    assert.equal(t.ui.mesa, false);
    t.ak.abort();
  }
});

test('ΜΕΣΑ-ΜΕΛ-01: σύρση πίσω στο κουμπί ≠ κλικ ⇒ κανένα μήνυμα', () => {
  const t = neo({ fs: OROFOS_MELETIS, r: { akinito: { kwd: 'K-QQ-9.99', domatia: () => [] } } });
  t.ctx.minima = minima3d(t.goneas, { xronometra: { setTimeout: () => 1, clearTimeout() {} } });
  t.lavi.dispatchEvent(gegonos('pointerdown'));
  t.lavi.dispatchEvent(gegonos('pointermove', { clientX: 40 }));
  t.lavi.dispatchEvent(gegonos('click'));
  assert.equal(t.ctx.minima.orato(), false);
  t.ak.abort();
});

test('ΜΕΣΑ-ΜΕΛ-01: χωρίς ακίνητο (σελίδα ελέγχων) το κλικ μένει στον μεγαλύτερο χώρο του ορόφου', () => {
  const t = neo({ fs: OROFOS_MELETIS, r: {} });
  assert.equal(t.lavi.title, KEIMENA.laviT);
  t.lavi.dispatchEvent(gegonos('click'));
  assert.ok(mesaStoBb(t.kliseis.at(-1).thesi, OROFOS_MELETIS[0].bb));
  t.ak.abort();
});

test('3D-ΜΕΣΑ-01 φάση 4 akinito: kod του IfcSpace του ακινήτου, μετάβαση στον όροφό του, μέσα στο μεγαλύτερο δωμάτιο', async () => {
  const t = neo();
  const B = [
    { n: 'Διαμέρισμα Α2.1', kod: 'K-QQ-2.01', ifc: 'IfcSpace.INTERNAL', bb: [0, 6, -8, 10, 8.9, 0] },
    { n: 'ΣΑΛΟΝΙ', kod: 'K-QQ-2.01-01', ifc: 'IfcSpace.INTERNAL', bb: [0.2, 6, -7.8, 6, 8.9, -2] },
    { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', kod: 'K-QQ-2.01-02', ifc: 'IfcSpace.USERDEFINED', bb: [6.2, 6, -7.8, 9.8, 8.9, -5] },
  ];
  t.ctx.FL.set('2', { id: '2', feats: B });
  const pigi = [];
  t.ctx.valeOrofo = async id => { pigi.push(String(id)); t.ctx.orofos = String(id); };
  const mesa = [];
  t.ctx.ev.on('mesa', m => mesa.push(m));
  assert.deepEqual(t.ui.vres('K-QQ-2.01'), { orofos: '2', akinito: 0, xoros: 1 });
  assert.equal(t.ui.vres('K-QQ-2.0'), null, 'ακριβής ισότητα');
  assert.equal(await t.ui.akinito('K-QQ-9.99'), false, 'κωδικός που λείπει');
  assert.equal(t.kliseis.length, 0);
  assert.equal(await t.ui.akinito('K-QQ-2.01'), true);
  assert.deepEqual(pigi, ['2'], 'πήγε στον όροφο του ακινήτου');
  assert.equal(mesa.at(-1).xoros, 1, 'το μεγαλύτερο δωμάτιο');
  assert.equal(t.kliseis.at(-1).thesi[1], 6 + 1.7, 'ύψος ματιού πάνω από το δάπεδο του ορόφου');
  assert.equal(t.ui.mesa, true);
  t.ak.abort();
});

test('ρύθμιση ύψους ματιού: από το ?matia=, ζωντανά μέσα, κόβεται στα όρια, γράφεται στο URL', () => {
  const istoria = [];
  const t = neo();
  // ξανά με URL: ο ψεύτικος defaultView παίρνει location / history πριν φτιαχτεί το UI
  t.ak.abort();
  const t2 = (() => {
    const raf = [];
    const dv = Object.assign(new EventTarget(), {
      matchMedia: () => ({ matches: false }), requestAnimationFrame: f => (raf.push(f), raf.length), cancelAnimationFrame() {},
      location: { search: '?orofos=1&matia=1.20', hash: '#x' },
      history: { state: null, replaceState: (s, _, u) => { istoria.push(u); dv.location.search = u.split('#')[0]; } },
    });
    return dv;
  })();
  const egg = { defaultView: t2, activeElement: null, createElement: tg => new t.lavi.constructor(egg, tg) };
  const goneas = new t.lavi.constructor(egg, 'div'), canvas = new t.lavi.constructor(egg, 'canvas');
  goneas.append(canvas); egg.elementFromPoint = () => null;
  const kliseis = []; let tora = { provoli: 'orthografiki', thesi: [20, 30, 20], stoxos: [4, 4, -5] };
  const ak = new AbortController();
  const ctx = {
    canvas, ev: new Gegonota(), signal: ak.signal, camera: new THREE.PerspectiveCamera(50, 1, 0.1, 1000), FL: new Map([['1', { id: '1', feats: XOROI }]]),
    orofos: '1', oratoi: () => ['1'], anaFortosi: [],
    ploigisi: { api: { katastasi: () => structuredClone(tora), orise: k => { kliseis.push(structuredClone(k)); tora = { ...tora, ...structuredClone(k) }; } } },
  };
  const ui = anthropakiUI(ctx);
  const pedio = goneas.ola().find(e => e.className.split(' ').includes('v3-mesa-matia-timi'));
  assert.ok(pedio, 'πεδίο ύψους ματιού');
  assert.equal(pedio.min, '0.9'); assert.equal(pedio.max, '2');
  assert.equal(ui.ypsos, 1.2, 'από το ?matia=');
  assert.equal(pedio.value, '1.20');
  goneas.ola().find(e => e.className.split(' ').includes('v3-mesa-anthropaki')).dispatchEvent(gegonos('click'));
  assert.ok(Math.abs(kliseis.at(-1).thesi[1] - (L + 1.2)) < 1e-9, 'μπαίνει στο ύψος του URL');
  const [x, , z] = kliseis.at(-1).thesi;

  pedio.value = '1.85'; pedio.dispatchEvent(new Event('input'));
  assert.ok(Math.abs(kliseis.at(-1).thesi[1] - (L + 1.85)) < 1e-9, 'ζωντανά όσο πληκτρολογείς');
  kontaPin2([kliseis.at(-1).thesi[0], kliseis.at(-1).thesi[2]], [x, z]);
  pedio.value = '7'; pedio.dispatchEvent(new Event('change'));
  assert.equal(ui.ypsos, 2.0, 'εκτός ορίων ⇒ 2,00');
  assert.equal(pedio.value, '2.00');
  assert.ok(Math.abs(kliseis.at(-1).thesi[1] - (L + 2.0)) < 1e-9);
  assert.equal(istoria.at(-1), '?orofos=1&matia=2.00#x', 'στο URL, τα άλλα ίδια');
  ui.orisYpsos(0.1);
  assert.equal(ui.ypsos, 0.9);
  ak.abort();
});
const kontaPin2 = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} ≠ ${b}`));

test('ύψος ματιού: χωρίς ?matia= ⇒ 1,70', () => {
  const t = neo();
  assert.equal(t.ui.ypsos, 1.7);
  assert.equal(t.vres('v3-mesa-matia-timi').value, '1.70');
  t.lavi.dispatchEvent(gegonos('click'));
  assert.ok(Math.abs(t.kliseis.at(-1).thesi[1] - (L + 1.7)) < 1e-9);
  t.ak.abort();
});
