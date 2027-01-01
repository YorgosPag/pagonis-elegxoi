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
  '#platos [data-platos="othoni"]': ['pliris-othoni', 'Πλήρης οθόνη'],
  '.platos-exodos': ['exodos-othonis', 'Έξοδος'],
  '.v3-diagrafi': ['diagrafi', 'Διαγραφή'],
  '.v3-metakinisi': ['metakinisi', 'Μετακίνηση'],
  '.v3-mesa-anthropaki': ['mpes-mesa', 'Μπες μέσα'],
  '.v3-mesa-exodos': ['exodos-mesa', 'Έξοδος'],
  '.v3-exagogi': ['exagogi', 'Εξαγωγή'],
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
    // οι «Έξοδος» φαίνονται μόνο σε πλήρη οθόνη / μέσα σε χώρο: το εικονίδιο δεν τις εμφανίζει
    assert.deepEqual(await s.trexe(`return ['.platos-exodos', '.v3-mesa-exodos'].filter(e => document.querySelector(e).getClientRects().length);`), []);
    const patimeno = e => s.trexe(`return document.querySelector(${JSON.stringify(e)}).getAttribute('aria-pressed');`);
    // ο χάρτης ανοίγει από το εικονίδιο της γραμμής· το δικό του κουμπί κρατά την κατάσταση
    for (const [e, klik = e] of [['#platos [data-platos="pannel"]'], ['.v3-xartis-koumpi', '.v3-fylla-grammi [data-ergaleio="xartis"]']]) {
      const prin = await patimeno(e);
      await s.klik(klik);
      assert.notEqual(await patimeno(e), prin, `${e}: το κλικ δουλεύει`);
    }
  } finally { await s.kleise(); }
});
