// Η υφή «inox» στην αληθινή σελίδα, σε Chromium: γραμμές από κοντά, καθαρή επιφάνεια από μακριά (τίποτα δεν τρεμοπαίζει), και καθαρό χρώμα
// όπου ο χρήστης διάλεξε άλλο. Μετριέται η διακύμανση των εικονοστοιχείων στο κέντρο του καρέ. Το υλικό ορίζεται από τον πίνακα του έργου.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

/** __apoklisi(n): τυπική απόκλιση του πράσινου σε n × n εικονοστοιχεία στο κέντρο. Από μακριά n = 9, όπως στο τεστ του φινιρίσματος: μεγαλύτερο παράθυρο πιάνει και την άκρη του ορόφου. */
const VOITHOI = `
  window.__apoklisi = n => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => {
    const gl = __v3.eswteriko.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(n * n * 4);
    gl.readPixels((w >> 1) - (n >> 1), (h >> 1) - (n >> 1), n, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
    let s = 0, t = 0; for (let i = 1; i < b.length; i += 4) { s += b[i]; t += b[i] * b[i]; }
    s /= n * n; ok(Math.sqrt(Math.max(0, t / (n * n) - s * s))); }); });
  window.__thea = x => __v3.kamera.orise({ provoli: 'prooptiki', thesi: [x, 2.4, -7], stoxos: [-4.7, 2.4, -7] }, false);`;

test('υφή inox: γραμμές από κοντά, τίποτα από μακριά, και ο κανόνας του χρήστη από πάνω', EPILOGES, async t => {
  const vasi = pseytikiVasi({ finirisma: true }), kl = `montela/${PROEPILOGI}/index`;
  vasi[kl] = JSON.stringify({ ...JSON.parse(vasi[kl]), yfes_ylikon: { ΤΟΙΧ_ΧΡΩΜΑ_ΠΡΑΣΙΝΟ: 'inox' } });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`);
    await s.trexe(VOITHOI);
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
    const metra = async (onoma, x, n = 41) => { await s.trexe(`__thea(${x});`); await iremia3D(s); const v = await s.trexe(`return __apoklisi(${n});`); t.diagnostic(`${onoma}: ${v.toFixed(2)}`); return v; };
    const GRAMMES = 0.8;   // με την υφή σβηστή η απόκλιση είναι 0· με γραμμές 1,0 και πάνω
    const KONTA = -4, MAKRIA = 60;   // η επιφάνεια είναι στο x = −4,7
    await s.trexe(`__v3.xromatismos('yliko');`);
    const konta = await metra('σκίαση, από κοντά', KONTA), mesaia = await metra('σκίαση, μέση απόσταση', 20, 9), makria = await metra('σκίαση, από μακριά', MAKRIA, 9);
    assert.ok(konta > GRAMMES, 'από κοντά φαίνονται γραμμές');
    assert.ok(mesaia < 0.6 && makria < 0.6, 'από μακριά η επιφάνεια είναι καθαρή');

    await s.trexe(`__v3.xromatismos('layer');`);
    assert.ok(await metra('χρώματα ανά επίπεδο', KONTA) < 0.6);
    await s.trexe(`__v3.xromatismos('yliko');`);
    const kanonas = thesi => s.trexe(`for (const r of __v3.eswteriko.FL.values()) { r.kat?.uniforms.uPaleta.value[0].set('#ff8800'); r.feats.forEach((f, i) => r.kat?.valeXroma(i, ${thesi})); }`);
    await kanonas(1);
    assert.ok(await metra('κανόνας χρήστη', KONTA) < 0.6, 'ο κανόνας δείχνει καθαρό χρώμα');
    await kanonas(0);

    await s.klik('#v3emf [data-e=realistiki]');
    assert.ok(await metra('ρεαλιστική, από κοντά', KONTA) > GRAMMES);
    await kanonas(1);
    assert.ok(await metra('ρεαλιστική, κανόνας χρήστη', KONTA) < 0.6);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
