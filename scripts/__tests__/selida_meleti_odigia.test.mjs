// ΣΧΕΔ-ΕΝΙΑΙΟ-27 (ADR-0017): στην ΑΛΗΘΙΝΗ meleti.html η οδηγία χρήσης του 3D φεύγει με την πρώτη χρήση του μοντέλου, δεν γυρίζει με
// «Κάτοψη» και ξανά «3D», και κάθε ΑΛΛΟ μήνυμα της σελίδας στο ίδιο στοιχείο (#hint) φαίνεται κανονικά.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

/** Πάτημα σε σημείο του καμβά χωρίς κουμπί από πάνω. */
async function patimaKamva(s) {
  const k = await s.trexe(`document.querySelector('#stage').scrollIntoView({ block: 'start', behavior: 'instant' });
    const c = [...document.querySelectorAll('#stage .meleti-v3 canvas')].sort((a, b) => b.clientWidth - a.clientWidth)[0].getBoundingClientRect();
    for (let y = c.top + 20; y < c.bottom; y += 20) for (let x = c.left + 20; x < c.right; x += 20) if (document.elementFromPoint(x, y)?.localName === 'canvas') return { x, y };
    return null;`);
  assert.ok(k, 'σημείο του καμβά χωρίς κουμπί από πάνω');
  for (const type of ['mousePressed', 'mouseReleased']) await s.cdp('Input.dispatchMouseEvent', { type, ...k, button: 'left', clickCount: 1 });
  await new Promise(r => setTimeout(r, 100));
}
const katastasi = s => s.trexe(`const h = document.querySelector('#hint'); return { fainetai: h.getClientRects().length > 0, keimeno: h.textContent };`);
const grapse = (s, k) => s.trexe(`document.querySelector('#hint').textContent = ${JSON.stringify(k)};`);
const mesaSto3d = s => s.perimene(`document.querySelector('#hint').closest('.v3-gonia-elegxon')`, 'η οδηγία είναι στο πάνελ του 3D');
const PROEIDOPOIISI = 'Το άνοιγμα δεν βρέθηκε στο 3D του IFC· η επιλογή δεν άλλαξε.';   // ίδιο κείμενο με την anoigmaIfc της σελίδας

test('3D μελέτης 1200 px: η οδηγία φεύγει με την πρώτη χρήση και δεν ξαναβγαίνει, ούτε από την κάτοψη ούτε μετά τη μέτρηση', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await mesaSto3d(s);
    const { fainetai, keimeno: odigia } = await katastasi(s);
    assert.equal(fainetai, true, 'πριν από την πρώτη χρήση φαίνεται');
    await patimaKamva(s);
    assert.equal((await katastasi(s)).fainetai, false, 'μετά την πρώτη χρήση έφυγε');
    if (process.env.EIKONA) writeFileSync(process.env.EIKONA, await s.eikona());

    await s.klik('#v2');
    assert.equal((await katastasi(s)).fainetai, true, 'στην κάτοψη φαίνεται η δική της');
    await s.klik('#v3');
    await s.perimene(`!document.querySelector('#hint').getClientRects().length`, 'ξανά στο 3D: δεν γυρίζει', 5_000);

    await s.trexe(`document.querySelector('#meas').click();`);
    const metrisi = await katastasi(s);
    assert.ok(metrisi.fainetai && metrisi.keimeno.startsWith('Μέτρηση'), 'οδηγίες της μέτρησης');
    await patimaKamva(s);
    assert.deepEqual(await katastasi(s), metrisi, 'μένουν μετά το πρώτο από τα δύο σημεία');
    await s.trexe(`document.querySelector('#meas').click();`);
    assert.deepEqual(await katastasi(s), { fainetai: false, keimeno: odigia }, 'τέλος μέτρησης: η οδηγία δεν ξαναβγαίνει');
  } finally { await s.kleise(); }
});

test('3D μελέτης 1200 px: πρώτη χρήση με άλλο μήνυμα στην οθόνη· η προειδοποίηση φαίνεται κάθε φορά', EPILOGES, async () => {
  const s = await anoixeMeleti(1200);
  try {
    await mesaSto3d(s);
    const { keimeno: odigia } = await katastasi(s);
    for (const fora of ['πρώτη', 'δεύτερη']) {
      await grapse(s, PROEIDOPOIISI);
      await patimaKamva(s);
      assert.deepEqual(await katastasi(s), { fainetai: true, keimeno: PROEIDOPOIISI }, `${fora} φορά: φαίνεται και μετά το πάτημα`);
      await grapse(s, odigia);
      assert.equal((await katastasi(s)).fainetai, false, `${fora} φορά: η χρήση μέτρησε, η οδηγία μένει κλειστή`);
    }
  } finally { await s.kleise(); }
});
