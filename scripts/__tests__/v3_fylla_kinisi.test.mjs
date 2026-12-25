// Φύλλα στο κοινό σύστημα κινήσεων: fyllaKinita / fyllaOrofonKinisi (fylla_ifc.js) και το φίλτρο του kinitaOrofon (skiastra_ifc.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { dilonetaiKyrio, exeiAnaklisi, filtroEpilegmenon, fyllaKinita, fyllaOrofonKinisi, LOGOS_XORIS_FORA } from '../../public/v3/fylla_ifc.js';
import { kinitaOrofon } from '../../public/v3/skiastra_ifc.js';

const plaisio = arxi => ({ arxi, x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0], platos: 0.9, ypsos: 1.2 });
const PORTA_ARTH = { JointType: 'REVOLUTE', AxisLocation: [6, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90, DefaultValue: 0, Mode: 'ANOIGMA' };
function feats() {
  return [
    { n: 'ΠΟΡΤΑ_OT', ifc: 'IfcDoor.DOOR', gid: 'GID-D1', operationType: 'SINGLE_SWING_LEFT', plaisio: plaisio([0, 0, 0]), bb: [0, 0, 0, 0.9, 2.1, 0.04] },
    { n: 'ΠΑΡΑΘΥΡΟ_ΑΝΑΚΛΙΣΗ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W1', operationType: 'TILTANDTURNLEFTHAND', plaisio: plaisio([3, 1, 0]), bb: [3, 1, 0, 3.9, 2.2, 0.04] },
    { n: 'ΠΟΡΤΑ_ARTH', ifc: 'IfcDoor.DOOR', gid: 'GID-D2', arth: [{ ...PORTA_ARTH, Kyrio: true }], bb: [6, 0, 0, 6.9, 2.1, 0.04] },
    // φύλλο με μεντεσέδες στο μέσο του πάχους και χωρίς fora: καμία φορά ⇒ δεν ανοίγει στην τύχη
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', ifc: 'IfcMember', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-F1', bb: [9.98, 0.1, 1.0, 10.02, 1.9, 1.8] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', ifc: 'IfcDiscreteAccessory', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', gid: 'GID-MA', bb: [9.99, 1.7, 1.79, 10.01, 1.8, 1.81] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', ifc: 'IfcDiscreteAccessory', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', gid: 'GID-MK', bb: [9.99, 0.2, 1.79, 10.01, 0.3, 1.81] },
  ];
}
function plegma(f) {
  const pos = [], fid = [];
  f.forEach((x, i) => {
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
const metakinithike = (mesh, f, index) => JSON.stringify(koryfes(mesh, index)) !== JSON.stringify(koryfes(plegma(f), index));

test('fyllaKinita (άνοιγμα): πόρτες από OperationType και από arth, παράθυρο ανάκλισης· φύλλο χωρίς φορά μόνο στο «Χωρίς πηγή»', () => {
  const f = feats(), m = plegma(f);
  const c = fyllaKinita({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.kinita.map(k => k.gid).sort(), ['GID-D1', 'GID-D2', 'GID-W1']);
  assert.equal(c.kinita.find(k => k.gid === 'GID-W1').arthrosi.leitourgia, 'ANOIGMA');
  assert.deepEqual(c.choris.map(x => [x.gid, x.logos]), [['GID-F1', LOGOS_XORIS_FORA]]);
  c.thesi(1);
  for (const i of [0, 1, 2]) assert.ok(metakinithike(m, f, i), `κινήθηκε το ${f[i].n}`);
  for (const i of [3, 4, 5]) assert.ok(!metakinithike(m, f, i), `έμεινε το ${f[i].n}`);
});

test('fyllaKinita (ανάκλιση): μόνο το παράθυρο που τη δηλώνει, με οριζόντιο άξονα· οι πόρτες μένουν, χωρίς γραμμή στη λίστα', () => {
  const f = feats(), m = plegma(f);
  const c = fyllaKinita({ THREE, feats: f, meshes: [m], leitourgia: 'ANAKLISI' });
  assert.deepEqual(c.kinita.map(k => k.gid), ['GID-W1']);
  const a = c.kinita[0].arthrosi;
  assert.equal(a.leitourgia, 'ANAKLISI');
  assert.ok(Math.abs(a.axonas.katefthynsi[1]) < 1e-9, 'άξονας ανάκλισης οριζόντιος (όχι ο κάθετος του ανοίγματος)');
  assert.deepEqual(c.choris.map(x => x.gid), ['GID-F1'], 'η λίστα είναι του ανοίγματος, όχι «πόρτα χωρίς ανάκλιση»');
  c.thesi(1);
  assert.ok(metakinithike(m, f, 1));
  for (const i of [0, 2, 3]) assert.ok(!metakinithike(m, f, i), `έμεινε το ${f[i].n}`);
});

test('φύλλο με μεντεσέδες (έκκεντροι ⇒ φορά): ανοίγει στο άνοιγμα, μένει ακίνητο στην ανάκλιση', () => {
  const f = feats().slice(3);
  f[0] = { ...f[0], bb: [9.995, 0.1, 1.0, 10.02, 1.9, 1.8] };   // οι μεντεσέδες (x 9,99…10,01) στη μία όψη του πάχους
  const m = plegma(f);
  const an = fyllaKinita({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(an.kinita.map(k => [k.gid, k.pigi]), [['GID-F1', 'mentesedes']]);
  assert.deepEqual(an.choris, []);
  const ak = fyllaKinita({ THREE, feats: f, meshes: [plegma(f)], leitourgia: 'ANAKLISI' });
  assert.deepEqual(ak.kinita, [], 'οι μεντεσέδες δίνουν μόνο άνοιγμα');
});

test('ανάκλιση από το Mode του arth: η άρθρωση ANAKLISI κινείται μόνο στην ανάκλιση, η ANOIGMA μόνο στο άνοιγμα', () => {
  const ANAKL = { JointType: 'REVOLUTE', AxisLocation: [6, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 12, Mode: 'ANAKLISI' };
  const f = [{ n: 'ΠΑΡΑΘΥΡΟ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W2', arth: [PORTA_ARTH, ANAKL], bb: [6, 0, 0, 6.9, 1.2, 0.04] }];
  const m = plegma(f);
  assert.equal(fyllaKinita({ THREE, feats: f, meshes: [m] }).kinita[0].arthrosi.leitourgia, 'ANOIGMA');
  assert.equal(fyllaKinita({ THREE, feats: f, meshes: [m], leitourgia: 'ANAKLISI' }).kinita[0].arthrosi.leitourgia, 'ANAKLISI');
  assert.equal(exeiAnaklisi(f), true);
  assert.equal(exeiAnaklisi([{ arth: [PORTA_ARTH] }, { operationType: 'SINGLE_SWING_LEFT' }]), false);
  assert.equal(exeiAnaklisi(feats()), true, 'TILTANDTURN* = ανάκλιση');
});

test('κύριο φύλλο μόνο από δήλωση στα δεδομένα· χωρίς δήλωση κανένα (καμία εικασία)', () => {
  const f = feats(), m = plegma(f);
  const c = fyllaKinita({ THREE, feats: f, meshes: [m] });
  assert.deepEqual(c.kinita.filter(k => k.kyrio).map(k => k.gid), ['GID-D2']);
  assert.equal(dilonetaiKyrio({ kyrio: true }), true);
  assert.equal(dilonetaiKyrio({ arth: { Kyrio: true } }), true);
  assert.equal(dilonetaiKyrio({ kyrio: 'true', arth: [{ Kyrio: 1 }] }), false, 'μόνο αληθής λογική τιμή');
  assert.equal(dilonetaiKyrio({}), false);
});

test('filtroEpilegmenon: το ίδιο το στοιχείο, ή φύλλο του επιλεγμένου κουφώματος (goneas)· άλλος όροφος όχι', () => {
  const f = [{ gid: 'K1' }, { gid: 'L1', goneas: 'K1' }, { gid: 'L2', goneas: 'K2' }, { gid: 'K2' }];
  const x = (orofos, index) => ({ orofos, index, gid: f[index].gid, feats: f });
  const fi = filtroEpilegmenon([{ orofos: 'Ο1', id: 0 }]);
  assert.deepEqual([x('Ο1', 0), x('Ο1', 1), x('Ο1', 2), x('Ο2', 1)].map(fi), [true, true, false, false]);
  assert.equal(filtroEpilegmenon([{ orofos: 'Ο1', id: 2 }])(x('Ο1', 2)), true);
  assert.equal(filtroEpilegmenon([])(x('Ο1', 0)), false);
  const xg = [{}, { goneas: 'K1' }];   // στοιχεία χωρίς GlobalId: ταιριάζει μόνο ο ίδιος δείκτης
  const y = index => ({ orofos: 'Ο1', index, gid: undefined, feats: xg });
  assert.deepEqual([y(0), y(1)].map(filtroEpilegmenon([{ orofos: 'Ο1', id: 0 }])), [true, false]);
  assert.equal(filtroEpilegmenon(null)(x('Ο1', 0)), false);
});

// ─── φίλτρο του kinitaOrofon (κοινό με ρολά / έπιπλα), με ψεύτικο ελεγκτή ορόφου ───
function pseftikoV3(plithos = 3) {
  const feats = Array.from({ length: plithos }, (_, i) => ({ gid: `G${i}` }));
  const rec = { id: 'Ο1', meshes: [{}], feats };
  let ftiaxtikan = 0;
  const ftiaxe = () => {
    ftiaxtikan++;
    const kinita = feats.map((x, index) => ({ index, gid: x.gid, kyrio: index === 0, arthrosi: { gid: x.gid } }));
    const theseis = new Map();
    return { kinita, choris: [], timiTou: a => theseis.get(a) ?? 0, thesi(t) { for (const k of kinita) theseis.set(k.arthrosi, typeof t === 'function' ? t(k.arthrosi) : t); } };
  };
  return { v3: { eswteriko: { FL: new Map([['Ο1', rec]]) } }, ftiaxe, ftiaxtikan: () => ftiaxtikan };
}
test('kinitaOrofon: με φίλτρο κινούνται μόνο όσα περνούν, τα άλλα κρατούν τη θέση τους· χωρίς φίλτρο όλα, όπως πριν', () => {
  const p = pseftikoV3();
  const c = kinitaOrofon({ THREE, v3: p.v3, ftiaxe: p.ftiaxe });
  const ola = () => c.evros();
  c.pros(1, { filtro: x => x.index === 1 });
  assert.equal(c.stoxos(), null, 'μικτή κατάσταση');
  assert.deepEqual(ola(), { min: 0, max: 1, mesi: 1 / 3 });
  c.pros(0.5, { filtro: x => x.gid === 'G2' });
  assert.deepEqual(ola(), { min: 0, max: 1, mesi: 0.5 });
  c.pros(1);
  assert.equal(c.stoxos(), 1); assert.equal(c.timi(), 1);
  c.pros(0, { filtro: x => x.kyrio });
  assert.deepEqual(ola(), { min: 0, max: 1, mesi: 2 / 3 });
  assert.equal(c.exei(x => x.kyrio), true);
  assert.equal(c.exei(x => x.gid === 'ΑΛΛΟ'), false);
});

test('kinitaOrofon.ksanaFtiaxe: νέοι ελεγκτές στο επόμενο κάλεσμα και οι εντολές ξεχνιούνται', () => {
  const p = pseftikoV3();
  const c = kinitaOrofon({ THREE, v3: p.v3, ftiaxe: p.ftiaxe });
  c.pros(1, { filtro: x => x.index === 0 });
  assert.equal(p.ftiaxtikan(), 1);
  c.ksanaFtiaxe();
  assert.equal(c.stoxos(), 0);
  assert.deepEqual(c.evros(), { min: 0, max: 0, mesi: 0 }, 'καμία παλιά εντολή με φίλτρο');
  assert.equal(p.ftiaxtikan(), 2, 'νέος ελεγκτής στο επόμενο κάλεσμα');
  const q = pseftikoV3(), ca = kinitaOrofon({ THREE, v3: q.v3, ftiaxe: q.ftiaxe, apoArxiki: true });
  ca.pros(1, { filtro: x => x.index === 0 });
  assert.equal(ca.stinArxiki(), false);
  ca.ksanaFtiaxe();
  assert.equal(ca.stinArxiki(), true, 'καμία εντολή με φίλτρο δεν μένει μετά το ξαναφτιάξιμο');
});

test('fyllaOrofonKinisi: άνοιγμα ↔ ανάκλιση κλείνει πρώτα όλα και αλλάζει το τι κινείται· «Κύριο» μόνο αν δηλώνεται', () => {
  const f = feats(), m = plegma(f);
  const FL = new Map([['Ο1', { id: 'Ο1', meshes: [m], feats: f }]]);
  const c = fyllaOrofonKinisi({ THREE, v3: { eswteriko: { FL } } });
  assert.equal(c.leitourgia(), 'ANOIGMA');
  assert.equal(c.plithos(), 3);
  assert.equal(c.exeiKyria(), true);
  assert.equal(c.exeiAnaklisi(), true);
  c.thesiTimi(1, { filtro: x => x.gid === 'GID-D1' });
  assert.ok(metakinithike(m, f, 0) && !metakinithike(m, f, 2));
  assert.equal(c.allaxeLeitourgia('ANAKLISI'), true);
  for (const i of [0, 1, 2]) assert.ok(!metakinithike(m, f, i), 'όλα κλειστά πριν από την αλλαγή');
  assert.equal(c.plithos(), 1);
  assert.equal(c.exeiKyria(), false, 'η πόρτα με Kyrio δεν ανακλίνεται');
  c.thesiTimi(1);
  assert.ok(metakinithike(m, f, 1) && !metakinithike(m, f, 0));
  assert.equal(c.allaxeLeitourgia('ANAKLISI'), false);
  assert.equal(c.allaxeLeitourgia('ΑΛΛΟ'), false);
  c.allaxeLeitourgia('ANOIGMA');
  assert.ok(!metakinithike(m, f, 1), 'κλειστό μετά την επιστροφή στο άνοιγμα');
  assert.deepEqual(c.choris().map(x => [x.orofos, x.gid]), [['Ο1', 'GID-F1']]);
});
