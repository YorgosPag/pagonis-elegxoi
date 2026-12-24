// #629 Φάση 2 (ΠΑΡ-ΑΚΙΝ-01, σημείο 1, ADR-0003/ADR-0007): το PROEPILOGI του public/proepilogi.js είναι η ΜΙΑ ρύθμιση
// για το έργο που ανοίγει η σελίδα χωρίς ?ergo= (πριν ήταν σταθερά μέσα στο fortotis.js). Εδώ, σε αληθινό Chromium
// (selida_chromium.mjs), η σελίδα χωρίς ?ergo= πρέπει να ανοίγει ακριβώς το ίδιο έργο με ρητό ?ergo=<PROEPILOGI>.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const CHROMIUM = vresChromium();

test('η σελίδα χωρίς ?ergo= ανοίγει το PROEPILOGI, ίδιο με ρητό ?ergo=<PROEPILOGI>', { skip: !CHROMIUM && !process.env.CI && 'δεν βρέθηκε Chromium (CHROME_BIN)' }, async () => {
  const vasi = pseytikiVasi();
  const apotelesmata = [];
  for (const query of ['', `?ergo=${PROEPILOGI}`]) {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query });
    try {
      assert.ok(s.zitithikan.includes(`/__vasi/erga/${PROEPILOGI}`), `query ${JSON.stringify(query)}: δεν ζητήθηκε το erga/${PROEPILOGI}`);
      apotelesmata.push(await s.trexe('return window.ELEGXOI3D.themataDb.ergo;'));
    } finally {
      await s.kleise();
    }
  }
  assert.deepEqual(apotelesmata, [PROEPILOGI, PROEPILOGI]);
});
