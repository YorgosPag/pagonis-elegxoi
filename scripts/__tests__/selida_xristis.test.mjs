// ΚΕΛΥΦΟΣ (#117 / #172) στην αληθινή σελίδα, σε Chromium: ο φορτωτής γράφει window.ELEGXOI.xristis (όνομα + email από το auth)
// πριν ξεκινήσει η σελίδα (X.trexe), για το μενού λογαριασμού.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// στην αρχή του X.trexe() κρατάμε τι έβλεπε η σελίδα εκείνη τη στιγμή
const allagi = (p, k) => (p === '/index.html' ? k.replace('window.ELEGXOI.trexe = () => {', 'window.ELEGXOI.trexe = () => { window.__xrTrexe = window.ELEGXOI.xristis;') : k);

test('window.ELEGXOI.xristis: {onoma, email} του συνδεδεμένου χρήστη, έτοιμο πριν από το X.trexe()', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi });
  try {
    await s.perimene(`'__xrTrexe' in window`);
    const [prin, tora] = await s.trexe('return [window.__xrTrexe, window.ELEGXOI.xristis];');
    assert.deepEqual(prin, { onoma: '', email: 'dokimi@example.com' });
    assert.deepEqual(tora, prin);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
