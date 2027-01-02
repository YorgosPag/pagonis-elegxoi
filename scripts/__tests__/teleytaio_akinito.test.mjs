// «Κάτοψη μελέτης» χωρίς ακίνητο στη διεύθυνση: ποιο ανοίγει, και τι γράφει ο σύνδεσμος του μενού σε κάθε σελίδα. Χωρίς browser·
// η αληθινή διαδρομή (κλικ στην καρτέλα κάθε σελίδας) είναι στο selida_meleti_xoris_akinito.test.mjs. Φανταστικά δεδομένα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SELIDES, syndesmos } from '../../public/kelyfos.js';
import { dialexeAkinito, diavaseTeleytaio, grapseTeleytaio, meAkinito } from '../../public/teleytaio-akinito.js';

const apothiki = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('το τελευταίο μένει ανά έργο και ανά χρήστη· άκυρο, κενό ή κλειστή αποθήκη = κανένα', () => {
  const a = apothiki();
  grapseTeleytaio(a, 'ena', 'x1', 'K-QQ-1.01');
  assert.deepEqual([diavaseTeleytaio(a, 'ena', 'x1'), diavaseTeleytaio(a, 'dyo', 'x1'), diavaseTeleytaio(a, 'ena', 'x2')], ['K-QQ-1.01', null, null]);
  grapseTeleytaio(a, 'ena', 'x1', '<b>');
  assert.equal(diavaseTeleytaio(a, 'ena', 'x1'), 'K-QQ-1.01', 'άκυρος κωδικός δεν γράφεται');
  for (const k of a.m.keys()) a.m.set(k, '../x');
  assert.equal(diavaseTeleytaio(a, 'ena', 'x1'), null);
  const kleisti = { getItem() { throw new Error('κλειστή'); }, setItem() { throw new Error('κλειστή'); } };
  for (const m of [null, kleisti]) { grapseTeleytaio(m, 'ena', 'x1', 'K-QQ-1.01'); assert.equal(diavaseTeleytaio(m, 'ena', 'x1'), null); }
});

test('ποιο ανοίγει: το τελευταίο, αλλιώς το πρώτο της λίστας που έχει μελέτη, αλλιώς το πρώτο', async () => {
  let listes = 0;
  const pes = (teleytaio, me, l = ['A.1', 'A.2', 'A.3']) => dialexeAkinito({ teleytaio, exeiMeleti: async k => me.includes(k), lista: async () => { listes++; return l.map(kwd => ({ kwd })); } });
  assert.equal(await pes('A.3', ['A.1', 'A.3']), 'A.3');
  assert.equal(listes, 0, 'με γνωστό τελευταίο δεν κατεβαίνει η λίστα');
  assert.equal(await pes(null, ['A.2', 'A.3']), 'A.2');
  assert.equal(await pes('A.9', ['A.1']), 'A.1', 'το τελευταίο δεν υπάρχει πια');
  assert.equal(await pes(null, []), 'A.1');
  assert.equal(await pes(null, [], []), null);
});

test('μενού κάθε σελίδας: η «Κάτοψη μελέτης» κρατά το έργο, και η σελίδα συμπληρώνει το ακίνητο', () => {
  for (const [id, { diadromi }] of Object.entries(SELIDES)) {
    for (const search of ['?ergo=dokimi', '?ergo=dokimi&orofos=2', '']) {
      const u = new URL(syndesmos('meleti', search), `https://paradeigma.example${diadromi}`);
      assert.equal(u.pathname, '/meleti.html', id);
      const n = new URL(meAkinito(u.href, u.searchParams.get('ergo') || 'dokimi', 'K-QQ-1.01'));
      assert.deepEqual([n.searchParams.get('ergo'), n.searchParams.get('akinito'), n.searchParams.get('orofos')], ['dokimi', 'K-QQ-1.01', new URLSearchParams(search).get('orofos')]);
    }
  }
});
