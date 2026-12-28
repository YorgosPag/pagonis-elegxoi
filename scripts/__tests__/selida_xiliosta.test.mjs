// Η ΑΛΗΘΙΝΗ σελίδα «Ποσοστά» (public/xiliosta.html) σε Chromium, με το φανταστικό παράδειγμα και ψεύτικο Firebase: οι δύο
// προβολές, «Γιατί;», CSV, xlsx, ελλιπές, αλλοιωμένο, κενό έργο, HTML μέσα στα δεδομένα, κινητό 320 px.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { etoimasePaketo } from '../pososta.mjs';
import { ANAMENOMENA, grapsePlires } from './pososta_fantastika.mjs';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb } from './selida_pseytika.mjs';
import { FANTASTIKA as F } from './xiliosta_fantastika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/xiliosta.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const eggrafi = r => { const json = typeof r === 'string' ? r : JSON.stringify(r); return { sha: createHash('sha256').update(json).digest('hex'), json, anevike: '2026-01-31T10:00:00.000Z' }; };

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
    await s.klik('#pinakas .xi-koumpi button');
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
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('.xi-evrimata--leipei li').length, /Χιλιοστά ‰/.test(document.querySelector('main').innerText), document.getElementById('csv').hasAttribute('href')];`), [3, false, false]);
    await eikona('ellipes');
    await pigaine('?ergo=adeio', `${mesa} && document.body?.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').getBoundingClientRect().height > 0 && document.getElementById('keno').innerText;`), 'Δεν έχει ανέβει ακόμη πίνακας.');
    await pigaine('?ergo=kako', `/δεν είναι έγκυρος/.test(document.getElementById('eisodos-minima')?.textContent)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('table').length;`), 0, 'αλλοιωμένο: τίποτα δεν φαίνεται');
  } finally { await s.kleise(); }
});

test('κωδικός ιδιοκτησίας: μενού προς το 3D με ποντίκι, πληκτρολόγιο και στα 320 px, και ανενεργή επιλογή με τον λόγο', EPILOGES, async () => {
  const b = glb(['Α-0', 'ΑΠ-Α-0'].map(kod => ({ n: kod, kod, ifc: 'IfcSpace', y: 0, bb: [0, 0, 0, 1, 1, 1] }))), kl = `montela/${PROEPILOGI}/xoroi`;
  const vasi = { [`xiliosta/${PROEPILOGI}`]: eggrafi(F.xorista), [`erga/${PROEPILOGI}`]: { ergo: JSON.stringify({ meletes: [{ kwd: 'Α-0' }] }) }, [`erga/${PROEPILOGI}/ergo`]: JSON.stringify({ meletes: [{ kwd: 'Α-0' }] }),
    [kl]: JSON.stringify({ sha: createHash('sha256').update(b).digest('hex'), b64: b.toString('base64') }) };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const menou = () => s.trexe(`const m = document.getElementById('xi-menou'); return m.hidden ? null : [...m.children].map(a => [a.children[0].textContent, a.children[1]?.textContent ?? null, a.hasAttribute('href') ? decodeURIComponent(a.href.slice(location.origin.length)) : null]);`);
  const pliktro = async (key, code) => { for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code }); };
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/xiliosta.html?ergo=${PROEPILOGI}` });
    await s.perimene(`location.pathname === '/xiliosta.html' && document.querySelector('#pinakas .xi-akinito')`);
    const etoimo = `!document.querySelector('#xi-menou [aria-disabled] small')?.textContent.startsWith('Ελέγχεται')`;
    await s.klik('#pinakas [data-akinito="Α-0"]');
    await s.perimene(etoimo);
    assert.deepEqual(await menou(), [['3D διαμερίσματος', null, `/meleti.html?ergo=${PROEPILOGI}&akinito=Α-0&kartela=v3`], ['Μέσα στο κτίριο', null, `/?ergo=${PROEPILOGI}&provoli=3d#akinito=Α-0`]]);
    await pliktro('ArrowDown', 40);
    assert.equal(await s.trexe('return document.activeElement.textContent;'), 'Μέσα στο κτίριο');
    await pliktro('Escape', 27);
    assert.deepEqual([await menou(), await s.trexe('return document.activeElement.dataset.akinito;')], [null, 'Α-0'], 'Esc: η εστίαση γυρίζει στον κωδικό');
    await s.klik('#pinakas [data-akinito="ΑΠ-Α-0"]');
    assert.deepEqual((await menou()).map(x => x.slice(0, 2)), [['Μέσα στο κτίριο', null]], 'η αποθήκη δεν έχει δικό της 3D');
    await s.klik('h1');
    assert.equal(await menou(), null, 'κλικ έξω');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    await s.klik('#pinakas [data-akinito="Α-1"]');
    assert.deepEqual(await menou(), [['3D διαμερίσματος', 'Δεν έχει ανέβει ακόμη η μελέτη του.', null], ['Μέσα στο κτίριο', 'Δεν υπάρχει ακόμη στο 3D του κτιρίου.', null]]);
    assert.deepEqual(await s.trexe(`const r = document.getElementById('xi-menou').getBoundingClientRect(); return [r.left >= 0, r.right <= 320, r.top >= 0, r.bottom <= 640, document.documentElement.scrollWidth];`), [true, true, true, true, 320]);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('σελίδα ποσοστών: ανοίγει στις επιφάνειες, αλλαγή προβολής, «Γιατί;», xlsx, οικονομικό πεδίο, κινητό', EPILOGES, async () => {
  const fakelos = mkdtempSync(join(tmpdir(), 'pososta-'));
  let paketo;
  try { paketo = etoimasePaketo(grapsePlires(fakelos)).keimeno; } finally { rmSync(fakelos, { recursive: true, force: true }); }
  const oikonomiko = JSON.parse(paketo);
  oikonomiko.pinakas_epifaneion.grammes[0].kostos = 1;
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: { [`xiliosta/${PROEPILOGI}`]: eggrafi(paketo), 'xiliosta/kako': eggrafi(oikonomiko) }, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;'), mesa = `document.getElementById('eisodos')?.hidden`;
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/xiliosta.html${q}` });
      await s.perimene(`location.pathname === '/xiliosta.html' && location.search === ${JSON.stringify(q)} && (${synthiki})`, synthiki);
    };
    await pigaine(`?ergo=${PROEPILOGI}`, `${mesa} && document.querySelector('#pinakas table')`);
    const g = ANAMENOMENA['Χ-02'].map(x => x.replace('.', ','));
    assert.deepEqual(await s.trexe(`const g = [...document.querySelectorAll('#pinakas tr')].find(x => x.innerText.startsWith('Χ-02')); return { titlos: document.title, h1: document.querySelector('h1').textContent,
      patimeno: document.querySelector('#provoles [aria-pressed=true]').textContent, arithmoi: [...g.cells].slice(3, 9).map(c => c.textContent), epiloges: document.getElementById('epilogi').getClientRects().length, xlsx: document.getElementById('xlsx').getClientRects().length,
      ktiria: document.querySelectorAll('.xi-ktirio').length, csv: document.getElementById('csv').download, xiliosta: /‰/.test(document.querySelector('main').innerText) };`),
    { titlos: 'Πίνακας ποσοστών', h1: 'Πίνακας ποσοστών · ΦΑΝΤΑΣΤΙΚΟ ΠΑΡΑΔΕΙΓΜΑ', patimeno: 'Επιφάνειες και ποσοστό', arithmoi: g, epiloges: 0, xlsx: 1, ktiria: 2, csv: `pososta_${PROEPILOGI}.csv`, xiliosta: false });
    await s.klik('#pinakas .xi-koumpi button');
    assert.match(await s.trexe(`return document.querySelector('.xi-giati:not([hidden])').innerText;`), /Μερίδιο κλιμακοστασίου[\s\S]*Στρογγύλευση/);
    await eikona('pososta_1400');
    // Το Excel: η σελίδα το φτιάχνει στο πάτημα. Κρατάμε το blob αντί να ανοίξει παράθυρο λήψης.
    assert.deepEqual(await s.trexe(`const palio = URL.createObjectURL, klik = HTMLAnchorElement.prototype.click; let b, onoma;
      URL.createObjectURL = x => { b = x; return palio.call(URL, x); }; HTMLAnchorElement.prototype.click = function () { onoma = this.download; };
      try { document.getElementById('xlsx').click(); for (let n = 0; n < 200 && !onoma; n++) await new Promise(r => setTimeout(r, 25)); } finally { URL.createObjectURL = palio; HTMLAnchorElement.prototype.click = klik; }
      return [onoma, [...new Uint8Array(await b.arrayBuffer()).slice(0, 2)], document.getElementById('minima').textContent];`), [`pososta_${PROEPILOGI}.xlsx`, [0x50, 0x4b], '']);

    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    await s.trexe(`for (const d of document.querySelectorAll('details')) d.open = true;`);
    assert.deepEqual(await s.trexe(`return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, #ergaleia button, main p, main h1, main h2, main li, main dd')]
      .filter(x => x.getClientRects().length).filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.id || x.className || x.tagName) };`), { platos: 320, exo: [] });
    await eikona('pososta_320');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });

    await s.klik('#provoles button:nth-child(2)');
    assert.deepEqual(await s.trexe(`return [document.title, new URLSearchParams(location.search).get('provoli'), document.getElementById('alli-provoli').getClientRects().length > 0, document.getElementById('xlsx').getClientRects().length];`), ['Χιλιοστά', 'xiliosta', true, 0]);
    await s.klik('#pros-epifaneies');
    assert.deepEqual(await s.trexe(`return [document.querySelector('#provoles [aria-pressed=true]').textContent, document.activeElement.textContent];`), ['Επιφάνειες και ποσοστό', 'Επιφάνειες και ποσοστό'], 'η εστίαση δεν χάνεται');
    await pigaine(`?ergo=${PROEPILOGI}&pinakas=2`, `${mesa} && document.querySelector('h1')`);
    assert.match(await s.trexe(`return document.querySelector('h1').textContent;`), /^Χιλιοστά/, 'παλιός σύνδεσμος: ανοίγει τα χιλιοστά');
    assert.deepEqual(s.konsola, []);

    await pigaine('?ergo=kako', `/δεν είναι έγκυρος/.test(document.getElementById('eisodos-minima')?.textContent)`);
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('table').length, /άγνωστο πεδίο: kostos|οικονομικ/.test(document.getElementById('eisodos-minima').textContent)];`), [0, true]);
  } finally { await s.kleise(); }
});
