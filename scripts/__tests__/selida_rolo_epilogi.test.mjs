// #732 στην ΑΛΗΘΙΝΗ σελίδα, σε Chromium, με ψεύτικα δεδομένα: ο γονέας χωρίς γεωμετρία έρχεται από το `goneis` του ευρετηρίου.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

test('#732: στη σελίδα το φυλλαράκι ανήκει στο ρολό, μέσω της κουρτίνας χωρίς γεωμετρία', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ rolo: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1').length`);
    const r = await s.trexe(`const f = __v3.stoixeia('1'), i = f.findIndex(x => x.n === 'ΦΥΛΛΑΡΑΚΙ-1');
      __v3.epilogi.meriMesa('1', i);   // διπλό κλικ: ένα επίπεδο μέσα από το εξωτερικό σύνολο
      return { meri: __v3.epilogi.meri(), n: f.map(x => x.n) };`);
    assert.equal(r.meri.synolo, 'rolo-1');
    assert.equal(r.meri.meros, 'kourtina-1');
    assert.deepEqual(r.meri.ids.map(i => r.n[i]), ['ΦΥΛΛΑΡΑΚΙ-1', 'ΦΥΛΛΑΡΑΚΙ-2']);
  } finally { await s.kleise(); }
});
