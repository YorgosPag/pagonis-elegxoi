// 3D-ΟΡΟΦ-01 (#220) — αχνές πίσω ακμές των ορόφων από πάνω: καθαρή λογική (χωρίς three.js / DOM).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
import {
  yperkeimenoi, embado, katharoPerigramma, perigrammaOrofou, stathmesOrofou, pisoAkmes, grammesFantasmatos,
  apostasiTmimatos, kontinotero, ORIO_KATOPSIS, fantasmata,
} from '../../public/v3/fantasmata.js';

const THREE = await import('three');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');

const SEIRA = ['-1', '0', '1', '2', '3'];
// τετράγωνο 10×10 στην κάτοψη, αριστερόστροφα: ακμές 0 νότια (y=0), 1 ανατολική (x=10), 2 βόρεια (y=10), 3 δυτική (x=0)
const TETR = [[0, 0], [10, 0], [10, 10], [0, 10]];

test('yperkeimenoi: οι όροφοι πάνω από τον τρέχοντα, κανένας με «all» ή άγνωστο όροφο', () => {
  assert.deepEqual(yperkeimenoi(SEIRA, '1', 'upto'), ['2', '3']);
  assert.deepEqual(yperkeimenoi(SEIRA, '1', 'one'), ['2', '3']);
  assert.deepEqual(yperkeimenoi(SEIRA, '3', 'upto'), []);
  assert.deepEqual(yperkeimenoi(SEIRA, '1', 'all'), []);
  assert.deepEqual(yperkeimenoi(SEIRA, 'x', 'upto'), []);
  assert.deepEqual(yperkeimenoi(SEIRA, 0, 'upto'), ['1', '2', '3']);
});

test('katharoPerigramma: αριστερόστροφο, πετά άκυρα σημεία, null χωρίς επιφάνεια', () => {
  const dex = [...TETR].reverse();
  assert.ok(embado(dex) < 0);
  assert.ok(embado(katharoPerigramma(dex)) > 0);
  assert.deepEqual(katharoPerigramma([[0, 0], null, [1, 0], [NaN, 1], [1, 1]]), [[0, 0], [1, 0], [1, 1]]);
  assert.equal(katharoPerigramma([[0, 0], [1, 1], [2, 2]]), null);
  assert.equal(katharoPerigramma(null), null);
});

test('perigrammaOrofou: πρώτα το IFC, μετά τα στοιχεία του φορτωμένου ορόφου, αλλιώς το κουτί του ευρετηρίου', () => {
  const fo = { id: '2', bbox: [0, 6, -10, 10, 9, 0] };
  const b = perigrammaOrofou(fo);
  assert.equal(b.apo, 'bbox');
  assert.equal(b.poly.length, 4);
  assert.ok(embado(b.poly) > 0);
  // σχήμα Γ από δύο στοιχεία: το κυρτό περίβλημα κόβει τη γωνία που λείπει (5 κορυφές, όχι το ορθογώνιο)
  const feats = [{ bb: [0, 6, -4, 10, 9, 0] }, { bb: [0, 6, -10, 4, 9, -4] }, {}, { bb: 'x' }];
  const s = perigrammaOrofou(fo, feats);
  assert.equal(s.apo, 'stoixeia');
  assert.equal(s.poly.length, 5);
  assert.ok(Math.abs(embado(s.poly)) < 100);
  const ifc = perigrammaOrofou({ ...fo, perigramma: [[0, 0], [0, 5], [5, 5], [5, 0]] }, feats);
  assert.equal(ifc.apo, 'ifc');
  assert.ok(embado(ifc.poly) > 0);
  assert.equal(perigrammaOrofou({ id: '9' }), null);
});

test('stathmesOrofou: κάτω η στάθμη L (αλλιώς το κουτί), πάνω η κορυφή του κουτιού', () => {
  assert.deepEqual(stathmesOrofou({ stathmes: { L: 6.2 }, bbox: [0, 6, 0, 1, 9.3, 1] }), { y0: 6.2, y1: 9.3 });
  assert.deepEqual(stathmesOrofou({ bbox: [0, 6, 0, 1, 9.3, 1] }), { y0: 6, y1: 9.3 });
  assert.deepEqual(stathmesOrofou({ stathmes: { L: 3 } }), { y0: 3, y1: 6 });
  assert.equal(stathmesOrofou({}), null);
});

test('pisoAkmes: ορθογραφική — πίσω είναι οι πλευρές που κοιτούν μακριά από την κάμερα', () => {
  // κάμερα νοτιοδυτικά, κοιτά βορειοανατολικά και κάτω: στο 3D (x, y, z) = (1, −1, −1) (z = −y της κάτοψης)
  const k = [1, -1, -1].map(v => v / Math.sqrt(3));
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: k, thesi: null }), [false, true, true, false]);   // ανατολική + βόρεια
  // κάμερα νότια, κοιτά βόρεια: πίσω μόνο η βόρεια (οι πλάγιες είναι κάθετες στη ματιά: όχι)
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: [0, -0.7071, -0.7071], thesi: null }), [false, false, true, false]);
});

test('pisoAkmes: καθαρή κάτοψη από πάνω (ή σχεδόν) → καμία πίσω πλευρά', () => {
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: [0, -1, 0], thesi: null }), [false, false, false, false]);
  const s = ORIO_KATOPSIS * 0.9;
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: [s, -Math.sqrt(1 - s * s), 0], thesi: [5, 5] }), [false, false, false, false]);
});

test('pisoAkmes: προοπτική — η ματιά προς το μέσο κάθε ακμής από τη θέση της κάμερας', () => {
  const k = [0, -0.7071, -0.7071];
  // κάμερα νότια, στο μέσο: η βόρεια πίσω, και οι πλάγιες (φαίνονται από μέσα, όπως σε κάθε προοπτική)· μπροστά μόνο η νότια
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: k, thesi: [5, -20] }), [false, true, true, true]);
  // κάμερα νοτιοανατολικά, έξω από το πλάτος του: η ανατολική βλέπεται από έξω (μπροστινή)
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: k, thesi: [20, -20] }), [false, false, true, true]);
  // κάμερα πάνω από το κέντρο, λοξή ματιά: από μέσα όλες οι εξωτερικές πλευρές κοιτούν μακριά
  assert.deepEqual(pisoAkmes(TETR, { kateythynsi: k, thesi: [5, 5] }), [true, true, true, true]);
  assert.deepEqual(pisoAkmes([], { kateythynsi: k }), []);
  assert.deepEqual(pisoAkmes(TETR, null), [false, false, false, false]);
});

test('grammesFantasmatos: πίσω ακμές στη στάθμη, κατακόρυφες στις κορυφές τους χωρίς διπλές, x / −y της κάτοψης', () => {
  const piso = [false, true, true, false];   // ανατολική + βόρεια: κορυφές 1, 2, 3
  const g = grammesFantasmatos(TETR, piso, 6, 9);
  assert.equal(g.length, (2 + 3) * 6);
  assert.deepEqual(g.slice(0, 6), [10, 6, 0, 10, 6, -10]);   // ανατολική, κάτοψη y 0..10 → z 0..−10
  const kat = [];
  for (let i = 0; i < g.length; i += 6) if (g[i + 1] !== g[i + 4]) kat.push([g[i], g[i + 2]]);
  assert.deepEqual(kat.sort(), [[0, -10], [10, -10], [10, 0]].sort());
  assert.ok(!g.some(v => Object.is(v, -0)), 'ποτέ −0');
  const meTavani = grammesFantasmatos(TETR, piso, 6, 9, { pano: true });
  assert.equal(meTavani.length, (4 + 3) * 6);
  assert.deepEqual(grammesFantasmatos(TETR, [false, false, false, false], 6, 9), []);
});

test('kontinotero: το κοντινότερο τμήμα της οθόνης μέσα στο όριο, αλλιώς null', () => {
  assert.equal(apostasiTmimatos([5, 3], [0, 0], [10, 0]), 3);
  assert.equal(apostasiTmimatos([-4, 3], [0, 0], [10, 0]), 5);
  assert.equal(apostasiTmimatos([3, 4], [0, 0], [0, 0]), 5);
  const t = [{ id: '2', a: [0, 0], b: [100, 0] }, { id: '3', a: [0, 10], b: [100, 10] }];
  assert.deepEqual(kontinotero(t, [50, 3], 6), { id: '2', d: 3 });
  assert.equal(kontinotero(t, [50, 7], 6).id, '3');
  assert.equal(kontinotero(t, [50, 30], 6), null);
  assert.equal(kontinotero([], [0, 0], 6), null);
});

/** Τρεις όροφοι 10×10 (κάτοψη x 0..10, y 0..10 → z 0..−10), στάθμες 0 / 3 / 6, και viewer με μόνο τα απαραίτητα. */
function neoCtx() {
  const euretirio = { orofoi: [0, 1, 2].map(i => ({ id: String(i), onoma: `${i}ος όροφος`, stathmes: { L: 3 * i }, bbox: [0, 3 * i, -10, 10, 3 * i + 3, 0] })) };
  const kam = kameres(), camera = kam.orthografiki; valeAnalogia(kam, 4 / 3);
  const gegonota = [], allages = [], ftiaxtike = [];
  const canvas = Object.assign(new EventTarget(), { style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const ctx = {
    THREE, canvas, camera, r: {}, signal: new AbortController().signal,
    ev: { emit: (t, d) => gegonota.push([t, d]), on: () => () => {} },
    SEIRA: ['0', '1', '2'], flo: id => euretirio.orofoi.find(o => o.id === String(id)), FL: new Map(),
    orofos: '0', leitourgia: 'upto', metaSxediasi: [], anaFortosi: [], zitaSxediasi() {},
    xromata: () => ({ fantasma: '#8b95a1', melani: '#111111', fonto: '#ffffff' }),
    valeOrofo(id, l) { allages.push([id, l]); this.orofos = id; },
  };
  const rr = { clippingPlanes: ['τομή'], autoClear: true, render: (s, c) => ftiaxtike.push(s) };
  const f = fantasmata(ctx);
  const kare = () => { ftiaxtike.length = 0; for (const m of ctx.metaSxediasi) m(rr); return ftiaxtike.length; };
  return { ctx, f, rr, kare, gegonota, allages };
}
const koita = (cam, apo, pros = [5, 3, -5]) => { cam.position.set(...apo); cam.lookAt(...pros); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };

test('fantasmata (module): λοξή ματιά → γραμμές των ορόφων από πάνω, χωρίς τα επίπεδα τομής, που μετά επανέρχονται', () => {
  const { ctx, rr, kare } = neoCtx();
  koita(ctx.camera, [-20, 25, 20]);
  assert.equal(kare(), 1);
  assert.deepEqual(rr.clippingPlanes, ['τομή']);
  assert.equal(rr.autoClear, true);
});

test('fantasmata (module): μόνο οι όροφοι ΠΑΝΩ από τον τρέχοντα· κανένας με «all», στον τελευταίο ή σε κάτοψη από πάνω', () => {
  const { ctx, f, kare } = neoCtx();
  koita(ctx.camera, [-20, 25, 20]);
  kare();
  assert.deepEqual([...new Set(f.tmimata.map(t => t.id))], ['1', '2']);
  // κάμερα νοτιοδυτικά (x < 0, z > 0): πίσω είναι η ανατολική (x = 10) και η βόρεια (z = −10) πλευρά
  assert.ok(f.tmimata.every(t => [t.a, t.b].every(p => p[0] === 10 || p[2] === -10)));
  ctx.leitourgia = 'all'; assert.equal(kare(), 0); assert.equal(f.tmimata.length, 0);
  ctx.leitourgia = 'upto'; ctx.orofos = '2'; assert.equal(kare(), 0);
  ctx.orofos = '0'; koita(ctx.camera, [5, 40, -5.0001]); assert.equal(kare(), 0);
  f.api(false); koita(ctx.camera, [-20, 25, 20]); assert.equal(kare(), 0); assert.equal(f.api(), false);
  f.api(true); assert.equal(kare(), 1);
});

test('fantasmata (module): κλικ πάνω σε φάντασμα → μετάβαση στον όροφο (ίδια λειτουργία)· στο κενό → τίποτα', () => {
  const { ctx, f, kare, gegonota, allages } = neoCtx();
  koita(ctx.camera, [-20, 25, 20]);
  kare();
  const t = f.tmimata.find(x => x.id === '2'), v = new THREE.Vector3(...t.a).add(new THREE.Vector3(...t.b)).multiplyScalar(0.5).project(ctx.camera);
  const x = (v.x + 1) / 2 * 800, y = (1 - v.y) / 2 * 600;
  assert.equal(f.ston(x, y), '2');
  assert.equal(f.klik(-500, -500), false);
  // στοιχείο του μοντέλου κάτω από τον δείκτη: προτεραιότητα στην επιλογή του, όχι στο φάντασμα
  ctx.ndc = () => ({ x: 0, y: 0 }); ctx.aktina = () => [{ k: '1:0' }];
  assert.equal(f.ston(x, y), null);
  assert.equal(f.klik(x, y), false);
  ctx.aktina = () => [];
  assert.deepEqual(allages, []);
  assert.equal(f.klik(x, y), true);
  assert.deepEqual(allages, [['2', 'upto']]);
  assert.deepEqual(gegonota.at(-1), ['fantasma', { orofos: '2' }]);
});
