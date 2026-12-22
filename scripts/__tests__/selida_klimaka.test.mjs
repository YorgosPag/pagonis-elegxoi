// ΚΑΤ-ΚΛΙΜ (#434) στην αληθινή σελίδα, σε Chromium, με ψεύτικα δεδομένα: η κλίμακα της κάτοψης (γραφική ράβδος + «≈ 1:N»)
// φαίνεται, ακολουθεί το ζουμ (+ / − / ροδέλα), και η επιλογή τυπικής κλίμακας ISO 5455 ζουμάρει ΑΚΡΙΒΩΣ σε αυτήν.
// Το v3_klimaka_katopsis.test.mjs ελέγχει τη λογική χωρίς browser.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const MM_ANA_PX = 25.4 / 96;

// Η κατάσταση της κλίμακας όπως τη βλέπει ο χρήστης, και η ΠΡΑΓΜΑΤΙΚΗ κλίμακα της οθόνης από το SVG της κάτοψης.
const KATASTASI = `
  const kb = document.querySelector('#klim'), ks = document.querySelector('#klims'), svg = document.querySelector('#plan');
  const m = svg.getScreenCTM(), mpp = m && m.a ? 1 / m.a : 0, b = kb.getBoundingClientRect(), p = svg.getBoundingClientRect();
  const etik = [...document.querySelectorAll('#klimr text')].map(t => t.textContent);
  return { krymmeno: kb.hidden, endeixi: ks.options[ks.selectedIndex]?.textContent, timi: +ks.value, N: mpp * 1000 / ${MM_ANA_PX},
    rects: document.querySelectorAll('#klimr rect').length, etik, platos: b.width, mesa: b.left >= p.left && b.right <= p.right + 1 && b.top >= p.top,
    epiloges: [...ks.options].map(o => +o.value) };`;
const katastasi = s => s.trexe(KATASTASI);

test('ΚΑΤ-ΚΛΙΜ: γραφική κλίμακα και «≈ 1:N» στην κάτοψη, ακολουθούν το ζουμ· η λίστα ISO 5455 ζουμάρει ακριβώς', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    await s.perimene(`!document.querySelector('#klim').hidden`, 'η κλίμακα φάνηκε');
    const a = await katastasi(s);
    assert.deepEqual(a.epiloges, [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], 'οι τυπικές κλίμακες ISO 5455');
    assert.match(a.endeixi, /^(≈ )?1:[\d.]+$/, JSON.stringify(a));
    const logos = Math.abs(Math.log(a.N / a.timi));
    assert.ok(logos <= Math.log(2.5) / 2 + 1e-6, `η ένδειξη είναι η πλησιέστερη τυπική: ${JSON.stringify(a)}`);
    assert.ok(a.rects >= 4 && a.etik[0] === '0' && /^[\d,]+ (cm|m|km)$/.test(a.etik[1]), `η ράβδος: ${JSON.stringify(a)}`);
    assert.ok(a.mesa, `η κλίμακα μέσα στην κάτοψη: ${JSON.stringify(a)}`);

    // ζουμ μέσα (+) ⇒ μικρότερος παρονομαστής
    for (let i = 0; i < 6; i++) await s.klik('#zin');
    const b = await katastasi(s);
    assert.ok(b.N < a.N / 2, `το «+» μίκρυνε την κλίμακα: ${a.N} → ${b.N}`);
    assert.ok(b.timi <= a.timi, `η ένδειξη ακολουθεί: ${a.endeixi} → ${b.endeixi}`);

    // επιλογή 1:50 από τη λίστα ⇒ ακριβώς 1:50, χωρίς «≈»
    await s.trexe(`const ks = document.querySelector('#klims'); ks.value = '50'; ks.dispatchEvent(new Event('change'));`);
    const c = await katastasi(s);
    assert.ok(Math.abs(c.N / 50 - 1) < 0.005, `ζουμ ακριβώς στο 1:50: ${JSON.stringify(c)}`);
    assert.equal(c.endeixi, '1:50');

    // 1:200 ⇒ ακριβώς, και η ράβδος μεγαλώνει σε μέτρα
    await s.trexe(`const ks = document.querySelector('#klims'); ks.value = '200'; ks.dispatchEvent(new Event('change'));`);
    const d = await katastasi(s);
    assert.ok(Math.abs(d.N / 200 - 1) < 0.005, `ζουμ ακριβώς στο 1:200: ${JSON.stringify(d)}`);
    assert.equal(d.endeixi, '1:200');
    assert.notDeepEqual(d.etik, c.etik, 'άλλο μήκος ράβδου');

    // λίγο ζουμ έξω ⇒ πάλι «≈»
    await s.klik('#zout');
    const e = await katastasi(s);
    assert.match(e.endeixi, /^≈ 1:/, JSON.stringify(e));
    assert.deepEqual(s.konsola, [], 'καθαρή κονσόλα');
  } finally { await s.kleise(); }
});
