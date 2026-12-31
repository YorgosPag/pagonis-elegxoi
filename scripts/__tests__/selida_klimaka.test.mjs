// ΚΑΤ-ΚΛΙΜ στην αληθινή σελίδα, σε Chromium: η κλίμακα της κάτοψης ακολουθεί το ζουμ (γραφική ράβδος + «≈ 1:N»),
// τα κουμπιά 1:50 · 1:100 · 1:200 κουμπώνουν ακριβώς, η βαθμονόμηση οθόνης σβήνει το «≈».
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PX_ANA_MM_CSS } from '../../public/v3/klimaka_katopsis.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

/** Ό,τι δείχνει η κλίμακα, και η ΑΛΗΘΙΝΗ κλίμακα από τον πίνακα της οθόνης (μ. ανά px). */
const katastasi = s => s.trexe(`const k = document.querySelector('#klimaka'), m = document.querySelector('#plan').getScreenCTM(), r = document.querySelector('#klimr'),
  b = k.getBoundingClientRect(), p = document.querySelector('.plate').getBoundingClientRect(), n = document.querySelector('#fnote').getBoundingClientRect();
  return { orato: !k.hidden && b.width > 60, mesa: b.left >= p.left && b.right <= p.right && b.bottom <= n.top, endeixi: document.querySelector('#klime').textContent,
    mAnaPx: 1 / m.a, rabdos: r.querySelectorAll('rect').length, etiketa: r.getAttribute('aria-label'),
    pxRabdou: [...r.querySelectorAll('rect')].reduce((a, x) => a + (+x.getAttribute('width')), 0),
    patimeno: [...document.querySelectorAll('#klimaka [data-klim]')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.klim) };`);
/** Το μήκος της ράβδου σε μ. από την ετικέτα «Γραφική κλίμακα: 2 μ.» */
const metra = et => { const [, x, u] = /: ([\d,]+) (εκ|μ|χλμ)\./.exec(et); return +x.replace(',', '.') * { 'εκ': 0.01, 'μ': 1, 'χλμ': 1000 }[u]; };

test('ΚΑΤ-ΚΛΙΜ κάτοψη: ράβδος και «≈ 1:N» ακολουθούν το ζουμ, τα κουμπιά ISO 5455 κουμπώνουν ακριβώς', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    await s.perimene(`!document.querySelector('#klimaka').hidden && document.querySelector('#klime').textContent`);
    const elegxos = (k, pote) => {
      assert.ok(k.orato && k.mesa, `${pote}: ${JSON.stringify(k)}`);
      const N = k.mAnaPx * 1000 * PX_ANA_MM_CSS, deixnei = +/≈ 1:(\d+)/.exec(k.endeixi)[1];
      assert.ok(Math.abs(deixnei / N - 1) < 0.05, `${pote}: δείχνει 1:${deixnei}, είναι 1:${N.toFixed(1)}`);
      assert.ok(k.rabdos >= 2, pote);
      assert.ok(Math.abs(k.pxRabdou * k.mAnaPx - metra(k.etiketa)) < 1e-6 * metra(k.etiketa) + 1e-3, `${pote}: ράβδος ${k.pxRabdou} px ≠ ${k.etiketa}`);
      assert.ok(k.pxRabdou <= 120.5 && k.pxRabdou >= 45, `${pote}: ${k.pxRabdou} px`);
    };
    const k0 = await katastasi(s); elegxos(k0, 'αρχή');
    await s.klik('#zin'); await s.klik('#zin');
    // Η κλίμακα ξαναζωγραφίζεται στο επόμενο requestAnimationFrame: το κείμενο αλλάζει ήδη μετά το 1ο κλικ,
    // οπότε περιμένουμε δύο καρέ μετά το ΤΕΛΕΥΤΑΙΟ, για να διαβάσουμε την ένδειξη του 2ου ζουμ (όχι του 1ου).
    await s.trexe(`window.__kat = 0; requestAnimationFrame(() => requestAnimationFrame(() => { window.__kat = 1; }));`);
    await s.perimene(`window.__kat === 1 && document.querySelector('#klime').textContent !== ${JSON.stringify(k0.endeixi)}`);
    const k1 = await katastasi(s); elegxos(k1, 'ζουμ');
    assert.ok(k1.mAnaPx < k0.mAnaPx * 0.6, 'μεγέθυνση ⇒ μικρότερος παρονομαστής');
    for (const N of ['50', '100', '200']) {
      await s.klik(`#klimaka [data-klim="${N}"]`);
      await s.perimene(`document.querySelector('#klime').textContent === '≈ 1:${N}'`);
      const k = await katastasi(s);
      assert.ok(Math.abs(k.mAnaPx * 1000 * PX_ANA_MM_CSS - +N) < 1e-6 * +N, `1:${N}: ${k.mAnaPx}`);
      assert.deepEqual(k.patimeno, [N]);
      elegxos(k, `1:${N}`);
    }
    await s.klik('#zout');
    await s.perimene(`!document.querySelector('#klimaka [aria-pressed="true"]')`);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΚΛΙΜ βαθμονόμηση οθόνης: ο χάρακας δίνει τα px ανά mm, η ένδειξη χάνει το «≈», το 1:100 μένει ακριβές, «0» = επαναφορά', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    await s.perimene(`!document.querySelector('#klimaka').hidden && document.querySelector('#klime').textContent`);
    const P = PX_ANA_MM_CSS * 1.25;   // η «αληθινή» οθόνη: 25 % πυκνότερη από την CSS
    await s.trexe(`const px = [...document.querySelectorAll('#klimr rect')].reduce((a, x) => a + (+x.getAttribute('width')), 0);
      window.__mm = String(px / ${P}).replace('.', ',');`);
    const dose = async mm => { await s.klik('#klimv'); await s.trexe(`document.querySelector('#klimmm').value = ${mm};`); await s.klik('#klimf [value="ok"]'); };
    await dose('window.__mm');
    await s.klik('#klimaka [data-klim="100"]');
    await s.perimene(`document.querySelector('#klime').textContent === '1:100'`);
    const k = await katastasi(s);
    assert.ok(Math.abs(k.mAnaPx * 1000 * P - 100) < 0.05, `${k.mAnaPx}`);   // τα πλάτη της ράβδου στο SVG έχουν 2 δεκαδικά
    assert.deepEqual(k.patimeno, ['100']);
    await dose(`'0'`);
    await s.perimene(`document.querySelector('#klime').textContent.startsWith('≈ ')`);
    await dose(`'99999'`);
    assert.ok(await s.trexe(`return document.querySelector('#klimd').open && document.querySelector('#klimdm').textContent;`), 'παράλογη τιμή: μήνυμα, καμία αλλαγή');
    assert.ok((await katastasi(s)).endeixi.startsWith('≈ '));
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});
