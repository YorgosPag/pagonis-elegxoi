// Ειδοποίηση έκδοσης: «η σελίδα ανέβηκε» μία φορά ανά έκδοση που φτάνει στη σελίδα, και με ανέβασμα μόνο δεδομένων.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apofasiEpityxias, kleidiEidopoiisis } from '../eidopoiiseis_anevasmatos.mjs';

const ekd = v => [{ v, t: 't', s: 'Αλλαγή.', tags: [] }];

test('ανέβασμα μόνο δεδομένων με νέα έκδοση ⇒ 1 ειδοποίηση· ίδιο ξανά ⇒ 0', () => {
  const k = { index: 'h1', eidop_selida: 'h1', selida_ekdosi: { v: '45.7', ms: 1, hash: 'h1' } };
  const a = apofasiEpityxias(k, ['δεδομένα'], ekd('45.8.0'), 2);
  assert.equal(a.steile, true);
  assert.equal(a.rec.v, '45.8');
  assert.equal(k.selida_ekdosi.ms, 2);
  assert.equal(apofasiEpityxias(k, ['δεδομένα'], ekd('45.8.0'), 3).steile, false);
  assert.equal(k.selida_ekdosi.ms, 2, 'η ώρα ανεβάσματος της έκδοσης μένει');
});

test('ανέβασμα σελίδας χωρίς νέα έκδοση ⇒ 0 μηνύματα, ενημερώνεται μόνο η εγγραφή', () => {
  const k = { index: 'h2', eidop_selida: 'v:45.8' };
  const a = apofasiEpityxias(k, ['σελίδα'], ekd('45.8.0'), 5);
  assert.equal(a.steile, false);
  assert.equal(k.selida_ekdosi.hash, 'h2');
});

test('ούτε σελίδα ούτε δεδομένα (π.χ. μόνο μοντέλο 3D) ⇒ καμία απόφαση', () => {
  const k = { index: 'h1' };
  assert.equal(apofasiEpityxias(k, ['μοντέλο 3D'], ekd('46.0.0')), null);
  assert.equal(k.eidop_selida, undefined);
});

test('χωρίς αριθμό έκδοσης: κλειδί = αποτύπωμα σελίδας (όπως πριν)', () => {
  assert.equal(kleidiEidopoiisis({ v: null, hash: 'abc' }), 'h:abc');
  assert.equal(kleidiEidopoiisis({ v: '45.8', hash: 'abc' }), 'v:45.8');
  const k = { index: 'h9' };
  assert.equal(apofasiEpityxias(k, ['σελίδα'], [], 1).steile, true);
  assert.equal(apofasiEpityxias(k, ['δεδομένα'], [], 2).steile, false);
});
