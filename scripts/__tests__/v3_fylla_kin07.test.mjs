// ΚΙΝ-07 (εισιτήριο 723): το κουμπί «Άνοιγμα φύλλων» κινεί και πόρτες / παράθυρα με τη σειρά πηγών του ADR-0014
// (arth → OperationType + πλαίσιο → μεντεσέδες). Συνθετικά fixtures (ADR-0007), πραγματικό three, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { fyllaIfc, LOGOS_PORTA_XORIS_PIGI, LOGOS_POLLA_FYLLA, vresArthromena } from '../../public/v3/fylla_ifc.js';
import { epiplaIfc, einaiEpiplo } from '../../public/v3/epipla_ifc.js';
import { KLASEIS_EPIPLON } from '../../public/v3/arthroseis.js';

// Κόσμος Y-πάνω (όπως το GLB). Πλαίσιο πόρτας: πλάτος κατά +X, φορά ανοίγματος +Z, πάνω +Y.
const plaisio = arxi => ({ arxi, x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0], platos: 0.9, ypsos: 2.1 });
const SYRTARI = { JointType: 'PRISMATIC', AxisLocation: [6, 0.5, 0], AxisDirection: [0, 0, 1], LowerLimit: 0, UpperLimit: 0.4, DefaultValue: 0, Mode: 'ANOIGMA' };
const PORTA_FREATIOU = { JointType: 'PRISMATIC', AxisLocation: [9, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 0.8, DefaultValue: 0, Mode: 'ANOIGMA' };
const ROLO = { JointType: 'ROLL', AxisLocation: [12, 2, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 2, DefaultValue: 0, Mode: 'ANOIGMA' };

function feats() {
  return [
    { n: 'ΠΟΡΤΑ_ΑΝΟΙΓΟΜΕΝΗ', ifc: 'IfcDoor.DOOR', gid: 'GID-D1', operationType: 'SINGLE_SWING_LEFT', plaisio: plaisio([0, 0, 0]), bb: [0, 0, 0, 0.9, 2.1, 0.04] },
    { n: 'ΠΟΡΤΑ_ΣΥΡΟΜΕΝΗ', ifc: 'IfcDoor.DOOR', gid: 'GID-D2', operationType: 'SLIDING_TO_RIGHT', plaisio: plaisio([3, 0, 0]), bb: [3, 0, 0, 3.9, 2.1, 0.04] },
    { n: 'ΠΟΡΤΑ_ΧΩΡΙΣ_ΠΗΓΗ', ifc: 'IfcDoor.DOOR', gid: 'GID-D3', bb: [20, 0, 0, 20.9, 2.1, 0.04] },
    { n: 'ΣΥΡΤΑΡΙΕΡΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-E1', bb: [6, 0, 0, 6.6, 1, 0.6] },
    { n: 'ΣΥΡΤΑΡΙ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-E1-S', arth: [{ ...SYRTARI, ParentGlobalId: 'GID-E1' }], bb: [6.05, 0.4, 0.05, 6.55, 0.6, 0.6] },
    { n: 'ΠΟΡΤΑ_ΦΡΕΑΤΙΟΥ', ifc: 'IfcDoor.DOOR', gid: 'GID-D4', arth: [PORTA_FREATIOU], bb: [9, 0, 0, 9.8, 2.1, 0.04] },
    { n: 'ΠΑΡΑΘΥΡΟ_ΣΤΑΘΕΡΟ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W1', operationType: 'FIXEDCASEMENT', plaisio: plaisio([15, 1, 0]), bb: [15, 1, 0, 15.9, 2, 0.04] },
    { n: 'ΡΟΛΟ', ifc: 'IfcShadingDevice.SHUTTER', gid: 'GID-R1', arth: [ROLO], bb: [12, 0, 0, 13, 2, 0.05] },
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
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
  return out;
};
const kouti = pts => {
  const b = new THREE.Box3().setFromPoints(pts);
  return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => Math.round(v * 1000) / 1000);
};
const stinGonia = (f, mesh) => feats().map((x, i) => i).filter(i => i !== f).map(i => kouti(koryfes(mesh, i)));

test('vresArthromena: πόρτα από OperationType, συρόμενη, πόρτα φρεατίου από arth· έπιπλο και σκίαστρο όχι', () => {
  const { kinita, choris } = vresArthromena(feats());
  assert.deepEqual(kinita.map(k => [k.onoma, k.pigi, k.arthrosi.typos]), [
    ['ΠΟΡΤΑ_ΦΡΕΑΤΙΟΥ', 'arth', 'olisthisi'],
    ['ΠΟΡΤΑ_ΑΝΟΙΓΟΜΕΝΗ', 'operationType', 'peristrofi'],
    ['ΠΟΡΤΑ_ΣΥΡΟΜΕΝΗ', 'operationType', 'olisthisi'],
  ]);
  assert.deepEqual(choris.map(x => [x.onoma, x.logos]), [['ΠΟΡΤΑ_ΧΩΡΙΣ_ΠΗΓΗ', LOGOS_PORTA_XORIS_PIGI]]);
});

test('fyllaIfc: πόρτα με μόνο OperationType περιστρέφεται 90° γύρω από την αριστερή ακμή προς +y', () => {
  const f = feats(), mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  const allaPrin = stinGonia(0, mesh);
  c.thesi(90);
  assert.deepEqual(kouti(koryfes(mesh, 0)), [-0.04, 0, 0, 0, 2.1, 0.9], 'το ελεύθερο άκρο (x = 0,9) πήγε στο z = +0,9');
  c.thesi(0);
  assert.deepEqual(kouti(koryfes(mesh, 0)), [0, 0, 0, 0.9, 2.1, 0.04], 'κλείνει ακριβώς');
  assert.deepEqual(stinGonia(0, mesh), allaPrin);
});

test('fyllaIfc: συρόμενη πόρτα ολισθαίνει κατά το πλάτος της (SLIDING_TO_RIGHT → +x)', () => {
  const f = feats(), mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  c.thesi(90);
  assert.deepEqual(kouti(koryfes(mesh, 1)), [3.9, 0, 0, 4.8, 2.1, 0.04]);
  c.thesi(45);
  assert.deepEqual(kouti(koryfes(mesh, 1)), [3.45, 0, 0, 4.35, 2.1, 0.04], 'μισό κουμπί = μισή διαδρομή');
});

test('fyllaIfc: πόρτα φρεατίου με arth ολισθαίνει· σκίαστρο, έπιπλο, σταθερό παράθυρο και πόρτα χωρίς πηγή μένουν', () => {
  const f = feats(), mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  const akinita = [2, 3, 4, 6, 7], prin = akinita.map(i => kouti(koryfes(mesh, i)));
  const ap = c.thesi(90);
  assert.deepEqual(kouti(koryfes(mesh, 5)), [9.8, 0, 0, 10.6, 2.1, 0.04]);
  assert.deepEqual(akinita.map(i => kouti(koryfes(mesh, i))), prin);
  assert.deepEqual(ap.map(x => x.gid).sort(), ['GID-D1', 'GID-D2', 'GID-D4']);
  assert.deepEqual(c.choris.map(x => x.onoma), ['ΠΟΡΤΑ_ΧΩΡΙΣ_ΠΗΓΗ']);
});

test('συρτάρι επίπλου με arth: ολισθαίνει με τον ελεγκτή «Έπιπλα» (μία κίνηση, όχι δύο ελεγκτές στις ίδιες κορυφές)', () => {
  const f = feats(), mesh = plegma(f);
  const fylla = fyllaIfc({ THREE, feats: f, meshes: [mesh] }), epipla = epiplaIfc({ THREE, feats: f, meshes: [mesh] });
  fylla.thesi(90);
  assert.deepEqual(kouti(koryfes(mesh, 4)), [6.05, 0.4, 0.05, 6.55, 0.6, 0.6], 'το κουμπί φύλλων δεν αγγίζει το συρτάρι');
  epipla.thesi(1);
  assert.deepEqual(kouti(koryfes(mesh, 4)), [6.05, 0.4, 0.45, 6.55, 0.6, 1], 'ολισθαίνει 0,40 κατά +z');
});

test('πηγή 1 κερδίζει: φύλλο με arth δεν ξανακινείται από τους μεντεσέδες· OperationType με δύο φύλλα σε ένα στοιχείο → λίστα', () => {
  const f = [
    { n: 'ΔΙΦΥΛΛΗ', ifc: 'IfcDoor.DOOR', gid: 'GID-DD', operationType: 'DOUBLE_DOOR_SINGLE_SWING', plaisio: plaisio([0, 0, 0]), bb: [0, 0, 0, 0.9, 2.1, 0.04] },
  ];
  assert.deepEqual(vresArthromena(f).choris.map(x => x.logos), [LOGOS_POLLA_FYLLA]);
  const g = [
    { n: 'ΚΟΥΦΩΜΑ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W', bb: [0, 0, 0, 1, 2, 0.1] },
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-F', goneas: 'GID-W', fora: [0, 0, 1],
      arth: [{ JointType: 'PRISMATIC', AxisLocation: [0, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 0.5, ParentGlobalId: 'GID-W' }], bb: [0, 0.1, 0, 0.9, 1.9, 0.02] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', gid: 'GID-MA', bb: [0, 1.7, 0, 0.02, 1.8, 0.02] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', gid: 'GID-MK', bb: [0, 0.2, 0, 0.02, 0.3, 0.02] },
  ];
  const xorisArth = g.map((x, i) => (i === 1 ? { ...x, arth: undefined } : x));
  assert.equal(fyllaIfc({ THREE, feats: xorisArth, meshes: [plegma(xorisArth)] }).fylla.length, 1, 'χωρίς arth το κινούν οι μεντεσέδες');
  const mesh = plegma(g), c = fyllaIfc({ THREE, feats: g, meshes: [mesh] });
  assert.equal(c.fylla.length, 0, 'κανένα φύλλο από μεντεσέδες');
  c.thesi(90);
  assert.deepEqual(kouti(koryfes(mesh, 1)), [0.5, 0.1, 0, 1.4, 1.9, 0.02], 'μόνο η ολίσθηση του arth');
});

test('κουτί μέσα σε κούφωμα (χωρίς ParentGlobalId): ρολό και μέρος επίπλου ΔΕΝ τα αρπάζει το κουμπί φύλλων', () => {
  const ARTH = { JointType: 'PRISMATIC', AxisLocation: [0, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 0.3 };
  const f = [
    { n: 'ΚΟΥΦΩΜΑ_ΜΕ_ΡΟΛΟ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W2', bb: [0, 0, 0, 1, 2.2, 0.3] },
    { n: 'ΡΟΛΟ_ΜΕΣΑ', ifc: 'IfcShadingDevice.SHUTTER', gid: 'GID-R2', arth: [ARTH], bb: [0.05, 0.1, 0.05, 0.95, 2.1, 0.1] },
    { n: 'ΠΟΡΤΑ_ΜΕ_ΕΝΤΟΙΧΙΣΜΕΝΗ_ΝΤΟΥΛΑΠΑ', ifc: 'IfcDoor.DOOR', gid: 'GID-D5', operationType: 'FIXEDCASEMENT', bb: [5, 0, 0, 6, 2.2, 0.7] },
    { n: 'ΝΤΟΥΛΑΠΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-E2', bb: [5.05, 0, 0.05, 5.95, 2, 0.65] },
    { n: 'ΠΟΡΤΑΚΙ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-E2-P', arth: [ARTH], bb: [5.1, 0.1, 0.1, 5.9, 1.9, 0.6] },
  ];
  assert.deepEqual(vresArthromena(f).kinita.map(k => k.onoma), []);
});

test('θάλαμος ανελκυστήρα: η πόρτα-παιδί του (με arth) ΔΕΝ κινείται με το κουμπί φύλλων (την κινεί ο ανελκυστήρας)', () => {
  const ARTH = { JointType: 'PRISMATIC', AxisLocation: [0, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 0.8 };
  const f = [
    { n: 'ΘΑΛΑΜΟΣ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-T1', bb: [0, 0, 0, 1.2, 2.2, 1.4] },
    { n: 'ΠΟΡΤΑ_ΘΑΛΑΜΟΥ', ifc: 'IfcDoor.DOOR', gid: 'GID-T1-D', goneas: 'GID-T1', arth: [ARTH], bb: [0.1, 0, 1.35, 0.9, 2.1, 1.4] },
  ];
  assert.deepEqual(vresArthromena(f).kinita.map(k => k.onoma), []);
  const mesh = plegma(f), prin = kouti(koryfes(mesh, 1));
  assert.deepEqual(fyllaIfc({ THREE, feats: f, meshes: [mesh] }).thesi(90), []);
  assert.deepEqual(kouti(koryfes(mesh, 1)), prin);
});

test('ορφανή άρθρωση σκιάστρου (ROLL, χωρίς ParentGlobalId) μέσα σε κούφωμα: ΔΕΝ την αρπάζει το κουμπί φύλλων', () => {
  const f = [
    { n: 'ΠΑΡΑΘΥΡΟ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W3', bb: [0, 0, 0, 1, 2.2, 0.3] },
    { n: 'ΦΥΛΛΟ_ΡΟΛΟΥ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-W3-R',
      arth: [{ JointType: 'ROLL', AxisLocation: [0, 2, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 2 }], bb: [0.05, 0.1, 0.05, 0.95, 2.1, 0.1] },
  ];
  assert.deepEqual(vresArthromena(f).kinita.map(k => k.onoma), []);
});

test('πόρτα με OperationType ΚΑΙ φύλλο-παιδί με μεντεσέδες: κινείται ΜΟΝΟ το φύλλο (μία κίνηση), όχι και το πλαίσιο', () => {
  const f = [
    { n: 'ΠΟΡΤΑ', ifc: 'IfcDoor.DOOR', gid: 'GID-D9', operationType: 'SINGLE_SWING_LEFT', plaisio: plaisio([0, 0, 0]), bb: [0, 0, 0, 1, 2.2, 0.1] },
    { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', p: 'Ο/IfcMember/ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', gid: 'GID-D9-F', goneas: 'GID-D9', fora: [0, 0, 1], bb: [0, 0.1, 0, 0.9, 2.0, 0.04] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', gid: 'GID-D9-MA', bb: [0, 1.7, 0, 0.02, 1.8, 0.02] },
    { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', p: 'Ο/IfcDiscreteAccessory/ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', gid: 'GID-D9-MK', bb: [0, 0.2, 0, 0.02, 0.3, 0.02] },
  ];
  assert.deepEqual(vresArthromena(f, { fylla: [{ goneas: 'GID-D9', bb: f[1].bb }] }), { kinita: [], choris: [] });
  const mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  const plaisioPrin = kouti(koryfes(mesh, 0)), fylloPrin = kouti(koryfes(mesh, 1));
  assert.equal(c.fylla.length, 1);
  assert.equal(c.arthromena.length, 0, 'η πηγή 2 δεν εφαρμόζεται στο κούφωμα');
  assert.deepEqual(c.thesi(90).map(x => x.gid), ['GID-D9-F']);
  assert.deepEqual(kouti(koryfes(mesh, 0)), plaisioPrin, 'το πλαίσιο μένει');
  assert.notDeepEqual(kouti(koryfes(mesh, 1)), fylloPrin, 'το φύλλο ανοίγει');
});

// ─── εισιτήριο 736: φορά στις πηγές 1–2, κοινή λίστα επίπλων, παράθυρο με PartitioningType ───────────────

test('φορά πηγών 1–2: αρνητική γωνία ή kateythynsi −1 ανοίγει τη στρεπτή πόρτα προς την αντίθετη μεριά· επιστροφή στο 0 κλείνει', () => {
  const f = feats(), mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  c.thesi(90);
  const pros = kouti(koryfes(mesh, 0));
  assert.deepEqual(pros, [-0.04, 0, 0, 0, 2.1, 0.9]);
  const ap = c.thesi(90, { kateythynsi: -1 });
  assert.deepEqual(kouti(koryfes(mesh, 0)), [0, 0, -0.9, 0.04, 2.1, 0], 'αντίστροφα: το ελεύθερο άκρο πάει στο z = −0,9');
  assert.equal(ap.find(x => x.gid === 'GID-D1').gwnia, -90, 'αναφέρεται η γωνία της πραγματικής κίνησης (πρόσημο = φορά)');
  c.thesi(-90);
  assert.deepEqual(kouti(koryfes(mesh, 0)), [0, 0, -0.9, 0.04, 2.1, 0], 'g < 0 ισοδυναμεί με kateythynsi −1');
  assert.equal(c.thesi(-90).find(x => x.gid === 'GID-D1').gwnia, -90);
  assert.equal(c.thesi(-90, { kateythynsi: -1 }).find(x => x.gid === 'GID-D1').gwnia, 90, 'δύο αντιστροφές = θετική γωνία');
  assert.deepEqual(kouti(koryfes(mesh, 0)), pros, 'δύο αντιστροφές = η φορά της πηγής');
  c.thesi(0);
  assert.deepEqual(kouti(koryfes(mesh, 0)), [0, 0, 0, 0.9, 2.1, 0.04], 'κλείνει ακριβώς και μετά από αντίστροφη φορά');
});

test('φορά πηγών 1–2: ολίσθηση δεν αντιστρέφεται (δεν έχει αρνητικό όριο)· η γωνία που αναφέρεται δεν είναι ποτέ αρνητική', () => {
  const f = feats(), mesh = plegma(f), c = fyllaIfc({ THREE, feats: f, meshes: [mesh] });
  const ap = c.thesi(-90);
  assert.deepEqual(kouti(koryfes(mesh, 1)), [3.9, 0, 0, 4.8, 2.1, 0.04], 'η συρόμενη κινείται προς τη δική της φορά');
  assert.deepEqual(kouti(koryfes(mesh, 5)), [9.8, 0, 0, 10.6, 2.1, 0.04]);
  assert.equal(ap.find(x => x.gid === 'GID-D2').gwnia, 90);
  assert.equal(ap.find(x => x.gid === 'GID-D4').gwnia, 90);
});

test('κοινή λίστα κλάσεων επίπλων: ο ελεγκτής φύλλων και ο ελεγκτής επίπλων βλέπουν τις ίδιες κλάσεις', () => {
  for (const klasi of KLASEIS_EPIPLON) {
    const f = [{ n: 'Ε', ifc: `${klasi}.NOTDEFINED`, gid: 'G-E', bb: [0, 0, 0, 1, 1, 1] },
      { n: 'Π', ifc: 'IfcDoor.DOOR', gid: 'G-P', arth: [SYRTARI], bb: [0.1, 0.1, 0.1, 0.9, 0.9, 0.9] }];
    assert.equal(einaiEpiplo(f[0]), true, klasi);
    assert.deepEqual(vresArthromena(f).kinita.map(k => k.onoma), [], `${klasi}: ό,τι είναι μέσα σε έπιπλο το αφήνει το κουμπί φύλλων`);
  }
  assert.deepEqual(KLASEIS_EPIPLON, ['IfcFurniture', 'IfcFurnishingElement', 'IfcSystemFurnitureElement']);
});

test('παράθυρο με PartitioningType αντί για OperationType: ΔΕΝ μπαίνει στη λίστα· η πόρτα με άγνωστο OperationType μπαίνει με λόγο', () => {
  const f = [
    { n: 'ΠΑΡΑΘΥΡΟ_ΔΙΠΛΟ', ifc: 'IfcWindow.WINDOW', gid: 'GID-W9', operationType: 'DOUBLE_PANEL_VERTICAL', plaisio: plaisio([0, 1, 0]), bb: [0, 1, 0, 1.2, 2, 0.04] },
    { n: 'ΠΟΡΤΑ_ΑΓΝΩΣΤΗ', ifc: 'IfcDoor.DOOR', gid: 'GID-D9', operationType: 'ΤΙΠΟΤΑ', plaisio: plaisio([5, 0, 0]), bb: [5, 0, 0, 5.9, 2.1, 0.04] },
  ];
  const r = vresArthromena(f);
  assert.deepEqual(r.kinita, []);
  assert.deepEqual(r.choris.map(x => x.onoma), ['ΠΟΡΤΑ_ΑΓΝΩΣΤΗ']);
  assert.match(r.choris[0].logos, /άγνωστο OperationType/);
});
