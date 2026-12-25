// ΠΛΑΤΟΣ-01 (εισιτήριο 112, φάση 1): η σελίδα ελέγχων σε όλο το πλάτος, με το αληθινό index.html και ψεύτικα δεδομένα.
// Το platos.css / platos.js μπαίνουν στη σελίδα μόνο για το τεστ (allagi)· τη σύνδεση στο index.html την κάνει ο Claude.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const CSS = readFileSync(resolve(PUBLIC, 'platos.css'), 'utf8');
const JS = readFileSync(resolve(PUBLIC, 'platos.js'), 'utf8');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const SYNDESI = '<script type="module">import { platos } from \'./platos.js\'; window.__platos = platos(document);</script>';
// Η σελίδα έχει ήδη τη σύνδεση (45.9.1): βγαίνει πρώτα, ώστε το τεστ να τη βάζει μία φορά, με window.__platos / ψεύτικο storage.
const xorisSyndesi = (k) => k.replace(/<link rel="stylesheet" href="platos\.css">\r?\n?/g, '')
  .replace(/<script type="module">import \{ platos \} from '\.\/platos\.js'; platos\(document\);<\/script>\r?\n?/g, '');
const allagi = (p, k) => (p === '/index.html'
  ? xorisSyndesi(k).replace('</head>', '<link rel="stylesheet" href="platos.css"></head>').replace('</body>', `${SYNDESI}</body>`) : k);

const anoixe = opts => anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi, ...opts });
const mesa = s => s.trexe(`const p = document.querySelector('.pw').getBoundingClientRect(), a = document.querySelector('main > aside');
  return { provoli: Math.round(p.width), aside: getComputedStyle(a).display, kyliX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    pannel: document.querySelector('#platos button').getAttribute('aria-pressed'), koumpia: [...document.querySelectorAll('#platos button')].map(b => {
      const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height), r.right <= innerWidth]; }) };`);
const allaxePlatos = (s, width, height = 1000) => s.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });

test('CSS: μόνο διάταξη, κανένα @media των 980 / 700 / 420, μόνο μεταβλητές χρωμάτων, 80ch μόνο στις παραγράφους', () => {
  const xoris = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(xoris, /\.in,main\{max-width:none\}/);
  assert.match(xoris, /main p\{max-width:80ch\}/);
  assert.equal((xoris.match(/80ch/g) || []).length, 1, 'το όριο 80ch μόνο μία φορά');
  assert.doesNotMatch(xoris, /@media\s*\((max|min)-width/, 'τα @media του index.html δεν αλλάζουν');
  assert.doesNotMatch(xoris, /#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i, 'χρώματα μόνο από τις μεταβλητές του index.html');
  const index = readFileSync(resolve(PUBLIC, 'index.html'), 'utf8');
  for (const m of xoris.matchAll(/var\((--[\w-]+)\)/g)) assert.match(index, new RegExp(`${m[1]}:`), `${m[1]} υπάρχει στο index.html`);
});

test('JS: καμία καθολική μεταβλητή του browser, όλα από το έγγραφο', () => {
  const kodikas = JS.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^'\n]*'/g, "''");
  for (const k of ['document', 'window', 'localStorage', 'location', 'navigator', 'globalThis', 'self'])
    assert.doesNotMatch(kodikas, new RegExp(`(?<![.\\w])${k}\\b`), `χρησιμοποιεί το καθολικό ${k}`);
});

test('σελίδα σε Chromium: 1920 px προβολή > 1400 · 1000 / 375 / 320 χωρίς οριζόντια κύλιση · πάνελ που θυμάται · πλήρης οθόνη · κονσόλα καθαρή', EPILOGES, async () => {
  const s = await anoixe({ platos: 1920, ypsos: 1080 });
  try {
    await s.perimene('window.__platos && document.querySelector("#platos")');
    let m = await mesa(s);
    assert.ok(m.provoli > 1400, `σε 1920 px η προβολή είναι ${m.provoli} px (> 1400)`);
    assert.equal(m.kyliX, 0);
    assert.equal(m.pannel, 'true');
    assert.equal(m.aside, 'grid');
    for (const [k, w, h, mesaOthoni] of m.koumpia) assert.ok(w >= 44 && h >= 44 && mesaOthoni, `κουμπί «${k}» ${w}×${h}, μέσα στην οθόνη`);
    const meAside = m.provoli;

    // το πάνελ κλείνει: η προβολή μεγαλώνει, η επιλογή μένει μετά από ανανέωση της σελίδας
    await s.klik('#platos button:first-child');
    m = await mesa(s);
    assert.deepEqual([m.pannel, m.aside], ['false', 'none']);
    assert.ok(m.provoli > meAside + 300, `χωρίς πάνελ η προβολή μεγαλώνει (${meAside} → ${m.provoli})`);
    assert.equal(await s.trexe('return localStorage.getItem("elegxoi.pannel");'), 'kleisto');
    await s.trexe('window.__palia = true; location.reload();');   // το σημάδι χάνεται μόνο όταν φορτώσει η νέα σελίδα
    await s.perimene('!window.__palia && document.getElementById("eisodos")?.hidden && window.__platos && document.querySelector("#platos")', 'νέα σελίδα');
    m = await mesa(s);
    assert.deepEqual([m.pannel, m.aside], ['false', 'none'], 'μετά την ανανέωση το πάνελ μένει κλειστό');
    await s.klik('#platos button:first-child');
    m = await mesa(s);
    assert.deepEqual([m.pannel, m.aside], ['true', 'grid']);
    assert.equal(await s.trexe('return localStorage.getItem("elegxoi.pannel");'), 'anoixto');

    // πλήρης οθόνη της προβολής, με πραγματικό κλικ· έξοδος με το κουμπί μέσα στην προβολή και με exitFullscreen (ό,τι κάνει το Esc)
    await s.klik('#platos button:nth-child(2)');
    await s.perimene('document.fullscreenElement === document.querySelector(".pw")', 'πλήρης οθόνη');
    await s.perimene('document.querySelector("#platos button:nth-child(2)").getAttribute("aria-pressed") === "true"', 'aria-pressed');
    assert.equal(await s.trexe('return getComputedStyle(document.querySelector(".platos-exodos")).display;'), 'flex');   // inline-flex για εικονίδιο + κείμενο· το position:fixed το κάνει flex (blockification)
    assert.equal(await s.trexe('return document.activeElement?.className;'), 'platos-exodos', 'η εστίαση πάει στο «Έξοδος»');
    await s.klik('.platos-exodos');
    await s.perimene('!document.fullscreenElement', 'έξοδος από την πλήρη οθόνη');
    await s.perimene('document.querySelector("#platos button:nth-child(2)").getAttribute("aria-pressed") === "false"', 'aria-pressed false');
    assert.equal(await s.trexe('return getComputedStyle(document.querySelector(".platos-exodos")).display;'), 'none');
    await s.klik('#platos button:nth-child(2)');
    await s.perimene('document.fullscreenElement', 'πλήρης οθόνη ξανά');
    await s.trexe('await document.exitFullscreen();');
    await s.perimene('document.querySelector("#platos button:nth-child(2)").getAttribute("aria-pressed") === "false"', 'Esc → aria-pressed false');

    // στενές οθόνες: τα @media του index.html δουλεύουν όπως πριν, καμία οριζόντια κύλιση
    for (const w of [1000, 375, 320]) {
      await allaxePlatos(s, w);
      await new Promise(r => setTimeout(r, 300));
      // ADR-0017 (9, 10): κάτω από 768 px τα δύο κουμπιά είναι πίσω από το «⋯»· κλειστό και ανοιχτό, καμία οριζόντια κύλιση
      if (w < 768 && await s.trexe('return document.querySelector(".bar .k-perissotera").getAttribute("aria-expanded");') === 'false') {
        m = await mesa(s);
        assert.equal(m.kyliX, 0, `${w} px, κλειστό «⋯»: οριζόντια κύλιση ${m.kyliX} px`);
        assert.equal(await s.trexe('return document.querySelector("#platos").getClientRects().length;'), 0);
        await s.klik('.bar .k-perissotera');
      }
      m = await mesa(s);
      assert.equal(m.kyliX, 0, `${w} px: οριζόντια κύλιση ${m.kyliX} px`);
      for (const [k, bw, bh, mesaOthoni] of m.koumpia) assert.ok(bw >= 44 && bh >= 44 && mesaOthoni, `${w} px: κουμπί «${k}» ${bw}×${bh}, μέσα στην οθόνη`);
    }
    const lathi = s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
    assert.deepEqual(lathi, []);
  } finally { await s.kleise(); }
});

test('σελίδα σε Chromium: χωρίς localStorage (σφάλμα) το πάνελ ξεκινά ανοιχτό και δουλεύει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos: 1400,
    allagi: (p, k) => allagi(p, k).replace("platos(document)", "platos(document, { storage: { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } } })") });
  try {
    await s.perimene('window.__platos');
    assert.equal((await mesa(s)).pannel, 'true');
    await s.klik('#platos button:first-child');
    assert.equal((await mesa(s)).aside, 'none');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
