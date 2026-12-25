// ΚΙΝ-02 βήμα 2: ρολά και πατζούρια από το πεδίο `arth` (μορφή της `glb-arthroseis`, pagonis-bim ΚΙΝ-01-Α / PR).
// Συνθετικά fixtures (ADR-0007), πραγματικό three του vendor, χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const S = await import('../../public/v3/skiastra_ifc.js');

// Κόσμος Y πάνω, μέτρα, όπως το GLB. Το `arth` όπως το γράφει η εξαγωγή: Pset PAGONIS_Arthrosi, άξονες σε κόσμο.
// ROLL: AxisLocation = σημείο της γραμμής τυλίγματος (κάτω μέρος του κουτιού), AxisDirection = προς το κουτί, όρια σε μέτρα.
const ROLL = (extra = {}) => [{ JointType: 'ROLL', AxisLocation: [0, 2.2, 0.1], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 2.2, DefaultValue: 0, Mode: 'ANOIGMA', ...extra }];   // λίστα, μία εγγραφή ανά άρθρωση (glb-arthroseis)
function feats() {
  return [
    // 0: το ρολό (κουτί + οδηγοί), δεν κινείται
    { n: 'ΡΟΛΟ_1', p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΡΟΛΟ_1', gid: 'GID-ROLO', ifc: 'IfcShadingDevice.USERDEFINED', bb: [0, 2.2, 0, 1, 2.5, 0.2] },
    // 1: η κουρτίνα του, χωριστό σώμα με ROLL και ParentGlobalId
    { n: 'ΚΟΥΡΤΙΝΑ_1', p: 'ΟΡΟΦΟΣ_1/IfcBuildingElementPart/ΚΟΥΡΤΙΝΑ_1', gid: 'GID-KOURTINA', arth: ROLL({ ParentGlobalId: 'GID-ROLO' }), bb: [0, 0, 0.05, 1, 2.2, 0.15] },
    // 2: ρολό ένα σώμα, ROLL πάνω του → δεν κινείται
    { n: 'ΡΟΛΟ_ΕΝΑ', p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΡΟΛΟ_ΕΝΑ', gid: 'GID-ROLO-ENA', ifc: 'IfcShadingDevice.SHUTTER', arth: ROLL(), bb: [3, 0, 0, 4, 2.5, 0.2] },
    // 3: ρολό χωρίς άρθρωση
    { n: 'ΡΟΛΟ_ΓΥΜΝΟ', p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΡΟΛΟ_ΓΥΜΝΟ', gid: 'GID-ROLO-GYMNO', ifc: 'IfcShadingDevice.SHUTTER', bb: [6, 0, 0, 7, 2.5, 0.2] },
    // 4: πατζούρι, REVOLUTE στο ίδιο το σκίαστρο, κάθετος άξονας στο x = 10
    { n: 'ΠΑΤΖΟΥΡΙ', p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΠΑΤΖΟΥΡΙ', gid: 'GID-PATZ', ifc: 'IfcShadingDevice.SHUTTER',
      arth: [{ JointType: 'REVOLUTE', AxisLocation: [10, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 180, DefaultValue: 0.5, Mode: 'ANOIGMA' }], bb: [10, 0, 0, 10.6, 2, 0.04] },
    // 5: τέντα (AWNING): δεν είναι ρολό ούτε πατζούρι
    { n: 'ΤΕΝΤΑ', p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΤΕΝΤΑ', gid: 'GID-TENTA', ifc: 'IfcShadingDevice.AWNING', bb: [20, 2, 0, 22, 2.3, 1] },
    // 6: ντουλάπι με άρθρωση, έξω από σκίαστρο: δουλειά του βήματος 3, όχι των ρολών
    { n: 'ΝΤΟΥΛΑΠΙ', p: 'ΟΡΟΦΟΣ_1/IfcFurniture/ΝΤΟΥΛΑΠΙ', gid: 'GID-NTOUL', arth: [{ JointType: 'REVOLUTE', AxisLocation: [30, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90, DefaultValue: 0, Mode: 'ANOIGMA' }], bb: [30, 0, 0, 30.5, 0.8, 0.02] },
  ];
}
/** Πλέγμα με ένα κουτί (8 κορυφές) ανά feature, attribute fid, μετατοπισμένος κόμβος (δοκιμάζεται ο μετασχηματισμός). */
function plegma(f) {
  const pos = [], fid = [];
  f.forEach((x, i) => {
    const b = x.bb;
    for (const px of [b[0], b[3]]) for (const py of [b[1], b[4]]) for (const pz of [b[2], b[5]]) { pos.push(px - 10, py, pz + 3); fid.push(i); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute(fid, 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.position.set(10, 0, -3);
  m.updateMatrixWorld(true);
  return m;
}
const koryfes = (mesh, index) => {
  const fa = mesh.geometry.getAttribute('fid'), p = mesh.geometry.getAttribute('position'), out = [];
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).toArray().map(x => +x.toFixed(5)));
  return out;
};
const ys = (mesh, index) => [...new Set(koryfes(mesh, index).map(v => v[1]))].sort((a, b) => a - b);

test('αναγνώριση: κινείται μόνο η κουρτίνα και το πατζούρι· τα υπόλοιπα στη λίστα με λόγο, τέντα και ντουλάπι εκτός', () => {
  const f = feats();
  assert.deepEqual(f.map(S.einaiSkiastro), [true, false, true, true, true, false, false]);
  const r = S.vresSkiastra(f);
  assert.deepEqual(r.kinita.map(k => [k.gid, k.arthrosi.typos, k.skiastro]), [['GID-KOURTINA', 'tyligma', 'GID-ROLO'], ['GID-PATZ', 'peristrofi', 'GID-PATZ']]);
  assert.deepEqual(r.choris.map(c => c.gid), ['GID-ROLO-ENA', 'GID-ROLO-GYMNO']);
  assert.match(r.choris[0].logos, /χωρίς χωριστή κουρτίνα/);
  assert.match(r.choris[1].logos, /χωρίς άρθρωση στο IFC/);
});

test('κουρτίνα χωρίς ParentGlobalId: ανήκει στο ρολό όταν το κουτί της είναι μέσα στο κουτί του ρολού', () => {
  const f = feats();
  f[0].bb = [0, 0, 0, 1, 2.5, 0.2];
  f[1].arth = ROLL();
  const r = S.vresSkiastra(f);
  assert.equal(r.kinita[0].gid, 'GID-KOURTINA');
  assert.equal(r.kinita[0].skiastro, 'GID-ROLO');
  assert.ok(!r.choris.some(c => c.gid === 'GID-ROLO'));
});

test('άκυρη άρθρωση στην κουρτίνα: δεν κινείται, ο λόγος από τον έλεγχο της άρθρωσης', () => {
  const f = feats();
  f[1].arth = ROLL({ AxisDirection: [0, 0, 0], ParentGlobalId: 'GID-ROLO' });
  const r = S.vresSkiastra(f);
  assert.ok(!r.kinita.some(k => k.gid === 'GID-KOURTINA'));
  assert.match(r.choris.find(c => c.gid === 'GID-KOURTINA').logos, /μηδενική/);
});

test('τύλιγμα 0 / 50 / 100 %: η κουρτίνα ανεβαίνει ως τη γραμμή του κουτιού· κουτί και άλλα στοιχεία μένουν· το 0 επαναφέρει ακριβώς', () => {
  const f = feats(), m = plegma(f);
  const prin = f.map((_, i) => koryfes(m, i));
  const c = S.skiastraIfc({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.kinita.map(k => k.gid), ['GID-KOURTINA', 'GID-PATZ']);
  assert.deepEqual(ys(m, 1), [0, 2.2]);
  c.thesi(0.5);
  assert.deepEqual(ys(m, 1), [1.1, 2.2]);                 // το κάτω άκρο ανέβηκε 1,1 m, το πάνω (στη γραμμή) μένει
  c.thesi(1);
  assert.deepEqual(ys(m, 1), [2.2]);                      // όλη μαζεμένη στη γραμμή τυλίγματος
  for (const i of [0, 2, 3, 5, 6]) assert.deepEqual(koryfes(m, i), prin[i], `το feature ${i} δεν κινείται`);
  c.thesi(0);
  assert.deepEqual(koryfes(m, 1), prin[1]);
  assert.deepEqual(koryfes(m, 4), prin[4]);
  assert.equal(c.timi(), 0);
});

test('πατζούρι: 50 % = 90° γύρω από τον κάθετο άξονα· proepilogi = DefaultValue του IFC', () => {
  const f = feats(), m = plegma(f);
  const c = S.skiastraIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(0.5);
  const xs = [...new Set(koryfes(m, 4).map(v => v[0]))].sort((a, b) => a - b);
  assert.deepEqual(xs.map(x => +x.toFixed(3)), [10, 10.04]);     // το φύλλο (πλάτος 0,6 κατά x) γύρισε κάθετα
  c.thesi(0);
  const r = c.proepilogi();
  assert.deepEqual(r.find(x => x.gid === 'GID-PATZ'), { gid: 'GID-PATZ', timi: 0.5 });
  assert.deepEqual([...new Set(koryfes(m, 4).map(v => +v[0].toFixed(3)))].sort((a, b) => a - b), [10, 10.04]);
});

test('μορφή του GLB: ρολό ως μέρη ενός aggregate (κουτί, οδηγοί, φυλλαράκια με ROLL)· κουτί και οδηγοί ακίνητοι, όχι στη λίστα', () => {
  const G = 'GID-AGG', ROLO = 'IfcShadingDevice.SHUTTER';
  const f = [
    { n: 'ΚΟΥΤΙ', ifc: ROLO, gid: 'GID-KOUTI', goneas: G, bb: [0, 2.2, 0, 1, 2.5, 0.2] },
    { n: 'ΟΔΗΓΟΣ_1', ifc: ROLO, gid: 'GID-OD1', goneas: G, bb: [0, 0, 0, 0.03, 2.2, 0.2] },
    { n: 'ΟΔΗΓΟΣ_2', ifc: ROLO, gid: 'GID-OD2', goneas: G, bb: [0.97, 0, 0, 1, 2.2, 0.2] },
    { n: 'ΦΥΛΛΑΡΑΚΙ_1', ifc: ROLO, gid: 'GID-F1', goneas: G, arth: ROLL({ ParentGlobalId: 'GID-KOUTI' }), bb: [0.03, 0, 0.08, 0.97, 1.1, 0.12] },
    { n: 'ΦΥΛΛΑΡΑΚΙ_2', ifc: ROLO, gid: 'GID-F2', goneas: G, arth: ROLL({ ParentGlobalId: 'GID-KOUTI' }), bb: [0.03, 1.1, 0.08, 0.97, 2.2, 0.12] },
    { n: 'ΑΛΛΟ_ΡΟΛΟ', ifc: ROLO, gid: 'GID-ALLO', goneas: 'GID-AGG-2', bb: [5, 0, 0, 6, 2.5, 0.2] },
  ];
  const r = S.vresSkiastra(f);
  assert.deepEqual(r.kinita.map(k => [k.gid, k.arthrosi.typos, k.skiastro]), [['GID-F1', 'tyligma', 'GID-KOUTI'], ['GID-F2', 'tyligma', 'GID-KOUTI']]);
  // μόνο το ρολό χωρίς πηγή (ως σύνολο, ΚΙΝ-04)· οι οδηγοί του κινούμενου όχι. Η κεφαλή GID-AGG-2 λείπει από τον όροφο:
  // ουδέτερη ετικέτα, κανένα ανύπαρκτο gid, δείκτης του μέρους που υπάρχει
  assert.deepEqual(r.choris.map(c => [c.gid, c.onoma, c.plithos, c.index]), [[null, 'σύνολο GID-AGG-2', 1, 5]]);
  const m = plegma(f), c = S.skiastraIfc({ THREE, feats: f, meshes: [m] });
  const prin = f.map((_, i) => koryfes(m, i));
  c.thesi(1);
  assert.deepEqual(ys(m, 3), [2.2]); assert.deepEqual(ys(m, 4), [2.2]);
  for (const i of [0, 1, 2, 5]) assert.deepEqual(koryfes(m, i), prin[i]);
  c.thesi(0);
  assert.deepEqual(koryfes(m, 3), prin[3]);
});

test('μετάβαση: ease-in-out στη διάρκεια, αλλαγή στόχου στη μέση, αμέσως όταν ζητηθεί', () => {
  const tim = [];
  const m = S.metavasi({ efarmose: v => tim.push(v), diarkeia: 1000 });
  assert.equal(m.stoxos(1), true);
  let t = 0;
  while (m.vima(t)) t += 50;
  assert.equal(m.timi, 1);
  assert.ok(t >= 900 && t <= 1100, `διάρκεια ${t}`);
  assert.ok(tim[1] - tim[0] < tim[10] - tim[9], 'αργή αρχή, γρηγορότερη μέση');
  m.stoxos(0); m.vima(0); m.vima(250);
  const mesi = m.timi;
  assert.ok(mesi < 1 && mesi > 0);
  m.stoxos(0.5, { amesa: true });
  assert.equal(m.timi, 0.5);
  assert.equal(m.kineitai, false);
  assert.equal(m.stoxos(0.5), false);
});

function v3Pseftiko() {
  const FL = new Map(), v3 = { eswteriko: { FL }, sxediaseis: 0, sxediase() { this.sxediaseis++; } };
  const f = feats(), m = plegma(f);
  FL.set('1', { id: 'ΟΡΟΦΟΣ_1', feats: f, meshes: [m] });
  return { v3, m, FL };
}
function rafPseftiko() {
  const oura = []; let tora = 0;
  const raf = cb => { oura.push(cb); };
  const trexe = () => { let n = 0; while (oura.length && n++ < 1000) { tora += 16; oura.shift()(tora); } return n; };
  return { raf, trexe };
}

test('όροφοι: pros(1) κινεί ομαλά με raf· μειωμένη κίνηση ή χωρίς raf = αμέσως· λίστα χωρίς κίνηση με όροφο', () => {
  const { v3, m } = v3Pseftiko(), R = rafPseftiko();
  const c = S.skiastraOrofon({ THREE, v3, raf: R.raf, diarkeia: 400 });
  assert.equal(c.plithos(), 2);
  c.pros(1);
  assert.equal(c.timi(), null);                            // πριν από το πρώτο καρέ: οι αρχικές θέσεις (DefaultValue 0 και 0,5)
  assert.deepEqual(ys(m, 1), [0, 2.2]);
  const kare = R.trexe();
  assert.ok(kare > 10, `καρέ ${kare}`);
  assert.equal(c.timi(), 1);
  assert.deepEqual(ys(m, 1), [2.2]);
  assert.ok(v3.sxediaseis >= kare);
  assert.deepEqual(c.choris().map(x => [x.orofos, x.gid]), [['ΟΡΟΦΟΣ_1', 'GID-ROLO-ENA'], ['ΟΡΟΦΟΣ_1', 'GID-ROLO-GYMNO']]);

  let meiomeni = true;
  const d = v3Pseftiko(), R2 = rafPseftiko();
  const c2 = S.skiastraOrofon({ THREE, v3: d.v3, raf: R2.raf, meiomeni: () => meiomeni });
  c2.pros(0.5);
  assert.equal(c2.timi(), 0.5);                            // αμέσως (WCAG 2.3.3)
  assert.equal(R2.trexe(), 0);
  assert.deepEqual(ys(d.m, 1), [1.1, 2.2]);

  const e = v3Pseftiko();
  const c3 = S.skiastraOrofon({ THREE, v3: e.v3 });
  c3.pros(1);
  assert.equal(c3.timi(), 1);
  assert.deepEqual(c3.thesiTimi(0), ['GID-KOURTINA', 'GID-PATZ']);
  assert.deepEqual(ys(e.m, 1), [0, 2.2]);
});

test('όροφος που φορτώνει αργότερα παίρνει αμέσως την τρέχουσα θέση', () => {
  const { v3, FL } = v3Pseftiko();
  const c = S.skiastraOrofon({ THREE, v3 });
  c.thesiTimi(0.5);
  const f = feats(), m = plegma(f);
  FL.set('2', { id: 'ΟΡΟΦΟΣ_2', feats: f, meshes: [m] });
  c.metaXtisimo();
  assert.deepEqual(ys(m, 1), [1.1, 2.2]);
  assert.equal(c.plithos(), 4);
});

// ΚΙΝ-04 (εισιτήριο 711): μία γραμμή ανά ρολό, όχι ανά φυλλαράκι / οδηγό / κουτί. Δύο μορφές: μέρη κατευθείαν στο ρολό, και
// ρολό → κουρτίνα (IfcShadingDevice USERDEFINED, χωρίς γεωμετρία) → φυλλαράκια (bim εισιτήριο 428). Ανεβαίνει ως τον ανώτερο πρόγονο.
function rolo(gid, x0, { kourtina = false, arth = false } = {}) {
  const R = 'IfcShadingDevice.SHUTTER', K = `${gid}-K`, out = [];
  out.push({ n: `ΡΟΛΟ ${gid}`, ifc: 'IfcShadingDevice.USERDEFINED', gid });   // κεφαλή του συνόλου, χωρίς γεωμετρία
  if (kourtina) out.push({ n: `ΚΟΥΡΤΙΝΑ ${gid}`, ifc: 'IfcShadingDevice.USERDEFINED', gid: K, goneas: gid });
  out.push({ n: 'ΚΟΥΤΙ_ΡΟΛΟΥ', ifc: R, gid: `${gid}-KT`, goneas: gid, bb: [x0, 2.2, 0, x0 + 1, 2.5, 0.2] });
  for (const i of [1, 2]) out.push({ n: `ΟΔΗΓΟΣ_${i}`, ifc: R, gid: `${gid}-OD${i}`, goneas: gid, bb: [x0, 0, 0, x0 + 0.03, 2.2, 0.2] });
  for (let i = 1; i <= 13; i++) {
    out.push({ n: i === 13 ? 'ΤΕΛΕΥΤΑΙΟ_ΦΥΛΛΑΡΑΚΙ' : `ΦΥΛΛΑΡΑΚΙ_3.${i}`, ifc: R, gid: `${gid}-F${i}`, goneas: kourtina ? K : gid,
      ...(arth ? { arth: ROLL({ ParentGlobalId: `${gid}-KT` }) } : {}), bb: [x0 + 0.03, i * 0.15, 0.08, x0 + 0.97, i * 0.15 + 0.15, 0.12] });
  }
  return out;
}
for (const kourtina of [false, true]) {
  test(`ΚΙΝ-04: ρολό με 13 φυλλαράκια, 2 οδηγούς και κουτί, χωρίς άρθρωση ⇒ ΜΙΑ γραμμή (${kourtina ? 'με' : 'χωρίς'} κόμβο κουρτίνας)`, () => {
    const f = [...rolo('GID-R1', 0, { kourtina }), ...rolo('GID-R2', 5, { kourtina })];
    const r = S.vresSkiastra(f);
    assert.deepEqual(r.kinita, []);
    const N = 1 + (kourtina ? 1 : 0) + 1 + 2 + 13;   // όλα τα στοιχεία του συνόλου: ρολό, κουρτίνα, κουτί, οδηγοί, φυλλαράκια
    assert.deepEqual(r.choris.map(c => [c.gid, c.onoma, c.plithos]), [['GID-R1', 'ΡΟΛΟ GID-R1', N], ['GID-R2', 'ΡΟΛΟ GID-R2', N]]);
    assert.match(r.choris[0].logos, /χωρίς άρθρωση στο IFC/);
    assert.equal(r.choris[0].index, 0);   // η κεφαλή: η επιλογή από τη λίστα πάει στο ρολό
  });
  test(`ΚΙΝ-04: φυλλαράκια με άρθρωση ⇒ κουτί και οδηγοί του ίδιου ρολού ΔΕΝ αναφέρονται (${kourtina ? 'με' : 'χωρίς'} κόμβο κουρτίνας)`, () => {
    const f = [...rolo('GID-R1', 0, { kourtina, arth: true }), ...rolo('GID-R2', 5, { kourtina })];
    const r = S.vresSkiastra(f);
    assert.equal(r.kinita.length, 13);
    assert.deepEqual(r.choris.map(c => c.gid), ['GID-R2']);
  });
}

test('ΚΙΝ-04: άρθρωση με ParentGlobalId = το ρολό (κεφαλή) και κόμβος κουρτίνας ⇒ κουτί και οδηγοί καλύπτονται μέσω του ανώτερου προγόνου', () => {
  const f = rolo('GID-R1', 0, { kourtina: true }).map(x => (/ΦΥΛΛΑΡΑΚΙ/.test(x.n) ? { ...x, arth: ROLL({ ParentGlobalId: 'GID-R1' }) } : x));
  const r = S.vresSkiastra(f);
  assert.equal(r.kinita.length, 13);
  assert.deepEqual(r.choris, []);
});

// ΚΙΝ-04 (εισιτήριο 711, έλεγχος): η πραγματική περίπτωση του Γιώργου — μέρη με `goneas` αλλά ΧΩΡΙΣ feature-κεφαλή (το ρολό λείπει
// από τα features). 7 ίδια ρολά ⇒ 7 γραμμές με ουδέτερο όνομα, όχι ΚΟΥΤΙ_ΡΟΛΟΥ με gid που δεν υπάρχει.
test('ΚΙΝ-04: πρόγονος που λείπει από τα features ⇒ μία γραμμή ανά ρολό, «σύνολο <κλειδί>», gid null, δείκτης μέρους', () => {
  const f = [];
  for (let k = 1; k <= 7; k++) f.push(...rolo(`GID-R${k}`, k * 5, { kourtina: k % 2 === 0 }).slice(1));   // χωρίς την κεφαλή
  const r = S.vresSkiastra(f);
  assert.equal(r.choris.length, 7);
  const prwto = r.choris[0];
  assert.deepEqual([prwto.gid, prwto.onoma, prwto.plithos, prwto.xorisArthrosi], [null, 'σύνολο GID-R1', 16, true]);
  assert.ok(f[prwto.index], 'ο δείκτης δείχνει σε στοιχείο που υπάρχει');
  assert.ok(r.choris.every(c => c.gid === null && /^σύνολο GID-R\d$/.test(c.onoma)));
  assert.equal(r.choris[1].plithos, 17);   // με κουρτίνα (+1 μέρος): ο ανώτερος πρόγονος, όχι η κουρτίνα
});

test('vresSkiastra: κόμβος κουρτίνας χωρίς γεωμετρία ⇒ μία γραμμή ανά ρολό· παλιό ευρετήριο ⇒ όπως πριν', async () => {
  const { diloseGoneis } = await import('../../public/v3/meri.js');
  const m = (gid, goneas) => ({ n: gid, gid, goneas, ifc: 'IfcShadingDevice.USERDEFINED' });
  const feats = () => [m('kouti', 'R'), m('fyllo1', 'K'), m('fyllo2', 'K')];
  const goneis = [{ gid: 'R', ifc: 'IfcShadingDevice.SHUTTER', goneas: null }, { gid: 'K', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'R' }];
  const f = feats(); diloseGoneis(f, goneis);
  assert.deepEqual(S.vresSkiastra(f).choris.map(c => [c.onoma, c.plithos]), [['σύνολο R', 3]]);
  assert.deepEqual(S.vresSkiastra(feats()).choris.map(c => [c.onoma, c.plithos]), [['σύνολο R', 1], ['σύνολο K', 2]]);
});
