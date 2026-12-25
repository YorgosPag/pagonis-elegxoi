// Μετά από κίνηση: ακμές, γέμισμα τομής, περίγραμμα και μέτρηση στη νέα θέση του κινητού, μόνο όπου κάτι κινήθηκε.
// Συνθετικά στοιχεία (ADR-0007), πραγματικό three του vendor, χωρίς WebGL.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const A = await import('../../public/v3/arthroseis.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');

const H = 2, VIMA = 0.5;
const ROLL = { JointType: 'ROLL', AxisLocation: [0, H, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: H, DefaultValue: 0, Mode: 'ANOIGMA' };
const arthrosi = A.apoPedioArth({ arth: [ROLL] })[0].arthrosi;
const TOIXOS = 0, STOIVA = 1, FYLLO = 2;

function vapse(o, id, kleisto) {
  o.geometry.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count).fill(id), 1));
  o.userData = { kleisto, orofos: '0', ids: [id], vasiko: { userData: { yliko_rgb: '#cc0000' } } };
  o.updateMatrixWorld(true);
  return o;
}
/** Όροφος: τοίχος που μένει ακίνητος, στοίβα ρολού (αντίτυπα, 0–2 μ.) και ένα φυλλαράκι του μοντέλου που τυλίγεται. */
function orofos({ kleisto = true } = {}) {
  const yl = () => new THREE.MeshLambertMaterial();
  const toixos = vapse(new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1).translate(-5, 1.5, 0), yl()), TOIXOS, true);
  const stoiva = vapse(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.4, 0.1).translate(0.5, H + 0.2, 0), yl(), 4), STOIVA, kleisto);
  const fyllo = vapse(new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.1).translate(5, 0.7, 0), yl()), FYLLO, kleisto);
  const sto = A.elegktisStoivas({ THREE, mesh: stoiva, arthrosi, vima: VIMA }); sto.thesi(0);
  const rec = {
    id: '0', group: new THREE.Group(), meshes: [toixos, stoiva, fyllo], kat: new KatastasiStoixeion(3),
    feats: [{ bb: [-5.5, 0, -0.5, -4.5, 3, 0.5] }, { bb: [0, 0, -0.05, 1, H, 0.05] }, { bb: [4.5, 0.5, -0.05, 5.5, 0.9, 0.05] }],
  };
  const kin = A.elegktisKinisis({ THREE, meshes: [fyllo], kinita: [{ index: FYLLO, gid: 'GID-F', arthrosi }] });
  return { rec, sto, kin, toixos, stoiva, fyllo };
}
/** Έκταση του στοιχείου `id` σε μια γεωμετρία που κρατά το στοιχείο στο `fid`. */
const ektasi = (geo, id) => {
  const p = geo.getAttribute('position'), f = geo.getAttribute('fid'), k = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < f.count; i++) if (f.getX(i) === id) k.expandByPoint(v.fromBufferAttribute(p, i));
  return k;
};
const konta = (a, b, m = '') => assert.ok(Math.abs(a - b) < 1e-4, `${m} ${a} ≠ ${b}`);
const ctxNeo = extra => ({ r: {}, xromaEpilogis: { value: new THREE.Color('#ff8800') }, camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, oratotita: { apomonosi: false }, ev: { emit() {} }, emfanisi: { api: () => 'skiasi' }, FL: new Map(), zitaSxediasi() {}, ...extra });
const orizontio = y => new THREE.Plane(new THREE.Vector3(0, -1, 0), y);

test('έκδοση: ανεβαίνει μόνο στο πλέγμα που κινήθηκε, και μόνο όταν άλλαξε θέση', () => {
  const { rec, sto, toixos, stoiva } = orofos();
  const e0 = A.ekdosiOrofou(rec);
  sto.thesi(0); assert.equal(A.ekdosiOrofou(rec), e0, 'ίδια θέση: τίποτα');
  sto.thesi(0.5); assert.ok(A.ekdosiOrofou(rec) > e0);
  assert.equal(A.ekdosiKinisis(toixos), 0); assert.ok(A.ekdosiKinisis(stoiva) > 0);
  assert.equal(A.ekdosiOrofou(undefined), 0);
});

test('έκδοση: και στα φυλλαράκια του μοντέλου, μία αύξηση ανά πραγματική κίνηση', () => {
  const { kin, fyllo } = orofos();
  kin.thesi(0); assert.equal(A.ekdosiKinisis(fyllo), 0, 'η αρχική θέση δεν είναι κίνηση');
  kin.thesi(0.5); assert.equal(A.ekdosiKinisis(fyllo), 1);
  kin.thesi(0.5); assert.equal(A.ekdosiKinisis(fyllo), 1, 'ίδια θέση');
  kin.thesi(0); assert.equal(A.ekdosiKinisis(fyllo), 2);
});

test('ακμές: ακολουθούν το ρολό στο 0, 50 και 100 %· στο 100 % καμία ακμή στη θέση της κλειστής κουρτίνας', () => {
  const { rec, sto, kin } = orofos(), ctx = ctxNeo({ FL: new Map([['0', rec]]) });
  const e = ctx.emfanisi = emfanisi(ctx);
  e.efarmogi();
  const akmes = rec.akmes, arxiki = akmes.geometry;
  assert.ok(akmes?.isLineSegments); konta(ektasi(arxiki, STOIVA).min.y, 0, 'κλειστό');
  assert.equal(e.ananeosi(rec), false, 'τίποτα δεν κινήθηκε'); assert.equal(akmes.geometry, arxiki, 'καμία νέα γεωμετρία');
  let petaxe = 0; arxiki.addEventListener('dispose', () => petaxe++);
  sto.thesi(0.5); kin.thesi(0.25);
  assert.equal(e.ananeosi(rec), true);
  assert.equal(rec.akmes, akmes, 'ίδιο αντικείμενο: υλικό και ορατότητα μένουν'); assert.equal(petaxe, 1, 'η παλιά γεωμετρία ελευθερώθηκε');
  konta(ektasi(akmes.geometry, STOIVA).min.y, 1, 'μισό ρολό'); konta(ektasi(akmes.geometry, FYLLO).min.y, 1, 'φυλλαράκι του μοντέλου');
  const toixos = rec.akmesPlegmaton.get(rec.meshes[TOIXOS]);
  sto.thesi(1); e.ananeosi(rec);
  assert.ok(ektasi(akmes.geometry, STOIVA).isEmpty(), 'ανοιχτό: καμία ακμή');
  assert.equal(rec.akmesPlegmaton.get(rec.meshes[TOIXOS]), toixos, 'ο ακίνητος τοίχος δεν ξαναϋπολογίστηκε');
  konta(ektasi(akmes.geometry, TOIXOS).max.y, 3, 'ο τοίχος μένει');
  sto.thesi(0); e.ananeosi(rec); konta(ektasi(akmes.geometry, STOIVA).min.y, 0, 'κλείνει ξανά');
});

for (const kleisto of [true, false]) test(`τομή (${kleisto ? 'κλειστά' : 'ανοιχτά'} στερεά): γέμισμα και περίγραμμα μόνο όπου είναι τώρα το ρολό`, () => {
  const { rec, sto, kin } = orofos({ kleisto }), g = gemisma(ctxNeo());
  g.vale(rec);
  const Y = 0.7, perigramma = () => { const s = new Set(); for (const x of rec.perigramma.ana) for (const m of [x.grammes, x.gemisma]) if (m) for (const i of m.geometry.getAttribute('fid').array) s.add(i); return [...s].sort(); };
  g.kommena(rec, [orizontio(Y)]);
  assert.deepEqual([...rec.gemisma.kommenaOla].sort(), [0, 1, 2]); assert.deepEqual(perigramma(), [0, 1, 2]);
  const geo = rec.gemisma.geo; let petaxe = 0; geo.addEventListener('dispose', () => petaxe++);
  assert.equal(g.ananeosi(rec), false, 'τίποτα δεν κινήθηκε'); assert.equal(rec.gemisma.geo, geo);
  sto.thesi(1); kin.thesi(0.5);
  assert.equal(g.ananeosi(rec), true);
  assert.deepEqual([...rec.gemisma.kommenaOla], [TOIXOS], 'ούτε γέμισμα στη θέση της κλειστής κουρτίνας');
  assert.deepEqual(perigramma(), [TOIXOS], 'ούτε περίγραμμα');
  assert.equal(petaxe, 1); assert.ok(rec.gemisma.omada.children.every(m => m.geometry === rec.gemisma.geo));
  assert.equal(rec.perigramma.esoterika.geometry.getAttribute('position'), rec.gemisma.geo.getAttribute('position'), 'οι εσωτερικές όψεις ακολουθούν');
  konta(rec.gemisma.koutia[TOIXOS].max.y, 3, 'το κουτί του ακίνητου μένει');
  // Το φυλλαράκι ανέβηκε 1 μ.: η τομή εκεί το βρίσκει, άρα το κουτί του ακολούθησε την κίνηση.
  g.kommena(rec, [orizontio(1.7)]); assert.deepEqual([...rec.gemisma.kommenaOla].sort(), [TOIXOS, FYLLO]);
  sto.thesi(0); g.ananeosi(rec); assert.ok(rec.gemisma.kommenaOla.has(STOIVA), 'κλείνει ξανά');
  g.katastrofi();
});

test('τομή στη φόρτωση: η στοίβα με το κουτί του πρώτου φυλλαρακίου κόβεται σε όλο το ύψος της, πριν κινηθεί', () => {
  const { rec } = orofos(), g = gemisma(ctxNeo()), bb = rec.feats[STOIVA].bb;
  rec.feats[STOIVA].bb = [bb[0], bb[4] - 0.1, bb[2], bb[3], bb[4], bb[5]];   // χωρίς στοιχείο κουρτίνας: μόνο το πάνω φυλλαράκι
  g.vale(rec); g.kommena(rec, [orizontio(0.7)]);
  assert.ok(rec.gemisma.kommenaOla.has(STOIVA));
  konta(rec.gemisma.koutia[STOIVA].min.y, bb[1], 'όλο το ύψος της στοίβας');
  g.katastrofi();
});

test('τομή: κίνηση χωρίς ενεργή τομή δεν κοστίζει τίποτα· η επόμενη τομή τη βρίσκει', () => {
  const { rec, sto } = orofos(), g = gemisma(ctxNeo());
  g.vale(rec);
  const geo = rec.gemisma.geo;
  sto.thesi(1); assert.equal(g.ananeosi(rec), false); assert.equal(rec.gemisma.geo, geo);
  g.kommena(rec, [orizontio(0.7)]);
  assert.ok(!rec.gemisma.kommenaOla.has(STOIVA)); assert.ok(rec.gemisma.kommenaOla.has(TOIXOS));
  g.katastrofi();
});
