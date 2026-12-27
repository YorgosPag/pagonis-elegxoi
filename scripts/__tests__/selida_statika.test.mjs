// Η ΑΛΗΘΙΝΗ σελίδα «Στατικά» (public/statika.html) σε Chromium, με φανταστικά δεδομένα και ψεύτικο Firebase: τι φαίνεται πρώτο, φίλτρα στη
// διεύθυνση, σύνδεσμος στο 3D, άλλο μοντέλο, αλλοιωμένο, κενό έργο, HTML μέσα στα δεδομένα, εκτύπωση, κινητό 320 px.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { KTIRIA_3D, fantastiko, gid, sha } from './statika_fantastika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/statika.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const eggrafi = r => { const json = JSON.stringify(r); return { sha: sha(json), json, anevike: '2030-02-01T11:00:00.000Z' }; };
const index = sxedia => { const json = JSON.stringify({ v: 1, sxedia }); return { sha: sha(json), json }; };
const FYLLO = { id: 'opl-1', eidos: 'kataskevi', kodikos: 'ΔΟΚ-1', onoma: 'Οπλισμός', katastasi: 'proxeiro', anatheorisi: 'P01', pigi: 'συνθετικό', arxeio: 'opl_1.svg', sha256: sha('x'), bytes: 1,
  kataskevi: { synergeia: ['mpeta'], katigoria: 'oplismos', ktiria: ['T1'], thesi: 'δοκιμή', montela: KTIRIA_3D.slice(0, 1), meli: ['T1.Κ91.0'] } };
const pigi = ktiria => JSON.stringify({ ktiria });

test('σελίδα στατικών: κόκκινα πρώτα, φίλτρα, 3D, άλλο μοντέλο, αλλοιωμένο, κενό, κινητό', EPILOGES, async () => {
  const kakia = fantastiko();
  kakia.meli[0].melos = '<img src=x onerror="window.KAKO=1">';
  const vasi = {
    'statika/dokimi': eggrafi(kakia), 'montela/dokimi/pigi': pigi(KTIRIA_3D), 'sxedia/dokimi/index': index([FYLLO]), 'sxedia/allo/index': index([{ ...FYLLO, id: 'index' }]),
    'statika/allo': eggrafi(fantastiko()), 'montela/allo/pigi': pigi([KTIRIA_3D[0], { ...KTIRIA_3D[1], sha256: sha('νεότερο') }]),
    'statika/kako': { ...eggrafi(fantastiko()), sha: 'a'.repeat(64) },
  };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/statika.html${q}` });
      await s.perimene(`location.pathname === '/statika.html' && location.search === ${JSON.stringify(q)} && (${synthiki})`, synthiki);
    };
    const etoimi = `document.getElementById('eisodos')?.hidden && document.querySelector('.sk-orofos')`;
    await pigaine('?ergo=dokimi', etoimi);
    assert.deepEqual(await s.trexe(`return { kartela: document.querySelector('.k-kartela[aria-current=page]').dataset.selida, prwto: document.getElementById('statika').firstElementChild.innerText,
      metrisi: document.querySelector('.sk-metrisi').innerText, pinakes: document.querySelectorAll('table').length, kako: window.KAKO === undefined && !document.querySelector('main img'), alert: document.querySelectorAll('[role=alert]').length };`),
    { kartela: 'statika', prwto: 'Προμελέτη, προς έλεγχο και υπογραφή από τον στατικό.', metrisi: '3 κόκκινα · 1 δεν ελέγχθηκε · 2 προσοχή · 3 εντάξει', pinakes: 0, kako: true, alert: 0 });
    assert.equal(await s.trexe(`const u = new URL(document.querySelector('.sk-lista .sk-3d a').href); return u.pathname + u.search + decodeURIComponent(u.hash);`), `/?ergo=dokimi&provoli=3d#stoixeio=${gid(100)}`);
    assert.equal(await s.trexe(`const l = [...document.querySelectorAll('.sk-fyllo')]; return l.length + ' ' + new URL(l[0].href).pathname + new URL(l[0].href).search;`), '1 /leptomereies.html?ergo=dokimi&sxedio=opl-1');
    await s.klik('.sk-orofos:nth-child(2) .sk-titlos');
    await s.klik('.sk-orofos:nth-child(2) .sk-melos');
    assert.match(await s.trexe(`return document.querySelector('.sk-anoigma:not([hidden])').innerText;`), /Κάμψη: 0,72 \/ 1/);
    await eikona('1400');
    await s.trexe(`document.querySelector('.sk-filtra').open = true; [...document.querySelectorAll('.k-chip')].find(b => b.textContent.startsWith('T2 ')).click();`);
    assert.deepEqual(await s.trexe(`return [location.search, document.querySelectorAll('.sk-grammi').length];`), ['?ergo=dokimi&f_ktirio=T2', 2]);
    await pigaine('?ergo=dokimi&f_katastasi=ektos', etoimi);
    assert.equal(await s.trexe(`return document.querySelectorAll('.sk-grammi').length;`), 5, 'ο σύνδεσμος με φίλτρο ανοίγει φιλτραρισμένος');
    assert.deepEqual(s.konsola, []);

    // χαρτί: όλοι οι όροφοι ανοιχτοί, η σήμανση μένει, τα κουμπιά φεύγουν
    await pigaine('?ergo=dokimi', etoimi);
    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await s.trexe(`dispatchEvent(new Event('beforeprint')); const f = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).length; return [f('.sk-grammi'), f('.sk-simansi'), f('main a, #ergaleia, .sk-filtra')];`), [13, 1, 0]);
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });

    // κινητό: τίποτα έξω από την οθόνη, με όλα ανοιχτά
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    const m = await s.trexe(`document.querySelectorAll('.sk-melos').forEach(b => b.click()); document.querySelectorAll('details').forEach(d => { d.open = true; });
      return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, main *')].filter(x => x.getClientRects().length && !x.closest('.sk-kryfo'))
        .filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.className || x.tagName) };`);
    assert.deepEqual(m, { platos: 320, exo: [] });
    await eikona('320');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });

    await pigaine('?ergo=allo', etoimi);
    assert.match(await s.trexe(`return document.getElementById('statika').children[1].innerText;`), /Κτίριο T2: Το 3D άλλαξε/);
    assert.equal(await s.trexe(`return document.querySelectorAll('.sk-fyllo').length;`), 0, 'άκυρο ευρετήριο: η σελίδα ανοίγει χωρίς συνδέσμους');
    await pigaine('?ergo=adeio', `document.getElementById('eisodos')?.hidden && document.body?.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').getBoundingClientRect().height > 0 && document.getElementById('keno').innerText;`), 'Δεν έχουν ανέβει ακόμη στατικά για αυτό το έργο.');
    await pigaine('?ergo=kako', `/δεν είναι έγκυρα/.test(document.getElementById('eisodos-minima')?.textContent)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('.sk-ktirio').length;`), 0, 'αλλοιωμένο: τίποτα δεν φαίνεται');
  } finally { await s.kleise(); }
});
