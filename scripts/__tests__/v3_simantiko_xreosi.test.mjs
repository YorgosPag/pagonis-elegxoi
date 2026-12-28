// «Σημαντικό»: ποιες μπάρες χρέωσαν τ.μ. στη δόμηση και τι λέει η καθεμιά, χωρίς browser. Η σελίδα: selida_simantiko_xreosi.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keimena, xreoseis, xreosiMparas } from '../../public/v3/simantiko_xreosi.js';

const elegxos = (bars, id = 'd') => ({ id, defv: 'a', V: { a: { synola: { groups: [{ t: 'Σενάρια', bars: [{ k: 'Σ', v: 9, lim: 5 }] }, { t: 'Όρια', bars }] } } } });
const exostes = (v, lim, o = {}) => ({ k: '40%', v, lim, max: 200, show: 'άλλο 999', note: 'άλλο 888', ...o });

test('με υπέρβαση: v − lim, τιμή και όριο από τα δεδομένα', () => {
  const [x, ...alla] = xreoseis([elegxos([exostes(1112.5, 1100.25)])]);
  assert.deepEqual([alla, x.tm, x.elegxos, x.thesi], [[], 12.25, 'd', 1]);
  assert.deepEqual(keimena(x), [
    'Εξώστες και ημιυπαίθριοι ξεπερνούν το 40 % κατά 12,25 τ.μ. (έχουμε 1.112,50, όριο 1.100,25). Τα 12,25 τ.μ. έχουν χρεωθεί στη δόμηση.',
    'Αν μειωθούν κατά 12,25 τ.μ., η δόμηση αυτή ελευθερώνεται.']);
});

test('χωρίς υπέρβαση, ακριβώς στο όριο, ή με διαφορά που δεν φαίνεται σε δύο δεκαδικά: τίποτα', () => {
  for (const [v, lim] of [[90, 100], [100, 100], [0.1 + 0.2, 0.3], [100.004, 100]]) assert.deepEqual(xreoseis([elegxos([exostes(v, lim)])]), [], `${v} / ${lim}`);
  assert.equal(xreoseis([elegxos([exostes(100.01, 100)])])[0].tm, 0.01);
});

test('άλλη μπάρα μπαίνει μόνο με xreosi_tm, και κάτω από το όριό της· η μεγαλύτερη πρώτη, από όλους τους ελέγχους', () => {
  const x = xreoseis([
    elegxos([exostes(110, 100), { k: '20%', v: 30, lim: 50, xreosi_tm: 7.5, xreosi_titlos: 'Ημιυπαίθριοι κάτω από 35 %' }, { k: 'Κάλ.', v: 70, lim: 60 }]),
    elegxos([{ k: 'Σοφ.', v: 1, lim: 2, xreosi_tm: 22 }], 'e')]);
  assert.deepEqual(x.map(y => [y.elegxos, y.thesi, y.tm]), [['e', 1, 22], ['d', 1, 10], ['d', 2, 7.5]]);
  assert.deepEqual([keimena(x[0]), keimena(x[2])], [['Σοφ.: 22,00 τ.μ. έχουν χρεωθεί στη δόμηση.'], ['Ημιυπαίθριοι κάτω από 35 %: 7,50 τ.μ. έχουν χρεωθεί στη δόμηση.']]);
});

test('το xreosi_tm υπερισχύει: 0 = καμία χρέωση, μέρος της υπέρβασης = μόνο αυτό χρεώθηκε', () => {
  assert.equal(xreosiMparas(exostes(110, 100, { xreosi_tm: 0 })), null);
  assert.match(keimena(xreosiMparas(exostes(110, 100, { xreosi_tm: 4 })))[0], /κατά 10,00 τ\.μ\. .* Τα 4,00 τ\.μ\. έχουν χρεωθεί/);
});

test('μετρά η εκδοχή που βλέπει ο χρήστης· άγνωστη = προεπιλογή· ελλιπή δεδομένα δεν σπάνε', () => {
  const c = elegxos([exostes(110, 100)]);
  c.V.b = elegxos([exostes(90, 100)]).V.a;
  assert.deepEqual([xreoseis([c], () => 'b').length, xreoseis([c], () => 'x').length], [0, 1]);
  assert.deepEqual(xreoseis([{ id: 'z' }, { id: 'y', defv: 'a', V: { a: { orofoi: {} } } }, elegxos([{}, { k: '40%', v: '110', lim: 100 }, { k: 'Κ', xreosi_tm: '5' }])]), []);
  assert.deepEqual(xreoseis(undefined), []);
});
