// ΚΙΝ-02 βήμα 4: ντουλάπια (REVOLUTE) και συρτάρια (PRISMATIC) επίπλων από το πεδίο `arth`
// (Pset PAGONIS_Arthrosi, εντολή glb-arthroseis του pagonis-bim). Συνθετικά fixtures (ADR-0007), πραγματικό three, χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const E = await import('../../public/v3/epipla_ifc.js');
const S = await import('../../public/v3/skiastra_ifc.js');

const PORTA = (extra = {}) => [{ JointType: 'REVOLUTE', AxisLocation: [0, 0, 0.6], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90, DefaultValue: 0, Mode: 'ANOIGMA', ...extra }];
const SYRTARI = (extra = {}) => [{ JointType: 'PRISMATIC', AxisLocation: [2, 0.6, 0.6], AxisDirection: [0, 0, 1], LowerLimit: 0, UpperLimit: 0.4, DefaultValue: 0, Mode: 'ANOIGMA', ...extra }];
function feats() {
  return [
    // 0: κουφάρι ντουλαπιού (ακίνητο)
    { n: 'ΝΤΟΥΛΑΠΙ_1', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-NT1', bb: [0, 0, 0, 0.6, 0.8, 0.6] },
    // 1: πόρτα του, REVOLUTE με ParentGlobalId, μεντεσές στο x = 0, z = 0.6
    { n: 'ΠΟΡΤΑ_1', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-PORTA', arth: PORTA({ ParentGlobalId: 'GID-NT1' }), bb: [0, 0, 0.6, 0.6, 0.8, 0.62] },
    // 2: συρταριέρα (IFC2X3: IfcFurnishingElement)
    { n: 'ΣΥΡΤΑΡΙΕΡΑ', p: 'ΟΡΟΦΟΣ_1/IfcFurnishingElement/ΣΥΡΤΑΡΙΕΡΑ', gid: 'GID-SYR', bb: [2, 0, 0, 2.5, 0.8, 0.6] },
    // 3: συρτάρι της, PRISMATIC κατά +z, χωρίς ParentGlobalId (κουτί μέσα στο κουτί της)
    { n: 'ΣΥΡΤΑΡΙ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-SYRTARI', arth: SYRTARI(), bb: [2.05, 0.5, 0.05, 2.45, 0.7, 0.6] },
    // 4: έπιπλο με άρθρωση πάνω στο ίδιο το σώμα → δεν κινείται
    { n: 'ΕΝΑ_ΣΩΜΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-ENA', arth: PORTA(), bb: [5, 0, 0, 5.6, 0.8, 0.6] },
    // 5: έπιπλο χωρίς άρθρωση
    { n: 'ΤΡΑΠΕΖΙ', ifc: 'IfcFurniture.TABLE', gid: 'GID-TRAP', bb: [8, 0, 0, 9, 0.75, 1] },
    // 6: σκίαστρο με άρθρωση: δουλειά των σκιάστρων, όχι των επίπλων
    { n: 'ΠΑΤΖΟΥΡΙ', ifc: 'IfcShadingDevice.SHUTTER', gid: 'GID-PATZ', arth: PORTA(), bb: [10, 0, 0, 10.6, 2, 0.04] },
  ];
}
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
const timesAxona = (mesh, index, a) => [...new Set(koryfes(mesh, index).map(v => +v[a].toFixed(3)))].sort((x, y) => x - y);

test('αναγνώριση: κινούνται μόνο η πόρτα και το συρτάρι· σώμα με άρθρωση και έπιπλο χωρίς άρθρωση στη λίστα· σκίαστρο εκτός', () => {
  const f = feats();
  assert.deepEqual(f.map(E.einaiEpiplo), [true, false, true, false, true, true, false]);
  const r = E.vresEpipla(f);
  assert.deepEqual(r.kinita.map(k => [k.gid, k.arthrosi.typos, k.skiastro]), [['GID-PORTA', 'peristrofi', 'GID-NT1'], ['GID-SYRTARI', 'olisthisi', 'GID-SYR']]);
  assert.deepEqual(r.choris.map(c => c.gid), ['GID-ENA', 'GID-TRAP']);
  assert.match(r.choris[0].logos, /ολόκληρο το έπιπλο/);
  assert.match(r.choris[1].logos, /χωρίς άρθρωση στο IFC/);
});

test('ROLL σε μέρος επίπλου: δεν κινείται, λόγος «δεν ισχύει για έπιπλο»· άκυρη άρθρωση: λόγος από τον έλεγχο', () => {
  const f = feats();
  f[3].arth = [{ JointType: 'ROLL', AxisLocation: [2, 0.8, 0.6], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 0.2, DefaultValue: 0, Mode: 'ANOIGMA', ParentGlobalId: 'GID-SYR' }];
  f[1].arth = PORTA({ AxisDirection: [0, 0, 0], ParentGlobalId: 'GID-NT1' });
  const r = E.vresEpipla(f);
  assert.deepEqual(r.kinita, []);
  assert.match(r.choris.find(c => c.gid === 'GID-SYRTARI').logos, /tyligma δεν ισχύει για έπιπλο/);
  assert.match(r.choris.find(c => c.gid === 'GID-PORTA').logos, /μηδενική/);
});

test('0 / 50 / 100 %: η πόρτα γυρίζει γύρω από τον μεντεσέ, το συρτάρι βγαίνει 0,2 / 0,4 m· κουφάρια μένουν· το 0 επαναφέρει ακριβώς', () => {
  const f = feats(), m = plegma(f);
  const prin = f.map((_, i) => koryfes(m, i));
  const c = E.epiplaIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(0.5);
  assert.deepEqual(timesAxona(m, 3, 2), [0.25, 0.8]);       // συρτάρι: +0,2 m κατά z
  c.thesi(1);
  assert.deepEqual(timesAxona(m, 3, 2), [0.45, 1]);         // +0,4 m (UpperLimit)
  assert.deepEqual(timesAxona(m, 1, 0), [0, 0.02]);          // πόρτα 90°: το φύλλο (0,6 κατά x) έγινε κάθετο, πάχος 0,02
  for (const i of [0, 2, 4, 5, 6]) assert.deepEqual(koryfes(m, i), prin[i], `το feature ${i} δεν κινείται`);
  c.thesi(0);
  assert.deepEqual(koryfes(m, 1), prin[1]);
  assert.deepEqual(koryfes(m, 3), prin[3]);
  assert.equal(c.timi(), 0);
});

test('όροφοι: epiplaOrofon χωρίς raf = αμέσως· λίστα χωρίς κίνηση με όροφο', () => {
  const FL = new Map(), v3 = { eswteriko: { FL }, sxediaseis: 0, sxediase() { this.sxediaseis++; } };
  const f = feats(), m = plegma(f);
  FL.set('1', { id: 'ΟΡΟΦΟΣ_1', feats: f, meshes: [m] });
  const c = E.epiplaOrofon({ THREE, v3 });
  assert.equal(c.plithos(), 2);
  c.pros(1);
  assert.equal(c.timi(), 1);
  assert.deepEqual(timesAxona(m, 3, 2), [0.45, 1]);
  assert.deepEqual(c.choris().map(x => [x.orofos, x.gid]), [['ΟΡΟΦΟΣ_1', 'GID-ENA'], ['ΟΡΟΦΟΣ_1', 'GID-TRAP']]);
  assert.ok(v3.sxediaseis >= 1);
});

test('μικρά του ΔΕΚΤΟ: ParentGlobalId αποφασίζει μόνο του· κινητό χωρίς πλέγμα στη λίστα· proepilogi ενημερώνει την timi', () => {
  // ParentGlobalId σε στοιχείο που δεν είναι έπιπλο: δεν «αρπάζεται» από το κουτί του ντουλαπιού, ακόμη κι αν είναι μέσα του
  const f = feats();
  f[1].arth = PORTA({ ParentGlobalId: 'GID-ALLO' });
  assert.ok(!E.vresEpipla(f).kinita.some(k => k.gid === 'GID-PORTA'));

  // Το συρτάρι χωρίς πλέγμα (λείπει από το GLB): στη λίστα με λόγο
  const g = feats(), m = plegma(g.slice(0, 3));
  const c = E.epiplaIfc({ THREE, feats: g, meshes: [m] });
  assert.deepEqual(c.kinita.map(k => k.gid), ['GID-PORTA']);
  assert.match(c.choris.find(x => x.gid === 'GID-SYRTARI').logos, /χωρίς πλέγμα στο GLB/);

  // proepilogi: ίδια DefaultValue → timi αυτή· διαφορετικές → null (μικτή)
  const h = feats(); h[1].arth = PORTA({ ParentGlobalId: 'GID-NT1', DefaultValue: 0.5 }); h[3].arth = SYRTARI({ DefaultValue: 0.5 });
  const c2 = E.epiplaIfc({ THREE, feats: h, meshes: [plegma(h)] });
  c2.proepilogi();
  assert.equal(c2.timi(), 0.5);
  h[3].arth = SYRTARI({ DefaultValue: 1 });
  const c3 = E.epiplaIfc({ THREE, feats: h, meshes: [plegma(h)] });
  c3.proepilogi();
  assert.equal(c3.timi(), null);
});

test('όρια πλέγματος: ενδιάμεσο καρέ μόνο μεγαλώνει το κουτί (περιέχει τις κινημένες κορυφές)· το τελευταίο καρέ τα ξαναϋπολογίζει ακριβώς', () => {
  const f = feats(), m = plegma(f), g = m.geometry;
  g.computeBoundingBox(); g.computeBoundingSphere();
  const c = E.epiplaIfc({ THREE, feats: f, meshes: [m] });
  c.thesi(1, { akrives: false });
  const p = g.getAttribute('position'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); assert.ok(g.boundingBox.containsPoint(v)); assert.ok(g.boundingSphere.containsPoint(v)); }
  c.thesi(0);                                              // akrives (προεπιλογή): ίδιο με πλήρη υπολογισμό
  const akrives = g.boundingBox.clone(); g.computeBoundingBox();
  assert.ok(akrives.equals(g.boundingBox));

  // όροφοι με raf: το τελευταίο καρέ δίνει ακριβή όρια
  const FL = new Map(), v3 = { eswteriko: { FL }, sxediase() {} };
  const h = feats(), mh = plegma(h); FL.set('1', { id: 'Ο1', feats: h, meshes: [mh] });
  const oura = []; let tora = 0;
  const o = E.epiplaOrofon({ THREE, v3, raf: cb => oura.push(cb), diarkeia: 200 });
  o.pros(1);
  while (oura.length) { tora += 16; oura.shift()(tora); }
  const telos = mh.geometry.boundingBox.clone(); mh.geometry.computeBoundingBox();
  assert.ok(telos.equals(mh.geometry.boundingBox));
});

const orfanes = l => l.filter(c => /δεν βρέθηκε/.test(c.logos)).map(c => c.gid);

test('ParentGlobalId που δεν υπάρχει στον όροφο: στη λίστα με λόγο, μία φορά (έπιπλα ή σκίαστρα, ποτέ και στα δύο)', () => {
  const f = feats();
  f[1].arth = PORTA({ ParentGlobalId: 'GID-AGNOSTO' });
  const e = E.vresEpipla(f);
  assert.ok(!e.kinita.some(k => k.gid === 'GID-PORTA'));
  assert.deepEqual(orfanes(e.choris), ['GID-PORTA']);
  assert.match(e.choris.find(c => c.gid === 'GID-PORTA').logos, /ο γονέας GID-AGNOSTO .*δεν βρέθηκε/);
  assert.deepEqual(orfanes(S.vresSkiastra(f).choris), []);

  // Μέρη σκιάστρου: ROLL, φύλλο με ίδιο goneas, φύλλο μέσα στο κουτί του πατζουριού → μόνο στα σκίαστρα
  const g = feats();
  g[6].goneas = 'GID-SYNOLO';
  const part = (gid, extra) => ({ n: gid, ifc: 'IfcBuildingElementPart.NOTDEFINED', gid, arth: PORTA({ ParentGlobalId: 'GID-AGNOSTO' }), bb: [30, 0, 0, 31, 1, 1], ...extra });
  g.push(part('GID-KOURTINA', { arth: PORTA({ JointType: 'ROLL', ParentGlobalId: 'GID-AGNOSTO' }) }),
    part('GID-FYLLO-AGG', { goneas: 'GID-SYNOLO' }),
    part('GID-FYLLO-BB', { bb: [10.1, 0.1, 0, 10.5, 1.9, 0.04] }));
  assert.deepEqual(orfanes(S.vresSkiastra(g).choris), ['GID-KOURTINA', 'GID-FYLLO-AGG', 'GID-FYLLO-BB']);
  assert.deepEqual(orfanes(E.vresEpipla(g).choris), []);
});

test('φύλλο κουφώματος με arth και άγνωστο γονέα → όχι στα «Έπιπλα»· το αναφέρει το fylla_ifc', async () => {
  const F = await import('../../public/v3/fylla_ifc.js');
  const f = feats();
  f.push({ n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', ifc: 'IfcMember.NOTDEFINED', gid: 'GID-FYLLO', bb: [50, 0, 0, 50.9, 2.1, 0.05],
    arth: PORTA({ ParentGlobalId: 'GID-AGNOSTO' }) });
  const e = E.vresEpipla(f);
  assert.ok(![...e.kinita, ...e.choris].some(k => k.gid === 'GID-FYLLO'), 'όχι στη λίστα «Έπιπλα»');
  assert.deepEqual(orfanes(S.vresSkiastra(f).choris), []);
  const fy = F.vresFylla(f);
  assert.ok([...fy.fylla, ...fy.choris].some(k => k.gid === 'GID-FYLLO'), 'το αναφέρει το fylla_ifc');
});

test('γονέας που υπάρχει αλλά είναι άλλου είδους: καμία εγγραφή για το μέρος, όπως πριν (και με gid σε λίστα)', () => {
  for (const gid of ['GID-TOIXOS', ['GID-PROTO', 'GID-TOIXOS']]) {
    const f = feats();
    f.push({ n: 'ΤΟΙΧΟΣ', ifc: 'IfcWall.STANDARD', gid, bb: [40, 0, 0, 44, 3, 0.2] });
    f[1].arth = PORTA({ ParentGlobalId: 'GID-TOIXOS' });
    for (const x of [E.vresEpipla(f), S.vresSkiastra(f)]) {
      assert.ok(![...x.kinita, ...x.choris].some(k => k.gid === 'GID-PORTA'));
    }
  }
});

// Έπιπλα: ο ΑΜΕΣΟΣ γονέας (απόφαση συντονιστή στον έλεγχο του ΚΙΝ-04), όχι ο ανώτερος πρόγονος όπως στα ρολά.
test('ΚΙΝ-04: έπιπλο με μέρη χωρίς άρθρωση ⇒ μία γραμμή ανά έπιπλο (άμεσος γονέας), όχι ανά μέρος', () => {
  const F = 'IfcFurniture';
  const f = [
    { n: 'ΠΟΡΤΑ_1', ifc: F, gid: 'GID-P1', goneas: 'GID-NT' },
    { n: 'ΠΟΡΤΑ_2', ifc: F, gid: 'GID-P2', goneas: 'GID-NT' },
    { n: 'ΝΤΟΥΛΑΠΙ', ifc: F, gid: 'GID-NT', goneas: 'GID-KOUZ' },   // η κεφαλή μετά τα μέρη: όνομα και δείκτης από αυτήν
    { n: 'ΚΑΡΕΚΛΑ', ifc: F, gid: 'GID-KAR' },
    { n: 'ΚΟΥΖΙΝΑ', ifc: F, gid: 'GID-KOUZ' },
  ];
  const r = E.vresEpipla(f);
  assert.deepEqual(r.choris.map(c => [c.gid, c.onoma, c.plithos, c.index]),
    [['GID-NT', 'ΝΤΟΥΛΑΠΙ', 3, 2], ['GID-KAR', 'ΚΑΡΕΚΛΑ', 1, 3], ['GID-KOUZ', 'ΚΟΥΖΙΝΑ', 1, 4]]);
});

test('ΚΙΝ-04: πόρτα με άρθρωση σε ένα ντουλάπι ΔΕΝ κρύβει τα άλλα ντουλάπια της ίδιας κουζίνας', () => {
  const F = 'IfcFurniture';
  const f = [
    { n: 'ΚΟΥΖΙΝΑ', ifc: F, gid: 'GID-KOUZ' },
    { n: 'ΝΤΟΥΛΑΠΙ_1', ifc: F, gid: 'GID-NT1', goneas: 'GID-KOUZ' },
    { n: 'ΠΟΡΤΑ_1', ifc: F, gid: 'GID-P1', goneas: 'GID-NT1', arth: PORTA({ ParentGlobalId: 'GID-NT1' }) },
    { n: 'ΝΤΟΥΛΑΠΙ_2', ifc: F, gid: 'GID-NT2', goneas: 'GID-KOUZ' },
    { n: 'ΠΟΡΤΑ_2', ifc: F, gid: 'GID-P2', goneas: 'GID-NT2' },
  ];
  const r = E.vresEpipla(f);
  assert.deepEqual(r.kinita.map(k => k.gid), ['GID-P1']);
  const gids = r.choris.map(c => c.gid);
  assert.ok(gids.includes('GID-NT2'), 'το ντουλάπι 2 χωρίς άρθρωση αναφέρεται');
  assert.ok(!gids.includes('GID-NT1'), 'το ντουλάπι 1 κινείται: όχι στη λίστα');
});

test('όροφοι: έπιπλο με DefaultValue ξεκινά κλειστό (η αρχική θέση του μοντέλου ισχύει μόνο στα ρολά)', () => {
  const f = feats(); f[3].arth = SYRTARI({ DefaultValue: 0.5 });
  const m = plegma(f), prin = koryfes(m, 3), v3 = { eswteriko: { FL: new Map([['1', { id: 'ΟΡΟΦΟΣ_1', feats: f, meshes: [m] }]]) }, sxediase() {} };
  const c = E.epiplaOrofon({ THREE, v3 });
  c.metaXtisimo();
  assert.deepEqual(koryfes(m, 3), prin);
  assert.equal(c.timi(), 0);
  assert.equal(c.arxiki, undefined);
});
