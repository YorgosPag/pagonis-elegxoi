// «Ποιότητα 3D»: ποια κατηγορία βγαίνει από τη συσκευή, από τη μέτρηση και από τον χρήστη.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diavasePoiotita, epilogiPoiotitas, katigoriaSyskevis, xoroynAkmes } from '../../public/v3/proypologismos.js';

test('αρχή από τη συσκευή: γραφικά λογισμικού ή ως 4 πυρήνες → ελαφριά· άγνωστοι πυρήνες → κανονική', () => {
  assert.deepEqual([{ gpu: 'Google SwiftShader', pyrines: 16 }, { gpu: 'Κάρτα', pyrines: 4 }, { gpu: 'Κάρτα', pyrines: 8 }, { gpu: 'Κάρτα' }, undefined].map(x => katigoriaSyskevis(x)),
    ['elafria', 'elafria', 'kanoniki', 'kanoniki', 'kanoniki']);
  assert.deepEqual([xoroynAkmes(275_000), xoroynAkmes(275_001)], [true, false]);
});

const ARGI = { argi: true, grigora: 0 }, GRIGORI = { argi: false, grigora: 20 }, METRIA = { argi: false, grigora: 0 };

test('αυτόματο: κατεβαίνει στη δεύτερη αργή κίνηση, και δεν ξανανεβαίνει', () => {
  const e = epilogiPoiotitas({ syskevi: 'kanoniki' });
  assert.deepEqual([e.kinisi(ARGI), e.kinisi(METRIA), e.katigoria, e.kinisi(ARGI), e.katigoria], [false, false, 'kanoniki', true, 'elafria']);
  assert.deepEqual([e.kinisi(GRIGORI), e.katigoria], [false, 'elafria']);
});

test('αυτόματο: από ελαφριά συσκευή ανεβαίνει μία φορά με γρήγορη κίνηση, και αν αποδειχτεί αργό γυρίζει και μένει', () => {
  const e = epilogiPoiotitas({ syskevi: 'elafria' });
  assert.deepEqual([e.kinisi(METRIA), e.kinisi(GRIGORI), e.katigoria], [false, true, 'kanoniki']);
  e.kinisi(ARGI); e.kinisi(ARGI);
  assert.deepEqual([e.katigoria, e.kinisi(GRIGORI), e.katigoria], ['elafria', false, 'elafria']);
  const meta = epilogiPoiotitas({ apothikevmeni: diavasePoiotita(JSON.stringify(e.katastasi())), syskevi: 'kanoniki' });
  assert.deepEqual([meta.katigoria, meta.kinisi(GRIGORI)], ['elafria', false], 'το θυμάται και μετά από ανανέωση');
});

test('η επιλογή του χρήστη νικά τη μέτρηση· χαλασμένη μνήμη = αυτόματα', () => {
  const e = epilogiPoiotitas({ syskevi: 'elafria' });
  assert.deepEqual([e.dialexe('pliris'), e.dialexe('pliris'), e.dialexe('άλλο'), e.katigoria], [true, false, false, 'pliris']);
  assert.deepEqual([e.kinisi(ARGI), e.kinisi(ARGI), e.katigoria], [false, false, 'pliris']);
  for (const k of [null, '', '{', '5', '{"epilogi":"x","katigoria":"pliris"}']) assert.deepEqual(diavasePoiotita(k), { epilogi: 'aytomata', katigoria: null, dokimastike: false });
});
