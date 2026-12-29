// Η στρώση φινιρίσματος (υλικό ΤΟΙΧ_ΧΡΩΜΑ_* του IFC) στην αληθινή σελίδα, σε Chromium: ίδιο χρώμα από κοντά, στη μέση απόσταση και από μακριά,
// χωρίς κουκκίδες, σε σκίαση και ρεαλιστική· η ακτίνα επιλογής βρίσκει ό,τι φαίνεται.
// Μετριέται από τα εικονοστοιχεία της σχεδίασης (πράσινα = η στρώση χρώματος του ψεύτικου μοντέλου).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Μετρά ξανά ώσπου να ισχύσει η συνθήκη ή να περάσει το όριο (όχι σταθερή αναμονή: σε σχεδίαση με λογισμικό αργεί)· επιστρέφει την τελευταία τιμή. */
async function mexri(metrisi, synthiki, orio = 15_000) {
  for (const telos = Date.now() + orio; ;) {
    const v = await metrisi();
    if (synthiki(v) || Date.now() > telos) return v;
    await yp(250);
  }
}

/** x της κάμερας (η στρώση είναι στο x = −4,7) και απόσταση. */
const APOSTASEIS = [[2, 'από κοντά (6,7 μ.)'], [20, 'μέση απόσταση (25 μ.)'], [60, 'από μακριά (65 μ.)']];
/** Πόσα από τα 9 × 9 κεντρικά εικονοστοιχεία του καρέ είναι «πράσινα» (η στρώση χρώματος). */
const VOITHOI = `
  window.__prasinaKentrou = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(9 * 9 * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels((w >> 1) - 4, (h >> 1) - 4, 9, 9, gl.RGBA, gl.UNSIGNED_BYTE, b);
      let n = 0; for (let i = 0; i < b.length; i += 4) if (b[i + 1] > b[i] + 40 && b[i + 1] > b[i + 2] + 40) n++; ok(n); }); })); });
  window.__thea = x => { __v3.kamera.orise({ provoli: 'prooptiki', thesi: [x, 2.4, -7], stoxos: [-4.7, 2.4, -7] }, false); };`;

test('φινίρισμα: ίδια επιφάνεια σε κάθε απόσταση, σε σκίαση και ρεαλιστική · ακτίνα επιλογής', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ finirisma: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.trexe(VOITHOI);
    await yp(900);
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) { await s.klik('#v3cuts [data-c=h]'); await yp(300); }
    // η κάμερα κοιτά κάθετα τη στρώση: το κεντρικό τετράγωνο 9 × 9 είναι ολόκληρο πράσινο, αλλιώς φαίνεται ο τοίχος ανάμεσα (κουκκίδες)
    const metra = async x => { await s.trexe(`__thea(${x});`); await yp(200); return s.trexe('return __prasinaKentrou();'); };
    const pantou = async ti => { for (const [x, apostasi] of APOSTASEIS) assert.equal(await mexri(() => metra(x), v => v === 81), 81, `${ti}, ${apostasi}`); };
    await pantou('σκίαση');

    const klik = async x => { await s.trexe(`__thea(${x}); await __v3.epilogi.katharise();`); await yp(200);
      await s.klik('#v3'); await yp(200);
      return s.trexe(`return __v3.epilogi.trexousa()?.stoixeio?.n || null;`); };
    for (const [x, apostasi] of APOSTASEIS) assert.equal(await klik(x), 'ΧΡΩΜΑ_1_4', `επιλογή, ${apostasi}`);
    await s.trexe('await __v3.epilogi.katharise();');

    await s.klik('#v3emf [data-e=realistiki]');
    await pantou('ρεαλιστική');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
