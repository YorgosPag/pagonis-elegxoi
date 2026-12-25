// ΡΟΛΟ-ΠΑΡ-02: επιλογή, εστίαση, κουτί τομής και τομή διαβάζουν το κουτί της στοίβας του ρολού στην τρέχουσα θέση, από μία πηγή.
// Συνθετικό ρολό χωρίς δικό του στοιχείο κουρτίνας (ADR-0007): η στοίβα του είναι το πρώτο φυλλαράκι. Χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const R = await import('../../public/v3/rolo_parametriko.js');
const Y = await import('../../public/v3/ylika.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { koutiaOrofou, koutiStoixeion } = await import('../../public/v3/koutia_thesis.js');
const { koutiModelou, koutiaAllon } = await import('../../public/v3/koutia_modelou.js');
const { apotypomaPerasmatos } = await import('../../public/v3/perasma_katopsis.js');

const KATO = 0.2, H = 2, FYLLA = 40, V = H / FYLLA, IFC = 'IfcShadingDevice.SHUTTER';
const PAR = { SlatHeight: V, SlatThickness: 0.01, SlatPitch: V, GuideWidth: 0.06, DepthDirection: [0, 0, 1], SlatProfile: [[0, 0], [0.01, 0], [0.01, V], [0, V]] };
const ROLL = [{ JointType: 'ROLL', AxisLocation: [0, KATO + H, 0.1], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: H, DefaultValue: 0, Mode: 'ANOIGMA', ParentGlobalId: 'GID-ROLO' }];
const PROTO = 3, TOIXOS = PROTO + FYLLA;
const KOURTINA = Array.from({ length: FYLLA }, (_, k) => PROTO + k);

const feats = rolo => [
  { n: 'ΡΟΛΟ', gid: 'GID-ROLO', ifc: IFC, ...(rolo && { rolo }) },
  { n: 'ΟΔΗΓΟΣ_1', gid: 'GID-OD1', ifc: IFC, goneas: 'GID-ROLO', bb: [0, KATO, 0.08, 0.05, KATO + H, 0.12] },
  { n: 'ΟΔΗΓΟΣ_2', gid: 'GID-OD2', ifc: IFC, goneas: 'GID-ROLO', bb: [0.95, KATO, 0.08, 1, KATO + H, 0.12] },
  ...KOURTINA.map((_, k) => ({ n: `ΦΥΛΛΑΡΑΚΙ_${k}`, gid: `GID-F${k}`, ifc: IFC, goneas: 'GID-ROLO', arth: ROLL, bb: [0.02, KATO + k * V, 0.095, 0.98, KATO + (k + 1) * V, 0.105] })),
  { n: 'ΤΟΙΧΟΣ', gid: 'GID-TOIXOS', ifc: 'IfcWall', bb: [3, 0, 0, 4, 3, 0.2] },
];

function plegma(f, ids) {
  const pos = [], fid = [], idx = [];
  for (const i of ids) {
    const b = f[i].bb; if (!b) continue;
    const g = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), arxi = fid.length;
    pos.push(...g.getAttribute('position').array); for (let k = 0; k < 24; k++) fid.push(i);
    for (const k of g.index.array) idx.push(arxi + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}

function sxediase({ rolo = PAR } = {}) {
  const f = feats(rolo), skini = new THREE.Group(), lista = [plegma(f, KOURTINA), plegma(f, [1, 2, TOIXOS])];
  for (const o of lista) skini.add(o);
  skini.updateMatrixWorld(true);
  const rola = R.rolaOrofou({ THREE, feats: f, lista, skini });
  for (const o of lista) Y.psevdonymoFid(o.geometry);
  const rec = { id: '1', feats: f, meshes: lista, rola, group: { visible: true }, kat: { get: () => false, set() {} } };
  return { rec, stoiva: rola.stoives[0], thesi: t => rola.stoives[0].elegktis.thesi(t) };
}

/** Επιλογή με ψεύτικη πλοήγηση που κρατά το κουτί της εστίασης, και κάμερα ορθογραφική από μπροστά (1 μ. = 100 px). */
function selida(s) {
  const canvas = Object.assign(new EventTarget(), { ownerDocument: Object.assign(new EventTarget(), { activeElement: null }), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000 }) });
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100); camera.position.set(0, 0, 20); camera.updateMatrixWorld();
  const estiaseis = [], ak = new AbortController();
  const ctx = { canvas, camera, signal: ak.signal, r: {}, FL: new Map([['1', s.rec]]), orofos: '1', ev: { emit() {}, on: () => () => {} }, flo: id => ({ id, onoma: id }),
    zitaSxediasi() {}, ndc: () => null, aktina: () => [], oratoi: () => ['1'], ploigisi: { estiasi: (_, __, b) => estiaseis.push(b.clone()) } };
  const api = epilogi(ctx).api;
  /** Το κουτί της εστίασης χωρίς το περιθώριο των 0,6 μ. */
  const estiase = id => { api.polla([{ orofos: '1', id }]); assert.equal(api.estiasi(), true); return estiaseis.at(-1).expandByScalar(-0.6); };
  const parathyro = (x0, y0, x1, y1) => { api.parathyro({ x0: 500 + x0 * 100, y0: 500 - y1 * 100, x1: 500 + x1 * 100, y1: 500 - y0 * 100 }, 'crossing'); return api.epilegmena().map(x => x.id); };
  return { api, estiase, parathyro, ctx, telos: () => ak.abort() };
}
const konta = (a, b, m) => assert.ok(Math.abs(a - b) < 2e-3, `${m}: ${a} αντί για ${b}`);

test('εστίαση σε ρολό στο 0, 50 και 100 %: όλη η κουρτίνα που φαίνεται, και ποτέ κενό κουτί', () => {
  const s = sxediase(), p = selida(s);
  assert.equal(s.stoiva.index, PROTO, 'η στοίβα είναι το πρώτο φυλλαράκι');
  for (const [t, kato] of [[0, KATO], [0.5, KATO + H / 2], [1, KATO]]) {   // 100 %: τίποτα ορατό ⇒ η κλειστή κουρτίνα
    s.thesi(t);
    const b = p.estiase(PROTO);
    konta(b.min.y, kato, `κάτω άκρο στο ${t * 100} %`);
    konta(b.max.y, KATO + H, `πάνω άκρο στο ${t * 100} %`);
    assert.ok(b.max.x - b.min.x > 0.85, 'όλο το πλάτος ανάμεσα στους οδηγούς');
    konta(p.api.trexousa().thesi[1], (kato + KATO + H) / 2, `κέντρο της επιλογής στο ${t * 100} %`);
  }
  p.telos();
});

test('φυλλαράκι που το σχεδιάζει η στοίβα (επιλογή από το δέντρο) εστιάζει στη στοίβα', () => {
  const s = sxediase(), p = selida(s);
  s.thesi(0.5);
  konta(p.estiase(PROTO + 1).min.y, KATO + H / 2, 'κάτω άκρο');
  p.telos();
});

test('παράθυρο επιλογής: πιάνει τη στοίβα όπου φαίνεται, όχι τα φυλλαράκια που δεν σχεδιάζονται', () => {
  const s = sxediase(), p = selida(s), mesi = [0.3, KATO + 0.3, 0.6, KATO + 0.6], pano = [0.3, KATO + 1.4, 0.6, KATO + 1.6];
  assert.deepEqual(p.parathyro(...mesi), [PROTO], 'κλειστό');
  s.thesi(0.5);
  assert.deepEqual(p.parathyro(...mesi), [], 'στη μέση, κάτω από την κουρτίνα');
  assert.deepEqual(p.parathyro(...pano), [PROTO], 'στη μέση, πάνω στην κουρτίνα');
  s.thesi(1);
  assert.deepEqual(p.parathyro(...pano), [], 'εντελώς ανοιχτό');
  p.telos();
});

test('η τομή έχει τα ίδια κουτιά με την επιλογή, σε κάθε θέση', () => {
  const s = sxediase();
  Object.assign(s.rec, { kat: new Y.KatastasiStoixeion(s.rec.feats.length) });
  const g = gemisma({ r: {}, xromaEpilogis: { value: new THREE.Color('#ff8800') }, camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, oratotita: { apomonosi: false },
    ev: { emit() {} }, emfanisi: { api: () => 'skiasi' }, FL: new Map([['1', s.rec]]), zitaSxediasi() {} });
  g.vale(s.rec);
  for (const t of [0, 0.5, 1]) {
    s.thesi(t);
    g.kommena(s.rec, [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.5)]);
    assert.deepEqual(s.rec.gemisma.koutia.map(k => k && [...k.min, ...k.max]), koutiaOrofou(s.rec), `θέση ${t}`);
    assert.equal(s.rec.gemisma.kommenaOla.has(PROTO), t < 1);
  }
});

test('πινέζα και πρόταση μετακίνησης: όλη η κλειστή κουρτίνα του μοντέλου, ίδια σε κάθε θέση', () => {
  const s = sxediase();
  for (const t of [0, 0.5, 1]) {
    s.thesi(t);
    const b = koutiModelou(s.rec, PROTO);
    konta(b[1], KATO, 'κάτω'); konta(b[4], KATO + H, 'πάνω');
  }
  assert.equal(koutiModelou(s.rec, TOIXOS), s.rec.feats[TOIXOS].bb);
  assert.equal(koutiModelou(undefined, 0), null);
});

test('μοντέλο χωρίς παραμέτρους ρολού: επιστρέφονται τα ίδια τα bb του μοντέλου, καμία μέτρηση', () => {
  const s = sxediase({ rolo: null });
  assert.equal(s.stoiva, undefined);
  koutiaOrofou(s.rec).forEach((b, i) => assert.equal(b, s.rec.feats[i].bb || null, `στοιχείο ${i}`));
  assert.deepEqual(koutiStoixeion([{ rec: s.rec, id: PROTO }, { rec: s.rec, id: TOIXOS }]), [0.02, 0, 0, 4, 3, 0.2]);
  assert.equal(koutiStoixeion([]), null);
});

test('το ακίνητο στοιχείο κρατά το bb του και μετά την κίνηση του ρολού', () => {
  const s = sxediase();
  s.thesi(0.5);
  assert.equal(koutiaOrofou(s.rec)[TOIXOS], s.rec.feats[TOIXOS].bb);
});

test('στόχοι έλξης: μία κουρτίνα = ένα κουτί, ίδιο σε κάθε θέση, και η κουρτίνα δεν έλκεται από τον εαυτό της', () => {
  const s = sxediase(), f = s.rec.feats, kourtina = [0.02, KATO, 0.095, 0.98, KATO + H, 0.105];
  const allos = { feats: [{ bb: [9, 0, 0, 10, 1, 1] }, {}] };   // άλλος όροφος, χωρίς ρολά
  for (const t of [0, 0.5, 1]) {
    s.thesi(t);
    const apoToixo = koutiaAllon([s.rec, allos], { rec: s.rec, id: TOIXOS });
    assert.equal(apoToixo.length, 4, 'κουρτίνα, δύο οδηγοί, άλλος όροφος');
    kourtina.forEach((v, i) => konta(apoToixo[0][i], v, `κουρτίνα ${i} στο ${t * 100} %`));
    for (const id of [PROTO, PROTO + 1]) assert.deepEqual(koutiaAllon([s.rec, allos], { rec: s.rec, id }), [f[1].bb, f[2].bb, f[TOIXOS].bb, allos.feats[0].bb]);
  }
});

test('στόχοι έλξης σε ρολό χωρίς παραμέτρους: κάθε άλλο στοιχείο του μοντέλου, όπως ήταν', () => {
  const { rec } = sxediase({ rolo: null });
  assert.deepEqual(koutiaAllon([rec], { rec, id: PROTO }), rec.feats.filter((f, i) => i !== PROTO && f.bb).map(f => f.bb));
});

test('ίχνος του ρολού στην κάτοψη: ίδιο σε 0, 50 και 100 %, γιατί η κουρτίνα κινείται κατακόρυφα', () => {
  const s = sxediase();
  const ixnos = () => apotypomaPerasmatos(s.rec.meshes.map(o => ({ position: o.geometry.getAttribute('position'), fid: o.geometry.getAttribute('fid'), index: o.geometry.index, matrix: o.matrixWorld.elements })), s.rec.feats, PROTO);
  const arxi = ixnos(), xs = arxi.akmes.flatMap(a => [a[0], a[2]]);
  assert.equal(arxi.pigi, 'geometria');
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.85, 'όλο το πλάτος ανάμεσα στους οδηγούς');
  for (const t of [0.5, 1]) { s.thesi(t); assert.deepEqual(ixnos(), arxi, `θέση ${t}`); }
});
