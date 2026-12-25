// «▤ Πίνακες» στην ΑΛΗΘΙΝΗ σελίδα μελέτης (public/meleti.html), σε Chromium, με το δικό της dock() και το αληθινό 3D
// πλαίσιο (meleti3d_selida.js → fylla_kinitou.js). Στα 390 px, με ανοιχτό 3D, το #tdockb κρύβεται και η γραμμή των φύλλων
// δείχνει «Πίνακες»· το κλικ ανοίγει το συρτάρι #tpanel μέσα στο #stage και το #tclose το κλείνει, με πραγματικά κλικ (CDP:
// αποτυγχάνουν αν άλλο στοιχείο σκεπάζει τον στόχο). Στα 1200 px η γραμμή δεν φαίνεται και το #tdockb φαίνεται.
// Η μελέτη είναι ΣΥΝΘΕΤΙΚΗ (καμία πραγματική εγγραφή έργου στο repo), στη μορφή του meleti-fortotis.js: { json, sha256 }.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES, GRAMMI } from './selida_meleti_ypodoxi.mjs';

const PROXY = `${GRAMMI} [data-proxy]`;

const orato = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false;
  const b = e.getBoundingClientRect(), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.display !== 'none' && st.visibility !== 'hidden'; })()`;

test('Πίνακες στα 390 px: το #tdockb κρύβεται, η γραμμή ανοίγει / κλείνει το συρτάρι στο #stage', EPILOGES, async () => {
  const s = await anoixeMeleti(390);
  try {
    // 1. με ανοιχτό 3D: το κουμπί της σελίδας κρύβεται, η γραμμή δείχνει «Πίνακες»
    await s.perimene(`!${orato('#tdockb')} && ${orato(PROXY)}`, 'το #tdockb κρυφό και το «Πίνακες» της γραμμής ορατό');
    assert.equal(await s.trexe(`return document.querySelector('${PROXY}').textContent.trim();`), 'Πίνακες');
    assert.equal(await s.trexe(`return document.getElementById('tpanel').closest('#stage') !== null;`), false, 'το συρτάρι ξεκινά κλειστό');

    // 2. κλικ στο «Πίνακες»: το #tpanel μπαίνει στο #stage και το #tclose πατιέται (κανένα στοιχείο δεν το σκεπάζει)
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage') && ${orato('#tpanel')}`,
      'το #tpanel άνοιξε μέσα στο #stage');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'true');
    await s.perimene(orato('#tclose'), 'το #tclose ορατό');

    // 3. κλικ στο #tclose: το συρτάρι κλείνει και η γραμμή πατιέται ξανά (και ξαναανοίγει το συρτάρι)
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε');
    assert.equal(await s.trexe(`return document.getElementById('tdockb').getAttribute('aria-pressed');`), 'false');
    assert.equal(await s.trexe(`return ${orato('#tdockb')};`), false, 'το #tdockb μένει κρυφό όσο φαίνεται το 3D');
    await s.klik(PROXY);
    await s.perimene(`document.getElementById('tpanel').parentElement === document.getElementById('stage')`, 'η γραμμή ξαναάνοιξε το συρτάρι');
    await s.klik('#tclose');
    await s.perimene(`document.getElementById('tpanel').closest('#stage') === null`, 'το συρτάρι έκλεισε ξανά');
  } finally { await s.kleise(); }
});

test('Πίνακες στα 1200 px: η γραμμή δεν φαίνεται, το #tdockb φαίνεται', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await s.perimene(orato('#tdockb'), 'το #tdockb ορατό στο φαρδύ πλάτος');
    assert.equal(await s.trexe(`return ${orato(GRAMMI)};`), false, 'η γραμμή των φύλλων κρυφή');
    assert.equal(await s.trexe(`return ${orato(PROXY)};`), false);
  } finally { await s.kleise(); }
});
