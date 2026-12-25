// 3D-ΟΡΟΦ-01 (#220) — αχνές πίσω ακμές των ορόφων από πάνω: καθαρή λογική (χωρίς three.js / DOM).
// 3D-ΟΡΟΦ-02 (#279) — Ghost Story: οι ακμές των φορτωμένων ορόφων από πάνω, προφόρτωση, κλικ με ακτίνα.
// 3D-ΟΡΟΦ-03 (#331) — ΕΝΑΣ όροφος-φάντασμα (πάνω / κάτω / κλειστό), πολύ αχνός, μόνο κύριες ακμές, χωρίς γέμισμα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
import {
  yperkeimenoi, embado, katharoPerigramma, perigrammaOrofou, stathmesOrofou, pisoAkmes, grammesFantasmatos,
  apostasiTmimatos, kontinotero, ORIO_KATOPSIS, fantasmata, giaProfortosi, eidosFantasmatos,
  orofoiFantasmatos, kyriesAkmes, KYRIES, GHOST,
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
    THREE, canvas, camera, r: { fantasmataTropos: 'panw' }, signal: new AbortController().signal,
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

test('fantasmata (module): μόνο ο όροφος ακριβώς ΠΑΝΩ από τον τρέχοντα· κανένας με «all», στον τελευταίο ή σε κάτοψη από πάνω', () => {
  const { ctx, f, kare } = neoCtx();
  koita(ctx.camera, [-20, 25, 20]);
  kare();
  assert.deepEqual([...new Set(f.tmimata.map(t => t.id))], ['1'], '3D-ΟΡΟΦ-03: ένας, όχι όλοι από πάνω');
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
  ctx.orofos = '1'; kare();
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

// ---------------------------------------------------------------- 3D-ΟΡΟΦ-02 (#279): Ghost Story

test('giaProfortosi: οι όροφοι από πάνω που λείπουν, ο κοντινότερος πρώτα, χωρίς όσους απέτυχαν', () => {
  const FL = new Map([['2', {}]]);
  assert.deepEqual(giaProfortosi(['1', '2', '3'], FL), ['1', '3']);
  assert.deepEqual(giaProfortosi(['1', '2', '3'], FL, new Set(['1'])), ['3']);
  assert.deepEqual(giaProfortosi([], FL), []);
  assert.deepEqual(giaProfortosi(null, FL), []);
});

test('eidosFantasmatos: όλες οι ακμές μόνο για φορτωμένο όροφο με έτοιμες ακμές, όχι στην ελαφριά λειτουργία', () => {
  assert.equal(eidosFantasmatos({ fortomenos: true, etoimo: true }), 'akmes');
  assert.equal(eidosFantasmatos({ fortomenos: true, etoimo: true, elafry: true }), 'perigramma');
  assert.equal(eidosFantasmatos({ fortomenos: true, etoimo: false }), 'perigramma');
  assert.equal(eidosFantasmatos({ fortomenos: false, etoimo: true }), 'perigramma');
  assert.equal(eidosFantasmatos(), 'perigramma');
});

/** Φορτωμένος όροφος: ένα κουτί 10×3×10 στη στάθμη του (όπως το ευρετήριο του neoCtx). */
function orofosMeKouti(id) {
  const y = 3 * Number(id), group = new THREE.Group();
  const o = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10)); o.position.set(5, y + 1.5, -5);
  const tz = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); tz.userData.tzami = true;
  group.add(o, tz); group.updateMatrixWorld(true);
  return { id, group, meshes: [o, tz], feats: [], kat: {} };
}
/** emfanisi με μόνο το akmesOrofou: μετρά πόσες φορές ζητήθηκαν ακμές και κρατά τη γεωμετρία στον όροφο (όπως το αληθινό). */
function psevtikiEmfanisi() {
  const e = { kliseis: 0, akmesOrofou(r) { e.kliseis++; if (!r.akmes) { const g = new THREE.EdgesGeometry(r.meshes[0].geometry, 25); g.applyMatrix4(r.meshes[0].matrixWorld); r.akmes = { geometry: g }; } return r.akmes.geometry; } };
  return e;
}

test('Ghost Story: ο φορτωμένος όροφος από πάνω με τις ακμές του (ένα πέρασμα, χωρίς γέμισμα), ο αφόρτωτος με περίγραμμα· ακμές μία φορά', () => {
  const { ctx, f, kare } = neoCtx();
  ctx.orofos = '1';
  ctx.emfanisi = psevtikiEmfanisi();
  const r2 = orofosMeKouti('2'); r2.akmes = null; ctx.emfanisi.akmesOrofou(r2); ctx.emfanisi.kliseis = 0;   // ακμές έτοιμες από την προβολή
  ctx.FL.set('2', r2);
  koita(ctx.camera, [-20, 25, 20]);
  assert.equal(kare(), 1, 'μόνο οι ακμές: κανένα γέμισμα, κανένα δεύτερο πέρασμα');
  assert.deepEqual(f.meAkmes, ['2']);
  assert.deepEqual(f.tmimata, []);
  kare(); kare();
  assert.equal(ctx.emfanisi.kliseis, 1, 'οι ακμές του ορόφου ζητούνται μία φορά (cache), όχι ανά καρέ');
  // ελαφριά λειτουργία / κίνηση χωρίς ακμές: πίσω στο φτηνό περίγραμμα
  ctx.xorisAkmes = true;
  assert.equal(kare(), 1);
  assert.deepEqual(f.meAkmes, []);
  assert.deepEqual([...new Set(f.tmimata.map(t => t.id))], ['2']);
  ctx.xorisAkmes = false;
  // κάτοψη από πάνω, «all», τελευταίος όροφος: τίποτα
  koita(ctx.camera, [5, 40, -5.0001]); assert.equal(kare(), 0);
  koita(ctx.camera, [-20, 25, 20]);
  ctx.leitourgia = 'all'; assert.equal(kare(), 0); ctx.leitourgia = 'upto';
  // άλλαξε το μοντέλο: νέος όροφος 2 → οι ακμές ξαναζητούνται, του παλιού πετιούνται
  ctx.FL.set('2', orofosMeKouti('2'));
  assert.equal(kare(), 1, 'οι ακμές του νέου ορόφου δεν υπάρχουν ακόμη: περίγραμμα ως την αδράνεια');
  f.katastrofi();
});

test('Ghost Story: ακμές που ανανεώθηκαν μετά από κίνηση → νέο φάντασμα, μία φορά', () => {
  const { ctx, f, kare } = neoCtx();
  ctx.orofos = '1'; ctx.emfanisi = psevtikiEmfanisi();
  const r2 = orofosMeKouti('2'); r2.akmes = null; ctx.emfanisi.akmesOrofou(r2);
  ctx.FL.set('2', r2); koita(ctx.camera, [-20, 25, 20]);
  kare(); kare(); const prin = ctx.emfanisi.kliseis;
  r2.akmes = { geometry: r2.akmes.geometry.clone().translate(0, 0.5, 0) };
  kare(); kare(); assert.equal(ctx.emfanisi.kliseis, prin + 1);
  assert.deepEqual(f.meAkmes, ['2']);
  f.katastrofi();
});

test('Ghost Story: ακμές που δεν υπάρχουν ακόμη φτιάχνονται όταν ηρεμεί η εικόνα, όχι μέσα στο καρέ', () => {
  const { ctx, f, kare } = neoCtx();
  const oura = [];
  ctx.orofos = '1';
  ctx.otanIremei = fn => oura.push(fn);
  ctx.emfanisi = psevtikiEmfanisi();
  ctx.FL.set('2', orofosMeKouti('2'));
  koita(ctx.camera, [-20, 25, 20]);
  assert.equal(kare(), 1);
  assert.equal(ctx.emfanisi.kliseis, 0);
  kare();
  assert.equal(oura.length, 1, 'μία αίτηση ανά όροφο, όχι ανά καρέ');
  oura.shift()();
  assert.equal(ctx.emfanisi.kliseis, 1);
  assert.equal(kare(), 1);
  assert.deepEqual(f.meAkmes, ['2']);
});

test('Ghost Story: κλικ με ακτίνα στον όγκο του φαντάσματος → μετάβαση· στοιχείο του μοντέλου μπροστά → προτεραιότητα', () => {
  const { ctx, f, kare, allages } = neoCtx();
  ctx.orofos = '1';
  ctx.emfanisi = psevtikiEmfanisi();
  const r2 = orofosMeKouti('2'); ctx.emfanisi.akmesOrofou(r2);
  ctx.FL.set('2', r2);
  ctx.camera.zoom = 1 / 15;   // θέαση ~40 × 30 μ.: όλο το κτίριο στην οθόνη
  koita(ctx.camera, [-20, 25, 20]);
  kare();
  const v = new THREE.Vector3(5, 7.5, -5).project(ctx.camera), x = (v.x + 1) / 2 * 800, y = (1 - v.y) / 2 * 600;
  assert.equal(f.ston(x, y), '2', 'μέσα στον όγκο του ορόφου, όχι μόνο πάνω σε ακμή');
  assert.equal(f.ston(-500, -500), null);
  ctx.ndc = () => ({ x: 0, y: 0 }); ctx.aktina = () => [{ k: '1:0' }];
  assert.equal(f.klik(x, y), false);
  ctx.aktina = () => [];
  assert.equal(f.klik(x, y), true);
  assert.deepEqual(allages, [['2', 'upto']]);
});

test('Ghost Story: προφόρτωση μόνο με fantasmataFortosi: true, ένας ένας, κρυφοί· όχι από προεπιλογή ή χωρίς φαντάσματα', async () => {
  const { ctx, f } = neoCtx();
  ctx.r.fantasmataFortosi = true;
  const fortoseis = [], ekkremoun = [];
  ctx.otanIremei = fn => fn();
  ctx.oratoi = () => ['0'];
  ctx.fortoseOrofo = id => {
    fortoseis.push(id);
    const rec = orofosMeKouti(id); ctx.FL.set(id, rec);
    return new Promise(res => ekkremoun.push(() => { for (const h of ctx.anaFortosi) h(rec); res(rec); }));
  };
  f.api(true);
  assert.deepEqual(fortoseis, ['1'], 'μόνο ο όροφος ακριβώς από πάνω');
  f.api(true);
  assert.deepEqual(fortoseis, ['1'], 'όχι δεύτερη παράλληλη φόρτωση');
  ekkremoun.shift()();
  await new Promise(r => setTimeout(r, 0));
  assert.equal(ctx.FL.get('1').group.visible, false, 'ο προφορτωμένος όροφος δεν φαίνεται στο μοντέλο');
  assert.deepEqual(fortoseis, ['1'], 'κανένας άλλος από πάνω (3D-ΟΡΟΦ-03: ένα φάντασμα)');
  ctx.orofos = '1'; f.api(true);
  assert.deepEqual(fortoseis, ['1', '2'], 'στον επόμενο όροφο: ο δικός του από πάνω');
  ekkremoun.shift()();
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(fortoseis, ['1', '2']);
  // αποτυχία: δεν ξαναδοκιμάζει σε βρόχο
  const b = neoCtx(), kl = [];
  b.ctx.otanIremei = fn => fn(); b.ctx.r.fantasmataFortosi = true;
  b.ctx.fortoseOrofo = id => { kl.push(id); return Promise.reject(new Error('x')); };
  b.f.api(true);
  await new Promise(r => setTimeout(r, 0));
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(kl, ['1']);
  // απενεργοποιημένα: από προεπιλογή (καμία επιπλέον κίνηση στο Spark) και με false
  const c = neoCtx(), kc = [];
  c.ctx.otanIremei = fn => fn();
  c.ctx.fortoseOrofo = id => { kc.push(id); return Promise.resolve(); };
  c.f.api(true);
  c.ctx.r.fantasmataFortosi = false; c.f.api(true);
  c.f.api(false); c.ctx.r.fantasmataFortosi = true; c.f.api(false);
  assert.deepEqual(kc, []);
  f.katastrofi();
});

// ---------------------------------------------------------------- 3D-ΟΡΟΦ-03 (#331): ένα φάντασμα, πολύ αχνό, κύριες ακμές

test('orofoiFantasmatos: ένας όροφος το πολύ· πάνω (προεπιλογή), κάτω μόνο όταν δεν φαίνεται, κλειστό', () => {
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'upto'), ['2']);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'one', 'panw'), ['2']);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '3', 'upto'), [], 'τελευταίος: τίποτα από πάνω');
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'one', 'kato'), ['0']);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'upto', 'kato'), [], '«ως εδώ»: ο από κάτω φαίνεται ήδη');
  assert.deepEqual(orofoiFantasmatos(SEIRA, '-1', 'one', 'kato'), []);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'upto', 'off'), []);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'all'), []);
  assert.deepEqual(orofoiFantasmatos(SEIRA, 'x', 'upto'), []);
  assert.deepEqual(orofoiFantasmatos(SEIRA, '1', 'upto', 'κάτι'), []);
});

/** Ακμές όπως του akmes.js: 2 σημεία ανά ακμή, k1 / k2 Int8 (4 ανά σημείο), megethos / pyknotita ανά σημείο. */
function akmesProvolis(lista) {
  const n = lista.length, ap = { thesi: new Float32Array(n * 6), k1: new Int8Array(n * 8), k2: new Int8Array(n * 8), megethos: new Float32Array(n * 2), pyknotita: new Float32Array(n * 2) };
  lista.forEach(({ a, b, n1, n2 = [0, 0, 0], meg = 3, pykn = 0.5 }, i) => {
    ap.thesi.set([...a, ...b], i * 6);
    for (let j = 0; j < 2; j++) {
      ap.k1.set([...n1.map(x => Math.round(x * 127)), 0], (i * 2 + j) * 4); ap.k2.set([...n2.map(x => Math.round(x * 127)), 0], (i * 2 + j) * 4);
      ap.megethos[i * 2 + j] = meg; ap.pyknotita[i * 2 + j] = pykn;
    }
  });
  return ap;
}

test('kyriesAkmes: γωνία ≥ 30°, άκρα φύλλων, όχι μικρά στοιχεία, όχι πυκνές παράλληλες· ό,τι πεδίο λείπει δεν φιλτράρει', () => {
  const s = Math.sin(20 * Math.PI / 180), c = Math.cos(20 * Math.PI / 180);
  const ak = akmesProvolis([
    { a: [0, 0, 0], b: [1, 0, 0], n1: [0, 1, 0], n2: [1, 0, 0] },        // γωνία κουτιού 90°: μένει
    { a: [0, 1, 0], b: [1, 1, 0], n1: [0, 1, 0], n2: [s, c, 0] },        // 20°: τριγωνοποίηση καμπύλης, φεύγει
    { a: [0, 2, 0], b: [1, 2, 0], n1: [0, 0, 1] },                        // άκρο φύλλου: μένει
    { a: [0, 3, 0], b: [1, 3, 0], n1: [0, 1, 0], n2: [1, 0, 0], meg: 0.2 },    // μικρό στοιχείο (πόμολο): φεύγει
    { a: [0, 4, 0], b: [1, 4, 0], n1: [0, 1, 0], n2: [1, 0, 0], pykn: 0.03 },  // κάγκελα / περσίδες: φεύγει
  ]);
  assert.deepEqual([...kyriesAkmes(ak)], [0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 2, 0]);
  assert.equal(kyriesAkmes(ak, { ...KYRIES, gonia: 10 }).length / 6, 3, 'με μικρότερο όριο μένει και η καμπύλη');
  assert.equal(kyriesAkmes({ thesi: ak.thesi }).length / 6, 5, 'χωρίς κάθετα / μέγεθος / πυκνότητα: όλες');
  assert.equal(kyriesAkmes({ thesi: new Float32Array(0) }).length, 0);
  assert.ok(GHOST.akmes <= 0.15, 'πολύ αχνές γραμμές');
});

test('3D-ΟΡΟΦ-03 (module): οι ακμές του φαντάσματος είναι μόνο οι κύριες, αχνές, χωρίς εγγραφή βάθους· τρόπος πάνω / κάτω / κλειστό', () => {
  const { ctx, f, rr, kare } = neoCtx();
  const sk = [];
  const arxiko = rr.render; rr.render = (s, c) => { sk.push(s); arxiko(s, c); };
  ctx.orofos = '1';
  const r2 = orofosMeKouti('2');
  const ak = akmesProvolis([
    { a: [0, 6, 0], b: [10, 6, 0], n1: [0, 1, 0], n2: [0, 0, 1] },
    { a: [0, 7, 0], b: [10, 7, 0], n1: [0, 0, 1], n2: [0, 0.1, 0.995] },
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(ak.thesi, 3));
  for (const [n, a, d] of [['k1', ak.k1, 4], ['k2', ak.k2, 4], ['megethos', ak.megethos, 1], ['pykn', ak.pyknotita, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, d, d === 4));
  r2.akmes = { geometry: g };
  ctx.emfanisi = { akmesOrofou: r => r.akmes.geometry };
  ctx.FL.set('2', r2);
  koita(ctx.camera, [-20, 25, 20]);
  assert.equal(kare(), 1);
  const ls = sk[0].children.find(o => o.visible);
  assert.equal(ls.geometry.getAttribute('position').count, 2, 'μία κύρια ακμή από τις δύο');
  assert.equal(ls.material.depthWrite, false);
  assert.ok(ls.material.opacity <= 0.15);
  assert.equal(f.tropos(), 'panw');
  f.tropos('off'); assert.equal(kare(), 0); assert.deepEqual(f.meAkmes, []);
  f.tropos('kato'); ctx.leitourgia = 'one'; assert.equal(kare(), 1); assert.deepEqual([...new Set(f.tmimata.map(t => t.id))], ['0']);
  ctx.leitourgia = 'upto'; assert.equal(kare(), 0, '«ως εδώ»: ο από κάτω φαίνεται ήδη');
  f.tropos('άκυρο'); assert.equal(f.tropos(), 'kato');
  const b = neoCtx(); b.ctx.r.fantasmataTropos = 'off';
  // το neoCtx φτιάχνει το module πριν από τη ρύθμιση: νέο module με τη ρύθμιση από την αρχή
  const b2 = fantasmata({ ...b.ctx, metaSxediasi: [], anaFortosi: [] });
  assert.equal(b2.tropos(), 'off');
  f.katastrofi(); b2.katastrofi();
});

test('3D-ΟΡΟΦ-04: χωρίς ρύθμιση ο αχνός όροφος είναι ΚΛΕΙΣΤΟΣ (όπως η απομόνωση του Revit)· ανοίγει με tropos()', () => {
  const { ctx, f: palio, kare } = neoCtx();
  palio.katastrofi();
  ctx.r = {}; ctx.metaSxediasi.length = 0;
  const f = fantasmata(ctx);
  koita(ctx.camera, [-20, 25, 20]);
  assert.equal(f.tropos(), 'off');
  assert.equal(kare(), 0);
  assert.deepEqual(f.tmimata, []);
  f.tropos('panw');
  assert.equal(kare(), 1);
  assert.deepEqual([...new Set(f.tmimata.map(t => t.id))], ['1']);
  f.katastrofi();
});
