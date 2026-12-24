// ΚΟΥΦ-ΦΟΡΑ-02 (#686): το φύλλο ανοίγει προς το πεδίο `fora` του IFC (συνθετικά features, πραγματικό three, χωρίς browser).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { exeiPedioFora, fyllaIfc, fyllaOrofon, LOGOS_XORIS_FORA, proshmoFyllou } from '../../public/v3/fylla_ifc.js';
import { proshmoProsFora } from '../../public/v3/arthroseis.js';

const M = (n, kl, bb, extra = {}) => ({ n, p: `ΟΡΟΦΟΣ_1/${kl}/${n}`, gid: `GID-${n}`, bb, ...extra });

/** Φύλλο στο επίπεδο X (λεπτό κατά x), πλάτος κατά Z [z0, z1], μεντεσέδες στην ακμή zm. */
function fylloX(onoma, z0, z1, zm, fora, goneas = 'K1') {
  return [
    M(onoma, 'IfcMember', [-0.02, 0.1, z0, 0.02, 1.9, z1], { goneas, ...(fora ? { fora } : {}) }),
    M(`ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_${onoma}`, 'IfcDiscreteAccessory', [-0.01, 1.7, zm - 0.01, 0.01, 1.8, zm + 0.01]),
    M(`ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_${onoma}`, 'IfcDiscreteAccessory', [-0.01, 0.2, zm - 0.01, 0.01, 0.3, zm + 0.01]),
  ];
}
/** Το ίδιο, με τον τοίχο γυρισμένο 90°: φύλλο στο επίπεδο Z, πλάτος κατά X. */
function fylloZ(onoma, x0, x1, xm, fora) {
  return [
    M(onoma, 'IfcMember', [x0, 0.1, -0.02, x1, 1.9, 0.02], fora ? { fora } : {}),
    M(`ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_${onoma}`, 'IfcDiscreteAccessory', [xm - 0.01, 1.7, -0.01, xm + 0.01, 1.8, 0.01]),
    M(`ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_${onoma}`, 'IfcDiscreteAccessory', [xm - 0.01, 0.2, -0.01, xm + 0.01, 0.3, 0.01]),
  ];
}

function plegma(feats) {
  const pos = [], fid = [];
  feats.forEach((x, i) => {
    const b = x.bb;
    for (const px of [b[0], b[3]]) for (const py of [b[1], b[4]]) for (const pz of [b[2], b[5]]) { pos.push(px, py, pz); fid.push(i); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute(fid, 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.updateMatrixWorld(true);
  return m;
}
const koryfes = (mesh, index) => {
  const fa = mesh.geometry.getAttribute('fid'), p = mesh.geometry.getAttribute('position'), out = [];
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
  return out;
};
const meso = (mesh, index, a) => { const k = koryfes(mesh, index); return k.reduce((s, v) => s + v[a], 0) / k.length; };
const thesiFyllou = (feats, onoma) => feats.findIndex(f => f.n === onoma);

function stise(feats, meFora = true) {
  const mesh = plegma(feats);
  return { mesh, c: fyllaIfc({ THREE, feats, meshes: [mesh], meFora }) };
}

test('proshmoProsFora: πρόσημο του (k × μοχλός)·fora, 0 όταν σχεδόν κάθετο', () => {
  assert.equal(proshmoProsFora([0, 1, 0], [0, 0, -1], [-1, 0, 0]), 1);
  assert.equal(proshmoProsFora([0, 1, 0], [0, 0, -1], [1, 0, 0]), -1);
  assert.equal(proshmoProsFora([0, 1, 0], [0, 0, -1], [0.05, 0, 1], { elaxisto: 0.2 }), 0);
  assert.equal(proshmoProsFora([0, 1, 0], [0, 0, -1], null), 0);
});

test('exeiPedioFora: λίστα ή αντικείμενο του pedia', () => {
  assert.equal(exeiPedioFora(['n', 'gid', 'fora']), true);
  assert.equal(exeiPedioFora({ fora: 'φορά' }), true);
  assert.equal(exeiPedioFora(['n', 'gid']), false);
  assert.equal(exeiPedioFora(undefined), false);
});

test('ένα φύλλο ανοίγει προς το fora· αντίθετο fora ⇒ αντίθετη πλευρά', () => {
  for (const [fora, prosimo] of [[[1, 0, 0], 1], [[-1, 0, 0], -1]]) {
    const feats = fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, fora);
    const { mesh, c } = stise(feats);
    assert.equal(c.choris.length, 0);
    c.thesi(90);
    assert.ok(prosimo * meso(mesh, 0, 0) > 0.3, `fora ${fora}: μέσο x ${meso(mesh, 0, 0)}`);
  }
});

test('δίφυλλο: δεξί και αριστερό φύλλο ανοίγουν και τα δύο προς το fora', () => {
  const feats = [
    ...fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.0, [1, 0, 0]),       // μεντεσέδες αριστερά (z=1,0)
    ...fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ', 1.8, 2.6, 2.6, [1, 0, 0]),   // μεντεσέδες δεξιά (z=2,6)
  ];
  const { mesh, c } = stise(feats);
  assert.equal(c.fylla.length, 2);
  c.thesi(90);
  assert.ok(meso(mesh, thesiFyllou(feats, 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1'), 0) > 0.3);
  assert.ok(meso(mesh, thesiFyllou(feats, 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_ΔΕΞΙ'), 0) > 0.3);
});

test('τοίχος γυρισμένος 90°: το φύλλο ανοίγει προς το fora κατά z', () => {
  for (const s of [1, -1]) {
    const feats = fylloZ('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 3.0, 3.8, 3.0, [0, 0, s]);
    const { mesh, c } = stise(feats);
    c.thesi(90);
    assert.ok(s * meso(mesh, 0, 2) > 0.3);
  }
});

test('νέο GLB χωρίς fora ή με fora σχεδόν κάθετο ⇒ δεν κινείται, στο choris με λόγο', () => {
  for (const fora of [null, [0, 0, 1]]) {
    const feats = fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, fora);
    const { mesh, c } = stise(feats);
    const prin = koryfes(mesh, 0);
    assert.equal(c.fylla.length, 0);
    assert.deepEqual(c.choris.map(x => x.logos), [LOGOS_XORIS_FORA]);
    assert.deepEqual(c.thesi(90), []);
    assert.deepEqual(koryfes(mesh, 0), prin);
  }
});

test('παλιό GLB (χωρίς «fora» στο pedia): ίδιο αποτέλεσμα με σήμερα, με ένδειξη χωρίς πηγή', () => {
  const meFora = fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, [1, 0, 0]);
  const xoris = fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, null);
  const a = stise(meFora, false), b = stise(xoris, false);
  assert.equal(a.c.foraXorisPigi, true);
  a.c.thesi(60); b.c.thesi(60);
  assert.deepEqual(koryfes(a.mesh, 0), koryfes(b.mesh, 0));
  assert.ok(meso(b.mesh, 0, 0) < -0.1, 'σταθερή φορά +1 (προς −x σε αυτή τη γεωμετρία)');
});

test('τιμή 0 επαναφέρει ακριβώς τη θέση· το τζάμι ακολουθεί το φύλλο', () => {
  const feats = [
    ...fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, [-1, 0, 0]),
    M('ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ', 'IfcPlate', [-0.005, 0.2, 1.1, 0.005, 1.8, 1.7], { goneas: 'K1' }),
  ];
  const { mesh, c } = stise(feats);
  const prin = [koryfes(mesh, 0), koryfes(mesh, 3)];
  c.thesi(90);
  assert.ok(meso(mesh, 3, 0) < -0.3, 'το τζάμι πάει με το φύλλο προς το fora');
  c.thesi(0);
  assert.deepEqual([koryfes(mesh, 0), koryfes(mesh, 3)], prin);
});

test('fyllaOrofon: διαβάζει το pedia του ευρετηρίου', () => {
  const feats = fylloX('ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', 1.0, 1.8, 1.8, null);
  const rec = { id: 'Ο1', feats, meshes: [plegma(feats)] };
  const v3 = pedia => ({ euretirio: { pedia }, eswteriko: { FL: new Map([['Ο1', rec]]) }, sxediase() {} });
  const neo = fyllaOrofon({ THREE, v3: v3(['n', 'fora']) });
  assert.equal(neo.foraXorisPigi(), false);
  assert.deepEqual(neo.choris().map(x => x.logos), [LOGOS_XORIS_FORA]);
  const palio = fyllaOrofon({ THREE, v3: { ...v3(['n']), eswteriko: { FL: new Map([['Ο1', { ...rec }]]) } } });
  assert.equal(palio.foraXorisPigi(), true);
  assert.equal(palio.plithos(), 1);
  assert.equal(proshmoFyllou({ axonas: { p0: [0, 0, 0], p1: [0, 1, 0] }, kentro: [0, 0.5, -1], fora: null }), 0);
});
