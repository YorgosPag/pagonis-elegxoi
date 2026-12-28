// «Σημαντικό» στην αληθινή σελίδα ελέγχων (Chromium, φανταστικά δεδομένα): πρώτο, πάει στη μπάρα, φεύγει μόνο του, χωράει σε κινητό.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

/** Δύο εκδοχές: η «m» με τη μπάρα v / lim, η «n» πάντα κάτω από το όριο. */
function vasi(v, lim) {
  const b = pseytikiVasi(), e = b[`erga/${PROEPILOGI}`].elegxoi, nok = JSON.parse(e.nok);
  const synola = t => ({ groups: [{ t: 'Σενάρια', bars: [{ k: 'Σ', v: 1, lim: 2, max: 3, show: '1' }] }, { t: 'Όρια', bars: [{ k: '40%', v: t, lim, max: 200, show: String(t) }] }] });
  nok.V.n = { ...nok.V.m, synola: synola(1) };
  nok.V.m = { ...nok.V.m, synola: synola(v) };
  nok.ekdoxes = [{ k: 'm', name: 'Μία', desc: '' }, { k: 'n', name: 'Άλλη', desc: '' }];
  e.nok = JSON.stringify(nok);
  return b;
}
const KOUTI = `document.querySelector('.simantiko')`;

test('υπέρβαση: πρώτο στη σελίδα, κλικ = η μπάρα· άλλη πηγή χωρίς υπέρβαση το διώχνει, και ξανάρχεται', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(112.5, 100), platos: 375, ypsos: 812 });
  try {
    await s.perimene(KOUTI, 'το πλαίσιο');
    const d = await s.trexe(`const k = ${KOUTI}, r = k.getBoundingClientRect(), b = k.querySelector('button'), x = document.createElement('i');
      x.style.color = 'var(--orange)'; document.body.append(x); const portokali = getComputedStyle(x).color; x.remove();
      return { proto: k === document.querySelector('main').firstElementChild, keimeno: b.innerText, xoraei: r.left >= 0 && r.right <= innerWidth && b.scrollWidth <= b.clientWidth, afi: b.offsetHeight >= 44,
        xroma: getComputedStyle(k).backgroundColor === portokali };`);
    assert.match(d.keimeno, /κατά 12,50 τ\.μ\. \(έχουμε 112,50, όριο 100,00\)/);
    assert.deepEqual([d.proto, d.xoraei, d.afi, d.xroma], [true, true, true, true]);
    await s.klik('.simantiko button');
    await s.perimene(`(() => { const m = document.querySelector('.simantiko-stoxos'), r = m && m.getBoundingClientRect(); return r && r.height && r.top >= 0 && r.bottom <= innerHeight; })()`, 'η μπάρα στην οθόνη');
    assert.deepEqual(await s.trexe(`return [document.activeElement.className, document.activeElement.querySelector('b').textContent];`), ['row simantiko-stoxos', '40%']);
    await s.klik('#src [data-v="n"]');
    await s.perimene(`!${KOUTI}`, 'χωρίς υπέρβαση το πλαίσιο φεύγει');
    await s.klik('#src [data-v="m"]');
    await s.perimene(KOUTI, 'ξανά υπέρβαση');
  } finally { await s.kleise(); }
});

test('ακριβώς στο όριο: κανένα πλαίσιο', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(100, 100) });
  try {
    await s.perimene(`document.querySelector('#tot .row')`, 'τα σύνολα');
    assert.equal(await s.trexe(`const m = await import('/v3/simantiko_xreosi.js'); await new Promise(r => setTimeout(r, 300)); return !!${KOUTI} || typeof m.simantikoXreosi !== 'function';`), false);
  } finally { await s.kleise(); }
});
