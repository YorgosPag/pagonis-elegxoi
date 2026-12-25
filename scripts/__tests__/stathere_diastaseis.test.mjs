// ADR-0003 (ομάδες «στάθμη» και «διάσταση»): κοκκινίζει όταν μπαίνει στον κώδικα νέα καρφωμένη τιμή κτιρίου.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GNOSTES, nees, nekres, vreSeKeimeno, vreStatheresDiastaseis } from '../stathere_diastaseis.mjs';

const vres = k => vreSeKeimeno(k).map(v => `${v.omada} ${v.onoma} ${v.timi}`);

test('βρίσκει στάθμη με αριθμό: σταθερά, ιδιότητα, αρνητική, με εισαγωγικά', () => {
  assert.deepEqual(vres('const STATHMI_OROFOU = 9.99;'), ['στάθμη STATHMI_OROFOU 9.99']);
  assert.deepEqual(vres("  stathmi: -9.99,\n  'ypsometro': .5,"), ['στάθμη stathmi -9.99', 'στάθμη ypsometro .5']);
  assert.deepEqual(vres('const stathmes = { L: 9.99, tomi: 0 };'), ['στάθμη stathmes 9.99']);
});

test('βρίσκει διάσταση με αριθμό: σταθερά, προεπιλογή παραμέτρου, παγωμένο αντικείμενο, πίνακας', () => {
  assert.deepEqual(vres('function f({ paxosToixou = 99 } = {}) {}'), ['διάσταση paxosToixou 99']);
  assert.deepEqual(vres('export const YPSOS_X = Object.freeze({ katw: 11, panw: 22 });'), ['διάσταση YPSOS_X 11 22']);
  assert.deepEqual(vres('const platiPlatos = 1, mikos = [3, 4];'), ['διάσταση platiPlatos 1', 'διάσταση mikos 3 4']);
});

test('δεν πιάνει μηδέν, σύγκριση, πράξη, δείκτες, τιμή από δεδομένα ή σχόλιο', () => {
  for (const k of ['let stathmi = 0;', 'if (ypsos === 3) f();', 'const f = ypsos => 3;', 'const ypsos = 2 * miso(x);',
    'const mikos = [0, 1, 2].map(i => b[i]);', 'const stathmi = fo.stathmes.L;', 'const anypsosi = 0.75;',
    '// stathmi = 9.99', ' * ypsos: 3', 'f();   // paxos = 3', 'const ypsos3 = y;'])
    assert.deepEqual(vres(k), [], k);
});

test('η διεύθυνση https:// δεν κρύβει τον κώδικα που ακολουθεί', () => {
  assert.deepEqual(vres("const u = 'https://example.com'; const ypsos = 9;"), ['διάσταση ypsos 9']);
});

test('άλλη τιμή ή άλλο αρχείο δεν καλύπτεται από γνωστή εξαίρεση· η αλλαγμένη εξαίρεση είναι νεκρή', () => {
  const g = [{ arxeio: 'a.js', onoma: 'ypsos', timi: '3' }];
  assert.deepEqual(nees([{ arxeio: 'a.js', onoma: 'ypsos', timi: '3' }], g), []);
  for (const v of [{ arxeio: 'a.js', onoma: 'ypsos', timi: '4' }, { arxeio: 'b.js', onoma: 'ypsos', timi: '3' }]) {
    assert.deepEqual(nees([v], g), [v]);
    assert.deepEqual(nekres([v], g), g);
  }
});

test('ADR-0003: καμία νέα καρφωμένη στάθμη ή διάσταση στο repo, καμία νεκρή ή αναιτιολόγητη εξαίρεση', () => {
  const vrethikan = vreStatheresDiastaseis();
  assert.deepEqual(nees(vrethikan), []);
  assert.deepEqual(nekres(vrethikan), []);
  assert.ok(GNOSTES.every(g => g.logos));
});
