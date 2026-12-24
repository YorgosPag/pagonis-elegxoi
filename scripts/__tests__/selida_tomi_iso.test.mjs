// ΤΟΜΗ-ISO-01 (#526) στην αληθινή σελίδα, σε Chromium: με ενεργή τομή (+1,00 «Ως εδώ») το περίγραμμα της τομής
// φαίνεται σε κάθε προβολή (και στο συρματόπλεγμα), είναι παχύτερο από τις ακμές, έχει το χρώμα του μελανιού (--ink),
// και το κομμένο στερεό δεν είναι ποτέ «κούφιο κουτί». Τα χρώματα διαβάζονται από τα εικονοστοιχεία, όχι από μεταβλητές.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Ίδιοι βοηθοί με το selida_emfanisi: χρώματα του καρέ (κβαντισμένα ανά 8, χωρίς τη γωνία των αξόνων), token, χρώμα σε σημείο. */
const VOITHOI = `
  window.__xromata = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); window.__b = { b, w, h };
      const m = {}, g = 100 * renderer.getPixelRatio(); for (let i = 0; i < b.length; i += 4) { if ((i / 4) % w < g && i / 4 / w < g) continue; const k = [b[i] >> 3, b[i + 1] >> 3, b[i + 2] >> 3].join(); m[k] = (m[k] || 0) + 1; } ok(m); }); })); });
  window.__token = n => { const i = document.createElement('i'); i.style.color = 'var(' + n + ')'; document.body.append(i); const c = getComputedStyle(i).color.match(/\\d+/g).slice(0, 3).map(x => x >> 3).join(); i.remove(); return c; };
  window.__sto = async (...p) => { await __xromata(); const { camera } = __v3.eswteriko; camera.updateMatrixWorld();
    const v = camera.position.clone().set(...p).project(camera), { b, w, h } = window.__b, i = (Math.round((v.y + 1) / 2 * h) * w + Math.round((v.x + 1) / 2 * w)) * 4; return [b[i], b[i + 1], b[i + 2]]; };`;

/** Πόσα εικονοστοιχεία έχουν το χρώμα του μελανιού (--ink), με το περίγραμμα της τομής σβηστό και αναμμένο. */
const melani = s => s.trexe(`const ink = __token('--ink');
  __v3.perigrammaTomis(false); const off = (await __xromata())[ink] || 0;
  __v3.perigrammaTomis(true); const on = (await __xromata())[ink] || 0;
  return { off, on };`);

test('ISO 128-23: με ενεργή τομή το περίγραμμα φαίνεται σε κάθε προβολή, παχύ, στο χρώμα του μελανιού· ποτέ «κούφιο κουτί»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);   // Ως εδώ · Επίπεδα · Ορθογραφική
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
    await s.trexe('return __v3.omalaEtoima();');
    await s.trexe(VOITHOI);
    await yp(900);
    assert.ok(await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;') >= 1, 'ενεργή τομή');

    // πάχος: η γραμμή της τομής τουλάχιστον διπλάσια από τις ακμές (ISO 128-20: παχιά / λεπτή ≥ 2)
    const k = await s.trexe('return __v3.perigrammaTomis();');
    assert.equal(k.energo, true, 'προεπιλογή: αναμμένο');
    assert.ok(k.platos >= 2 * k.akmes, `πάχος ${k.platos} px ≥ 2 × ${k.akmes} px`);
    const akmes = await s.trexe('const p = new Set(); __v3.eswteriko.scene.traverse(o => { if (o.isLineSegments && o.material) p.add(o.material.linewidth ?? 1); }); return [...p];');
    assert.ok(akmes.every(p => p <= k.akmes), `οι ακμές έχουν πάχος ${akmes} ≤ ${k.akmes}`);

    // χρώμα και παρουσία: σε κάθε προβολή, το περίγραμμα προσθέτει εικονοστοιχεία στο χρώμα --ink (και στο συρματόπλεγμα)
    for (const t of ['skiasi', 'grammes', 'xray', 'syrma']) {
      await s.klik(`#v3emf [data-e=${t}]`); await yp(400);
      const m = await melani(s);
      assert.ok(m.on > m.off + 20, `${t}: το περίγραμμα φαίνεται στο χρώμα του μελανιού (${m.off} → ${m.on})`);
    }

    // ποτέ «κούφιο κουτί»: από ακριβώς πάνω, μέσα στον κομμένο τοίχο και στην κομμένη κολώνα δεν φαίνεται το χαρτί
    await s.klik('#v3top'); await yp(1200);
    for (const t of ['skiasi', 'grammes']) {
      await s.klik(`#v3emf [data-e=${t}]`); await yp(400);
      const a = await s.trexe(`const x = c => c.map(v => v >> 3).join(); return { toixos: x(await __sto(-4.85, 1, -5)), kolona: x(await __sto(0.1, 1, -5.1)), dipla: x(await __sto(3, 1, -5)), paper: __token('--paper') };`);
      assert.notEqual(a.toixos, a.paper, `${t}: ο κομμένος τοίχος γεμάτος`);
      assert.notEqual(a.kolona, a.paper, `${t}: η κομμένη κολώνα γεμάτη`);
      assert.equal(a.dipla, a.paper, `${t}: έξω από τα στερεά, χαρτί`);
    }
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
  } finally { await s.kleise(); }
});
