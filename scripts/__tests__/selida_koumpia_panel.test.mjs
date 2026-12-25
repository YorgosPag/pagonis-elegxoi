// ΣΧΕΔ-ΕΝΙΑΙΟ-13 (ADR-0017, σημείο 7): ίδια εντολή = ίδιο εικονίδιο και στα πάνελ της σελίδας ελέγχων, από το μητρώο εντολών.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
/** επιλογέας → [εντολή του μητρώου, το όνομα που ακούει ο αναγνώστης οθόνης] */
const KOUMPIA = {
  '#info [data-e="mono"]': ['mono-ayto', 'Μόνο αυτό'],
  '#info [data-e="krypse"]': ['krypse', 'Κρύψε'],
  '#info [data-e="ola"]': ['ola', 'Δείξε όλα'],
  '#info [data-e="apom"]': ['apomonosi', 'Απομόνωση σε παράθυρο'],
  '.v3-kryfa [data-e="ola"]': ['ola', 'Δείξε όλα'],
  '.v3-kryfa [data-e="deixe-to"]': ['deixe-to', 'Δείξε το'],
  '#v3thb': ['exagogi-bcf', 'Εξαγωγή .bcfzip'],
  '.v3-apom-estiasi': ['plaisiosi', 'Πλαισίωση ξανά'],
  '.v3-apom-karf': ['karfitsoma', 'Καρφίτσωμα'],
  '.v3-apom-kleise': ['kleisimo', 'Κλείσιμο'],
  '#v3thc': ['kleisimo', 'Κλείσιμο θεμάτων'],
  '#k5kleise': ['kleisimo', 'Κλείσιμο του πάνελ'],
  '.v3-pliktra-kleise': ['kleisimo', 'Κλείσιμο'],
  '.v3-exagogi-menou [data-e="kleisimo"]': ['kleisimo', 'Κλείσιμο'],
  '#v3thi': ['eisagogi-bcf', 'Εισαγωγή .bcfzip'],
  '#v3thmic': ['ypagorefsi', 'Υπαγόρευση'],
  '#v3opsave': ['apothikefsi', 'Αποθήκευση'],
  '#v3xr-apoth': ['apothikefsi', 'Αποθήκευση'],
  '#v3thf button[type="submit"]': ['apothikefsi', 'Αποθήκευση θέματος'],
  '.v3-syzitisi-apostoli': ['apostoli', 'Αποστολή'],
  '.v3-metakinisi-apostoli': ['apostoli', 'Αποστολή'],
  '#k5anaz-vres': ['evresi', 'Εύρεση'],
  '#v3met [data-t="katharise"]': ['katharismos', 'Καθαρισμός'],
  '.v3-ypomnima-katharise': ['katharismos', 'Καθάρισε'],
  '#v3hflip': ['anastrofi-orizontia', 'Αναστροφή της οριζόντιας τομής'],
  '#v3flip': ['anastrofi-katheti', 'Αντιστροφή πλευράς της τομής'],
};

test('πάνελ: εικονίδιο από το μητρώο, όνομα, και η λειτουργία μένει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', platos: 1400, allagi });
  try {
    await s.perimene(`document.querySelector('#v3msg').hidden && window.__v3 && __v3.stoixeia('1')?.length > 1`);
    await s.trexe(`await __v3.epilogi.stoixeio('1', 0);`);
    await s.perimene(`document.querySelector('#info [data-e="apom"] .v3-eik')`);
    await s.trexe(`document.querySelector('#info [data-e="apom"]').click();`);
    await s.perimene(`document.querySelector('.v3-apom-estiasi .v3-eik')`);
    for (const [epilogeas, [entoli, onoma]] of Object.entries(KOUMPIA)) {
      const k = await s.trexe(`const b = document.querySelector(${JSON.stringify(epilogeas)});
        return { entoli: b.dataset.entoli, eikonidia: b.querySelectorAll('svg.v3-eik').length, onoma: b.getAttribute('aria-label') ?? b.textContent.trim() };`);
      assert.deepEqual(k, { entoli, eikonidia: 1, onoma }, epilogeas);
    }
    await s.trexe(`document.querySelector('#info [data-e="apom"]').scrollIntoView({ block: 'center' });`);
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA, await s.eikona());
    // η λειτουργία: «Κρύψε» στην κάρτα → ένδειξη πάνω στο 3D → «Δείξε όλα»
    await s.trexe(`document.querySelector('#info [data-e="krypse"]').click();`);
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 1);
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA.replace('.png', '_kryfa.png'), await s.eikona());
    await s.trexe(`document.querySelector('.v3-kryfa [data-e="ola"]').click();`);
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 0);
    // το καρφίτσωμα αλλάζει κατάσταση και όνομα χωρίς να χάσει το εικονίδιο· το κλείσιμο κλείνει
    await s.trexe(`document.querySelector('.v3-apom-karf').click();`);
    assert.deepEqual(await s.trexe(`const b = document.querySelector('.v3-apom-karf'); return [b.getAttribute('aria-pressed'), b.getAttribute('aria-label'), b.querySelectorAll('.v3-eik').length];`), ['true', 'Ξεκαρφίτσωμα', 1]);
    await s.trexe(`document.querySelector('.v3-apom-kleise').click();`);
    assert.equal(await s.trexe(`const e = document.querySelector('.v3-apom'); return !e || e.hidden || !e.getClientRects().length;`), true);
    // η υπαγόρευση ξαναγράφει το κείμενό της: το εικονίδιο ξαναμπαίνει και το «■» φεύγει
    await s.trexe(`document.querySelector('#v3thmic').textContent = '■ Ακούω… (σταμάτα)'; await new Promise(r => setTimeout(r, 50));`);
    assert.deepEqual(await s.trexe(`const b = document.querySelector('#v3thmic'); return [b.textContent, b.querySelectorAll('.v3-eik').length];`), ['Ακούω… (σταμάτα)', 1]);
  } finally { await s.kleise(); }
});

test('συμπαγής στα 1200 px: τα δύο κουμπιά της ένδειξης «Κρυμμένα» έχουν άλλο εικονίδιο', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', platos: 1200, allagi });
  try {
    await s.perimene(`document.querySelector('#v3msg').hidden && window.__v3 && __v3.stoixeia('1')?.length > 1`);
    await s.trexe(`await __v3.epilogi.stoixeio('1', 0); __v3.epilogi.krypse();`);
    await s.perimene(`['ola', 'deixe-to'].every(e => document.querySelector('.v3-kryfa [data-e="' + e + '"]')?.checkVisibility())`);
    const k = await s.trexe(`return ['ola', 'deixe-to'].map(e => { const b = document.querySelector('.v3-kryfa [data-e="' + e + '"]');
      return { eikonidio: b.querySelector('svg.v3-eik').innerHTML, lexi: b.querySelector('.v3-et').getBoundingClientRect().width, platos: b.querySelector('svg.v3-eik').getBoundingClientRect().width }; });`);
    for (const x of k) { assert.ok(x.lexi <= 1, 'η λέξη κρύβεται'); assert.equal(x.platos, 16, 'το εικονίδιο φαίνεται'); }
    assert.notEqual(k[0].eikonidio, k[1].eikonidio);
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA.replace('.png', '_1200.png'), await s.eikona());
  } finally { await s.kleise(); }
});
