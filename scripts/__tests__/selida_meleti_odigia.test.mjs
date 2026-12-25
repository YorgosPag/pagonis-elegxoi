// ΣΧΕΔ-ΕΝΙΑΙΟ-27 (ADR-0017): στην ΑΛΗΘΙΝΗ meleti.html η οδηγία χρήσης του 3D φεύγει με την πρώτη χρήση του μοντέλου, δεν γυρίζει με
// «Κάτοψη» και ξανά «3D», και κάθε ΑΛΛΟ μήνυμα της σελίδας στο ίδιο στοιχείο (#hint) φαίνεται κανονικά.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

test('3D μελέτης 1200 px: η οδηγία φεύγει με την πρώτη χρήση, τα άλλα μηνύματα μένουν', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    const fainetai = () => s.trexe(`return document.querySelector('#hint').getClientRects().length > 0;`);
    await s.perimene(`document.querySelector('#hint').closest('.v3-gonia-elegxon')`, 'η οδηγία είναι στο πάνελ του 3D');
    assert.equal(await fainetai(), true, 'πριν από την πρώτη χρήση φαίνεται');
    const k = await s.trexe(`document.querySelector('#stage').scrollIntoView({ block: 'start', behavior: 'instant' });
      const c = [...document.querySelectorAll('#stage .meleti-v3 canvas')].sort((a, b) => b.clientWidth - a.clientWidth)[0].getBoundingClientRect();
      for (let y = c.top + 20; y < c.bottom; y += 20) for (let x = c.left + 20; x < c.right; x += 20) if (document.elementFromPoint(x, y)?.localName === 'canvas') return { x, y };
      return null;`);
    assert.ok(k, 'σημείο του καμβά χωρίς κουμπί από πάνω');
    for (const type of ['mousePressed', 'mouseReleased']) await s.cdp('Input.dispatchMouseEvent', { type, ...k, button: 'left', clickCount: 1 });
    await s.perimene(`!document.querySelector('#hint').getClientRects().length`, 'η οδηγία έφυγε', 5_000);
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA, await s.eikona());

    await s.klik('#v2');
    assert.equal(await fainetai(), true, 'στην κάτοψη φαίνεται');
    await s.klik('#v3');
    await s.perimene(`!document.querySelector('#hint').getClientRects().length`, 'ξανά στο 3D: δεν γυρίζει', 5_000);

    await s.trexe(`const h = document.querySelector('#hint'); window.__palio = h.textContent; h.textContent = 'Νέο μήνυμα της σελίδας';`);
    await s.perimene(`document.querySelector('#hint').getClientRects().length`, 'άλλο μήνυμα φαίνεται', 5_000);
    await s.trexe(`document.querySelector('#hint').textContent = window.__palio;`);
    await s.perimene(`!document.querySelector('#hint').getClientRects().length`, 'η οδηγία που είδε μένει κλειστή', 5_000);
  } finally { await s.kleise(); }
});
