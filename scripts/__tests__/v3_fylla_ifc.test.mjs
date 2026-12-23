// 3D-ΚΟΥΦ-ΦΥΛ-01 (#492 β): τα φύλλα του IFC ανοίγουν γύρω από τον άξονα των μεντεσέδων τους (πραγματικό three, χωρίς browser).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { einaiFyllo, einaiMentesas, fyllaIfc, GWNIA_ANOIGMATOS, peristrofi, vresFylla } from '../../public/v3/fylla_ifc.js';

// Κόσμος Y-πάνω, όπως το GLB: φύλλο στο επίπεδο X, πλάτος κατά Z (1,0→1,8), ύψος 0→2. Μεντεσέδες στη ΜΙΑ ακμή (z=1,8).
const bbKouti = (x0, y0, z0, x1, y1, z1) => [x0, y0, z0, x1, y1, z1];
function feats() {
  return [
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'ΟΡΟΦΟΣ_1/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-FYLLO-A', bb: bbKouti(-0.02, 0.1, 1.0, 0.02, 1.9, 1.8) },
    { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', p: 'ΟΡΟΦΟΣ_1/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', gid: 'GID-MA', bb: bbKouti(-0.01, 1.7, 1.79, 0.01, 1.8, 1.81) },
    { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', p: 'ΟΡΟΦΟΣ_1/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', gid: 'GID-MK', bb: bbKouti(-0.01, 0.2, 1.79, 0.01, 0.3, 1.81) },
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ', p: 'ΟΡΟΦΟΣ_1/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ', gid: 'GID-FYLLO-B', bb: bbKouti(5, 0.1, 1.0, 5.04, 1.9, 1.8) },   // χωρίς μεντεσέδες
    { n: 'ΤΕΛΑΡΟ_1', p: 'ΟΡΟΦΟΣ_1/IfcMember/ΤΕΛΑΡΟ_1', gid: 'GID-TELARO', bb: bbKouti(-0.05, 0, 0.9, 0.05, 2, 1.0) },
  ];
}
/** Πλέγμα με ένα κουτί ανά feature (8 κορυφές ανά feature), attribute fid, μετατόπιση κόμβου ώστε να δοκιμάζεται ο μετασχηματισμός. */
function plegma(f) {
  const pos = [], fid = [];
  f.forEach((x, i) => {
    const b = x.bb;
    for (const px of [b[0], b[3]]) for (const py of [b[1], b[4]]) for (const pz of [b[2], b[5]]) { pos.push(px - 10, py, pz + 3); fid.push(i); }   // τοπικές = κόσμος − (10,0,3)
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute(fid, 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.position.set(10, 0, -3);
  m.updateMatrixWorld(true);
  return m;
}
const koryfesKosmou = (mesh, index) => {
  const fa = mesh.geometry.getAttribute('fid'), p = mesh.geometry.getAttribute('position'), out = [];
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
  return out;
};

test('αναγνώριση: φύλλο = IfcMember ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ[…], μεντεσές = IfcDiscreteAccessory ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ/ΚΑΤΩ', () => {
  const f = feats();
  assert.deepEqual(f.map(einaiFyllo), [true, false, false, true, false]);
  assert.deepEqual(f.map(einaiMentesas), [false, true, true, false, false]);
  assert.equal(einaiFyllo({ n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ', ifc: 'IfcMember.USERDEFINED' }), true);   // κλάση από το εμπλουτισμένο GLB
  assert.equal(einaiFyllo({ n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ', p: 'Ο/IfcWindow/x' }), false);
});

test('άξονας από τη γεωμετρία των μεντεσέδων· φύλλο χωρίς μεντεσέδες δεν μαντεύεται', () => {
  const r = vresFylla(feats());
  assert.equal(r.fylla.length, 1);
  assert.equal(r.fylla[0].gid, 'GID-FYLLO-A');
  assert.deepEqual(r.fylla[0].axonas.p1, [0, 1.75, 1.8]);
  assert.deepEqual(r.fylla[0].axonas.p0.map(x => +x.toFixed(6)), [0, 0.25, 1.8]);
  assert.deepEqual(r.choris.map(c => [c.gid, c.logos]), [['GID-FYLLO-B', 'χωρίς μεντεσέδες']]);
});

test('thesi(90°): η πλευρά των μεντεσέδων μένει, η ελεύθερη ακμή γυρίζει 90° γύρω από τον κάθετο άξονα· μόνο τα φύλλα με GlobalId κινούνται', () => {
  const f = feats(), m = plegma(f);
  const apoKatheEllo = f.map((_, i) => koryfesKosmou(m, i).map(v => v.toArray()));
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  const k = c.thesi(GWNIA_ANOIGMATOS);
  assert.deepEqual(k, [{ gid: 'GID-FYLLO-A', gwnia: 90 }]);
  const v = koryfesKosmou(m, 0);
  for (const p of v) {
    assert.ok(p.y >= 0.1 - 1e-6 && p.y <= 1.9 + 1e-6, 'το ύψος δεν αλλάζει (άξονας κάθετος)');
  }
  // ελεύθερη ακμή (παλιά z=1,0 → απόσταση 0,8 από τον άξονα) τώρα στο επίπεδο z=1,8, σε απόσταση 0,8 από τον άξονα
  const eleytheres = v.filter(p => Math.abs(Math.abs(p.x) - 0.8) < 0.03);
  assert.equal(eleytheres.length, 4);
  for (const p of eleytheres) assert.ok(Math.abs(p.z - 1.8) < 0.03);
  // τα υπόλοιπα στοιχεία (μεντεσέδες, φύλλο χωρίς άξονα, τελάρο) δεν κινούνται
  for (const i of [1, 2, 3, 4]) assert.deepEqual(koryfesKosmou(m, i).map(p => p.toArray()), apoKatheEllo[i]);
});

test('thesi(0) επαναφέρει ακριβώς το κλειστό, και επαναλαμβανόμενα ανοίγματα δεν συσσωρεύουν σφάλμα', () => {
  const f = feats(), m = plegma(f), apo = koryfesKosmou(m, 0).map(p => p.toArray());
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  for (let i = 0; i < 20; i++) { c.thesi(45); c.thesi(90); c.thesi(0); }
  koryfesKosmou(m, 0).forEach((p, i) => p.toArray().forEach((x, j) => assert.ok(Math.abs(x - apo[i][j]) < 1e-5)));
  assert.equal(c.anoikta(), false);
  c.thesi(30); assert.equal(c.anoikta(), true); assert.equal(c.gwnia(), 30);
});

test('η γωνία είναι παράμετρος (μοίρες) και η φορά αντιστρέφεται με kateythynsi −1', () => {
  const f = feats(), m = plegma(f), m2 = plegma(f);
  fyllaIfc({ THREE, feats: f, meshes: [m] }).thesi(45);
  fyllaIfc({ THREE, feats: f, meshes: [m2] }).thesi(45, { kateythynsi: -1 });
  const a = koryfesKosmou(m, 0), b = koryfesKosmou(m2, 0);
  const fa = a.filter(p => Math.abs(p.z - 1.8) > 0.3), fb = b.filter(p => Math.abs(p.z - 1.8) > 0.3);
  assert.ok(fa.length === 4 && fb.length === 4 && fa.every(p => p.x < -0.4) && fb.every(p => p.x > 0.4), 'αντίθετες πλευρές του επιπέδου');
  const p = peristrofi([1, 0, 0], { p0: [0, 0, 0], p1: [0, 1, 0] }, Math.PI / 2);   // δεξιόστροφα γύρω από +Y: x → −z
  assert.ok(Math.abs(p[0]) < 1e-9 && Math.abs(p[2] + 1) < 1e-9);
});

test('fyllaOrofon: κινεί όλους τους φορτωμένους ορόφους και αναφέρει τα φύλλα χωρίς άξονα', async () => {
  const { fyllaOrofon } = await import('../../public/v3/fylla_ifc.js');
  const f = feats(), m = plegma(f);
  let sxediaseis = 0;
  const FL = new Map([['1', { id: '1', meshes: [m], feats: f }], ['2', { id: '2', meshes: [], feats: [] }]]);
  const o = fyllaOrofon({ THREE, v3: { eswteriko: { FL }, sxediase: () => sxediaseis++ } });
  assert.deepEqual(o.thesi(90), ['GID-FYLLO-A']);
  assert.equal(o.gwnia(), 90); assert.equal(sxediaseis, 1); assert.equal(o.plithos(), 1);
  assert.deepEqual(o.choris().map(x => [x.orofos, x.gid]), [['1', 'GID-FYLLO-B']]);
  o.thesi(0);
  assert.ok(koryfesKosmou(m, 0).some(p => Math.abs(p.x) <= 0.02 + 1e-6) && koryfesKosmou(m, 0).every(p => Math.abs(p.x) <= 0.02 + 1e-6));
});

// ΚΙΝ-02 (#528): ο προσαρμογέας πάνω στο arthroseis.js
test('ΚΙΝ-02: το αποτέλεσμα είναι ίδιο με την απευθείας αλυσίδα vresFylla → apoAxonaMentesedon → elegktisKinisis', async () => {
  const A = await import('../../public/v3/arthroseis.js');
  const f = feats(), m1 = plegma(f), m2 = plegma(f);
  fyllaIfc({ THREE, feats: f, meshes: [m1] }).thesi(60);
  const l = vresFylla(f).fylla[0];
  const r = A.apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: 180 });
  assert.ok(r.ok);
  A.elegktisKinisis({ THREE, meshes: [m2], kinita: [{ index: l.index, arthrosi: r.arthrosi }] }).thesi(60 / 180);
  const a = koryfesKosmou(m1, l.index), b = koryfesKosmou(m2, l.index);
  a.forEach((p, i) => assert.ok(p.distanceTo(b[i]) < 1e-5));
  // και με το χέρι: δεξιόστροφα 60° γύρω από τον κάθετο άξονα (ίδιο αποτέλεσμα με τον παλιό τύπο)
  const apo = koryfesKosmou(plegma(f), l.index);
  a.forEach((p, i) => { const e = peristrofi(apo[i].toArray(), l.axonas, Math.PI / 3); assert.ok(p.distanceTo(new THREE.Vector3(...e)) < 1e-4); });
});

test('ΚΙΝ-02: επαναφορά χωρίς σφάλμα, αρνητική γωνία / kateythynsi −1 και αλλαγή φοράς ενδιάμεσα', () => {
  const f = feats(), m = plegma(f), apo = koryfesKosmou(m, 0).map(p => p.toArray());
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(70); c.thesi(-40); c.thesi(30, { kateythynsi: -1 }); c.thesi(0);
  koryfesKosmou(m, 0).forEach((p, i) => p.toArray().forEach((x, j) => assert.ok(Math.abs(x - apo[i][j]) < 1e-5)));
  const m2 = plegma(f);
  fyllaIfc({ THREE, feats: f, meshes: [m2] }).thesi(-45);
  const g = plegma(f); fyllaIfc({ THREE, feats: f, meshes: [g] }).thesi(45, { kateythynsi: -1 });
  koryfesKosmou(m2, 0).forEach((p, i) => assert.ok(p.distanceTo(koryfesKosmou(g, 0)[i]) < 1e-5));
});

test('ΚΙΝ-02: φύλλο χωρίς δύο μεντεσέδες δεν κινείται και αναφέρεται με τον λόγο (Κ-099)', () => {
  const f = feats(), m = plegma(f), apo = koryfesKosmou(m, 3).map(p => p.toArray());
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.thesi(90).map(k => k.gid), ['GID-FYLLO-A']);
  assert.deepEqual(koryfesKosmou(m, 3).map(p => p.toArray()), apo);
  assert.deepEqual(c.choris.map(x => x.logos), ['χωρίς μεντεσέδες']);
  // μόνο ένας μεντεσές → επίσης όχι
  const f2 = feats().filter(x => x.n !== 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1');
  assert.equal(fyllaIfc({ THREE, feats: f2, meshes: [plegma(f2)] }).thesi(90).length, 0);
});

test('ΚΙΝ-02: fyllaOrofon.thesiTimi(0..1) και η εντολή «Άνοιγμα φύλλων» στο μητρώο', async () => {
  const { fyllaOrofon } = await import('../../public/v3/fylla_ifc.js');
  const M = await import('../../public/v3/mitroo_entolon.js');
  const f = feats(), m = plegma(f);
  const FL = new Map([['1', { id: '1', meshes: [m], feats: f }]]);
  const o = fyllaOrofon({ THREE, v3: { eswteriko: { FL }, sxediase() {} } });
  assert.deepEqual(o.thesiTimi(0.5), ['GID-FYLLO-A']);
  assert.equal(o.gwnia(), 45); assert.equal(o.timi(), 0.5);
  o.thesiTimi(2); assert.equal(o.gwnia(), 90);
  o.thesiTimi(0);
  assert.ok(koryfesKosmou(m, 0).every(p => Math.abs(p.x) <= 0.02 + 1e-6));
  const x = M.vresEntoli('anoigma-fyllon');
  assert.ok(x && x.epiloges.includes('#v3fyllak'));
});

/** Όπως η ylika.omaliSkiasi: ΞΑΝΑΧΤΙΖΕΙ τα attribute του πλέγματος (άλλη σειρά κορυφών + διπλασιασμός) μετά τη φόρτωση. */
function xanaxtise(mesh) {
  const g = mesh.geometry, p = g.getAttribute('position'), fa = g.getAttribute('fid'), n = p.count;
  const seira = [...Array(n).keys()].reverse().flatMap(i => [i, i]);   // ανάποδα και κάθε κορυφή δύο φορές
  const pos = new Float32Array(seira.length * 3), fid = new Float32Array(seira.length);
  seira.forEach((i, j) => { pos[j * 3] = p.getX(i); pos[j * 3 + 1] = p.getY(i); pos[j * 3 + 2] = p.getZ(i); fid[j] = fa.getX(i); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.BufferAttribute(fid, 1));
}

test('ΦΥΛ-ΣΦΑΛΜΑ-01 (#550): αν το πλέγμα ξαναχτιστεί (ομαλή σκίαση) το άνοιγμα δεν παραμορφώνει τίποτα· το κλείσιμο επαναφέρει', () => {
  const f = feats(), m = plegma(f), ref = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  fyllaIfc({ THREE, feats: f, meshes: [ref] }).thesi(90);
  const anoixto = koryfesKosmou(ref, 0);
  xanaxtise(m);                 // ο ελεγκτής είχε φτιαχτεί ΠΡΙΝ το ξαναχτίσιμο
  c.thesi(90);
  const meta = koryfesKosmou(m, 0), extent = pts => pts.reduce((s, p) => Math.max(s, Math.hypot(p.x, p.y, p.z)), 0);
  assert.ok(extent(meta) < 5, 'κανένα τεράστιο σχήμα');
  const kl = (pts) => [...new Set(pts.map(p => p.toArray().map(x => x.toFixed(3)).join()))].sort();
  assert.deepEqual(kl(meta), kl(anoixto), 'ίδια θέση με το ανοιχτό πλέγμα που δεν ξαναχτίστηκε');
  for (const i of [1, 2, 3, 4]) assert.deepEqual(kl(koryfesKosmou(m, i)), kl(koryfesKosmou(plegma(f), i)), 'τα άλλα δεν κουνήθηκαν');
  c.thesi(0);
  assert.deepEqual(kl(koryfesKosmou(m, 0)), kl(koryfesKosmou(plegma(f), 0)), 'κλείσιμο = αρχική θέση');
});

test('ΦΥΛ-ΣΦΑΛΜΑ-01 (#550): ξαναχτίσιμο ΜΕΣΑ στο άνοιγμα (ήδη ανοιχτά φύλλα) → σωστή θέση, χωρίς διπλή περιστροφή', () => {
  const f = feats(), m = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(60); xanaxtise(m); c.thesi(90);
  const ref = plegma(f); fyllaIfc({ THREE, feats: f, meshes: [ref] }).thesi(90);
  const kl = pts => [...new Set(pts.map(p => p.toArray().map(x => x.toFixed(3)).join()))].sort();
  assert.deepEqual(kl(koryfesKosmou(m, 0)), kl(koryfesKosmou(ref, 0)));
  c.thesi(0);
  assert.deepEqual(kl(koryfesKosmou(m, 0)), kl(koryfesKosmou(plegma(f), 0)));
});
