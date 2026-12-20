// 3D-ΦΙΝ-01 (#88, μέρος 2) στην αληθινή σελίδα, σε Chromium: η στρώση φινιρίσματος (υλικό ΤΟΙΧ_ΧΡΩΜΑ_* του IFC) φαίνεται από
// κοντά και όχι από μακριά, σε σκίαση και ρεαλιστική· η ακτίνα επιλογής περνά τότε στον τοίχο· το επιλεγμένο φαίνεται πάντα.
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

/** Πόσα εικονοστοιχεία του καρέ είναι «πράσινα» (η στρώση χρώματος), χωρίς τη γωνία των αξόνων (ο άξονας Y είναι πράσινος). */
const VOITHOI = `
  window.__prasina = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
      const g = 100 * renderer.getPixelRatio(); let n = 0; for (let i = 0; i < b.length; i += 4) if (!((i / 4) % w < g && i / 4 / w < g) && b[i + 1] > b[i] + 40 && b[i + 1] > b[i + 2] + 40) n++; ok(n); }); })); });
  window.__meso = () => { const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(4 * 40 * 40);
    __v3.sxediase(); gl.readPixels((w >> 1) - 20, (h >> 1) - 20, 40, 40, gl.RGBA, gl.UNSIGNED_BYTE, b); const m = [0, 0, 0];
    for (let i = 0; i < b.length; i += 4) for (let k = 0; k < 3; k++) m[k] += b[i + k];
    return m.map(x => Math.round(x / 1600)).join(','); };
  window.__thea = x => { __v3.kamera.orise({ provoli: 'prooptiki', thesi: [x, 2.4, -7], stoxos: [-4.7, 2.4, -7] }, false); };`;

test('φινίρισμα μόνο από κοντά: σκίαση και ρεαλιστική · ακτίνα επιλογής · απενεργοποίηση', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ finirisma: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.trexe(VOITHOI);
    await yp(900);
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) { await s.klik('#v3cuts [data-c=h]'); await yp(300); }
    const metra = async x => { await s.trexe(`__thea(${x});`); await yp(200); return s.trexe('return __prasina();'); };

    const konta = await metra(2), makria = await metra(160);
    assert.ok(konta > 2000, `από κοντά (6,7 μ.) η στρώση χρώματος φαίνεται: ${konta}`);
    assert.ok(makria < 5, `από μακριά (165 μ.) δεν σχεδιάζεται: ${makria}`);

    // η ακτίνα: από κοντά βρίσκει το χρώμα, από μακριά περνά στον τοίχο
    const klik = async x => { await s.trexe(`__thea(${x}); await __v3.epilogi.katharise();`); await yp(200);
      await s.klik('#v3'); await yp(200);
      return s.trexe(`return __v3.epilogi.trexousa()?.stoixeio?.n || null;`); };
    assert.equal(await klik(2), 'ΧΡΩΜΑ_1_4');
    assert.equal(await klik(160), 'ΤΟΙΧΟΣ_1_2');
    await s.trexe('await __v3.epilogi.katharise();');

    // ρεαλιστική: ίδιος κανόνας
    await s.klik('#v3emf [data-e=realistiki]');
    const t0 = Date.now(), realKonta = await mexri(() => metra(2), v => v > 2000);
    t.diagnostic(`ρεαλιστική από κοντά: ${realKonta} πράσινα σε ${Date.now() - t0} ms`);
    const diag = async () => ` · κέντρο RGB ${await s.trexe('return __meso();')} · ${JSON.stringify(await s.trexe('return __v3.realistiki.katastasi();'))}`;
    assert.ok(realKonta > 2000, `ρεαλιστική από κοντά: ${realKonta}${realKonta > 2000 ? '' : await diag()}`);
    const realMakria = await metra(160);
    assert.ok(realMakria < 5, `ρεαλιστική από μακριά: ${realMakria}`);
    await s.klik('#v3emf [data-e=skiasi]'); await yp(300);

    // απενεργοποίηση: πάντα ορατό
    assert.equal(await s.trexe('return __v3.finirismaApoKonta(false);'), false);
    assert.ok(await metra(160) > 5, 'χωρίς LOD φαίνεται και από μακριά');
    assert.equal(await s.trexe('return __v3.finirismaApoKonta(true);'), true);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
