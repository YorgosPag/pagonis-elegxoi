// Η ΑΛΗΘΙΝΗ σελίδα «Σχέδια άδειας» (public/sxedia.html) σε Chromium, με συνθετικά σχέδια και ψεύτικο Firebase: λίστα, άνοιγμα,
// ζουμ με πλήκτρα, άκυρο αποτύπωμα, κενό έργο, κινητό.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));   // χωρίς τελική κάθετο: έτσι συγκρίνει διαδρομές ο server
const HTML = readFileSync(`${PUBLIC}/sxedia.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const sha = s => createHash('sha256').update(s).digest('hex');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect width="420" height="297" fill="none" stroke="black"/></svg>';
const sxedio = (id, eidos, alla = {}) => ({ id, eidos, kodikos: id.toUpperCase(), onoma: `Δοκιμή ${id}`, klimaka: '1:100', katastasi: 'etoimo', anatheorisi: '01',
  imerominia: '2026-01-31', pigi: 'συνθετικό', nomos: 'άρθρο δοκιμής', arxeio: `${id}.svg`, sha256: sha(SVG), bytes: SVG.length, ...alla });

test('σελίδα σχεδίων: λίστα, προβολή ως εικόνα, ζουμ, σφάλμα αποτυπώματος, κενό έργο, κινητό', EPILOGES, async () => {
  const json = JSON.stringify({ v: 1, sxedia: [sxedio('a1', 'katopsi'), sxedio('b1', 'opsi'),
    sxedio('t1', 'tomi', { katastasi: 'leipei', arxeio: null, sha256: null, bytes: null })] });
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`;
  vasi[`${D}/index`] = { sha: sha(json), json };
  vasi[`${D}/a1`] = { sha: sha(SVG), svg: SVG };
  vasi[`${D}/b1`] = { sha: sha(SVG), svg: `${SVG} ` };   // αλλοιωμένο
  // ο βοηθός ανοίγει πρώτα το /index.html: παίρνει την ίδια ελαφριά σελίδα, όχι τους ελέγχους με το 3D
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/sxedia.html${q}` });
      await s.perimene(`location.pathname === '/sxedia.html' && document.getElementById('eisodos')?.hidden && (${synthiki})`, synthiki);
    };
    await pigaine(`?ergo=${PROEPILOGI}`, `document.querySelector('#lista a')`);
    const arxi = await s.trexe(`return { metrisi: document.querySelector('.sx-metrisi strong').textContent, syndesmoi: document.querySelectorAll('#lista a').length,
      kartela: document.querySelector('.k-kartela[aria-current=page]').dataset.selida, kleista: [...document.querySelectorAll('#ergaleia button')].every(b => b.disabled) };`);
    assert.deepEqual(arxi, { metrisi: '2 από 3 έτοιμα', syndesmoi: 2, kartela: 'sxedia', kleista: true });

    await s.klik('#lista a[href*="sxedio=a1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'το φύλλο φαίνεται');
    const metra = () => s.trexe(`const f = document.getElementById('fyllo').getBoundingClientRect(), k = document.getElementById('skini').getBoundingClientRect();
      return { w: f.width, analogia: f.width / f.height, mesa: f.left >= k.left - 1 && f.right <= k.right + 1 && f.top >= k.top - 1 && f.bottom <= k.bottom + 1 };`);
    const m = await metra();
    assert.ok(m.mesa && Math.abs(m.analogia - 420 / 297) < 0.01, JSON.stringify(m));
    const st = await s.trexe(`return { q: new URLSearchParams(location.search).get('sxedio'), blob: document.getElementById('fyllo').src.startsWith('blob:'), svg: document.querySelectorAll('svg').length,
      lipsi: document.getElementById('lipsi').download, css: document.getElementById('ektyposi-css').textContent.includes('420mm 297mm') };`);
    assert.deepEqual(st, { q: 'a1', blob: true, svg: 0, lipsi: 'a1.svg', css: true });
    await s.trexe(`document.getElementById('skini').focus();`);
    await s.pliktro('+');
    assert.ok(Math.abs((await metra()).w / m.w - 1.25) < 0.01, 'το + μεγεθύνει');
    await s.pliktro('0');
    assert.ok(Math.abs((await metra()).w - m.w) < 1, 'το 0 δείχνει όλο το φύλλο');
    assert.deepEqual(s.konsola, []);

    await s.klik('#lista a[href*="sxedio=b1"]');
    await s.perimene(`/δεν ήρθαν ακέραια/.test(document.getElementById('minima').textContent)`, 'αλλοιωμένο σχέδιο: μήνυμα');
    assert.equal(await s.trexe(`return document.getElementById('fyllo').hidden && document.getElementById('lipsi').getAttribute('href') === null;`), true);
    await s.trexe('history.back();');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'πίσω: ξανά το πρώτο σχέδιο');

    // κινητό: ή η λίστα ή το σχέδιο, χωρίς οριζόντια κύλιση
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 700, deviceScaleFactor: 1, mobile: true });
    const orati = () => s.trexe(`const o = id => document.getElementById(id).getBoundingClientRect().height > 0;
      return [o('lista'), o('provoli'), document.documentElement.scrollWidth <= innerWidth];`);
    assert.deepEqual(await orati(), [false, true, true]);
    await s.klik('#piso');
    assert.deepEqual(await orati(), [true, false, true]);

    await pigaine('?ergo=adeio', `document.body.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').getBoundingClientRect().height > 0;`), true);
  } finally { await s.kleise(); }
});
