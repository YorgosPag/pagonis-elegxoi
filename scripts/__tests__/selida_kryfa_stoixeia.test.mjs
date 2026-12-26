// ΣΧΕΔ-ΕΝΙΑΙΟ-30 (ADR-0017): στην ΑΛΗΘΙΝΗ σελίδα ελέγχων, ό,τι έχει hidden δεν σχεδιάζεται. Ελέγχεται η όψη και όχι η ιδιότητα hidden:
// ένα display:flex / grid τη νικούσε, και έμεναν ανοιχτή η φόρμα «Νέο θέμα» και ένα άδειο κουτάκι πάνω στο 3D.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

test('σελίδα ελέγχων: κανένα hidden στοιχείο δεν σχεδιάζεται· φόρμα «Νέο θέμα» και ένδειξη «Κρυμμένα» μόνο όταν χρειάζονται', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true }), query: '?provoli=3d', allagi });
  const fainontai = () => s.trexe(`return [...document.querySelectorAll('[hidden]')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.id || e.className || e.tagName);`);
  const orato = q => s.trexe(`return document.querySelector('${q}').checkVisibility();`);
  try {
    await s.perimene(`document.querySelector('#v3msg').hidden && document.querySelector('.v3bar .k-perissotera') && window.__v3 && __v3.stoixeia('1')?.length > 1`);
    assert.deepEqual(await fainontai(), [], '3D');
    await s.trexe(`document.querySelector('#v3thk').click();`);
    await s.perimene(`document.querySelector('#v3th').checkVisibility()`, 'άνοιξε το πάνελ «Θέματα»');
    assert.deepEqual(await fainontai(), [], 'πάνελ «Θέματα»');
    assert.equal(await orato('#v3thf'), false, 'η φόρμα περιμένει το «Νέο θέμα»');

    await s.trexe(`__v3.epilogi.polla([{ orofos: '1', id: 0 }], 'nea'); document.querySelector('#v3thn').click();`);
    await s.perimene(`document.querySelector('#v3thf').checkVisibility()`, 'το «Νέο θέμα» άνοιξε τη φόρμα');
    await s.trexe(`document.querySelector('#v3thfa').click();`);
    await s.perimene(`!document.querySelector('#v3thf').checkVisibility()`, 'το «Άκυρο» την έκλεισε');

    assert.equal(await orato('.v3-kryfa'), false, 'τίποτα κρυμμένο: καμία ένδειξη');
    await s.trexe(`await __v3.epilogi.stoixeio('1', 0); __v3.epilogi.krypse();`);
    await s.perimene(`document.querySelector('.v3-kryfa').checkVisibility()`, 'κρύφτηκε στοιχείο: η ένδειξη φαίνεται');
    await s.trexe(`document.querySelector('.v3-kryfa [data-e="ola"]').click();`);
    await s.perimene(`!document.querySelector('.v3-kryfa').checkVisibility()`, '«Δείξε όλα»: η ένδειξη έφυγε');

    await s.trexe(`document.querySelector('[data-p="katopsi"]').click();`);
    await new Promise(r => setTimeout(r, 300));
    assert.deepEqual(await fainontai(), [], 'κάτοψη');
  } finally { await s.kleise(); }
});
