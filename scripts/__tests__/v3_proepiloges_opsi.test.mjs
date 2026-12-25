// ADR-01 σημείο 5, ομάδα «όψη»: οι σχεδιαστικές τιμές του public/v3 (αχνός όροφος, φωτογραφίες, ετικέτες καμβά, ένδειξη
// κλίμακας, κάλυψη φινιρίσματος) είναι παράμετροι με προεπιλογή, όχι σταθερές μέσα στον κώδικα. Οι παλιές σταθερές μένουν ψευδώνυμα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
import { PROEPILOGES_FANTASMATON, ORIO_KATOPSIS, pisoAkmes, fantasmata } from '../../public/v3/fantasmata.js';
import { PROEPILOGES_FOTOGRAFION, MEGISTI_PLEYRA, PROEIDOPOIISI, POIOTITES, xoros, sympiesi } from '../../public/v3/fotografia_themata.js';
import { PROEPILOGES_KANAVOU, ELAXISTI_ANTITHESI, xromataEtiketas } from '../../public/v3/kanavos.js';
import { PROEPILOGES_KLIMAKAS, ANOXI_ISO, MEGISTO_PX_RABDOU, strogylos, endeixi, rabdos } from '../../public/v3/klimaka_katopsis.js';
import { PROEPILOGES_FINIRISMATOS, KALYPSI_FINIRISMATOS, kalymmenaFinirismata } from '../../public/v3/logiki.js';

const THREE = await import('three');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');

test('προεπιλογές: παγωμένες και ίδιες με τις παλιές σταθερές (ψευδώνυμα)', () => {
  for (const p of [PROEPILOGES_FANTASMATON, PROEPILOGES_FOTOGRAFION, PROEPILOGES_KANAVOU, PROEPILOGES_KLIMAKAS, PROEPILOGES_FINIRISMATOS]) {
    assert.ok(Object.isFrozen(p));
  }
  assert.deepEqual({ ...PROEPILOGES_FANTASMATON }, { orioKatopsis: 0.17, adiafaneia: 0.2, adiafaneiaFotos: 0.8 });
  assert.equal(ORIO_KATOPSIS, 0.17);
  assert.equal(MEGISTI_PLEYRA, 1280); assert.equal(PROEIDOPOIISI, 0.7);
  assert.deepEqual(POIOTITES, [0.82, 0.72, 0.62, 0.52, 0.42, 0.32]); assert.ok(Object.isFrozen(POIOTITES));
  assert.equal(ELAXISTI_ANTITHESI, 4.5);
  assert.equal(ANOXI_ISO, 0.02); assert.equal(MEGISTO_PX_RABDOU, 120);
  assert.deepEqual({ ...PROEPILOGES_FINIRISMATOS }, { epikalypsi: 0.8, apostasi: 0.30, elaxistoEmvadoOpsis: 0.05 });
  assert.deepEqual({ ...KALYPSI_FINIRISMATOS }, { epikalypsi: 0.8, apostasi: 0.30 });
});

// τετράγωνο 10×10 στην κάτοψη, αριστερόστροφα
const TETR = [[0, 0], [10, 0], [10, 10], [0, 10]];

test('αχνός όροφος: το όριο κάτοψης της pisoAkmes είναι παράμετρος', () => {
  const s = 0.15, opsi = { kateythynsi: [s, -Math.sqrt(1 - s * s), 0], thesi: null };   // σχεδόν από πάνω, λίγο προς +x
  assert.deepEqual(pisoAkmes(TETR, opsi), [false, false, false, false]);
  assert.deepEqual(pisoAkmes(TETR, opsi, { orioKatopsis: 0.1 }), [false, true, false, false]);   // πίσω η ανατολική
});

/** Τρεις όροφοι 10×10 και viewer με μόνο τα απαραίτητα· τα υλικά γραμμών καταγράφονται. */
function neoCtx(parametroi) {
  const euretirio = { orofoi: [0, 1, 2].map(i => ({ id: String(i), onoma: `${i}ος όροφος`, stathmes: { L: 3 * i }, bbox: [0, 3 * i, -10, 10, 3 * i + 3, 0] })) };
  const kam = kameres(), camera = kam.orthografiki; valeAnalogia(kam, 4 / 3);
  const ylika = [], ftiaxtike = [];
  class Yliko extends THREE.LineBasicMaterial { constructor(o) { super(o); ylika.push(this); } }
  const canvas = Object.assign(new EventTarget(), { style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const ctx = {
    THREE: { ...THREE, LineBasicMaterial: Yliko }, canvas, camera, r: { fantasmataTropos: 'panw' }, signal: new AbortController().signal,
    ev: { emit() {}, on: () => () => {} },
    SEIRA: ['0', '1', '2'], flo: id => euretirio.orofoi.find(o => o.id === String(id)), FL: new Map(),
    orofos: '0', leitourgia: 'upto', metaSxediasi: [], anaFortosi: [], zitaSxediasi() {},
    xromata: () => ({ fantasma: '#8b95a1', melani: '#111111', fonto: '#ffffff' }),
    valeOrofo(id) { this.orofos = id; },
    ...(parametroi ? { parametroi } : {}),
  };
  const rr = { clippingPlanes: [], autoClear: true, render: s => ftiaxtike.push(s) };
  fantasmata(ctx);
  const kare = () => { ftiaxtike.length = 0; for (const m of ctx.metaSxediasi) m(rr); return ftiaxtike.length; };
  return { ctx, kare, ylika };
}
const koita = (cam, apo, pros = [5, 3, -5]) => { cam.position.set(...apo); cam.lookAt(...pros); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };

test('αχνός όροφος (module): αδιαφάνειες και όριο κάτοψης από ctx.parametroi', () => {
  const a = neoCtx();
  assert.deepEqual(a.ylika.slice(0, 2).map(y => y.opacity), [0.2, 0.8]);
  koita(a.ctx.camera, [8, 40, -5]); assert.equal(a.kare(), 0);   // λίγο λοξά, κάτω από το όριο: κάτοψη
  const b = neoCtx({ adiafaneia: 0.35, adiafaneiaFotos: 0.6, orioKatopsis: 0.01 });
  assert.deepEqual(b.ylika.slice(0, 2).map(y => y.opacity), [0.35, 0.6]);
  koita(b.ctx.camera, [8, 40, -5]); assert.equal(b.kare(), 1);
});

test('φωτογραφίες: κατώφλι προειδοποίησης και σκαλιά ποιότητας είναι παράμετροι', async () => {
  const th = [{ fotografies: { a: { megethos: 100 } } }];
  assert.equal(xoros(th, 1000).proeidopoiisi, false);
  assert.equal(xoros(th, 1000, { proeidopoiisi: 0.05 }).proeidopoiisi, true);
  const ergaleia = {
    createImageBitmap: async () => ({ width: 4032, height: 3024 }),
    kamvas: () => ({ zografise() {}, jpeg: p => 'data:image/jpeg;base64,' + 'A'.repeat(p > 0.5 ? 300_000 : 1000) }),
  };
  assert.equal((await sympiesi({}, ergaleia)).poiotita, 0.42);
  assert.equal((await sympiesi({}, ergaleia, { poiotites: [0.9, 0.5] })).poiotita, 0.5);
});

test('ετικέτες καμβά: η ελάχιστη αντίθεση είναι παράμετρος', () => {
  const x = { fonto: '#ffffff', melani: '#767676' };   // ~4,54:1
  assert.equal(xromataEtiketas(x).melani, '#767676');
  assert.equal(xromataEtiketas(x, { elaxistiAntithesi: 7 }).melani, '#000000');
});

test('κλίμακα: ανοχή τυπικής κλίμακας και μήκος ράβδου είναι παράμετροι', () => {
  assert.equal(strogylos(98.4), 100);
  assert.equal(strogylos(98.4, { anoxiIso: 0.01 }), 98);
  assert.equal(endeixi(0.0984, { pxAnaMm: 1 }), '≈ 1:100');
  assert.equal(endeixi(0.0984, { pxAnaMm: 1, anoxiIso: 0.01 }), '≈ 1:98');
  assert.deepEqual(rabdos(0.01), rabdos(0.01, PROEPILOGES_KLIMAKAS.megistoPxRabdou));
  assert.equal(rabdos(0.01).metra, 1);
  assert.equal(rabdos(0.01, 250).metra, 2);
});

test('φινίρισμα: το ελάχιστο εμβαδό όψης είναι παράμετρος', () => {
  // δάπεδο 3×2 μ., λεπτό στο y, με ψιλές όψεις ±y· πλάκα από κάτω χωρίς όψεις ±y
  const dapedo = { id: 1, bb: [0, 3, 0, 3, 3.02, 2], finirisma: true, vasi: false, ep: [1, 1, 0.04, 0.04, 1, 1] };
  const plaka = { id: 2, bb: [0, 2.8, 0, 3, 3, 2], finirisma: false, vasi: true, ep: [1, 1, 0, 0, 1, 1] };
  assert.equal(kalymmenaFinirismata([dapedo, plaka]).has(1), true);
  assert.equal(kalymmenaFinirismata([dapedo, plaka], { ...PROEPILOGES_FINIRISMATOS, elaxistoEmvadoOpsis: 0.01 }).has(1), false);
});
