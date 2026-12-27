// Η ΑΛΗΘΙΝΗ σελίδα «Χιλιοστά» (public/xiliosta.html) σε Chromium, με το φανταστικό παράδειγμα και ψεύτικο Firebase: πίνακες,
// «Γιατί;», CSV, ελλιπές, αλλοιωμένο, κενό έργο, HTML μέσα στα δεδομένα, κινητό 320 px.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/xiliosta.html`, 'utf8');
const F = JSON.parse(readFileSync(new URL('xiliosta_fantastika.json', import.meta.url), 'utf8'));
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const eggrafi = r => { const json = JSON.stringify(r); return { sha: createHash('sha256').update(json).digest('hex'), json, anevike: '2026-01-31T10:00:00.000Z' }; };

test('σελίδα χιλιοστών: πίνακες, εξήγηση, CSV, ελλιπές, αλλοιωμένο, κενό, κινητό', EPILOGES, async () => {
  const kakia = structuredClone(F.xorista);
  kakia.ergo = '<img src=x onerror="window.KAKO=1"> δοκιμή';
  const vasi = { [`xiliosta/${PROEPILOGI}`]: eggrafi(kakia), 'xiliosta/ellipes': eggrafi(F.ellipes), 'xiliosta/kako': { ...eggrafi(F.mazi), sha: 'a'.repeat(64) } };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/xiliosta.html${q}` });
      await s.perimene(`location.pathname === '/xiliosta.html' && location.search === ${JSON.stringify(q)} && (${synthiki})`, synthiki);
    };
    const mesa = `document.getElementById('eisodos')?.hidden`;
    await pigaine(`?ergo=${PROEPILOGI}`, `${mesa} && document.querySelector('#pinakas table')`);
    assert.deepEqual(await s.trexe(`return { kartela: document.querySelector('.k-kartela[aria-current=page]').dataset.selida, grammes: document.querySelectorAll('#pinakas tbody tr:not(.xi-giati)').length,
      patimeno: document.querySelector('#epilogi [aria-pressed=true]').textContent, synolo: document.querySelector('#pinakas tfoot .xi-entono').textContent, kako: window.KAKO === undefined && !document.querySelector('main img'),
      titlos: document.querySelector('h1').textContent, simansi: document.querySelector('.xi-simansi').textContent.startsWith('ΣΧΕΔΙΟ. Ισχύει μόνο') };`),
    { kartela: 'xiliosta', grammes: 16, patimeno: 'Π1', synolo: '1000', kako: true, titlos: `Χιλιοστά · ${kakia.ergo}`, simansi: true });
    await s.klik('#pinakas button');
    assert.match(await s.trexe(`return document.querySelector('.xi-giati:not([hidden])').innerText;`), /Μέσος συντελεστής ορόφου[\s\S]*Στρογγυλοποίηση/);
    await eikona('1400');
    assert.match(await s.trexe(`return await (await fetch(document.getElementById('csv').href)).text();`), /ΣΧΕΔΙΟ[\s\S]*Σύνολο/);
    await s.klik('#epilogi button:nth-child(2)');
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('#pinakas table').length, new URLSearchParams(location.search).get('pinakas'), document.getElementById('csv').download];`), [2, '2', `xiliosta_${PROEPILOGI}_P2.csv`]);
    await s.klik('#epilogi button:nth-child(4)');
    assert.equal(await s.trexe(`return document.getElementById('csv').hasAttribute('href');`), false, 'Π4: δεν υπάρχει πίνακας για CSV');
    assert.deepEqual(s.konsola, []);

    // κινητό: όλες οι καρτέλες και οι επιλογές μέσα στην οθόνη, χωρίς οριζόντια κύλιση
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    for (const e of [1, 2, 3, 4, 5]) {
      await s.trexe(`document.querySelector('#epilogi button:nth-child(${e})').click();`);
      const m = await s.trexe(`return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, #epilogi button, main table, main td, main p, main h1, main h2, main li')]
        .filter(x => x.getClientRects().length).filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.className || x.tagName) };`);
      assert.deepEqual(m, { platos: 320, exo: [] }, `Π${e} στα 320 px`);
    }
    await s.trexe(`document.querySelector('#epilogi button').click(); scrollTo(0, 0);`);
    await eikona('320');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });

    await pigaine('?ergo=ellipes', `${mesa} && document.querySelector('#pinakas table')`);
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('.xi-evrimata--leipei li').length, /Τελικό/.test(document.querySelector('main').innerText), document.getElementById('csv').hasAttribute('href')];`), [3, false, false]);
    await eikona('ellipes');
    await pigaine('?ergo=adeio', `${mesa} && document.body.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').getBoundingClientRect().height > 0 && document.getElementById('keno').innerText;`), 'Δεν έχει ανέβει ακόμη πίνακας.');
    await pigaine('?ergo=kako', `/δεν είναι έγκυρος/.test(document.getElementById('eisodos-minima').textContent)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('table').length;`), 0, 'αλλοιωμένο: τίποτα δεν φαίνεται');
  } finally { await s.kleise(); }
});
