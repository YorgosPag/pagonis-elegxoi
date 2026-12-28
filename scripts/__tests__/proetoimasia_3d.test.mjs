// 3D-ΕΛΑΦ-07: ο worker ξεκινά πάντα νωρίς, ο κώδικας του 3D μόνο όταν ο σύνδεσμος ανοίγει 3D (public/proetoimasia_3d.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { proetoimase, thelei3d } from '../../public/proetoimasia_3d.js';

test('ποιος σύνδεσμος ανοίγει 3D', () => {
  for (const s of ['?provoli=3d', '?ergo=a&provoli=dipla']) assert.equal(thelei3d(s), true, s);
  for (const s of ['', '?provoli=katopsi', '?provoli=', '?x=3d']) assert.equal(thelei3d(s), false, s);
});

test('χωρίς 3D ξεκινά μόνο ο worker· αποτυχία του ενός δεν σταματά το άλλο και δεν πετά σφάλμα', async () => {
  const k = [], nima = async () => ({ etoimase: () => k.push('worker') }), kodikas = async () => { k.push('3d'); };
  await proetoimase('', { nima, kodikas });
  assert.deepEqual(k, ['worker']);
  await proetoimase('?provoli=3d', { nima: async () => { throw new Error('δεν ήρθε'); }, kodikas });
  assert.deepEqual(k, ['worker', '3d']);
});
