// ΣΧΕΔ-ΕΝΙΑΙΟ-11 (ADR-0017, σημείο 7): τα κουμπιά που είχαν μόνο λέξη ή emoji παίρνουν εικονίδιο από το μητρώο, στην αληθινή σελίδα.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
/** επιλογέας → [εντολή του μητρώου, το όνομα που ακούει ο αναγνώστης οθόνης] */
const KOUMPIA = {
  '#platos [data-platos="pannel"]': ['dexi-panel', 'Πάνελ'],
  '.v3-xartis-koumpi': ['mikros-xartis', 'Μικρός χάρτης'],
};

test('κουμπιά με λέξη ή emoji: ένα εικονίδιο, όνομα, και η λειτουργία τους μένει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 1400 });
  try {
    await s.klik('#prov [data-p="3d"]');
    await s.perimene(`document.querySelector('#v3msg').hidden && document.querySelector('.v3-xartis-koumpi .v3-eik')`);
    for (const [epilogeas, [entoli, onoma]] of Object.entries(KOUMPIA)) {
      const k = await s.trexe(`const b = document.querySelector(${JSON.stringify(epilogeas)}), e = b.querySelectorAll('svg.v3-eik');
        return { entoli: b.dataset.entoli, eikonidia: e.length, sxedio: !!e[0]?.childElementCount, onoma: b.getAttribute('aria-label') ?? b.textContent.trim() };`);
      assert.deepEqual(k, { entoli, eikonidia: 1, sxedio: true, onoma }, epilogeas);
    }
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA, await s.eikona());
    const patimeno = e => s.trexe(`return document.querySelector(${JSON.stringify(e)}).getAttribute('aria-pressed');`);
    for (const e of Object.keys(KOUMPIA)) {
      const prin = await patimeno(e);
      await s.klik(e);
      assert.notEqual(await patimeno(e), prin, `${e}: το κλικ δουλεύει`);
    }
  } finally { await s.kleise(); }
});
