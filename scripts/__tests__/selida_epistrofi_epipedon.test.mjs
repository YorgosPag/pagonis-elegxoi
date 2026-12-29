// «Μόνο» → «Πίσω», «Κανένα» → «Προηγούμενη προβολή» και «Όλα» στην αληθινή σελίδα, σε Chromium: συγκρίνεται η ΕΙΚΟΝΑ του 3D, όχι τα
// κουμπιά. Το ευρετήριο λέει τους χώρους ορατούς (orato: true, το layer τους στο IFC) και το GLB τους έρχεται μόνο όταν ζητηθεί:
// η επιστροφή δεν επιτρέπεται να τους ανάψει, αφού στην αρχή δεν φαίνονται.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const LY = 'ΧΩΡΟΙ_ΕΞΩΣΤΩΝ', XROMA = '#ccd9bf', EIKONA = process.env.EIKONA;

/** Αδιαφανής όγκος χώρου μπροστά από κάθε όροφο, όπως οι χώροι των εξωστών. */
function vasiMeXorous() {
  const kl = `montela/${PROEPILOGI}`, vasi = pseytikiVasi({ klasi: true }), ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = [1, 2].map(() => ({ layer: LY, layer_rgb: XROMA, yliko_rgb: XROMA, tzami: false, kleisto: true }));
  const b = glb([1, 2].map(f => ({ n: `ΕΞΩΣΤΗΣ_${f}`, f: String(f), ifc: 'IfcSpace', y: f - 1, bb: [-5, (f - 1) * 3, 0.1, 5, (f - 1) * 3 + 2.8, 2] })), ylika);
  const sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/xoroi`] = JSON.stringify({ sha, b64: b.toString('base64') });
  vasi[`${kl}/index`] = JSON.stringify({ ...ix, xoroi: { sha256: sha, layers: { [LY]: XROMA }, diafaneia: { [LY]: 0 }, orato: true } });
  return vasi;
}

/** __krata(όνομα): κρατά το καρέ του 3D · __diafora(α, β): ποσοστό εικονοστοιχείων που άλλαξαν αισθητά. */
const VOITHOI = `
  window.__kare = {};
  window.__krata = onoma => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => {
    const gl = __v3.eswteriko.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); __kare[onoma] = b; ok(); }); }); });
  window.__diafora = (a, b) => { const x = __kare[a], y = __kare[b]; if (x.length !== y.length) return 100;
    let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 12) n++;
    return 400 * n / x.length; };`;
const IDIA = 0.05;   // %: περιθώριο για εξομάλυνση ακμών

test('επιστροφή στα επίπεδα: η εικόνα του 3D γυρίζει ίδια, χωρίς όγκους χώρων που δεν φαίνονταν', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMeXorous(), query: '?provoli=3d', allagi });
  // Οι ακμές έρχονται από worker, χωρίς καρέ ως τότε: η πρώτη εικόνα χωρίς ακμές θα διέφερε από όλες τις επόμενες. Άρα σύγκριση μόνο σε εικόνα που ηρέμησε.
  const kare = async onoma => {
    await s.trexe(`await new Promise(r => setTimeout(r, 700)); await __v3.omalaEtoima();`);   // και όσο θα έπαιρνε στο GLB των χώρων να φανεί
    await iremia3D(s);
    await s.trexe(`await __krata('${onoma}');`);
    if (EIKONA) writeFileSync(`${EIKONA}_${onoma}.png`, await s.eikona());
  };
  const pata = sel => s.trexe(`const b = document.querySelector('#v3layers ${sel}'); if (!b || b.disabled) throw new Error('λείπει ή ανενεργό: ${sel}'); b.click();`);
  const diafora = (a, b) => s.trexe(`return __diafora('${a}', '${b}');`);
  const xoroi = () => s.trexe(`return document.querySelector('#v3layers button[data-l3="${LY}"]').getAttribute('aria-pressed');`);
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-mono-omada]')`);
    await s.trexe(`${VOITHOI} __v3.kamera.orise({ provoli: 'prooptiki', thesi: [6, 9, 16], stoxos: [0, 3, -4] }, false);`);
    await kare('arxi');
    const stinArxi = await xoroi();
    await s.trexe(`const a = [...__v3.eswteriko.FL.values()].map(r => r.akmes).filter(Boolean), o = a.map(x => x.visible);
      if (!a.length) throw new Error('η εικόνα πάρθηκε χωρίς ακμές'); a.forEach(x => { x.visible = false; }); await __krata('xoris_akmes'); a.forEach((x, i) => { x.visible = o[i]; });`);
    t.diagnostic(`οι ακμές είναι ${await diafora('arxi', 'xoris_akmes')} % της εικόνας`);
    await kare('arxi_2');
    assert.equal(await diafora('arxi', 'arxi_2'), 0, 'χωρίς καμία ενέργεια η εικόνα μένει ίδια');

    // κάθε ομάδα με στοιχεία: άλλες απομονώνουν στοιχεία και άλλες ολόκληρα επίπεδα
    const omades = await s.trexe(`return [...document.querySelectorAll('#v3layers [data-mono-omada]')].filter(b => !b.disabled && b.dataset.monoOmada !== 'X').map(b => b.dataset.monoOmada);`);
    assert.ok(omades.length > 1, `ομάδες: ${omades}`);
    const koumpi = o => `[data-mono-omada="${o}"]`, allages = {};
    for (const o of omades) {
      await pata(koumpi(o)); await kare(`mono_${o}`);
      allages[o] = await diafora('arxi', `mono_${o}`);
      await pata(koumpi(o)); await kare(`piso_${o}`);
      assert.ok(await diafora('arxi', `piso_${o}`) <= IDIA, `«Πίσω» από την ομάδα ${o}: άλλαξε ${await diafora('arxi', `piso_${o}`)} % της εικόνας`);
    }
    const omada = omades.reduce((a, b) => (allages[b] > allages[a] ? b : a)), mono = koumpi(omada);
    assert.ok(allages[omada] > 1, `το «Μόνο» αλλάζει την εικόνα: ${JSON.stringify(allages)}`);

    await pata('[data-ep="kanena"]'); await kare('kanena');
    assert.ok(await diafora('arxi', 'kanena') > 1);
    await pata('[data-ep="prin"]'); await kare('proigoumeni');
    assert.ok(await diafora('arxi', 'proigoumeni') <= IDIA, `«Προηγούμενη προβολή»: άλλαξε ${await diafora('arxi', 'proigoumeni')} %`);

    await pata('[data-ep="kanena"]'); await pata('[data-ep="ola"]'); await kare('ola');
    assert.ok(await diafora('arxi', 'ola') <= IDIA, `«Όλα»: άλλαξε ${await diafora('arxi', 'ola')} %`);

    assert.deepEqual([stinArxi, await xoroi()], ['false', 'false'], 'το κουμπί λέει ό,τι φαίνεται: οι χώροι είναι κλειστοί');

    // χώροι που άνοιξε ο ίδιος ο χρήστης: φαίνονται, κρύβονται στο «Μόνο» και γυρίζουν στο «Πίσω»
    await pata(`button[data-l3="${LY}"]`);
    await s.perimene(`__v3.xoroi.katastasi() === 'etoimo'`);
    await kare('xoroi');
    assert.ok(await diafora('arxi', 'xoroi') > 1, 'οι χώροι φαίνονται όταν τους ανοίξει ο χρήστης');
    await pata(mono); await kare('mono_xoroi');
    assert.equal(await xoroi(), 'false');
    assert.ok(await diafora(`mono_${omada}`, 'mono_xoroi') <= IDIA, 'το «Μόνο» κρύβει και τους χώρους');
    await pata(mono); await kare('piso_xoroi');
    assert.ok(await diafora('xoroi', 'piso_xoroi') <= IDIA, 'το «Πίσω» φέρνει και τους χώρους');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
