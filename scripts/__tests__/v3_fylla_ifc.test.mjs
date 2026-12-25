// 3D-ΚΟΥΦ-ΦΥΛ-01 (#492 β): τα φύλλα του IFC ανοίγουν γύρω από τον άξονα των μεντεσέδων τους (πραγματικό three, χωρίς browser).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { einaiFyllo, einaiMentesas, foraApoMentesedes, fyllaIfc, GWNIA_ANOIGMATOS, LOGOS_XORIS_FORA, peristrofi, vresFylla } from '../../public/v3/fylla_ifc.js';

// Κόσμος Y-πάνω, όπως το GLB: φύλλο στο επίπεδο X, πλάτος κατά Z (1,0→1,8), ύψος 0→2. Μεντεσέδες στη ΜΙΑ ακμή (z=1,8).
const bbKouti = (x0, y0, z0, x1, y1, z1) => [x0, y0, z0, x1, y1, z1];
function feats() {
  return [
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'ΟΡΟΦΟΣ_1/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-FYLLO-A', bb: bbKouti(-0.005, 0.1, 1.0, 0.02, 1.9, 1.8) },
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
  const ap = fyllaIfc({ THREE, feats: f, meshes: [m2] }).thesi(45, { kateythynsi: -1 });
  assert.deepEqual(ap, [{ gid: 'GID-FYLLO-A', gwnia: -45 }], 'μεντεσέδες: πρόσημο της γωνίας = φορά');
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

test('ΦΥΛ-ΣΦΑΛΜΑ-01 (#550): ανοίγει το πραγματικό φύλλο, προφίλ ΜΑΖΙ με το τζάμι του· τζάμι άλλου κουφώματος ή του σταθερού μέρους μένει', () => {
  const f = feats().map(x => ({ ...x, goneas: 'GID-PARATHYRO' }));
  f.push(
    { n: 'ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', p: 'ΟΡΟΦΟΣ_1/IfcPlate/ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', ifc: 'IfcPlate.USERDEFINED', gid: 'GID-TZAMI', goneas: 'GID-PARATHYRO', bb: bbKouti(-0.005, 0.2, 1.1, 0.005, 1.8, 1.7) },          // 5: μέσα στο φύλλο
    { n: 'ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', p: 'ΟΡΟΦΟΣ_1/IfcPlate/ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', ifc: 'IfcPlate.USERDEFINED', gid: 'GID-TZAMI-ALLO', goneas: 'GID-ALLO', bb: bbKouti(-0.005, 0.2, 1.1, 0.005, 1.8, 1.7) },  // 6: άλλο κούφωμα
    { n: 'ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', p: 'ΟΡΟΦΟΣ_1/IfcPlate/ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', ifc: 'IfcPlate.USERDEFINED', gid: 'GID-TZAMI-STATHERO', goneas: 'GID-PARATHYRO', bb: bbKouti(-0.005, 0.2, 2.0, 0.005, 1.8, 2.6) },  // 7: σταθερό μέρος
  );
  assert.deepEqual(vresFylla(f).fylla.map(l => [l.index, l.meli]), [[0, [5]]]);
  const m = plegma(f), apo = f.map((_, i) => koryfesKosmou(m, i).map(v => v.toArray()));
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.thesi(GWNIA_ANOIGMATOS), [{ gid: 'GID-FYLLO-A', gwnia: 90 }], 'ένα αποτέλεσμα ανά φύλλο');
  // το τζάμι γυρίζει όπως το προφίλ: σταθερή απόσταση από τον άξονα (x=0, z=1,8), ελεύθερη ακμή στο z≈1,8
  const axon = p => Math.hypot(p.x, p.z - 1.8), prin = apo[5].map(([x, , z]) => Math.hypot(x, z - 1.8));
  koryfesKosmou(m, 5).forEach((p, i) => { assert.ok(Math.abs(axon(p) - prin[i]) < 1e-5); assert.ok(Math.abs(p.z - 1.8) < 0.01, 'τζάμι κάθετο στο τελάρο'); });
  for (const i of [1, 2, 3, 4, 6, 7]) assert.deepEqual(koryfesKosmou(m, i).map(p => p.toArray()), apo[i], `το στοιχείο ${i} δεν κινείται`);
  c.thesi(0);
  for (const i of [0, 5]) koryfesKosmou(m, i).forEach((p, j) => p.toArray().forEach((x, k) => assert.ok(Math.abs(x - apo[i][j][k]) < 1e-5)));
});

// ΚΙΝ-02 (#528, μπαλκονόπορτες): δίφυλλο όπως στο IFC — μεντεσέδες στους ΑΠΕΝΑΝΤΙ ορθοστάτες, στην ΙΔΙΑ όψη (x < 0).
// Φύλλα πάχους 0,07 κατά X (0→0,07), πλάτους κατά Z· ύψος κατά Y (κόσμος Y-πάνω, όπως το GLB). Συνθετικά δεδομένα.
function difyllo() {
  const m = (n, gid, z) => [
    { n: `ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_${n}`, p: `Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_${n}`, gid: `${gid}-MA`, bb: bbKouti(-0.011, 1.8, z - 0.007, 0, 1.9, z + 0.007) },
    { n: `ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_${n}`, p: `Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_${n}`, gid: `${gid}-MK`, bb: bbKouti(-0.011, 0.05, z - 0.007, 0, 0.15, z + 0.007) },
  ];
  return [
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-AR', bb: bbKouti(0, 0.04, 0.05, 0.07, 1.95, 0.8) },      // 0: μεντεσέδες στο z=0,05
    ...m('1', 'GID-AR', 0.05),                                                                                                         // 1, 2
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ', gid: 'GID-DE', bb: bbKouti(0, 0.04, 0.775, 0.07, 1.95, 1.55) }, // 3: μεντεσέδες στο z=1,55
    ...m('2', 'GID-DE', 1.55),                                                                                                         // 4, 5
  ];
}
const eleytheri = (mesh, i, zAxona) => koryfesKosmou(mesh, i).filter(p => Math.abs(p.z - zAxona) > 0.3 || Math.hypot(p.x, p.z - zAxona) > 0.3);

test('ΚΙΝ-02: δίφυλλο — και τα δύο φύλλα ανοίγουν προς την όψη των μεντεσέδων (ίδια πλευρά), όχι το ένα μέσα και το άλλο έξω', () => {
  const f = difyllo();
  const r = vresFylla(f);
  assert.ok(r.fylla.every(l => l.proshmoMentesedon === 1 || l.proshmoMentesedon === -1), 'και τα δύο έχουν πλευρά μεντεσέδων');
  assert.notEqual(r.fylla[0].proshmoMentesedon, r.fylla[1].proshmoMentesedon, 'καθρεφτισμένα φύλλα → αντίθετη φορά γύρω από τον (ίδιας κατεύθυνσης) άξονα');
  const m = plegma(f), apo = f.map((_, i) => koryfesKosmou(m, i).map(v => v.toArray()));
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.fylla.map(l => l.pigiForas), ['mentesedes', 'mentesedes']);
  c.thesi(90);
  for (const [i, z] of [[0, 0.05], [3, 1.55]]) {
    const e = eleytheri(m, i, z);
    assert.ok(e.length >= 4, `φύλλο ${i}: βρέθηκε ελεύθερη ακμή`);
    assert.ok(e.every(p => p.x < -0.4), `φύλλο ${i}: ανοίγει προς x < 0 (όψη μεντεσέδων)`);
  }
  // αντίθετη κατεύθυνση: και τα δύο μαζί προς την άλλη όψη
  c.thesi(90, { kateythynsi: -1 });
  for (const [i, z] of [[0, 0.05], [3, 1.55]]) assert.ok(eleytheri(m, i, z).every(p => p.x > 0.4), `φύλλο ${i}: kateythynsi −1 → x > 0`);
  c.thesi(0);
  for (const i of [0, 3]) koryfesKosmou(m, i).forEach((p, j) => p.toArray().forEach((x, k) => assert.ok(Math.abs(x - apo[i][j][k]) < 1e-5)));
});

test('ΚΙΝ-02: foraApoMentesedes — η όψη των μεντεσέδων ορίζει τη φορά· στο μέσο του πάχους ή λοξό κουτί ⇒ 0 (καμία εικασία)', () => {
  const bb = bbKouti(0, 0, 0, 0.07, 2, 0.8), ax = z => x => ({ p0: [x, 0.1, z], p1: [x, 1.9, z] });
  // ίδιο φύλλο, μεντεσέδες στην άλλη όψη → αντίθετη φορά
  assert.equal(foraApoMentesedes(bb, ax(0)(-0.005)), -foraApoMentesedes(bb, ax(0)(0.075)));
  // καθρέφτισμα (μεντεσέδες στην άλλη άκρη του πλάτους) → αντίθετη φορά
  assert.equal(foraApoMentesedes(bb, ax(0)(-0.005)), -foraApoMentesedes(bb, ax(0.8)(-0.005)));
  // αντεστραμμένος άξονας (p0 πάνω) → αντίθετη φορά, ίδια φυσική κίνηση
  const a = ax(0)(-0.005);
  assert.equal(foraApoMentesedes(bb, a), -foraApoMentesedes(bb, { p0: a.p1, p1: a.p0 }));
  assert.equal(foraApoMentesedes(bb, ax(0)(0.035)), 0, 'μεντεσές στο μέσο του πάχους');
  assert.equal(foraApoMentesedes(bbKouti(0, 0, 0, 0.6, 2, 0.8), ax(0)(-0.005)), 0, 'λοξό / τετράγωνο κουτί: χωρίς πλευρά');
  // αυστηρό κριτήριο: το κουτί του μεντεσέ βγαίνει έξω από την όψη ⇒ αυτή η όψη
  assert.equal(Math.abs(foraApoMentesedes(bb, ax(0)(-0.005), [[-0.01, 0.1, -0.007, 0.0, 0.2, 0.007]])), 1);
  // ΦΥΛ-ΚΟΥΤΙΑ-01: το κουτί του μεντεσέ ΜΕΣΑ στο πάχος (όπως στο GLB του έργου) ⇒ πέφτει στον έκκεντρο άξονα (#528), όχι 0
  assert.equal(foraApoMentesedes(bb, ax(0)(0.01), [[0.0, 0.1, -0.007, 0.02, 0.2, 0.007]]), foraApoMentesedes(bb, ax(0)(0.01)));
  assert.equal(Math.abs(foraApoMentesedes(bb, ax(0)(0.01), [[0.0, 0.1, -0.007, 0.02, 0.2, 0.007]])), 1);
  // … αλλά στο μέσο του πάχους μένει 0 και με κουτιά (καμία εικασία)
  assert.equal(foraApoMentesedes(bb, ax(0)(0.035), [[0.03, 0.1, -0.007, 0.04, 0.2, 0.007]]), 0);
});

test('ΦΥΛ-ΚΟΥΤΙΑ-01: γεωμετρία του GLB του έργου (μεντεσέδες μέσα στο πάχος, έκκεντροι, χωρίς fora) ⇒ το φύλλο ΚΙΝΕΙΤΑΙ', () => {
  // αριθμοί από φύλλο του ορόφου 1 (μετατοπισμένοι στην αρχή): πάχος 70 mm κατά x, μεντεσέδες 22 mm προς την όψη +x, ΜΕΣΑ στο πάχος
  const f = [
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-GLB', bb: [0, 0.144, 0.014, 0.07, 2.243, 0.632] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', gid: 'GID-GLB-MA', bb: [0.051, 2.142, 0, 0.062, 2.234, 0.013] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', gid: 'GID-GLB-MK', bb: [0.051, 0.153, 0, 0.062, 0.245, 0.013] },
  ];
  const l = vresFylla(f).fylla[0];
  assert.ok(l && !l.fora, 'φύλλο χωρίς fora, με μεντεσέδες');
  assert.equal(Math.abs(l.proshmoMentesedon), 1, 'η όψη των μεντεσέδων ορίζει πλευρά');
  const m = plegma(f), apo = koryfesKosmou(m, 0).map(v => v.toArray());
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.choris, [], 'κανένα φύλλο στα choris');
  assert.equal(c.thesi(90).length, 1);
  assert.ok(koryfesKosmou(m, 0).some((p, j) => p.distanceTo(new THREE.Vector3(...apo[j])) > 0.3), 'το φύλλο γύρισε');
});

test('ΚΙΝ-02: τοίχος στραμμένος 90° (πάχος κατά Z) — ίδια λογική, αντίθετη όψη ⇒ αντίθετη φορά', () => {
  const bb = bbKouti(0, 0, 0, 0.8, 2, 0.07), ax = z => ({ p0: [0, 0.1, z], p1: [0, 1.9, z] });
  const a = foraApoMentesedes(bb, ax(-0.005), [[-0.007, 0.1, -0.01, 0.007, 0.2, 0]]), b = foraApoMentesedes(bb, ax(0.075), [[-0.007, 0.1, 0.07, 0.007, 0.2, 0.08]]);
  assert.equal(Math.abs(a), 1);
  assert.equal(a, -b);
});

test('ΚΙΝ-02: λοξός τοίχος (φύλλο με λοξό κουτί) χωρίς fora ⇒ μένει κλειστό και μπαίνει στο choris με λόγο (#686: LOGOS_XORIS_FORA)', () => {
  const f = feats();
  f[0].bb = bbKouti(0, 0.1, 1.0, 0.6, 1.9, 1.8);   // πάχος ≈ πλάτος: δεν ορίζεται πλευρά
  const m = plegma(f), apo = koryfesKosmou(m, 0).map(v => v.toArray());
  assert.equal(vresFylla(f).fylla.find(l => l.gid === 'GID-FYLLO-A').proshmoMentesedon, 0);
  const c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  assert.ok(!c.fylla.some(l => l.gid === 'GID-FYLLO-A'));
  assert.ok(c.choris.some(x => x.gid === 'GID-FYLLO-A' && x.logos === LOGOS_XORIS_FORA));
  c.thesi(90);
  assert.deepEqual(koryfesKosmou(m, 0).map(v => v.toArray()), apo, 'δεν κινείται');
});

test('ΚΙΝ-02: δίφυλλο με τους μεντεσέδες στην ΑΝΤΙΘΕΤΗ όψη (x > 0.07) — ολόκληρο το δίφυλλο ανοίγει προς την άλλη μεριά, μέσα από το fyllaIfc', () => {
  const f = difyllo();
  for (const i of [1, 2, 4, 5]) { f[i].bb = [...f[i].bb]; f[i].bb[0] = 0.07; f[i].bb[3] = 0.081; }
  const r = vresFylla(f);
  assert.ok(r.fylla.every(l => Math.abs(l.proshmoMentesedon) === 1));
  const m = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(90);
  for (const [i, z] of [[0, 0.05], [3, 1.55]]) assert.ok(eleytheri(m, i, z).every(p => p.x > 0.4), `φύλλο ${i}: ανοίγει προς x > 0`);
});
