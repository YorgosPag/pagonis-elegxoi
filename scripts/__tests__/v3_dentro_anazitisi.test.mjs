// 3D-ΔΕΝΤΡΟ-01 (#45): αποτελέσματα αναζήτησης του δέντρου που δείχνουν ΠΟΥ ταίριαξε (τονισμός + κρυφό πεδίο με όνομα) και
// σύνοψη ανά όροφο, όπως Navisworks «Find Items» / VS Code. Καθαρή λογική, χωρίς DOM.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const { kommatiaTairiasmatos, tairiazei } = await import('../../public/v3/logiki.js');
const { kommatiaApotelesmatos, synopsiApotelesmaton } = await import('../../public/v3/dentro.js');

const kommati = (k, q) => kommatiaTairiasmatos(k, q).map(([a, b]) => k.slice(a, b));

test('kommatiaTairiasmatos: ίδιος κανόνας με το tairiazei (χωρίς τόνους, πεζά / κεφαλαία), θέσεις στο ΑΡΧΙΚΟ κείμενο', () => {
  assert.deepEqual(kommatiaTairiasmatos('ΦΥΛΛΑΡΑΚΙΑ ρολού', 'φυλλαρακ'), [[0, 8]]);
  assert.deepEqual(kommati('Τοίχος Τ1', 'τοιχος'), ['Τοίχος'], 'ο τόνος μέσα στη λέξη μετρά στο γράμμα');
  assert.deepEqual(kommati('Ρολό', 'ρολο'), ['Ρολό'], 'και ο τόνος στο τέλος');
  assert.deepEqual(kommati('Ρολο\u0301 F1', 'ρολο'), ['Ρολο\u0301'], 'κείμενο σε NFD: ο συνδυαστικός τόνος ανήκει στο γράμμα');
  assert.deepEqual(kommati('abc abc', 'b'), ['b', 'b'], 'κάθε εμφάνιση');
  assert.deepEqual(kommati('ΤΟΙΧΟΣ ΒΑΡΥΣ', 'τοιχος'), ['ΤΟΙΧΟΣ'], 'κεφαλαίο τελικό Σ = ς της αναζήτησης');
  assert.ok(tairiazei('ΤΟΙΧΟΣ ΒΑΡΥΣ', 'τοιχος') && tairiazei('τοίχος', 'ΤΟΙΧΟΣ'));
  assert.deepEqual(kommatiaTairiasmatos('Ράβδος', 'αβδ ρα'), [[0, 4]], 'επικαλυπτόμενα κομμάτια ενώνονται');
  assert.deepEqual(kommati('F1-03 ΦΥΛΛΑΡΑΚΙΑ', 'f1 φυλλ'), ['F1', 'ΦΥΛΛ'], 'πολλές λέξεις, με σειρά');
  assert.deepEqual(kommatiaTairiasmatos('Τοίχος', ''), []);
  assert.deepEqual(kommatiaTairiasmatos('Τοίχος', 'κολώνα'), []);
  assert.deepEqual(kommatiaTairiasmatos(null, 'α'), []);
  // συνέπεια με το tairiazei: όταν ταιριάζει, κάθε λέξη έχει κομμάτι
  for (const [k, q] of [['ΔΙΑΚΟΣΜΗΤΙΚΗ_ΚΑΘΕΤΗ_1_02', 'καθετη 02'], ['Πλάκα εξώστη', 'εξωστη πλακα']]) {
    assert.ok(tairiazei(k, q));
    assert.equal(kommatiaTairiasmatos(k, q).length, q.split(' ').length, `${k} / ${q}`);
  }
});

const o = { orofos: '1', onoma: '1ος όροφος' }, e = { ly: 'ΚΟΥΦΩΜΑΤΑ' };
test('γραμμή αποτελέσματος: ετικέτα + όροφος · επίπεδο, και το ΚΡΥΦΟ πεδίο που ταίριαξε με το όνομά του', () => {
  const s = { etiketa: 'F1-03', onoma: 'ΦΥΛΛΑΡΑΚΙΑ', kod: 'F1-03', pgh: 'PGH-77' };
  assert.deepEqual(kommatiaApotelesmatos({ o, e, s }, 'φυλλαρ'), [
    { keimeno: 'F1-03', pedio: null },
    { keimeno: ' 1ος όροφος · ΚΟΥΦΩΜΑΤΑ', pedio: null, mikro: true },
    { keimeno: 'ΦΥΛΛΑΡΑΚΙΑ', pedio: 'όνομα', mikro: true },
  ], 'το «F1-03» ταίριαξε στο «ΦΥΛΛΑΡΑΚΙΑ» επειδή αυτό είναι το όνομά του');
  assert.equal(kommatiaApotelesmatos({ o, e, s }, 'f1').length, 2, 'ταίριαξε στην ίδια την ετικέτα (κωδικός): κανένα επιπλέον πεδίο');
  assert.deepEqual(kommatiaApotelesmatos({ o, e, s }, 'pgh 77').at(-1), { keimeno: 'PGH-77', pedio: 'PGH', mikro: true });
  assert.equal(kommatiaApotelesmatos({ o, e, s }, 'κουφωμ').length, 2, 'ταίριαξε στο επίπεδο: φαίνεται ήδη');
  const xorisKod = { etiketa: 'ΦΥΛΛΑΡΑΚΙΑ', onoma: 'ΦΥΛΛΑΡΑΚΙΑ', kod: '', pgh: '' };
  assert.equal(kommatiaApotelesmatos({ o, e, s: xorisKod }, 'φυλλ').length, 2, 'το όνομα είναι η ίδια η ετικέτα: όχι δεύτερη φορά');
  assert.equal(kommatiaApotelesmatos({ o, e, s }, 'φυλλαρ', { onoma: 'name', kod: 'code', pgh: 'PGH' }).at(-1).pedio, 'name');
});

test('σύνοψη: πλήθος, και ανά όροφο μόνο όταν είναι πάνω από ένας', () => {
  const o2 = { orofos: '2', onoma: '2ος όροφος' };
  assert.equal(synopsiApotelesmaton([]), '');
  assert.equal(synopsiApotelesmaton([{ o }]), '1 στοιχείο');
  assert.equal(synopsiApotelesmaton([{ o }, { o }]), '2 στοιχεία');
  assert.equal(synopsiApotelesmaton([{ o }, { o: o2 }, { o }]), '3 στοιχεία · 1ος όροφος 2 · 2ος όροφος 1');
});
