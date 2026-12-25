// ΑΝΑΖΗΤΗΣΗ-01 (εισιτήριο 112, συμπλήρωμα): γρήγορη αναζήτηση ακινήτου με Ctrl+K.
// Μονάδα: ταίριασμα, και οι 32 κωδικοί, σύνδεσμος με ergo + akinito. Chromium: το αληθινό index.html με ψεύτικα δεδομένα.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { einaiCtrlK, kanonika, meEpikefalides, psakse, syntomos } from '../../public/anazitisi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const CSS = readFileSync(resolve(PUBLIC, 'anazitisi.css'), 'utf8');
const JS = readFileSync(resolve(PUBLIC, 'anazitisi.js'), 'utf8');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

// Τα 32 ακίνητα του έργου: κτίρια K και N, όροφοι 1–4, 4 ακίνητα ανά όροφο· μορφή κωδικού «K-QQ-2.03 (K2.3)».
const AKINITA = ['K', 'N'].flatMap(k => [1, 2, 3, 4].flatMap(f => [1, 2, 3, 4].map(n => ({
  kwd: `${k}-QQ-${f}.${String(n).padStart(2, '0')} (${k}${f}.${n})`, onoma: `Διαμέρισμα ${k}${f}.${n}`,
  typos: n % 2 ? '1 υπνοδωμάτιο' : '2 υπνοδωμάτια', ktirio: k, orofos: `${f}ος όροφος` }))));

test('32 ακίνητα στα δεδομένα του τεστ', () => assert.equal(AKINITA.length, 32));

test('κάθε ένας από τους 32 κωδικούς βρίσκεται: με τον πλήρη κωδικό (μοναδικός) και με το σύντομο όνομα (πρώτος)', () => {
  for (const a of AKINITA) {
    assert.deepEqual(psakse(AKINITA, a.kwd).map(x => x.kwd), [a.kwd], `πλήρης κωδικός ${a.kwd}`);
    assert.equal(psakse(AKINITA, syntomos(a.kwd))[0].kwd, a.kwd, `σύντομο όνομα ${syntomos(a.kwd)}`);
  }
});

test('«K2» δίνει τα ακίνητα του 2ου ορόφου του K πρώτα · ελληνικό «Κ2» και πεζά «k2» το ίδιο · χωρίς τόνους, με τόνους', () => {
  const lat = psakse(AKINITA, 'K2').map(a => a.kwd);
  assert.deepEqual(lat.slice(0, 4), AKINITA.filter(a => a.kwd.startsWith('K-QQ-2.')).map(a => a.kwd));
  assert.deepEqual(psakse(AKINITA, 'Κ2').map(a => a.kwd), lat, 'ελληνικό Κ');
  assert.deepEqual(psakse(AKINITA, 'k2').map(a => a.kwd), lat, 'πεζά');
  assert.equal(psakse(AKINITA, 'υπνοδωματι').length, 32);
  assert.equal(psakse(AKINITA, 'υπνοδωματιο').length, 16);
  assert.equal(psakse(AKINITA, '1 ΥΠΝΟΔΩΜΆΤΙΟ').length, 16);
  assert.equal(psakse(AKINITA, 'N3.2')[0].kwd, 'N-QQ-3.02 (N3.2)');
  assert.equal(psakse(AKINITA, 'Ν3.2')[0].kwd, 'N-QQ-3.02 (N3.2)', 'ελληνικό Ν');
  assert.deepEqual(psakse(AKINITA, 'zzz'), []);
  assert.equal(psakse(AKINITA, '').length, 32, 'κενό ερώτημα = όλη η λίστα');
  assert.equal(kanonika('ΌΡΟΦΟΣ'), kanonika('οροφοσ'));
});

test('JS: καμία καθολική μεταβλητή του browser, όλα από το έγγραφο', () => {
  const kodikas = JS.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^'\n]*'/g, "''").replace(/`[^`]*`/g, '``');
  for (const k of ['document', 'window', 'localStorage', 'location', 'navigator', 'globalThis', 'self'])
    assert.doesNotMatch(kodikas, new RegExp(`(?<![.\\w])${k}\\b`), `χρησιμοποιεί το καθολικό ${k}`);
});

test('CSS: μόνο μεταβλητές που υπάρχουν στο index.html ή στο koino.css · επιλεγμένη γραμμή με ✓ και κοινό «πατημένο» · στόχοι αφής 44 px · focus-visible', () => {
  const xoris = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(xoris, /#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  const index = readFileSync(resolve(PUBLIC, 'index.html'), 'utf8');
  assert.match(index, /<link rel="stylesheet" href="koino\.css">/);
  const pigi = index + readFileSync(resolve(PUBLIC, 'koino.css'), 'utf8');
  for (const m of xoris.matchAll(/var\((--[\w-]+)\)/g)) assert.match(pigi, new RegExp(`${m[1]}:`), `${m[1]} υπάρχει`);
  assert.match(xoris, /\.k-anaz-epilogi\[aria-selected="true"\]::before\{content:"\\2713"/);
  assert.doesNotMatch(xoris, /aria-selected="true"\]\{/, 'το φόντο της επιλογής το δίνει το .k-epilogi του koino.css (ADR-0019)');
  assert.match(readFileSync(resolve(PUBLIC, 'anazitisi.js'), 'utf8'), /'k-anaz-epilogi k-epilogi'/);
  assert.match(xoris, /\.k-anaz-pedio\{[^}]*min-height:44px/);
  assert.match(xoris, /\.k-anaz-epilogi\{[^}]*min-height:44px/);
  assert.match(xoris, /\.k-anaz-pedio:focus-visible/);
});

// ---- Chromium ----
const SYNDESI = (extra = '') => `<script type="module">import { anazitisi } from './anazitisi.js';
  window.__pigaino = []; window.__anaz = anazitisi(document, { ergo: 'ergo-test', search: '?ergo=ergo-test&provoli=3d&orofos=2', akinita: ${JSON.stringify(AKINITA)}, pigaino: u => window.__pigaino.push(u)${extra} });</script>`;
const allagi = (p, k) => (p === '/index.html' ? k.replace('</head>', '<link rel="stylesheet" href="anazitisi.css"></head>').replace('</body>', `${SYNDESI()}</body>`) : k);
const anoixe = opts => anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi, ...opts });
const MOD = { ctrl: 2, meta: 4 };
const pliktro = async (s, key, { code = key, vk = 0, modifiers = 0, text } = {}) => {
  await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
};
const ctrlK = (s, modifiers = MOD.ctrl) => pliktro(s, 'k', { code: 'KeyK', vk: 75, modifiers });
const grapse = async (s, keimeno) => { await s.cdp('Input.insertText', { text: keimeno }); };
const katastasi = s => s.trexe(`const d = document.getElementById('anazitisi'); return { anoixto: !d.hidden, ekso: document.activeElement === d.querySelector('input'),
  epilogi: [...d.querySelectorAll('[role=option]')].map(o => [o.querySelector('b').textContent, o.getAttribute('aria-selected')]),
  active: d.querySelector('input').getAttribute('aria-activedescendant'), kyliX: document.documentElement.scrollWidth - document.documentElement.clientWidth };`);
const LATHI = k => !/GPU stall|GL Driver|GPU-process/i.test(k);

test('Chromium: Ctrl+K ανοίγει · «A2» δείχνει τον 2ο όροφο του Α · βέλη · Enter πάει στο meleti.html με ergo + akinito + orofos · Esc κλείνει και επιστρέφει την εστίαση', EPILOGES, async () => {
  const s = await anoixe({ platos: 1400, ypsos: 900 });
  try {
    await s.perimene('window.__anaz');
    assert.equal((await katastasi(s)).anoixto, false);
    await ctrlK(s);
    await s.perimene('!document.getElementById("anazitisi").hidden', 'άνοιξε με Ctrl+K');
    let k = await katastasi(s);
    assert.ok(k.ekso, 'η εστίαση πάει στο πεδίο');
    assert.equal(k.epilogi.length, 32);
    await grapse(s, 'K2');
    k = await katastasi(s);
    assert.deepEqual(k.epilogi.slice(0, 4).map(e => e[0]), AKINITA.filter(a => a.kwd.startsWith('K-QQ-2.')).map(a => a.kwd));
    assert.deepEqual(k.epilogi[0], ['K-QQ-2.01 (K2.1)', 'true']);
    assert.equal(k.active, 'anazitisi-0');
    await pliktro(s, 'ArrowDown', { vk: 40 });
    k = await katastasi(s);
    assert.deepEqual([k.epilogi[0][1], k.epilogi[1][1], k.active], ['false', 'true', 'anazitisi-1']);
    await pliktro(s, 'ArrowUp', { vk: 38 });
    await pliktro(s, 'ArrowUp', { vk: 38 });   // κυκλικά: από την πρώτη πάει στην τελευταία
    k = await katastasi(s);
    assert.equal(k.epilogi.findIndex(e => e[1] === 'true'), k.epilogi.length - 1);
    await pliktro(s, 'ArrowDown', { vk: 40 });
    await pliktro(s, 'ArrowDown', { vk: 40 });
    await pliktro(s, 'Enter', { vk: 13 });
    const url = await s.trexe('return window.__pigaino;');
    assert.deepEqual(url, ['/meleti.html?ergo=ergo-test&akinito=K-QQ-2.02+%28K2.2%29&orofos=2']);
    const q = new URL(url[0], 'http://x').searchParams;
    assert.equal(q.get('ergo'), 'ergo-test');
    assert.equal(q.get('akinito'), 'K-QQ-2.02 (K2.2)');
    assert.equal(q.has('provoli'), false, 'οι παράμετροι της προβολής δεν ταξιδεύουν');
    assert.equal((await katastasi(s)).anoixto, false, 'μετά το Enter κλείνει');

    // Esc κλείνει και η εστίαση γυρίζει εκεί που ήταν
    await s.trexe('document.body.tabIndex = -1; document.body.focus();');
    await ctrlK(s);
    await s.perimene('!document.getElementById("anazitisi").hidden');
    await pliktro(s, 'Escape', { vk: 27 });
    assert.equal((await katastasi(s)).anoixto, false);
    assert.equal(await s.trexe('return document.activeElement === document.body;'), true, 'η εστίαση γύρισε πίσω');
    // Ctrl+K δεύτερη φορά ανοιχτό = κλείνει· ⌘K (meta) ανοίγει
    await ctrlK(s, MOD.meta);
    await s.perimene('!document.getElementById("anazitisi").hidden', '⌘K');
    await ctrlK(s);
    assert.equal((await katastasi(s)).anoixto, false, 'ξανά Ctrl+K = κλείνει');
    assert.deepEqual(s.konsola.filter(LATHI), []);
  } finally { await s.kleise(); }
});

test('Chromium: κάθε ένας από τους 32 κωδικούς βρίσκεται από το ανοιχτό πεδίο και ο σύνδεσμος κρατά ergo + akinito', EPILOGES, async () => {
  const s = await anoixe({ platos: 1400, ypsos: 900 });
  try {
    await s.perimene('window.__anaz');
    await s.trexe('window.__anaz.anoixe();');
    for (const a of AKINITA) {
      await s.trexe('const i = document.querySelector("#anazitisi input"); i.value = ""; i.dispatchEvent(new Event("input"));');
      await grapse(s, syntomos(a.kwd));
      const k = await katastasi(s);
      assert.equal(k.epilogi[0][0], a.kwd, `«${syntomos(a.kwd)}» βρίσκει ${a.kwd}`);
      await pliktro(s, 'Enter', { vk: 13 });
      await s.trexe('window.__anaz.anoixe();');
    }
    const urls = await s.trexe('return window.__pigaino;');
    assert.equal(urls.length, 32);
    urls.forEach((u, i) => {
      const q = new URL(u, 'http://x').searchParams;
      assert.equal(q.get('ergo'), 'ergo-test');
      assert.equal(q.get('akinito'), AKINITA[i].kwd);
    });
  } finally { await s.kleise(); }
});

test('Chromium: κανένα αποτέλεσμα · παγίδα εστίασης (Tab) · κλικ σε γραμμή και σε φόντο · στόχοι ≥ 44 px και χωρίς οριζόντια κύλιση σε 1000 / 375 / 320 px', EPILOGES, async () => {
  const s = await anoixe({ platos: 1400, ypsos: 900 });
  try {
    await s.perimene('window.__anaz');
    await s.trexe('window.__anaz.anoixe();');
    await grapse(s, 'zzz');
    let k = await katastasi(s);
    assert.equal(k.epilogi.length, 0);
    assert.match(await s.trexe('return document.querySelector(".k-anaz-katastasi").textContent;'), /Κανένα ακίνητο/);
    await pliktro(s, 'Enter', { vk: 13 });
    assert.deepEqual(await s.trexe('return window.__pigaino;'), [], 'χωρίς αποτέλεσμα το Enter δεν πηγαίνει πουθενά');
    await pliktro(s, 'Tab', { vk: 9 });
    assert.equal(await s.trexe('return document.activeElement.className;'), 'k-anaz-kleisimo');
    await pliktro(s, 'Tab', { vk: 9 });
    assert.equal(await s.trexe('return document.activeElement.tagName;'), 'INPUT', 'η εστίαση κυκλώνει μέσα στο παράθυρο');
    for (const w of [1000, 375, 320]) {
      await s.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 700, deviceScaleFactor: 1, mobile: w < 500 });
      await s.trexe('const i = document.querySelector("#anazitisi input"); i.value = "K"; i.dispatchEvent(new Event("input"));');
      const m = await s.trexe(`const r = e => { const b = document.querySelector(e).getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), b.left >= 0 && b.right <= innerWidth]; };
        return { kyliX: document.documentElement.scrollWidth - document.documentElement.clientWidth, pedio: r('.k-anaz-pedio'), kleisimo: r('.k-anaz-kleisimo'), epilogi: r('.k-anaz-epilogi'), kouti: r('.k-anaz-kouti') };`);
      assert.equal(m.kyliX, 0, `${w} px: οριζόντια κύλιση`);
      for (const [onoma, [pl, yp, mesa]] of Object.entries(m).filter(([n]) => n !== 'kyliX')) {
        assert.ok(mesa, `${w} px: «${onoma}» μέσα στην οθόνη`);
        if (onoma !== 'kouti') assert.ok(pl >= 44 && yp >= 44, `${w} px: «${onoma}» ${pl}×${yp}`);
      }
    }
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
    await s.trexe('const i = document.querySelector("#anazitisi input"); i.value = "N4.4"; i.dispatchEvent(new Event("input"));');
    await s.klik('.k-anaz-epilogi');
    assert.deepEqual(await s.trexe('return window.__pigaino;'), ['/meleti.html?ergo=ergo-test&akinito=N-QQ-4.04+%28N4.4%29&orofos=2']);
    await s.trexe('window.__anaz.anoixe();');
    await s.klikSe(5, 5);   // το φόντο έξω από το πλαίσιο
    assert.equal((await katastasi(s)).anoixto, false, 'κλικ στο φόντο κλείνει');
    assert.deepEqual(s.konsola.filter(LATHI), []);
  } finally { await s.kleise(); }
});

test('Chromium: το κουμπί «Αναζήτηση» στη μπάρα (για αφή) ανοίγει το παράθυρο και έχει στόχο ≥ 44 px', EPILOGES, async () => {
  const s = await anoixe({ platos: 1400, ypsos: 900 });
  try {
    await s.perimene('window.__anaz && document.querySelector(".k-anaz-anoigma")');
    const b = await s.trexe('const r = document.querySelector(".k-anaz-anoigma").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)];');
    assert.ok(b[0] >= 44 && b[1] >= 44, `κουμπί ${b}`);
    await s.klik('.k-anaz-anoigma');
    assert.equal((await katastasi(s)).anoixto, true);
  } finally { await s.kleise(); }
});

test('Ctrl+K πιάνεται και με ελληνικό πληκτρολόγιο (e.key «κ», e.code KeyK)', () => {
  assert.equal(einaiCtrlK({ ctrlKey: true, key: 'k', code: 'KeyK' }), true);
  assert.equal(einaiCtrlK({ ctrlKey: true, key: 'κ', code: 'KeyK' }), true);   // ελληνική διάταξη
  assert.equal(einaiCtrlK({ ctrlKey: true, key: 'Κ', code: '' }), true);
  assert.equal(einaiCtrlK({ metaKey: true, key: 'κ', code: 'KeyK' }), true);   // ⌘K
  assert.equal(einaiCtrlK({ ctrlKey: true, key: 'λ', code: 'KeyL' }), false);
  assert.equal(einaiCtrlK({ key: 'κ', code: 'KeyK' }), false);                  // χωρίς Ctrl: απλό γράμμα
  assert.equal(einaiCtrlK({ ctrlKey: true, shiftKey: true, key: 'K', code: 'KeyK' }), false);
  assert.equal(einaiCtrlK({ ctrlKey: true, altKey: true, key: 'k', code: 'KeyK' }), false);
});

test('meEpikefalides: κτίριο → όροφος, ίδια σειρά με τη λίστα (και με την κατάταξη του psakse)', () => {
  const x = meEpikefalides(AKINITA);
  assert.equal(x.filter(e => e.eidos === 'akinito').length, 32);
  assert.deepEqual(x.filter(e => e.eidos === 'ktirio').map(e => e.keimeno), ['Κτίριο K', 'Κτίριο N']);
  assert.equal(x.filter(e => e.eidos === 'orofos').length, 8);
  assert.deepEqual(x.slice(0, 3).map(e => e.eidos === 'akinito' ? e.a.kwd : e.keimeno), ['Κτίριο K', '1ος όροφος', 'K-QQ-1.01 (K1.1)']);
  assert.deepEqual(x.filter(e => e.eidos === 'akinito').map(e => e.i), [...Array(32).keys()], 'καμία αλλαγή σειράς');
  // ίδιος όροφος σε άλλο κτίριο: νέα επικεφαλίδα ορόφου
  const y = meEpikefalides([{ kwd: '1', ktirio: 'K', orofos: '1ος' }, { kwd: '2', ktirio: 'N', orofos: '1ος' }, { kwd: '3', ktirio: 'N', orofos: '1ος' }]);
  assert.deepEqual(y.map(e => e.eidos === 'akinito' ? e.a.kwd : e.keimeno), ['Κτίριο K', '1ος', '1', 'Κτίριο N', '1ος', '2', '3']);
  // χωρίς κτίριο / όροφο: καμία επικεφαλίδα
  assert.deepEqual(meEpikefalides([{ kwd: 'X' }]).map(e => e.eidos), ['akinito']);
  // αποτέλεσμα αναζήτησης: οι επικεφαλίδες ακολουθούν τη σειρά της κατάταξης
  const z = meEpikefalides(psakse(AKINITA, 'K2'));
  assert.deepEqual(z.slice(0, 2).map(e => e.keimeno), ['Κτίριο K', '2ος όροφος']);
});

test('Chromium: ανοιχτό χωρίς ερώτημα = 32 ακίνητα ανά κτίριο → όροφο· οι επικεφαλίδες δεν είναι επιλογές (τα βέλη τις προσπερνούν)', EPILOGES, async () => {
  const s = await anoixe({ platos: 1400, ypsos: 900 });
  try {
    await s.perimene('window.__anaz');
    await s.trexe('window.__anaz.anoixe(); return true;');
    await s.perimene('!document.getElementById("anazitisi").hidden');
    const r = await s.trexe(`const l = document.getElementById('anazitisi-lista');
      return { ktiria: [...l.querySelectorAll('.k-anaz-ktirio')].map(e => e.textContent), orofoi: l.querySelectorAll('.k-anaz-orofos').length,
        rolos: [...l.querySelectorAll('.k-anaz-ktirio, .k-anaz-orofos')].every(e => e.getAttribute('role') === 'presentation'),
        prota: [...l.children].slice(0, 3).map(e => e.className), epiloges: l.querySelectorAll('[role=option]').length };`);
    assert.deepEqual(r, { ktiria: ['Κτίριο K', 'Κτίριο N'], orofoi: 8, rolos: true, prota: ['k-anaz-ktirio', 'k-anaz-orofos', 'k-anaz-epilogi k-epilogi'], epiloges: 32 });
    for (let i = 0; i < 4; i++) await pliktro(s, 'ArrowDown', { vk: 40 });
    const k = await katastasi(s);
    assert.equal(k.active, 'anazitisi-4', 'από την 4η του 1ου ορόφου στην 1η του 2ου, χωρίς στάση στην επικεφαλίδα');
    assert.equal(k.epilogi[4][0], 'K-QQ-2.01 (K2.1)');
    assert.deepEqual(s.konsola.filter(LATHI), []);
  } finally { await s.kleise(); }
});
