// Ζώνες λειτουργίας ενός ορόφου του 3D από τα features του GLB (αρθρώσεις του IFC). Συνθετικά fixtures (ADR-0007), όχι του έργου.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { zonesOrofou, kinitaOrofou, KLASEIS_KAGKELON, KLASEIS_ORION, KLASEIS_TOIXON, PROEPILOGES_OROFOU } from '../../public/v3/zones_orofou.js';
import { EIDOS_ZONIS, KANONAS_ZONI_STEREO, KANONAS_ZONI_TOIXOS, KANONAS_ZONI_ZONI } from '../../public/v3/zones_leitourgias.js';

// Πόρτα ψυγείου: μεντεσές δεξιά (x = 0,60, z = 0,65), 0..90° (μοίρες, όπως το Pset), ανοίγει προς τα +z.
const ARTH_PORTAS = [{ JointType: 'REVOLUTE', AxisLocation: [0.6, 0, 0.65], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90, ParentGlobalId: 'GID-PSYG' }];
const psygeio = () => [
  { n: 'ΨΥΓΕΙΟ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-PSYG', bb: [0, 0, 0, 0.6, 1.8, 0.65] },
  { n: 'ΠΟΡΤΑ_ΨΥΓΕΙΟΥ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-PORTA', arth: ARTH_PORTAS, bb: [0, 0, 0.6, 0.6, 1.8, 0.65] },
  // χερούλι πάνω στην πόρτα: μέρος της, ΜΕΣΑ στη ζώνη από κατασκευή → όχι εύρημα
  { n: 'ΧΕΡΟΥΛΙ', ifc: 'IfcDiscreteAccessory.NOTDEFINED', gid: 'GID-XER', goneas: 'GID-PORTA', bb: [0.05, 0.9, 0.65, 0.08, 1.3, 0.69] },
  // δάπεδο και τοίχος: όρια του χώρου, όχι εμπόδια ζώνης
  { n: 'ΔΑΠΕΔΟ', ifc: 'IfcSlab.FLOOR', gid: 'GID-DAP', bb: [-2, -0.2, -2, 4, 0.02, 4] },
  { n: 'ΤΟΙΧΟΣ', ifc: 'IfcWall.STANDARD', gid: 'GID-TOIX', bb: [0.55, 0, 0.6, 0.7, 2.7, 1.5] },
];
const KAREKLA = { n: 'ΚΑΡΕΚΛΑ', ifc: 'IfcFurniture.CHAIR', gid: 'GID-KAR', bb: [0.45, 0, 0.85, 0.85, 0.9, 1.25] };

test('ψυγείο με καρέκλα μέσα στο τόξο της πόρτας = 1 εύρημα «σύγκρουση ζώνης»· χωρίς την καρέκλα = 0', () => {
  const me = zonesOrofou([...psygeio(), KAREKLA]);
  assert.equal(me.zones.length, 1, 'μία ζώνη, της πόρτας');
  assert.equal(me.evrimata.length, 1, JSON.stringify(me.evrimata.map(e => e.t)));
  const [e] = me.evrimata;
  assert.equal(e.eidos, EIDOS_ZONIS);
  assert.equal(e.kanonas, KANONAS_ZONI_STEREO);
  assert.match(e.t, /ΠΟΡΤΑ_ΨΥΓΕΙΟΥ.*ΚΑΡΕΚΛΑ/);
  assert.equal(e.bb.length, 2);
  assert.ok(e.bb.every(b => Array.isArray(b) && b.length === 6), 'κουτιά και των δύο για την εστίαση');

  const xoris = zonesOrofou(psygeio());
  assert.equal(xoris.zones.length, 1);
  assert.deepEqual(xoris.evrimata, []);
});

test('ο φορέας (κουφάρι), τα μέρη του, ο τοίχος και το δάπεδο δεν είναι εμπόδια της ζώνης', () => {
  const r = zonesOrofou(psygeio());
  const [z] = r.zones;
  for (const n of ['ΨΥΓΕΙΟ', 'ΧΕΡΟΥΛΙ']) assert.ok(z.agnoei.includes(psygeio().findIndex(f => f.n === n)), `αγνοεί ${n}`);
  assert.deepEqual(r.sygkrouseis, []);
  assert.ok(KLASEIS_ORION.includes('IfcWall') && KLASEIS_ORION.includes('IfcSlab'));
});

test('καρέκλα πάνω από το ύψος της πόρτας (π.χ. κρεμαστό ράφι) = 0', () => {
  const rafi = { ...KAREKLA, n: 'ΡΑΦΙ', ifc: 'IfcFurniture.SHELF', bb: [0.45, 1.9, 0.85, 0.85, 2.1, 1.25] };
  assert.equal(zonesOrofou([...psygeio(), rafi]).evrimata.length, 0);
});

test('συρτάρι απέναντι από την πόρτα: ζώνη × ζώνη', () => {
  const syrtariera = { n: 'ΣΥΡΤΑΡΙΕΡΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-SYR', bb: [0, 0, 1.6, 0.6, 0.8, 2.2] };
  // συρτάρι στην όψη z = 1,60, βγαίνει 0,50 προς τα −z: φτάνει ως z = 1,10, μέσα στο τόξο της πόρτας (ως z ≈ 1,25)
  const syrtari = { n: 'ΣΥΡΤΑΡΙ', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-SYRT', bb: [0.05, 0.5, 1.6, 0.55, 0.75, 1.65],
    arth: [{ JointType: 'PRISMATIC', AxisLocation: [0.3, 0.6, 1.6], AxisDirection: [0, 0, -1], LowerLimit: 0, UpperLimit: 0.5, ParentGlobalId: 'GID-SYR' }] };
  const r = zonesOrofou([...psygeio(), syrtariera, syrtari]);
  assert.equal(r.zones.length, 2);
  const zz = r.evrimata.filter(e => e.kanonas === KANONAS_ZONI_ZONI);
  assert.equal(zz.length, 1, JSON.stringify(r.evrimata.map(e => e.t)));
  assert.equal(r.evrimata.length, 1, 'η συρταριέρα (φορέας του συρταριού) ΔΕΝ είναι εμπόδιο της δικής της ζώνης');
});

test('πόρτα δωματίου με άρθρωση στο IFC (IfcDoor): ζώνη από τη vresArthromena', () => {
  const porta = { n: 'ΠΟΡΤΑ_ΔΩΜΑΤΙΟΥ', ifc: 'IfcDoor.DOOR', gid: 'GID-D1', bb: [3, 0, 0, 3.9, 2.1, 0.05],
    arth: [{ JointType: 'REVOLUTE', AxisLocation: [3, 0, 0.05], AxisDirection: [0, -1, 0], LowerLimit: 0, UpperLimit: 90 }] };
  const kreb = { n: 'ΚΡΕΒΑΤΙ', ifc: 'IfcFurniture.BED', gid: 'GID-KR', bb: [3.2, 0, 0.3, 4.2, 0.5, 2.3] };
  const { kinita } = kinitaOrofou([porta, kreb]);
  assert.equal(kinita.length, 1);
  const r = zonesOrofou([porta, kreb]);
  assert.equal(r.evrimata.length, 1, JSON.stringify(r));
  assert.match(r.evrimata[0].t, /ΠΟΡΤΑ_ΔΩΜΑΤΙΟΥ.*ΚΡΕΒΑΤΙ/);
});

test('έπιπλο χωρίς άρθρωση: καμία ζώνη, και μπαίνει στο xoris με λόγο (τίποτα δεν μαντεύεται)', () => {
  const r = zonesOrofou([{ n: 'ΝΤΟΥΛΑΠΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-NT', bb: [0, 0, 0, 1, 2, 0.6] }, KAREKLA]);
  assert.equal(r.zones.length, 0);
  assert.equal(r.evrimata.length, 0);
  assert.ok(r.xoris.some(x => x.onoma === 'ΝΤΟΥΛΑΠΑ' && x.logos), JSON.stringify(r.xoris));
});

test('κενή είσοδος δεν σπάει', () => {
  assert.deepEqual(zonesOrofou(undefined), { zones: [], sygkrouseis: [], evrimata: [], xoris: [], paraleifthikan: [] });
});

// ---- Ζώνη × τοίχος ----
// Πόρτα δωματίου μέσα στον τοίχο της (x 3..3,9, πάχος z 0..0,20)· ο μεντεσές στο x = 3, ανοίγει προς τα +z (στο δωμάτιο).
const PORTA_D = { n: 'ΠΟΡΤΑ_Δ', ifc: 'IfcDoor.DOOR', gid: 'GID-PD', bb: [3, 0, 0.1, 3.9, 2.1, 0.15],
  arth: [{ JointType: 'REVOLUTE', AxisLocation: [3, 0, 0.15], AxisDirection: [0, -1, 0], LowerLimit: 0, UpperLimit: 90 }] };
const TOIXOS_FOREAS = { n: 'ΤΟΙΧΟΣ_ΠΟΡΤΑΣ', ifc: 'IfcWall.STANDARD', gid: 'GID-TF', bb: [0, 0, 0, 6, 2.8, 0.2] };

test('ζώνη × τοίχος: η πόρτα που ανοίγει πάνω σε κάθετο τοίχο = 1 εύρημα ζώνη×τοίχος· ο τοίχος-φορέας της δεν μετρά', () => {
  // κάθετος τοίχος στο x 3,5..3,6, μέσα στο τόξο της πόρτας (ακτίνα 0,90 από το x = 3)
  const kathetos = { n: 'ΤΟΙΧΟΣ_ΚΑΘΕΤΟΣ', ifc: 'IfcWallStandardCase.STANDARD', gid: 'GID-TK', bb: [3.5, 0, 0.2, 3.6, 2.8, 2.5] };
  const r = zonesOrofou([PORTA_D, TOIXOS_FOREAS, kathetos]);
  assert.equal(r.evrimata.length, 1, JSON.stringify(r.evrimata.map(e => e.t)));
  assert.equal(r.evrimata[0].kanonas, KANONAS_ZONI_TOIXOS);
  assert.match(r.evrimata[0].t, /ΠΟΡΤΑ_Δ.*ΤΟΙΧΟΣ_ΚΑΘΕΤΟΣ/);
  assert.ok(r.zones[0].agnoei.includes(1), 'ο τοίχος-φορέας αγνοείται');
  // μετάλλαξη: χωρίς τον κάθετο τοίχο, κανένα εύρημα
  assert.deepEqual(zonesOrofou([PORTA_D, TOIXOS_FOREAS]).evrimata, []);
});

test('ζώνη × τοίχος: το έπιπλο που ακουμπά τον τοίχο ΔΕΝ τον κάνει φορέα· τοίχος μέσα στο τόξο = εύρημα', () => {
  // ψυγείο χωρίς τον τοίχο του αρχικού παραδείγματος, και τοίχος μπροστά του μέσα στο τόξο της πόρτας
  const ps = psygeio().filter(f => f.n !== 'ΤΟΙΧΟΣ');
  const mprosta = { n: 'ΤΟΙΧΟΣ_ΜΠΡΟΣΤΑ', ifc: 'IfcWall.STANDARD', gid: 'GID-TM', bb: [-1, 0, 1.0, 2, 2.7, 1.2] };
  // ακουμπά πίσω το ψυγείο (z 0) χωρίς να το διαπερνά
  const piso = { n: 'ΤΟΙΧΟΣ_ΠΙΣΩ', ifc: 'IfcWall.STANDARD', gid: 'GID-TP', bb: [-1, 0, -0.2, 2, 2.7, 0] };
  const r = zonesOrofou([...ps, mprosta, piso]);
  assert.deepEqual(r.evrimata.map(e => [e.kanonas, e.t.includes('ΤΟΙΧΟΣ_ΜΠΡΟΣΤΑ')]), [[KANONAS_ZONI_TOIXOS, true]]);
  assert.equal(zonesOrofou([...ps, piso]).evrimata.length, 0, 'ο πίσω τοίχος απλώς ακουμπά: όχι εύρημα');
});

test('λοξός τοίχος (κουτί πολύ μεγαλύτερο από τον τοίχο): παραλείπεται με λόγο, κανένα ψεύτικο εύρημα', () => {
  const loxos = { n: 'ΤΟΙΧΟΣ_ΛΟΞΟΣ', ifc: 'IfcWall.STANDARD', gid: 'GID-TL', bb: [3, 0, 0.2, 5, 2.8, 2.2] };
  const r = zonesOrofou([PORTA_D, TOIXOS_FOREAS, loxos]);
  assert.equal(r.evrimata.length, 0, JSON.stringify(r.evrimata.map(e => e.t)));
  assert.deepEqual(r.paraleifthikan.map(p => p.onoma), ['ΤΟΙΧΟΣ_ΛΟΞΟΣ']);
  assert.match(r.paraleifthikan[0].logos, /παραλείφθηκε/);
  // η παράμετρος μετρά: με όριο 3 μ. ο ίδιος τοίχος κρίνεται (ως κουτί) και δίνει εύρημα
  assert.equal(zonesOrofou([PORTA_D, TOIXOS_FOREAS, loxos], { megistoPachosToixou: 3 }).evrimata.length, 1);
  assert.equal(PROEPILOGES_OROFOU.megistoPachosToixou, 0.6);
  assert.deepEqual([...KLASEIS_TOIXON], ['IfcWall', 'IfcWallStandardCase']);
});

test('κάγκελο μπροστά στη μπαλκονόπορτα: εμπόδιο της ζώνης (ζώνη×στερεό), όχι όριο του χώρου', () => {
  const kagkelo = { n: 'ΚΑΓΚΕΛΟ', ifc: 'IfcRailing.BALUSTRADE', gid: 'GID-KG', bb: [2.5, 0, 0.7, 4.5, 1.0, 0.75] };
  const r = zonesOrofou([PORTA_D, TOIXOS_FOREAS, kagkelo]);
  assert.deepEqual(r.evrimata.map(e => [e.kanonas, /ΚΑΓΚΕΛΟ/.test(e.t)]), [[KANONAS_ZONI_STEREO, true]]);
  assert.ok(!KLASEIS_ORION.includes('IfcRailing') && KLASEIS_KAGKELON.includes('IfcRailing'));
  assert.deepEqual(zonesOrofou([PORTA_D, TOIXOS_FOREAS]).evrimata, [], 'χωρίς το κάγκελο: 0');
});

// Σειρά κουζίνας ως ΕΝΑ σύνολο (IfcRelAggregates): όλα τα μέρη με goneas την κουζίνα, η πόρτα με ParentGlobalId την κουζίνα.
// Πόρτα του ντουλαπιού Α με μεντεσέ στο x = 0,60 (δίπλα στο Β), ανοίγει ως 110° προς τα +z.
const kouzina = (vathosB) => [
  { n: 'ΚΟΥΖΙΝΑ', ifc: 'IfcFurniture.NOTDEFINED', gid: 'GID-K', bb: [0, 0, 0, 1.2, 2.2, Math.max(0.6, vathosB)] },
  { n: 'ΚΟΥΦΑΡΙ_Α', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-KA', goneas: 'GID-K', bb: [0, 0, 0, 0.6, 0.9, 0.58] },
  { n: 'ΡΑΦΙ_Α', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-RA', goneas: 'GID-K', bb: [0.02, 0.45, 0.02, 0.58, 0.47, 0.56] },
  { n: 'ΠΟΡΤΑ_Α', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-PA', goneas: 'GID-K', bb: [0, 0.1, 0.58, 0.6, 0.9, 0.6],
    arth: [{ JointType: 'REVOLUTE', AxisLocation: [0.6, 0.1, 0.6], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 110, ParentGlobalId: 'GID-K' }] },
  { n: 'ΨΗΛΟ_Β', ifc: 'IfcBuildingElementPart.NOTDEFINED', gid: 'GID-KB', goneas: 'GID-K', bb: [0.6, 0, 0, 1.2, 2.2, vathosB] },
];

test('σειρά κουζίνας με κοινό goneas: η ζώνη αγνοεί κουφάρι και ράφι πίσω από την πόρτα, ΟΧΙ το διπλανό ψηλό που προεξέχει', () => {
  const r = zonesOrofou(kouzina(0.9));
  assert.equal(r.zones.length, 1);
  const ag = r.zones[0].agnoei.map(i => kouzina(0.9)[i].n);
  for (const n of ['ΚΟΥΖΙΝΑ', 'ΚΟΥΦΑΡΙ_Α', 'ΡΑΦΙ_Α']) assert.ok(ag.includes(n), `αγνοεί ${n}: ${ag}`);
  assert.ok(!ag.includes('ΨΗΛΟ_Β'), 'το διπλανό του ίδιου συνόλου δεν αγνοείται');
  assert.deepEqual(r.evrimata.map(e => /ΠΟΡΤΑ_Α.*ΨΗΛΟ_Β/.test(e.t)), [true], JSON.stringify(r.evrimata.map(e => e.t)));
  // μετάλλαξη: το ψηλό στο ίδιο βάθος με το Α (δεν προεξέχει) = 0
  assert.deepEqual(zonesOrofou(kouzina(0.58)).evrimata, []);
});

test('σύνολα με κοινό γονέα: το μερίδιο «πίσω» είναι παράμετρος (προεπιλογή 0,5)', () => {
  assert.equal(PROEPILOGES_OROFOU.pisoMeridio, 0.5);
  const F = kouzina(0.9);
  const agnoei = epiloges => zonesOrofou(F, epiloges).zones[0].agnoei.map(i => F[i].n);
  assert.ok(agnoei().includes('ΚΟΥΦΑΡΙ_Α'));
  assert.ok(agnoei({ pisoMeridio: 0.5 }).includes('ΡΑΦΙ_Α'));
  // αδύνατο μερίδιο (> 1): κανένα αδέλφι δεν μετρά «πίσω»· μένει μόνο ο φορέας
  assert.deepEqual(agnoei({ pisoMeridio: 1.01 }), ['ΚΟΥΖΙΝΑ']);
});
