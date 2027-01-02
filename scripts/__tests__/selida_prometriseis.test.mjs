// Η ΑΛΗΘΙΝΗ σελίδα «Προμετρήσεις» (public/prometriseis.html) σε Chromium, με φανταστικά δεδομένα και ψεύτικο Firebase: τι φαίνεται πρώτο,
// φίλτρα στη διεύθυνση, αλλοιωμένο, κενό έργο, HTML μέσα στα δεδομένα, εκτύπωση, κινητό 320 px.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { fantastiko, sha } from './prometriseis_fantastika.mjs';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/prometriseis.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const eggrafi = r => { const json = JSON.stringify(r); return { sha: sha(json), json, anevike: '2030-02-01T11:00:00.000Z' }; };

test('σελίδα προμετρήσεων: σήμανση πρώτη, φίλτρα, εκτύπωση, κινητό, αλλοιωμένο, κενό', EPILOGES, async () => {
  const kakia = fantastiko();
  kakia.grammes[5].onoma = '<img src=x onerror="window.KAKO=1">';
  const vasi = { 'prometriseis/dokimi': eggrafi(kakia), 'prometriseis/kako': { ...eggrafi(fantastiko()), sha: 'a'.repeat(64) } };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/prometriseis.html${q}` });
      await s.perimene(`location.pathname === '/prometriseis.html' && location.search === ${JSON.stringify(q)} && (${synthiki})`, synthiki);
    };
    const etoimi = `document.getElementById('eisodos')?.hidden && document.querySelector('.pm-synergeio')`;
    await pigaine('?ergo=dokimi', etoimi);
    assert.deepEqual(await s.trexe(`return { kartela: document.querySelector('.k-kartela[aria-current=page]').dataset.selida, prwto: document.getElementById('prometriseis').firstElementChild.innerText,
      synergeia: document.querySelectorAll('.pm-synergeio').length, pinakes: document.querySelectorAll('table').length };`),
    { kartela: 'prometriseis', prwto: 'Προμελέτη. Να μη δοθεί παραγγελία πριν εγκριθεί.', synergeia: 2, pinakes: 0 });
    await s.klik('.pm-synergeio:nth-child(2) .pm-titlos');
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('.pm-grammi').length, window.KAKO === undefined && !document.querySelector('main img')];`), [2, true]);
    await eikona('1400');
    await s.trexe(`[...document.querySelectorAll('.k-chip')].find(b => b.textContent.startsWith('1ος ')).click();`);
    assert.deepEqual(await s.trexe(`return [location.search, document.querySelectorAll('.pm-grammi').length];`), ['?ergo=dokimi&f_orofos=01', 1]);
    assert.deepEqual(await s.trexe(`let onoma = null, b = null; const palio = URL.createObjectURL, klik = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = x => { b = x; return palio.call(URL, x); }; HTMLAnchorElement.prototype.click = function () { onoma = this.download; };
      try { document.getElementById('xlsx').click(); for (let n = 0; n < 200 && !onoma; n++) await new Promise(r => setTimeout(r, 25)); } finally { URL.createObjectURL = palio; HTMLAnchorElement.prototype.click = klik; }
      return [onoma, [...new Uint8Array(await b.arrayBuffer()).slice(0, 2)], document.getElementById('minima').textContent];`), ['prometriseis_dokimi.xlsx', [0x50, 0x4b], '']);
    assert.deepEqual(s.konsola, []);

    // χαρτί: όλα ανοιχτά, η σήμανση μένει, τα κουμπιά των φίλτρων φεύγουν
    await pigaine('?ergo=dokimi', etoimi);
    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await s.trexe(`dispatchEvent(new Event('beforeprint')); const f = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).length; return [f('.pm-grammi'), f('.pm-simansi'), f('#ergaleia, .k-chip, .pm-anazitisi')];`), [5, 1, 0]);
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });

    // κινητό: τίποτα έξω από την οθόνη, με όλα ανοιχτά
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    const m = await s.trexe(`document.querySelectorAll('details').forEach(d => { d.open = true; });
      return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, main *')].filter(x => x.getClientRects().length && !x.closest('.pm-kryfo'))
        .filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.className || x.tagName) };`);
    assert.deepEqual(m, { platos: 320, exo: [] });
    await eikona('320');

    await pigaine('?ergo=adeio', `document.getElementById('eisodos')?.hidden && document.body?.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').innerText;`), 'Δεν έχουν ανέβει ακόμη προμετρήσεις για αυτό το έργο.');
    await pigaine('?ergo=kako', `/δεν είναι έγκυρες/.test(document.getElementById('eisodos-minima')?.textContent)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('.pm-synergeio').length;`), 0, 'αλλοιωμένο: τίποτα δεν φαίνεται');
  } finally { await s.kleise(); }
});
