// Η αληθινή σελίδα με ?xronoi=1, σε Chromium: οι μετρήσεις φαίνονται και το 3D δουλεύει. Χωρίς την παράμετρο τίποτα δεν φορτώνει.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const MODULE = '/xronoi_anoigmatos.js';

test('?xronoi=1: στάδια και μεγάλες εργασίες στη σελίδα, το 3D ανοίγει χωρίς σφάλμα', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d&xronoi=1' });
  try {
    await s.perimene(`document.body.classList.contains('prov-3d') && document.querySelector('#v3msg').hidden`);
    await s.perimene(`/στάδιο ήρθε το ευρετήριο 3D/.test(document.querySelector('#xronoi')?.textContent)`);
    const k = await s.trexe(`await new Promise(r => setTimeout(r, 2500)); return document.querySelector('#xronoi').textContent;`);
    t.diagnostic(k);
    for (const x of ['ήρθαν τα δεδομένα', 'τα δεδομένα διαβάστηκαν', 'η σελίδα στήθηκε']) assert.ok(k.includes(`στάδιο ${x}`), k);
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
  } finally { await s.kleise(); }
});

test('χωρίς την παράμετρο δεν φορτώνει τίποτα', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    await s.perimene(`!document.querySelector('#prov').hidden`);
    assert.equal(s.zitithikan.includes(MODULE), false); assert.equal(await s.trexe(`return !!document.querySelector('#xronoi');`), false);
  } finally { await s.kleise(); }
});
