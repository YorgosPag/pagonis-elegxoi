// ΡΟΛΟ-ΠΑΡ-01: παραμετρικό ρολό στο 3D. Ένα φυλλαράκι, n αντίτυπα (InstancedMesh)· η θέση 0..1 αλλάζει πλήθος και θέσεις.
// Συνθετικό ρολό (ADR-0007), πραγματικό three του vendor, χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const A = await import('../../public/v3/arthroseis.js');
const R = await import('../../public/v3/rolo_parametriko.js');
const S = await import('../../public/v3/skiastra_ifc.js');
const Y = await import('../../public/v3/ylika.js');
const { kommatiPlegmatos } = await import('../../public/v3/parathyro_apomonosis.js');

const H = 2, GRAMMI = 2.2, FYLLA = 4;   // διαδρομή, ύψος της γραμμής τυλίγματος, φυλλαράκια στο GLB
const PAR = (extra = {}) => ({
  SlatHeight: 0.05, SlatThickness: 0.01, SlatPitch: 0.05, GuideWidth: 0.06, DepthDirection: [0, 0, 1],
  SlatProfile: [[0, 0], [0.01, 0], [0.01, 0.05], [0, 0.05]], ...extra,
});
const ROLL = (extra = {}) => [{ JointType: 'ROLL', AxisLocation: [0, GRAMMI, 0.1], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: H, DefaultValue: 0, Mode: 'ANOIGMA', ParentGlobalId: 'GID-ROLO', ...extra }];
const IFC = 'IfcShadingDevice.SHUTTER';

/** Ρολό → κουτί, 2 οδηγοί, κουρτίνα (χωρίς γεωμετρία) → φυλλαράκια· δίπλα ένας τοίχος που δεν αλλάζει ποτέ. */
function feats({ rolo = PAR(), se = 'GID-ROLO', arth = () => ROLL() } = {}) {
  const l = [
    { n: 'ΡΟΛΟ', gid: 'GID-ROLO', ifc: IFC },
    { n: 'ΚΟΥΤΙ', gid: 'GID-KOUTI', ifc: IFC, goneas: 'GID-ROLO', bb: [0, 2.2, 0, 1, 2.4, 0.2] },
    { n: 'ΟΔΗΓΟΣ_1', gid: 'GID-OD1', ifc: IFC, goneas: 'GID-ROLO', bb: [0, 0.2, 0.08, 0.05, 2.2, 0.12] },
    { n: 'ΟΔΗΓΟΣ_2', gid: 'GID-OD2', ifc: IFC, goneas: 'GID-ROLO', bb: [0.95, 0.2, 0.08, 1, 2.2, 0.12] },
    { n: 'ΚΟΥΡΤΙΝΑ', gid: 'GID-KOUR', ifc: IFC, goneas: 'GID-ROLO' },
    ...Array.from({ length: FYLLA }, (_, k) => ({ n: `ΦΥΛΛΑΡΑΚΙ_${k}`, gid: `GID-F${k}`, ifc: IFC, goneas: 'GID-KOUR', arth: arth(k),
      bb: [0.02, 0.2 + k * 0.5, 0.095, 0.98, 0.2 + (k + 1) * 0.5, 0.105] })),
    { n: 'ΤΟΙΧΟΣ', gid: 'GID-TOIXOS', ifc: 'IfcWall', bb: [3, 0, 0, 4, 3, 0.2] },
  ];
  const f = l.find(x => x.gid === se);
  if (rolo != null) f.rolo = rolo;
  return l;
}
const TOIXOS = 5 + FYLLA;

/** Πλέγμα με ένα κλειστό κουτί ανά feature. `G` = μετασχηματισμός του κόσμου: οι κορυφές γράφονται σε τοπικά του κόμβου. */
function plegma(f, ids, komvos) {
  const pos = [], fid = [], idx = [], inv = komvos.matrixWorld.clone().invert(), v = new THREE.Vector3();
  for (const i of ids) {
    const b = f[i].bb; if (!b) continue;
    const g = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]), arxi = fid.length, p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); v.x += (b[0] + b[3]) / 2; v.y += (b[1] + b[4]) / 2; v.z += (b[2] + b[5]) / 2; v.applyMatrix4(inv); pos.push(v.x, v.y, v.z); fid.push(i); }
    for (const k of g.index.array) idx.push(arxi + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}
/** Μία «σκηνή GLB» με δύο πλέγματα: μόνο τα φυλλαράκια (υλικό Α)· όλα τα άλλα (υλικό Β). Ο κόμβος είναι μετατοπισμένος. */
function orofos(f, { mazi = false } = {}) {
  const skini = new THREE.Group(); skini.position.set(10, 0, -3); skini.rotation.y = 0.4; skini.updateMatrixWorld(true);
  const fylla = f.map((_, i) => i).filter(i => /^GID-F\d/.test(f[i].gid)), alla = f.map((_, i) => i).filter(i => !fylla.includes(i));
  const lista = mazi ? [plegma(f, f.map((_, i) => i), skini)] : [plegma(f, fylla, skini), plegma(f, alla, skini)];
  lista.at(0).material.userData = { yliko: 'ΑΛΟΥΜΙΝΙΟ', layer: 'ΚΟΥΦΩΜΑΤΑ' };
  for (const o of lista) skini.add(o);
  skini.updateMatrixWorld(true);
  const rola = R.rolaOrofou({ THREE, feats: f, lista, skini });
  for (const o of lista) Y.psevdonymoFid(o.geometry);   // όπως ο pyrinas.js μετά τη φόρτωση
  return { skini, lista, rola, feats: f };
}
/** Έκταση του στοιχείου `id` στον κόσμο, από όσα τρίγωνα σχεδιάζονται τώρα. */
function ektasi(lista, id) {
  const k = new THREE.Box3(), v = new THREE.Vector3();
  for (const o of lista) { const s = Y.simeiaKosmou(o); for (const i of s.deiktes) if (s.fid[i] === id) k.expandByPoint(v.fromArray(s.thesi, i * 3)); }
  return k;
}
const konta = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-5, `${m ?? ''} ${a} ≠ ${b}`);
const arthrosi = () => A.apoPedioArth({ arth: ROLL() })[0].arthrosi;

test('stoivaTyligmatos: πλήθος στο 0, 50 και 100 %, ceil(ύψος / βήμα)', () => {
  const a = arthrosi();
  assert.equal(A.stoivaTyligmatos(a, 0, 0.05).plithos, 40, 'κλειστό');
  assert.equal(A.stoivaTyligmatos(a, 0.5, 0.05).plithos, 20, 'μισό');
  assert.equal(A.stoivaTyligmatos(a, 1, 0.05).plithos, 0, 'ανοιχτό');
  assert.equal(A.stoivaTyligmatos(a, 0, 0.3).plithos, 7, 'προς τα πάνω: 2 / 0,3 = 6,67');
  for (const n of [3, 7, 11, 36, 49]) assert.equal(A.stoivaTyligmatos(a, 0, H / n).plithos, n, 'ακέραιο πηλίκο: κανένα παραπανίσιο');
  const { apostaseis } = A.stoivaTyligmatos(a, 0.5, 0.3);
  konta(apostaseis[0], 1, 'το κατώτερο φυλλαράκι είναι στην κάτω ακμή της κουρτίνας'); konta(apostaseis[0] - apostaseis[1], 0.3, 'βήμα');
  assert.ok(apostaseis.every(d => d > 0), 'κάθε φυλλαράκι φτάνει κάτω από τη γραμμή');
  assert.deepEqual(A.stoivaTyligmatos(a, 0, 0), { plithos: 0, apostaseis: [] });
});

test('3D: πλήθος αντιτύπων και κάτω ακμή στο 0, 50 και 100 %', () => {
  const o = orofos(feats()), c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
  const { mesh, index } = o.rola.stoives[0];
  assert.equal(o.rola.stoives.length, 1); assert.deepEqual(o.rola.choris, []);
  assert.equal(o.feats[index].gid, 'GID-KOUR', 'το κλικ δίνει την κουρτίνα');
  for (const [t, n, kato] of [[0, 40, 0.2], [0.5, 20, 1.2], [1, 0, null], [0.25, 30, 0.7], [0, 40, 0.2]]) {
    assert.deepEqual(c.thesi(t).map(k => k.gid), ['GID-KOUR']);
    assert.equal(mesh.count, n, `t = ${t}`);
    const k = ektasi(o.lista, index);
    if (n) { konta(k.min.y, kato, 'κάτω ακμή'); konta(k.max.y, GRAMMI, 'πάνω ακμή στη γραμμή τυλίγματος'); } else assert.ok(k.isEmpty(), 'ανοιχτό: τίποτα');
  }
});

test('3D: κανένα φυλλαράκι πάνω στον οδηγό, σε καμία θέση· το βάθος μένει στο κέντρο της κουρτίνας', () => {
  const o = orofos(feats()), { mesh, index, elegktis } = o.rola.stoives[0];
  assert.ok(mesh.isInstancedMesh);
  for (const t of [0, 0.5, 0.9]) {
    elegktis.thesi(t);
    const k = ektasi(o.lista, index);
    for (const i of [2, 3]) assert.ok(!k.intersectsBox(ektasi(o.lista, i)), `${o.feats[i].n} στο ${t}`);
    konta(k.min.x, 0.06); konta(k.max.x, 0.94); konta(k.min.z, 0.095); konta(k.max.z, 0.105);
  }
});

test('3D: φεύγουν μόνο τα παλιά φυλλαράκια· κουτί, οδηγοί και τοίχος μένουν ίδια', () => {
  for (const mazi of [false, true]) {
    const o = orofos(feats(), { mazi });
    for (let i = 5; i < 5 + FYLLA; i++) assert.ok(ektasi(o.lista, i).isEmpty(), `φυλλαράκι ${i}`);
    for (const i of [1, 2, 3, TOIXOS]) {
      const k = ektasi(o.lista, i), b = o.feats[i].bb;
      [k.min.x, k.min.y, k.min.z, k.max.x, k.max.y, k.max.z].forEach((x, j) => konta(x, b[j], o.feats[i].n));
    }
    assert.equal(o.lista.length, 2, 'το άδειο πλέγμα φεύγει, η στοίβα μπαίνει');
    assert.equal(o.skini.children.length, 2);
    assert.deepEqual(o.rola.stoives[0].mesh.material.userData, { yliko: 'ΑΛΟΥΜΙΝΙΟ', layer: 'ΚΟΥΦΩΜΑΤΑ' }, 'το υλικό των φυλλαρακιών');
  }
});

test('οι παράμετροι διαβάζονται από το ρολό, την κουρτίνα ή το φυλλαράκι· ισχύει το πλησιέστερο', () => {
  for (const se of ['GID-ROLO', 'GID-KOUR', 'GID-F0']) assert.equal(R.vresRola(feats({ se })).rola.length, 1, se);
  const f = feats(); f[4].rolo = PAR({ SlatPitch: 0.1 });
  assert.equal(R.vresRola(f).rola[0].par.vima, 0.1);
});

test('χωρίς παραμέτρους ή με λάθος: το ρολό μένει ίδιο, με λόγο· καμία σκληρή προεπιλογή', () => {
  const periptoseis = [
    [null, /χωρίς παραμέτρους/],
    ...['SlatHeight', 'SlatThickness', 'SlatPitch', 'GuideWidth', 'SlatProfile', 'DepthDirection'].map(k => [PAR({ [k]: undefined }), new RegExp(`λείπει το ${k}`)]),
    [PAR({ SlatPitch: 0 }), /SlatPitch δεν είναι θετικός/], [PAR({ SlatPitch: '0.05' }), /SlatPitch δεν είναι θετικός/],
    [PAR({ SlatPitch: 0.00005 }), /40000 φυλλαράκια/], [PAR({ SlatHeight: 0.08 }), /διαστάσεις/], [PAR({ SlatProfile: [[0, 0], [1, 1]] }), /κλειστή διατομή/],
    [PAR({ DepthDirection: [0, 1, 0] }), /κάθετο στη φορά/], [PAR({ DepthDirection: [0, 0, 0] }), /δεν είναι διάνυσμα/],
    [PAR({ GuideWidth: 0.6 }), /δεν αφήνει πλάτος/], [[], /όχι αντικείμενο/],
  ];
  for (const [rolo, logos] of periptoseis) {
    const o = orofos(feats({ rolo }));
    assert.equal(o.rola.stoives.length, 0, String(logos));
    assert.equal(o.rola.choris.length, 1, 'μία γραμμή ανά ρολό, όχι ανά φυλλαράκι');
    assert.match(o.rola.choris[0].logos, logos); assert.equal(o.rola.choris[0].gid, 'GID-ROLO');
    assert.ok(o.lista.every(m => !m.isInstancedMesh) && o.lista.length === 2);
    const c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
    assert.equal(c.choris.filter(x => logos.test(x.logos)).length, 1, 'ο λόγος φτάνει στη λίστα της σελίδας');
    assert.equal(c.kinita.length, FYLLA, 'τα φυλλαράκια του μοντέλου κινούνται όπως πριν');
    c.thesi(0.5);
    konta(ektasi(o.lista, 5).min.y, 1.2, 'το κάτω φυλλαράκι ανέβηκε');
  }
});

test('χωρίς οδηγούς στο GLB ή με διαφορετικές αρθρώσεις: λόγος, καμία αντικατάσταση', () => {
  const f = feats(); delete f[2].bb; delete f[3].bb;
  assert.match(orofos(f).rola.choris[0].logos, /χωρίς οδηγούς/);
  const d = orofos(feats({ arth: k => ROLL(k === 1 ? { UpperLimit: 1.5 } : {}) }));
  assert.match(d.rola.choris[0].logos, /διαφορετική άρθρωση/); assert.equal(d.rola.stoives.length, 0);
});

test('όροφος χωρίς ρολά: τίποτα', () => {
  const o = orofos([{ n: 'ΤΟΙΧΟΣ', gid: 'GID-T', ifc: 'IfcWall', bb: [0, 0, 0, 1, 1, 1] }], { mazi: true });
  assert.deepEqual(o.rola, { stoives: [], choris: [] }); assert.equal(o.lista.length, 1);
});

test('proepilogi: η στοίβα παίρνει την αρχική θέση της άρθρωσης', () => {
  const o = orofos(feats({ arth: () => ROLL({ DefaultValue: 1 }) })), c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
  const t = o.rola.stoives[0].arthrosi.timi; assert.ok(t > 0);
  c.proepilogi();
  assert.equal(o.rola.stoives[0].mesh.count, A.stoivaTyligmatos(o.rola.stoives[0].arthrosi, t, 0.05).plithos);
});

test('λοξό ρολό: η στοίβα ακολουθεί το DepthDirection', () => {
  // Το ίδιο ρολό γυρισμένο 90° γύρω από τον κατακόρυφο: πλάτος κατά Z, βάθος κατά X.
  const f = feats({ rolo: PAR({ DepthDirection: [1, 0, 0] }) });
  for (const x of f) if (x.bb) { const b = x.bb; x.bb = [b[2], b[1], b[0], b[5], b[4], b[3]]; }
  const o = orofos(f), k = ektasi(o.lista, o.rola.stoives[0].index);
  konta(k.min.z, 0.06); konta(k.max.z, 0.94); konta(k.min.x, 0.095); konta(k.max.x, 0.105); konta(k.min.y, 0.2);
});

test('κλικ: η ακτίνα βρίσκει τη στοίβα κλειστή και περνά όταν ανοίξει', () => {
  const o = orofos(feats()), { mesh, elegktis } = o.rola.stoives[0];
  const r = new THREE.Raycaster(new THREE.Vector3(0.5, 0.62, 5), new THREE.Vector3(0, 0, -1));
  assert.ok(r.intersectObject(mesh, false).length > 0);
  elegktis.thesi(0.5); assert.equal(r.intersectObject(mesh, false).length, 0);
  elegktis.thesi(0.9); mesh.computeBoundingSphere(); mesh.computeBoundingBox();   // μικρά όρια, ψηλά στο κουτί
  elegktis.thesi(0); assert.ok(r.intersectObject(mesh, false).length > 0, 'τα όρια ξαναϋπολογίζονται');
});

test('idioPlegma: το γκρίζο αντίγραφο ακολουθεί τα αντίτυπα· απλό πλέγμα μένει απλό', () => {
  const o = orofos(feats()), { mesh, elegktis } = o.rola.stoives[0], yl = new THREE.MeshBasicMaterial();
  const m = R.idioPlegma(THREE, mesh, yl);
  assert.ok(m.isInstancedMesh); assert.equal(m.geometry, mesh.geometry); assert.equal(m.instanceMatrix, mesh.instanceMatrix);
  elegktis.thesi(0.5); assert.equal(m.count, 20);
  assert.ok(!R.idioPlegma(THREE, o.lista[0], yl).isInstancedMesh);
});

test('kommatiPlegmatos: το παράθυρο απομόνωσης παίρνει όλα τα φυλλαράκια που φαίνονται', () => {
  const o = orofos(feats()), { mesh, index, elegktis } = o.rola.stoives[0];
  const ena = mesh.geometry.getAttribute('position').count / 3;
  elegktis.thesi(0.5);
  const g = kommatiPlegmatos(mesh, new Set([index]));
  assert.equal(g.index.count / 3, ena * 20);
  konta(g.boundingBox.min.y, 1.2); konta(g.boundingBox.max.y, GRAMMI);
  elegktis.thesi(1); assert.equal(kommatiPlegmatos(mesh, new Set([index])), null);
});

test('σκιά: η τομή κόβει κάθε αντίτυπο στη δική του θέση στον κόσμο', async () => {
  const { ylikoSkias } = await import('../../public/v3/realistiki.js');
  const kat = { uniforms: { uKat: { value: null }, uKatW: { value: 1 } } };
  const m = ylikoSkias(kat, { value: new THREE.Color() }, { uTomes: { value: [] }, uNTomes: { value: 0 } });
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  m.onBeforeCompile(sh);
  assert.match(sh.vertexShader, /#ifdef USE_INSTANCING\s+vV3Kosmos = \(modelMatrix \* instanceMatrix \* vec4\(transformed, 1\.0\)\)\.xyz;\s+#endif/);
});

// --- δύο κουρτίνες και μεσαίος οδηγός
/** Ρολό 2 μ. με μεσαίο οδηγό στο 0,97–1,03 και 2 × FYLLA φυλλαράκια. `koini` = όλα κάτω από μία κουρτίνα χωρίς γεωμετρία. */
function feats2({ koini = false } = {}) {
  const l = feats(), dyo = (a, b) => [a, 0.2, 0.08, b, 2.2, 0.12];
  const kef = l.slice(0, 5), toixos = l.at(-1);
  kef[1].bb = [0, 2.2, 0, 2, 2.4, 0.2]; kef[3].bb = dyo(1.95, 2);
  const ola = [...kef, { n: 'ΟΔΗΓΟΣ_ΜΕΣΑΙΟΣ', gid: 'GID-OD3', ifc: IFC, goneas: 'GID-ROLO', bb: dyo(0.97, 1.03) }];
  if (!koini) ola.push({ n: 'ΚΟΥΡΤΙΝΑ_2', gid: 'GID-KOUR2', ifc: IFC, goneas: 'GID-ROLO' });
  for (const [k, x0, x1, goneas] of [[0, 0.02, 0.98, 'GID-KOUR'], [1, 1.02, 1.98, koini ? 'GID-KOUR' : 'GID-KOUR2']])
    for (let j = 0; j < FYLLA; j++) ola.push({ n: `ΦΥΛΛΑΡΑΚΙ_${k}_${j}`, gid: `GID-F${k * FYLLA + j}`, ifc: IFC, goneas, arth: ROLL(), bb: [x0, 0.2 + j * 0.5, 0.095, x1, 0.2 + (j + 1) * 0.5, 0.105] });
  return [...ola, toixos];
}
const theseis = (f, r) => f.map((x, i) => i).filter(i => r.test(f[i].n));

test('δύο κουρτίνες με μεσαίο οδηγό: μία στοίβα ανά κουρτίνα, κανένα φυλλαράκι πάνω σε οδηγό σε καμία θέση', () => {
  for (const koini of [false, true]) {
    const o = orofos(feats2({ koini })), st = o.rola.stoives;
    assert.deepEqual(o.rola.choris, []);
    assert.equal(st.length, 2, `κοινή κουρτίνα: ${koini}`);
    assert.equal(new Set(st.map(x => x.index)).size, 2, 'κάθε στοίβα έχει δικό της στοιχείο: κλικ και απόκρυψη χωριστά');
    if (!koini) assert.deepEqual(st.map(x => o.feats[x.index].gid), ['GID-KOUR', 'GID-KOUR2']);
    assert.deepEqual(st.map(x => x.kourtina.length), [FYLLA, FYLLA]);
    const odigoi = theseis(o.feats, /^ΟΔΗΓΟΣ/); assert.equal(odigoi.length, 3);
    for (const t of [0, 0.5, 0.9]) for (const x of st) {
      x.elegktis.thesi(t);
      const k = ektasi([x.mesh], x.index);
      assert.ok(!k.isEmpty()); k.expandByScalar(-1e-4);   // στον μεσαίο οδηγό η κουρτίνα φτάνει ως την παρειά του: επαφή, όχι επικάλυψη
      for (const i of odigoi) assert.ok(!k.intersectsBox(ektasi(o.lista, i)), `${o.feats[i].n} στο ${t}`);
    }
    const x = st.map(s => ektasi([s.mesh], s.index)).sort((a, b) => a.min.x - b.min.x);
    [[0.06, 0.97], [1.03, 1.94]].forEach(([a, b], j) => { konta(x[j].min.x, a); konta(x[j].max.x, b); });
  }
});

test('δύο κουρτίνες: κινούνται μαζί από τη σελίδα, και στο 100 % δεν μένει φυλλαράκι', () => {
  const o = orofos(feats2()), c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
  c.thesi(0.5); assert.deepEqual(o.rola.stoives.map(x => x.mesh.count), [20, 20]);
  c.thesi(1); assert.deepEqual(o.rola.stoives.map(x => x.mesh.count), [0, 0]);
  for (const i of theseis(o.feats, /^(ΦΥΛΛΑΡΑΚΙ|ΚΟΥΡΤΙΝΑ)/)) assert.ok(ektasi(o.lista, i).isEmpty(), o.feats[i].n);
});

test('χωρίς βεβαιότητα για την κουρτίνα: το ρολό μένει όπως είναι και γράφεται ο λόγος', () => {
  const perasma = feats2(); perasma[theseis(perasma, /^ΦΥΛΛΑΡΑΚΙ_0_0/)[0]].bb[3] = 1.5;   // περνά πάνω από τον μεσαίο οδηγό
  const xoris = feats2(); delete xoris[theseis(xoris, /^ΦΥΛΛΑΡΑΚΙ_1_2/)[0]].bb;
  const akri = feats2(); delete akri[theseis(akri, /^ΟΔΗΓΟΣ_2/)[0]].bb;
  for (const [f, logos] of [[perasma, /περνά πάνω από οδηγό/], [xoris, /φυλλαράκι χωρίς πλέγμα/], [akri, /και στις δύο πλευρές/]]) {
    const o = orofos(f);
    assert.equal(o.rola.stoives.length, 0, String(logos)); assert.equal(o.rola.choris.length, 1);
    assert.match(o.rola.choris[0].logos, logos); assert.ok(o.lista.every(m => !m.isInstancedMesh));
    const c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
    assert.equal(c.choris.find(x => logos.test(x.logos)).kineitai, true, 'κινείται με τα φυλλαράκια του μοντέλου');
  }
});

test('λίστα: ρολό χωρίς κανένα πλέγμα φυλλαρακιού δεν γράφεται ότι κινείται', () => {
  const f = feats(); for (const i of theseis(f, /^ΦΥΛΛΑΡΑΚΙ/)) delete f[i].bb;
  const o = orofos(f, { mazi: true }), c = S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola });
  assert.ok(c.choris.length > 0); assert.ok(c.choris.every(x => !x.kineitai));
});

// Πρώτο (στον άξονα), τυπικό και τερματικό φυλλαράκι: τέσσερα πεδία, ή όλα ή κανένα.
const orth = (b, y) => [[0, 0], [b, 0], [b, y], [0, y]];
const AKRA = (proto = 0.1, termatiko = 0.1, extra = {}) => PAR({
  FirstSlatHeight: proto, FirstSlatProfile: orth(0.012, proto), BottomBarHeight: termatiko, BottomBarProfile: orth(0.02, termatiko), ...extra,
});
const meRolo = rolo => { const o = orofos(feats({ rolo })); return { ...o, c: S.skiastraIfc({ THREE, feats: o.feats, meshes: o.lista, rola: o.rola }), s: o.rola.stoives[0] }; };
const plithi = s => [s.proto.mesh.count, s.mesh.count, s.termatiko.mesh.count];
/** Κάτω και πάνω ακμή κάθε φυλλαρακιού που φαίνεται, από κάτω προς τα πάνω: [[είδος, κάτω, πάνω], …]. */
function fyllarakia(s) {
  const l = [], M = new THREE.Matrix4();
  for (const [eidos, m] of [['τερματικό', s.termatiko.mesh], ['τυπικό', s.mesh], ['πρώτο', s.proto.mesh]]) {
    m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox();
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const k = m.geometry.boundingBox.clone().applyMatrix4(M).applyMatrix4(m.matrixWorld); l.push([eidos, k.min.y, k.max.y]); }
  }
  return l.sort((a, b) => a[1] - b[1]);
}
/** Το ένα πάνω στο άλλο χωρίς κενό, με το τερματικό κάτω και το πρώτο πάνω. */
function synexeia(l, m) {
  assert.equal(l[0][0], 'τερματικό', m);
  l.slice(1).forEach((x, i) => konta(x[1], l[i][2], `${m}: κενό ή επικάλυψη στο ${i + 1}`));
  assert.ok(l.slice(1, -1).every(x => x[0] === 'τυπικό'), m);
}

test('πρώτο, τυπικό, τερματικό: πλήθος και θέσεις στο 0, 50 και 100 %', () => {
  const { c, s, lista } = meRolo(AKRA());
  assert.ok(!c.choris.some(x => x.stoiva), 'πλήρης τύπος: κανένας λόγος');
  // κλειστό: 2 − 0,1 − 0,1 = 1,8 / 0,05 = 36 τυπικά
  for (const [t, n, kato] of [[0, [1, 36, 1], 0.2], [0.5, [0, 18, 1], 1.2], [1, [0, 0, 0], null], [0, [1, 36, 1], 0.2]]) {
    c.thesi(t);
    assert.deepEqual(plithi(s), n, `t = ${t}`);
    const l = fyllarakia(s);
    if (kato == null) { assert.deepEqual(l, []); assert.ok(ektasi(lista, s.index).isEmpty()); continue; }
    synexeia(l, `t = ${t}`);
    konta(l[0][1], kato, 'το τερματικό στην κάτω ακμή της κουρτίνας'); konta(l[0][2] - l[0][1], 0.1, 'ύψος τερματικού');
    assert.ok(l.every(x => x[1] < GRAMMI), 'καθένα φτάνει κάτω από τη γραμμή');
    konta(l.at(-1)[2], GRAMMI, 'ακριβής διαίρεση: ως τη γραμμή'); konta(ektasi(lista, s.index).min.y, kato, 'ένα στοιχείο για το κλικ');
  }
});

test('ύψος που δεν διαιρείται με το βήμα: το περίσσευμα μέσα στο κουτί, το πλήθος δεν αλλάζει στην κίνηση', () => {
  const { c, s } = meRolo(AKRA(0.06, 0.08));   // 2 − 0,06 − 0,08 = 1,86 / 0,05 = 37,2 → 38
  c.thesi(0);
  const l = fyllarakia(s);
  assert.deepEqual(plithi(s), [1, 38, 1]); synexeia(l, 'κλειστό');
  konta(l[0][1], 0.2, 'κάτω ακμή'); konta(l.at(-1)[1], 2.18, 'κάτω ακμή του πρώτου'); konta(l.at(-1)[2], 2.24, 'το πρώτο συνεχίζει μέσα στο κουτί');
  // μισάνοιχτο: 1 − 0,08 = 0,92 / 0,05 = 18,4 → 19 φτάνουν κάτω από τη γραμμή, το πρώτο έχει τυλιχτεί
  c.thesi(0.5); assert.deepEqual(plithi(s), [0, 19, 1]); synexeia(fyllarakia(s), 'μισό'); konta(fyllarakia(s)[0][1], 1.2);
  c.thesi(0.97); assert.deepEqual(plithi(s), [0, 0, 1], 'τελευταίο φαίνεται το τερματικό');
  c.thesi(1); assert.deepEqual(plithi(s), [0, 0, 0]);
  for (let t = 0; t < 1; t += 0.013) { c.thesi(t); const f = fyllarakia(s); synexeia(f, `t = ${t}`); assert.ok(f.at(-1)[2] > GRAMMI - 1e-5, `κενό κάτω από το κουτί στο ${t}`); }
});

test('πολύ χαμηλό άνοιγμα: μόνο όσα χωρούν, ποτέ αρνητικό πλήθος', () => {
  const a = pano => A.apoPedioArth({ arth: ROLL({ UpperLimit: pano }) })[0].arthrosi, par = { vima: 0.05, proto: 0.1, termatiko: 0.1 };
  const n = pano => { const k = A.kourtinaTyligmatos(a(pano), 0, par); return [k.proto.length, k.typika.length, k.termatiko.length]; };
  assert.deepEqual(n(0.08), [0, 0, 1], 'μόνο το τερματικό'); assert.deepEqual(n(0.15), [1, 0, 1]); assert.deepEqual(n(0.25), [1, 1, 1]);
  const o = orofos(feats({ rolo: AKRA(), arth: () => ROLL({ UpperLimit: 0.15 }) }));
  assert.deepEqual(plithi(o.rola.stoives[0]), [1, 0, 1], 'στο 3D, χωρίς κανένα τυπικό'); assert.equal(ektasi(o.lista, o.rola.stoives[0].index).isEmpty(), false);
});

test('χωρίς τα πεδία ή με λάθος: τα σημερινά τυπικά φυλλαράκια, με λόγο', () => {
  const periptoseis = [
    [PAR(), /χωρίς πρώτο και τερματικό/],
    ...['FirstSlatHeight', 'FirstSlatProfile', 'BottomBarHeight', 'BottomBarProfile'].map(k => [AKRA(0.1, 0.1, { [k]: undefined }), new RegExp(`λείπει το ${k}`)]),
    [AKRA(0.1, 0.1, { FirstSlatHeight: 0 }), /FirstSlatHeight δεν είναι θετικός/], [AKRA(0.1, 0.1, { BottomBarHeight: '0.1' }), /BottomBarHeight δεν είναι θετικός/],
    [AKRA(0.1, 0.1, { BottomBarHeight: 0.2 }), /BottomBarProfile δεν έχει ύψος/], [AKRA(0.1, 0.1, { FirstSlatProfile: [[0, 0], [0, 0.1], [0, 0.05]] }), /FirstSlatProfile δεν είναι κλειστή/],
  ];
  for (const [rolo, logos] of periptoseis) {
    const { c, s, lista } = meRolo(rolo);
    assert.equal(s.proto, null); assert.equal(s.termatiko, null); assert.equal(lista.length, 2);
    for (const [t, n] of [[0, 40], [0.5, 20], [1, 0]]) { c.thesi(t); assert.equal(s.mesh.count, n, String(logos)); }
    const l = c.choris.filter(x => x.stoiva);
    assert.equal(l.length, 1); assert.match(l[0].logos, logos); assert.equal(l[0].gid, 'GID-ROLO');
  }
});

test('δύο κουρτίνες στο ίδιο πλαίσιο: καθεμία με δικά της πρώτο και τερματικό· ο λόγος μία φορά ανά ρολό', () => {
  const f = feats2(), i = f.findIndex(x => x.rolo);
  const xoris = orofos(f), n = xoris.rola.stoives.length;
  assert.equal(n, 2);
  assert.equal(S.skiastraIfc({ THREE, feats: f, meshes: xoris.lista, rola: xoris.rola }).choris.filter(x => x.stoiva).length, 1);
  const g = feats2(); g[i].rolo = { ...AKRA(), ...g[i].rolo };
  const o = orofos(g);
  assert.equal(o.rola.stoives.length, 2);
  const [a, b] = o.rola.stoives;
  for (const s of [a, b]) { s.elegktis.thesi(0); assert.equal(s.proto.mesh.count, 1); assert.equal(s.termatiko.mesh.count, 1); synexeia(fyllarakia(s), 'κουρτίνα'); }
  assert.ok(!ektasi([a.mesh, a.proto.mesh, a.termatiko.mesh], a.index).intersectsBox(ektasi([b.mesh, b.proto.mesh, b.termatiko.mesh], b.index)));
});
