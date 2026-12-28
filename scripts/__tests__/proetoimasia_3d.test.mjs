// 3D-ΕΛΑΦ-07: ο worker ξεκινά πάντα νωρίς, ο κώδικας του 3D μόνο όταν ο σύνδεσμος ανοίγει 3D (public/proetoimasia_3d.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { neo3d, proetoimase, SIMAIA_NEO, thelei3d } from '../../public/proetoimasia_3d.js';

test('ποιος σύνδεσμος ανοίγει 3D', () => {
  for (const s of ['?provoli=3d', '?ergo=a&provoli=dipla']) assert.equal(thelei3d(s), true, s);
  for (const s of ['', '?provoli=katopsi', '?provoli=', '?x=3d']) assert.equal(thelei3d(s), false, s);
});

test('χωρίς 3D ξεκινά μόνο ο worker· αποτυχία του ενός δεν σταματά το άλλο και δεν πετά σφάλμα', async () => {
  const k = [], neo = () => true, nima = async () => ({ etoimase: () => k.push('worker') }), kodikas = async () => { k.push('3d'); };
  await proetoimase('', { neo, nima, kodikas });
  assert.deepEqual(k, ['worker']);
  await proetoimase('?provoli=3d', { neo, nima: async () => { throw new Error('δεν ήρθε'); }, kodikas });
  assert.deepEqual(k, ['worker', '3d']);
});

test('ο διακόπτης του παλιού 3D στο index.html σταματά και το νωρίς φόρτωμα', async () => {
  const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  assert.equal(html.split(SIMAIA_NEO).length, 2, 'μία φορά στη σελίδα');
  const d = k => ({ scripts: [{ textContent: '' }, { textContent: k }] });
  assert.equal(neo3d(d(html)), true);
  assert.equal(neo3d(d(html.replace(SIMAIA_NEO, 'const NEO = false;'))), false);
  let irthe = false;
  await proetoimase('?provoli=3d', { neo: () => false, nima: async () => ({ etoimase() {} }), kodikas: async () => { irthe = true; } });
  assert.equal(irthe, false);
});
