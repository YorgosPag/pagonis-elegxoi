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

test('ανάλυση επιλογής: Στοιχείο = το ίδιο · Ομάδα = ίδιο σύνολο (goneas), αλλιώς ίδιο επίπεδο · Όροφος = όλα, πρώτο το κλικ', () => {
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'stoixeio'), [1]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'omada'), [1, 0]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 2, 'omada'), [2]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 3, 'omada'), [3, 4, 5], 'χωρίς goneas: η ομάδα του δέντρου (επίπεδο)');
  assert.deepEqual(L.analysiEpilogis(FEATS, 4, 'orofos'), [4, 0, 1, 2, 3, 5]);
  assert.deepEqual(L.analysiEpilogis(FEATS, 9, 'orofos'), [], 'άγνωστο στοιχείο');
  assert.deepEqual(L.analysiEpilogis(FEATS, 1, 'kati'), [1], 'άγνωστη τιμή = Στοιχείο');
  assert.equal(L.egkyriAnalysi(null), 'stoixeio');
  assert.equal(L.egkyriAnalysi('orofos'), 'orofos');
  assert.deepEqual(L.ANALYSEIS.map(t => L.ONOMATA_ANALYSIS[t]), ['Στοιχείο', 'Ομάδα', 'Όροφος']);
});

test('όμοια: ίδια κλάση IFC + ίδιος τύπος (κενός τύπος = κανένας) · χωρίς κλάση IFC τίποτα (Κ-099, όχι από το όνομα)', () => {
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[0]), [0, 2]);
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[1]), [1]);
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[3]), [3, 4], 'χωρίς typos = κενός typos');
  assert.deepEqual(L.omoiaStoixeia(FEATS, FEATS[5]), []);
  assert.equal(L.kleidiTypou(FEATS[5]), null);
  assert.equal(L.kleidiTypou({ ifc: [] }), null);
  assert.notEqual(L.kleidiTypou({ ifc: ['IfcWall', 'IfcSlab'] }), L.kleidiTypou({ ifc: ['IfcWall'] }), 'όγκοι από πολλά στοιχεία: λίστα');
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
