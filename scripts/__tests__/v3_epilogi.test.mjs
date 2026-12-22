// ΕΠΙΛ-01 (#87), σημ. 3–5: καθαρή λογική της πολλαπλής επιλογής, της ανάλυσης επιλογής, των όμοιων και του παραθύρου.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../../public/v3/logiki.js';

const FEATS = [
  { n: 'Τ1', ly: 'ΤΟΙΧΟΙ', goneas: 'G-ΒΟΡΕΙΑ', ifc: 'IfcWall', typos: 'Τ25' },
  { n: 'Τ2', ly: 'ΤΟΙΧΟΙ', goneas: 'G-ΒΟΡΕΙΑ', ifc: 'IfcWall', typos: 'Τ10' },
  { n: 'Τ3', ly: 'ΤΟΙΧΟΙ', goneas: 'G-ΝΟΤΙΑ', ifc: 'IfcWall', typos: 'Τ25' },
  { n: 'Κ1', ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn' },
  { n: 'Κ2', ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn', typos: '' },
  { n: 'Χ', ly: 'ΦΕΡΩΝ' },
];

test('ανάλυση επιλογής: Στοιχείο = το ίδιο · Ομάδα = ίδιο σύνολο (goneas), αλλιώς μόνο το ίδιο · Όροφος = όλα, πρώτο το κλικ', () => {
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'stoixeio'), [1]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'omada'), [1, 0]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 2, 'omada'), [2]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 3, 'omada'), [3], 'χωρίς goneas και gid: μόνο το ίδιο, ΟΧΙ όλο το επίπεδο (#281)');
  assert.deepEqual(L.analysiEpilogis(FEATS, 4, 'orofos'), [4, 0, 1, 2, 3, 5]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 9, 'orofos'), [], 'άγνωστο στοιχείο');
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'kati'), [1], 'άγνωστη τιμή = Στοιχείο');
  assert.equal(L.egkyriAnalysi(null), 'stoixeio');
  assert.equal(L.egkyriAnalysi('orofos'), 'orofos');
  assert.deepEqual(L.ANALYSEIS.map(t => L.ONOMATA_ANALYSIS[t]), ['Στοιχείο', 'Ομάδα', 'Όροφος']);
});

test('όμοια: ίδιος τύπος · χωρίς τύπο ίδια κλάση IFC στο ίδιο επίπεδο · χωρίς τίποτα κανένα (Κ-099, όχι από το όνομα)', () => {
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[0]), [0, 2]);
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[1]), [1]);
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[3]), [3, 4], 'χωρίς typos (ή κενός) = κλάση IFC + επίπεδο');
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[5]), []);
  assert.equal(L.kleidiTypou(FEATS[5]), null);
  assert.equal(L.kleidiTypou({ ifc: [] }), null);
  assert.notEqual(L.kleidiTypou({ ifc: ['IfcWall', 'IfcSlab'] }), L.kleidiTypou({ ifc: ['IfcWall'] }), 'όγκοι από πολλά στοιχεία: λίστα');
});

// glb-klasi (bim #170 / #202): `typos` = όνομα τύπου, `ifc` = κλάση IFC, δίπλα στο `goneas`
const KL = [
  { n: 'Κ1', ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn', typos: 'Κ 40x40' },
  { n: 'Κ2', ly: 'ΦΕΡΩΝ_ΥΠΟΓΕΙΟΥ', ifc: 'IfcColumn', typos: 'Κ 40x40' },   // ίδιος τύπος σε άλλο επίπεδο: όμοιο
  { n: 'Δ1', ly: 'ΦΕΡΩΝ', ifc: 'IfcBeam', typos: 'Κ 40x40' },               // ίδιο όνομα, άλλη κλάση: ΟΧΙ
  { n: 'Κ3', ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn', typos: 'Κ 30x30' },
  { n: 'Π1', ly: 'ΚΟΥΦΩΜΑΤΑ', ifc: 'IfcWindow' },                           // χωρίς τύπο: κλάση + επίπεδο
  { n: 'Π2', ly: 'ΚΟΥΦΩΜΑΤΑ', ifc: 'IfcWindow' },
  { n: 'Π3', ly: 'ΚΟΥΦΩΜΑΤΑ_ΑΥΛΗΣ', ifc: 'IfcWindow' },                     // άλλο επίπεδο: ΟΧΙ
  { n: 'Π4', ly: 'ΚΟΥΦΩΜΑΤΑ', ifc: 'IfcWindow', typos: 'Π 1' },             // έχει τύπο: δεν ανήκει στα «χωρίς τύπο»
  { n: 'Τ1', ly: 'ΤΟΙΧΟΙ', typos: 'Τ25' },                                  // τύπος χωρίς κλάση: αρκεί ο τύπος
  { n: 'Τ2', ly: 'ΑΛΛΟ', typos: 'Τ25' },
  { n: 'Τ3', ly: 'ΤΟΙΧΟΙ', ifc: 'IfcWall', typos: 'Τ25' },                  // ίδιο όνομα, με κλάση: άλλο κλειδί
];

test('όμοια με τα πεδία του glb-klasi: προτεραιότητα typos, μετά ifc + ly', () => {
  assert.deepEqual(L.omoiaStoixeia(KL, KL[0]), [0, 1], 'ίδιος τύπος, ανεξάρτητα από το επίπεδο· όχι η δοκός με ίδιο όνομα');
  assert.deepEqual(L.omoiaStoixeia(KL, KL[2]), [2]);
  assert.deepEqual(L.omoiaStoixeia(KL, KL[3]), [3]);
  assert.deepEqual(L.omoiaStoixeia(KL, KL[4]), [4, 5], 'χωρίς τύπο: ίδια κλάση στο ίδιο επίπεδο');
  assert.deepEqual(L.omoiaStoixeia(KL, KL[6]), [6]);
  assert.deepEqual(L.omoiaStoixeia(KL, KL[7]), [7]);
  assert.deepEqual(L.omoiaStoixeia(KL, KL[8]), [8, 9], 'τύπος χωρίς κλάση');
  assert.deepEqual(L.omoiaStoixeia(KL, KL[10]), [10]);
  assert.equal(L.kleidiTypou({ ifc: 'IfcWall', typos: [] }), L.kleidiTypou({ ifc: 'IfcWall' }), 'κενή λίστα τύπων = χωρίς τύπο');
  assert.notEqual(L.kleidiTypou({ typos: ['Τ25', 'Τ10'] }), L.kleidiTypou({ typos: ['Τ25'] }), 'όγκοι από πολλά στοιχεία: λίστα');
});

test('όμοια ΧΩΡΙΣ τα πεδία (GLB πριν από το glb-klasi): όπως σήμερα, ανενεργό, τίποτα από το όνομα ή το επίπεδο', () => {
  const xoris = [{ n: 'Κ1', ly: 'ΦΕΡΩΝ', kod: 'K1.1', mat: 'ΣΚΥΡΟΔΕΜΑ', p: 'ΦΕΡΩΝ/ΚΟΛΩΝΕΣ', goneas: 'G' }, { n: 'Κ1', ly: 'ΦΕΡΩΝ', kod: 'K1.1' }];
  assert.equal(L.kleidiTypou(xoris[0]), null);
  assert.equal(L.kleidiTypou(xoris[1]), null);
  assert.deepEqual(L.omoiaStoixeia(xoris, xoris[0]), []);
  assert.equal(L.kleidiTypou({ ifc: '', typos: '' }), null);
  assert.equal(L.kleidiTypou(null), null);
});

test('συνδυασμός: νέα / πρόσθεση / αφαίρεση / εναλλαγή (Ctrl+κλικ), με σταθερή σειρά', () => {
  assert.deepEqual(L.syndyasmos(['a', 'b'], ['c']), ['c']);
  assert.deepEqual(L.syndyasmos(['a', 'b'], ['c', 'a'], 'prosthesi'), ['a', 'b', 'c']);
  assert.deepEqual(L.syndyasmos(['a', 'b', 'c'], ['b', 'x'], 'afairesi'), ['a', 'c']);
  assert.deepEqual(L.syndyasmos(['a', 'b'], ['c'], 'enallagi'), ['a', 'b', 'c']);
  assert.deepEqual(L.syndyasmos(['a', 'b', 'c'], ['b'], 'enallagi'), ['a', 'c']);
  assert.deepEqual(L.syndyasmos(['a', 'b', 'c'], ['b', 'c', 'd'], 'enallagi'), ['a'], 'ομάδα: βγαίνει όλη αν ήταν μέσα το κλικ');
  assert.deepEqual(L.syndyasmos([], [], 'enallagi'), []);
});

test('παράθυρο: αριστερά → δεξιά = window, δεξιά → αριστερά = crossing · γνωστά κουτιά', () => {
  assert.equal(L.eidosParathyrou(10, 50), 'window');
  assert.equal(L.eidosParathyrou(50, 10), 'crossing');
  assert.deepEqual(L.orthogonio({ x: 50, y: 5 }, { x: 10, y: 40 }), { x0: 10, y0: 5, x1: 50, y1: 40 });
  const rect = { x0: 100, y0: 100, x1: 200, y1: 200 };
  const kouti = (x0, y0, x1, y1, mprosta = true) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => ({ x, y, mprosta }));
  const mesa = kouti(120, 120, 180, 180), akoumpa = kouti(150, 150, 260, 180), exo = kouti(210, 100, 260, 150), giro = kouti(50, 50, 250, 250);
  assert.deepEqual([mesa, akoumpa, exo, giro].map(s => L.piasmenoApoParathyro(s, rect, 'window')), [true, false, false, false]);
  assert.deepEqual([mesa, akoumpa, exo, giro].map(s => L.piasmenoApoParathyro(s, rect, 'crossing')), [true, true, false, true]);
  const piso = [...kouti(120, 120, 180, 180), { x: 150, y: 150, mprosta: false }];
  assert.equal(L.piasmenoApoParathyro(piso, rect, 'crossing'), false, 'κορυφή πίσω από την κάμερα: όχι');
  assert.equal(L.piasmenoApoParathyro([], rect, 'crossing'), false);
  assert.equal(L.koryfesKoutiou([0, 1, 2, 3, 4, 5]).length, 8);
  assert.deepEqual(L.koryfesKoutiou([0, 1, 2, 3, 4, 5])[7], [3, 4, 5]);
});

test('πλήθος επιλογής: μόνο όταν είναι πάνω από ένα', () => {
  assert.equal(L.plithosEpilogis(0), '');
  assert.equal(L.plithosEpilogis(1), '');
  assert.equal(L.plithosEpilogis(3), '3 επιλεγμένα');
});

// ΕΠΙΛ-GID-01 (#281): κλικ σε ένα παράθυρο του P07 έπιανε όλο το επίπεδο ΚΟΥΦΩΜΑΤΑ του ορόφου
test('#281: «Ομάδα» μόνο από GlobalId / γονέα· ποτέ επίπεδο ή όνομα (τα ονόματα επαναλαμβάνονται)', () => {
  const F = [
    { n: 'ΠΟΡΤΕΣ_3×5', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'P1', ifc: 'IfcWindow' },                   // 0 το ίδιο το παράθυρο Π1
    { n: 'Πλαίσιο', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'm1', goneas: 'P1', ifc: 'IfcMember' },        // 1 μέρος του Π1
    { n: 'Τζάμι', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'g1', goneas: 'P1', ifc: 'IfcPlate' },           // 2 μέρος του Π1
    { n: 'ΠΟΡΤΕΣ_3×5', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'P2', ifc: 'IfcWindow' },                   // 3 άλλο παράθυρο, ΙΔΙΟ όνομα
    { n: 'Πλαίσιο', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'm2', goneas: 'P2', ifc: 'IfcMember' },        // 4 μέρος του Π2
    { n: 'ΠΟΡΤΕΣ_3×5', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: 'P3', ifc: 'IfcWindow' },                   // 5 παράθυρο χωρίς μέρη
    { n: 'ΠΟΡΤΕΣ_3×5', ly: 'ΚΟΥΦΩΜΑΤΑ' },                                                 // 6 χωρίς καμία ταυτότητα
    { n: 'ΠΟΡΤΕΣ_3×5', ly: 'ΚΟΥΦΩΜΑΤΑ' },                                                 // 7 χωρίς καμία ταυτότητα
    { n: 'Συγχωνευμένο', ly: 'ΚΟΥΦΩΜΑΤΑ', gid: ['P2', 'x'] },                             // 8 συγχωνευμένο: πρώτο gid
  ];
  assert.deepEqual(L.analysiEpilogis(F, 1, 'omada'), [1, 0, 2], 'μέρος: όλο το Π1 μαζί με το ίδιο το παράθυρο');
  assert.deepEqual(L.analysiEpilogis(F, 0, 'omada'), [0, 1, 2], 'το παράθυρο: τα μέρη του');
  assert.deepEqual(L.analysiEpilogis(F, 5, 'omada'), [5], 'παράθυρο χωρίς μέρη: μόνο το ίδιο, όχι τα ομώνυμα');
  assert.deepEqual(L.analysiEpilogis(F, 6, 'omada'), [6], 'χωρίς ταυτότητα: μόνο το ίδιο, όχι τα άλλα χωρίς ταυτότητα');
  assert.deepEqual(L.analysiEpilogis(F, 8, 'omada'), [8, 3, 4]);
  assert.equal(L.omadaStoixeiou(F[1]), 'P1');
  assert.equal(L.omadaStoixeiou(F[5]), 'P3');
  assert.equal(L.omadaStoixeiou(F[6]), null);
  assert.equal(L.omadaStoixeiou({ gid: '', ly: 'Χ' }), null);
  assert.equal(L.omadaStoixeiou(null), null);
});

test('#281: σήμα (IFC Tag) δίπλα στο όνομα, όταν υπάρχει', () => {
  assert.equal(L.simaStoixeiou({ n: 'ΠΟΡΤΕΣ_3×5', tag: ' Κ2.01 ' }), 'Κ2.01');
  assert.equal(L.simaStoixeiou({ n: 'ΠΟΡΤΕΣ_3×5' }), '');
  assert.equal(L.simaStoixeiou({ tag: 12 }), '');
  assert.equal(L.etiketaMeSima({ n: 'ΠΟΡΤΕΣ_3×5', tag: 'Κ2.01' }), 'ΠΟΡΤΕΣ_3×5 · Κ2.01');
  assert.equal(L.etiketaMeSima({ n: 'ΠΟΡΤΕΣ_3×5', tag: '   ' }), 'ΠΟΡΤΕΣ_3×5');
  assert.equal(L.etiketaMeSima({ kod: 'Κ2.01', n: 'x', tag: 'Κ2.01' }), 'Κ2.01', 'όχι δύο φορές το ίδιο');
  assert.equal(L.etiketaMeSima(null), '—');
});
