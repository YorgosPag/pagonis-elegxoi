// Φάση 1: κοινό κέλυφος (επάνω γραμμή) — σύνδεσμοι καρτελών, δομή, CSS (αντίθεση, ύψος) και, σε Chromium,
// ίδιο ύψος / ίδια στοιχεία στις δύο σελίδες και καρτέλες που χωράνε στο κινητό (375 px).
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { KRATIMENA, SELIDES, asfalisFoto, kelyfos, mailto, syndesmos, tilefono } from '../../public/kelyfos.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';

const PUBLIC = new URL('../../public/', import.meta.url);
const css = readFileSync(new URL('koino.css', PUBLIC), 'utf8');

// ---------- σύνδεσμοι ----------
test('οι καρτέλες κρατούν έργο, ακίνητο, όροφο — και μόνο αυτά', () => {
  assert.deepEqual(KRATIMENA, ['ergo', 'akinito', 'orofos']);
  assert.deepEqual(Object.keys(SELIDES), ['elegxoi', 'kataskevi', 'meleti', 'sxedia', 'leptomereies', 'xiliosta', 'statika', 'prometriseis']);
  const q = '?ergo=dokimi&provoli=3d&akinito=A-2-1&orofos=2&opsi=x';
  assert.equal(syndesmos('meleti', q), '/meleti.html?ergo=dokimi&akinito=A-2-1&orofos=2');
  assert.equal(syndesmos('elegxoi', q), '/?ergo=dokimi&akinito=A-2-1&orofos=2');
  assert.equal(syndesmos('sxedia', '?ergo=dokimi&sxedio=a-1'), '/sxedia.html?ergo=dokimi', 'το ανοιχτό σχέδιο μένει στη σελίδα του');
  assert.equal(syndesmos('elegxoi', ''), '/');
  assert.equal(syndesmos('meleti', '?ergo=&akinito=B-1'), '/meleti.html?akinito=B-1', 'κενή τιμή δεν γράφεται');
  assert.equal(syndesmos('meleti', { orofos: 3, ergo: 'k' }), '/meleti.html?ergo=k&orofos=3', 'και από αντικείμενο, με σταθερή σειρά');
  assert.equal(syndesmos('meleti', new URLSearchParams('ergo=a b&akinito=Α/1')), '/meleti.html?ergo=a+b&akinito=%CE%91%2F1', 'κωδικοποίηση');
  assert.throws(() => syndesmos('allo', ''), /άγνωστη σελίδα/);
});

// ---------- δομή, με ελάχιστο ψεύτικο DOM ----------
function pseytikoEggrafo() {
  const doc = {
    pops: [],
    querySelectorAll() { return doc.pops; },
    createElement(tag) {
      const e = {
        tagName: tag.toUpperCase(), ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {},
        className: '', textContent: '', hidden: false,
        classList: { add: (...k) => { e.className = [...new Set([...e.className.split(' ').filter(Boolean), ...k])].join(' '); } },
        setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
        append(...c) { e.children.push(...c); }, replaceChildren() { e.children = []; },
        addEventListener(t, f) { e.akroates[t] = f; },
      };
      if (tag === 'ul' || tag === 'div') doc.pops.push(e);
      return e;
    },
  };
  return doc;
}
const ola = e => [e, ...e.children.flatMap(ola)];
const domi = e => ola(e).map(x => `${x.tagName}.${x.className}`);

test('χτίζει: λογότυπο, όνομα, καρτέλες (η τρέχουσα με aria-current), έκδοση, PDF', () => {
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  h.children.push(doc.createElement('span'));   // ό,τι είχε, σβήνει
  let pdf = 0;
  const k = kelyfos(h, { selida: 'meleti', onoma: 'Δοκιμαστικό', ekdosi: 'v1.6', logotypo: 'data:,', logotypoAlt: 'PAGONIS', search: '?ergo=k&akinito=A-1&provoli=3d', pdf: () => pdf++ });
  assert.equal(h.className, 'k-kelyfos');
  assert.deepEqual(domi(h), ['HEADER.k-kelyfos', 'DIV.k-kelyfos-brand', 'IMG.k-kelyfos-logo', 'SPAN.k-kelyfos-onoma',
    'NAV.k-karteles', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'DIV.k-kelyfos-deksia', 'SPAN.k-kelyfos-ekdosi', 'BUTTON.k-btn k-btn--pykno k-kelyfos-pdf']);
  const nav = h.children[1];
  assert.equal(nav.getAttribute('aria-label'), 'Σελίδες');
  assert.deepEqual(nav.children.map(a => [a.textContent, a.dataset.selida, a.getAttribute('aria-current'), a.href]), [
    ['Έλεγχοι', 'elegxoi', null, '/?ergo=k&akinito=A-1'],
    ['3D Κατασκευής', 'kataskevi', null, '/kataskevi.html?ergo=k&akinito=A-1'],
    ['Κάτοψη μελέτης', 'meleti', 'page', '/meleti.html?ergo=k&akinito=A-1'],
    ['Σχέδια άδειας', 'sxedia', null, '/sxedia.html?ergo=k&akinito=A-1'],
    ['Λεπτομέρειες', 'leptomereies', null, '/leptomereies.html?ergo=k&akinito=A-1'],
    ['Ποσοστά', 'xiliosta', null, '/xiliosta.html?ergo=k&akinito=A-1'],
    ['Στατικά', 'statika', null, '/statika.html?ergo=k&akinito=A-1'],
    ['Προμετρήσεις', 'prometriseis', null, '/prometriseis.html?ergo=k&akinito=A-1'],
  ]);
  // στενή οθόνη: μία λέξη της ετικέτας· το πλήρες όνομα μένει στο aria-label και περιέχει τη λέξη (WCAG 2.5.3)
  for (const a of nav.children.filter(x => x.dataset.syntomo)) {
    assert.equal(a.getAttribute('aria-label'), a.textContent);
    assert.ok(a.textContent.split(' ').includes(a.dataset.syntomo.replaceAll('\u00AD', '')), a.textContent);
  }
  assert.equal(k.kartela('elegxoi'), nav.children[0]);
  assert.equal(k.kartela('xyz'), null);
  assert.equal(h.children[0].children[0].alt, 'PAGONIS');
  const b = h.children[2].children[1];
  assert.equal(b.type, 'button');
  b.akroates.click(); assert.equal(pdf, 1);

  // αλλαγή ορόφου στη σελίδα → οι καρτέλες κρατούν τον νέο· άδεια κείμενα κρύβονται
  k.enimerose({ search: '?ergo=k&akinito=A-1&orofos=3', ekdosi: '' });
  assert.equal(k.kartela('elegxoi').href, '/?ergo=k&akinito=A-1&orofos=3');
  assert.equal(h.children[2].children[0].hidden, true);
  assert.equal(h.children[0].children[1].textContent, 'Δοκιμαστικό', 'ό,τι δεν δόθηκε μένει');
});

test('ίδια στοιχεία σε όλες τις σελίδες — διαφέρει μόνο η τονισμένη καρτέλα· χωρίς λογότυπο/PDF δεν φτιάχνονται', () => {
  const doc = pseytikoEggrafo();
  const kefalides = Object.keys(SELIDES).map(selida => { const h = doc.createElement('header'); kelyfos(h, { selida, onoma: 'Χ', pdf() {}, logotypo: 'data:,' }); return h; });
  for (const h of kefalides) assert.deepEqual(domi(h), domi(kefalides[0]));
  const trexousa = h => h.children[1].children.filter(x => x.getAttribute('aria-current') === 'page').map(x => x.dataset.selida);
  assert.deepEqual(kefalides.map(trexousa), Object.keys(SELIDES).map(k => [k]));
  const g = doc.createElement('header');
  kelyfos(g, { selida: 'elegxoi' });
  assert.deepEqual(domi(g), ['HEADER.k-kelyfos', 'DIV.k-kelyfos-brand', 'SPAN.k-kelyfos-onoma', 'NAV.k-karteles', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'A.k-kartela', 'DIV.k-kelyfos-deksia', 'SPAN.k-kelyfos-ekdosi']);
  assert.equal(g.children[0].children[0].hidden, true, 'κενό όνομα κρύβεται');
  assert.throws(() => kelyfos(g, { selida: 'allo' }), /άγνωστη σελίδα/);
  assert.throws(() => kelyfos({}, { selida: 'meleti' }), /στοιχείο-ρίζα/);
});

test('kelyfos.js: καμία καθολική (document/window/location) — το έγγραφο από το ownerDocument', () => {
  const kodikas = readFileSync(new URL('kelyfos.js', PUBLIC), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kodikas, /\b(document|window|location|localStorage|globalThis)\b/);
});

// ---------- CSS ----------
const T = Object.assign({}, ...[...css.matchAll(/:root\{([\s\S]*?)\}/g)].map(m => Object.fromEntries(
  m[1].split(';').map(d => d.split(/:(.*)/s).map(x => x.trim())).filter(([k]) => k.startsWith('--')))));
function xroma(onoma, thema) {
  let v = T[onoma];
  const ld = v?.match(/^light-dark\(\s*(#[0-9a-f]+)\s*,\s*(#[0-9a-f]+)\s*\)$/i);
  if (ld) v = thema === 'fotino' ? ld[1] : ld[2];
  assert.match(v ?? '', /^#[0-9a-f]{6}$/i, `${onoma}: ${v}`);
  return v;
}
const fot = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  .reduce((s, x, i) => s + [0.2126, 0.7152, 0.0722][i] * x, 0);
const antithesi = (a, b) => { const [x, y] = [fot(a), fot(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const kanonas = sel => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.[\]"=()]/g, '\\$&')}\\{([^}]*)\\}`))?.[1] ?? '';

test('CSS κελύφους: ύψος ≤ 56 px, μόνο tokens, αντίθεση (κείμενο ≥ 4.5, εστίαση/τονισμός ≥ 3)', () => {
  const ypsos = parseFloat(T['--kelyfos-ypsos']);
  assert.ok(ypsos >= 44 && ypsos <= 56, `--kelyfos-ypsos ${ypsos}`);
  assert.match(kanonas('.k-kelyfos'), /height:var\(--kelyfos-ypsos\)/);
  const tmima = css.slice(css.indexOf('.k-kelyfos{'));
  assert.doesNotMatch(tmima.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b/i, 'χρώματα μόνο από tokens');
  assert.match(kanonas('.k-kartela[aria-current="page"]'), /border-bottom-color:var\(--sky\)/);
  assert.match(kanonas('.k-kartela:focus-visible'), /var\(--focus\)/);
  for (const thema of ['fotino', 'skoteino']) {
    for (const k of ['--on-sea', '--on-sea-mute']) assert.ok(antithesi(xroma(k, thema), xroma('--sea', thema)) >= 4.5, `${k} σε --sea`);
    for (const k of ['--sky', '--focus']) assert.ok(antithesi(xroma(k, thema), xroma('--sea', thema)) >= 3, `${k} σε --sea (${thema})`);
  }
});

// ---------- Chromium: οι δύο σελίδες, γραφείο και κινητό ----------
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// λογότυπο ίδιων αναλογιών με το πραγματικό (221×160)
const LOGO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="221" height="160"><rect width="221" height="160" fill="#0a2540"/></svg>')}`;
const SELIDA = `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/koino.css"><style>body{margin:0;font-family:var(--font)}main{height:1500px}</style></head>
<body><div id="eisodos" hidden></div><header id="h-elegxoi"></header><main></main><header id="h-meleti"></header>
<script type="module">
import { kelyfos } from '/kelyfos.js';
const o = { onoma: 'Δοκιμή — Παράδειγμα, Υπόδειγμα, Πόλη (πολυκατοικία 5 ορόφων)', ekdosi: 'έκδ. 1.6.0 · 20/12/2026', logotypo: ${JSON.stringify(LOGO)}, logotypoAlt: 'PAGONIS', search: location.search, pdf() {} };
for (const selida of ['elegxoi', 'meleti']) kelyfos(document.getElementById('h-' + selida), { selida, ...o });
window.ETOIMO = true;
</script></body></html>`;

test('Chromium: ίδιο ύψος και ίδια στοιχεία στις δύο σελίδες· στα 375 px οι καρτέλες χωράνε, χωρίς οριζόντια κύλιση', EPILOGES, async () => {
  const riza = mkdtempSync(join(tmpdir(), 'kelyfos-'));
  cpSync(new URL('koino.css', PUBLIC), join(riza, 'koino.css'));
  cpSync(new URL('kelyfos.js', PUBLIC), join(riza, 'kelyfos.js'));
  writeFileSync(join(riza, 'index.html'), SELIDA);
  const s = await anoixeSelida({ publicRiza: riza, vasi: {}, query: '?ergo=dokimi&akinito=A-2-1&orofos=2&provoli=3d' });
  const metra = () => s.trexe(`
    const m = id => { const h = document.getElementById(id), b = h.getBoundingClientRect();
      const r = e => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top - b.top, b: q.bottom - b.top, w: q.width, h: q.height }; };
      return { ypsos: b.height, scroll: h.scrollWidth - h.clientWidth, domi: [...h.querySelectorAll('*')].map(e => e.tagName + '.' + e.className),
        karteles: [...h.querySelectorAll('.k-kartela')].map(a => ({ ...r(a), href: a.getAttribute('href'), trexousa: a.getAttribute('aria-current'),
          orati: getComputedStyle(a).display !== 'none', piso: document.elementFromPoint((a.getBoundingClientRect().left + a.getBoundingClientRect().right) / 2, a.getBoundingClientRect().top + 5) === a })),
        onoma: getComputedStyle(h.querySelector('.k-kelyfos-onoma')).display, pdf: r(h.querySelector('.k-kelyfos-pdf')) }; };
    window.scrollTo(0, 0);
    return { a: m('h-elegxoi'), b: m('h-meleti'), platos: innerWidth, kyliseX: document.documentElement.scrollWidth - document.documentElement.clientWidth };`);
  try {
    await s.perimene('window.ETOIMO');
    for (const [platos, kinito] of [[1400, false], [375, true], [320, true]]) {
      await s.cdp('Emulation.setDeviceMetricsOverride', { width: platos, height: 700, deviceScaleFactor: 1, mobile: kinito });
      const { a, b, platos: p, kyliseX } = await metra();
      const lab = `${platos} px`;
      assert.equal(p, platos, lab);
      assert.equal(a.ypsos, b.ypsos, `${lab}: ίδιο ύψος`);
      assert.ok(a.ypsos <= 56 && a.ypsos >= 44, `${lab}: ύψος ${a.ypsos}`);
      assert.deepEqual(a.domi, b.domi, `${lab}: ίδια στοιχεία`);
      assert.equal(kyliseX, 0, `${lab}: οριζόντια κύλιση`);
      for (const h of [a, b]) {
        assert.equal(h.scroll, 0, `${lab}: η γραμμή ξεχειλίζει`);
        assert.deepEqual(h.karteles.map(k => k.href), ['/?ergo=dokimi&akinito=A-2-1&orofos=2', '/kataskevi.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/meleti.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/sxedia.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/leptomereies.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/xiliosta.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/statika.html?ergo=dokimi&akinito=A-2-1&orofos=2', '/prometriseis.html?ergo=dokimi&akinito=A-2-1&orofos=2']);
        for (const k of h.karteles) {
          assert.ok(k.orati && k.l >= 0 && k.r <= platos, `${lab}: καρτέλα έξω από την οθόνη ${JSON.stringify(k)}`);
          assert.ok(k.w >= (platos <= 360 ? 30 : platos <= 400 ? 36 : 44) && k.h >= 44, `${lab}: στόχος αφής ${k.w}×${k.h}`);
        }
        assert.ok(h.pdf.r <= platos && h.pdf.l >= h.karteles.at(-1).r, `${lab}: το PDF μετά τις καρτέλες, μέσα στην οθόνη`);
      }
      assert.deepEqual([a, b].map(h => h.karteles.map(k => k.trexousa)), [['page', null, null, null, null, null, null, null], [null, null, 'page', null, null, null, null, null]]);
      assert.equal(a.onoma === 'none', platos <= 480, `${lab}: όνομα έργου (${a.onoma})`);
    }
    // sticky: μετά από κύλιση η πρώτη γραμμή μένει πάνω
    const top = await s.trexe(`window.scrollTo(0, 600); await new Promise(r => requestAnimationFrame(r)); return document.getElementById('h-elegxoi').getBoundingClientRect().top;`);
    assert.equal(top, 0, 'sticky');
    assert.deepEqual(s.konsola, []);
  } finally {
    await s.kleise();
    rmSync(riza, { recursive: true, force: true });
  }
});

// ---------- Φάση 2: μενού λογαριασμού και «Ομάδα» ----------
test('μενού λογαριασμού: αρχικά, όνομα, email, «Αποσύνδεση»· άνοιγμα/κλείσιμο με κλικ και Esc, ίδιο και στις δύο σελίδες', () => {
  const doc = pseytikoEggrafo();
  const xtise = selida => { const h = doc.createElement('header'); let exodos = 0; const k = kelyfos(h, { selida, onoma: 'Χ', logariasmos: { onoma: 'Γιώργος Παγώνης', email: 'g@example.org', exodos: () => exodos++ } }); return { h, k, exodos: () => exodos }; };
  const a = xtise('elegxoi'), b = xtise('meleti');
  assert.deepEqual(domi(a.h), domi(b.h));
  const deksia = a.h.children[2];
  const [koumpi, panel] = deksia.children.slice(-2);
  assert.equal(koumpi.className, 'k-kelyfos-logariasmos');
  assert.equal(koumpi.textContent, 'ΓΠ');
  assert.equal(koumpi.getAttribute('aria-label'), 'Λογαριασμός: Γιώργος Παγώνης');
  assert.equal(koumpi.getAttribute('aria-haspopup'), 'true');
  assert.equal(koumpi.getAttribute('aria-controls'), panel.id);
  assert.equal(panel.hidden, true);
  assert.equal(koumpi.getAttribute('aria-expanded'), 'false');
  koumpi.akroates.click();
  assert.equal(panel.hidden, false);
  assert.equal(koumpi.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(panel.children.map(x => x.textContent), ['Γιώργος Παγώνης', 'g@example.org', 'Αποσύνδεση']);
  panel.children[2].akroates.click();
  assert.equal(a.exodos(), 1);
  panel.akroates.keydown({ key: 'Escape' });
  assert.equal(panel.hidden, true, 'Esc κλείνει');
  assert.equal(koumpi.getAttribute('aria-expanded'), 'false');
  koumpi.akroates.click(); koumpi.akroates.click();
  assert.equal(panel.hidden, true, 'δεύτερο κλικ κλείνει');
  // χωρίς όνομα: το email δίνει τα αρχικά· αλλαγή λογαριασμού ενημερώνεται
  a.k.enimerose({ logariasmos: { email: 'maria@example.org' } });
  assert.equal(koumpi.textContent, 'M');
  assert.equal(panel.children[0].hidden, true);
  a.k.enimerose({ logariasmos: { onoma: 'Ελένη', email: 'e@example.org' } });
  assert.equal(koumpi.textContent, 'Ε');
  // χωρίς συνάρτηση εξόδου δεν υπάρχει μενού (ποτέ κουμπί που δεν κάνει τίποτα)
  const c = doc.createElement('header'); kelyfos(c, { selida: 'meleti', logariasmos: { onoma: 'Χ' } });
  assert.ok(!domi(c).some(x => x.includes('k-kelyfos-logariasmos')));
});

test('«Ομάδα»: αναδυόμενη λίστα μελών, μόνο όταν δοθούν μέλη', () => {
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: [{ onoma: 'Α. Παπά', rolos: 'Αρχιτέκτων' }, { onoma: 'Β. Νίκου' }] });
  const [koumpi, panel] = h.children[2].children.slice(1);
  assert.equal(koumpi.textContent, 'Ομάδα');
  const keimena = li => ola(li).map(x => x.textContent).filter(Boolean);
  assert.deepEqual(panel.children.map(keimena), [['ΑΠ', 'Α. Παπά', 'Αρχιτέκτων'], ['ΒΝ', 'Β. Νίκου']], 'χωρίς φωτογραφία: τα αρχικά');
  assert.equal(panel.hidden, true);
  koumpi.akroates.click(); assert.equal(panel.hidden, false);
  const c = doc.createElement('header'); kelyfos(c, { selida: 'elegxoi', omada: [] });
  assert.ok(!domi(c).some(x => x.includes('omada')));
});

test('«Ομάδα»: φωτογραφία 40 px ή αρχικά, όνομα, ρόλος, τηλέφωνο tel:, email mailto:, μόνο με DOM', () => {
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  const FOTO = 'data:image/webp;base64,UklGRg==';
  kelyfos(h, { selida: 'elegxoi', omada: [
    { onoma: 'Όνομα Επώνυμο', rolos: 'Μηχανικός', foto: FOTO, tel: '690 000 0000', email: 'onoma@example.com' },
    { onoma: 'Άλλο Μέλος', foto: 'javascript:alert(1)', tel: 'abc', email: 'όχι email' },
    { onoma: 'Τρίτο', foto: 'http://example.com/a.jpg', tel: '+30 210 000 0000' },
    { rolos: 'χωρίς όνομα' },
  ] });
  const panel = h.children[2].children[2];
  assert.equal(panel.children.length, 3, 'μέλος χωρίς όνομα δεν μπαίνει');
  const [a, b, c] = panel.children;
  assert.equal(a.className, 'k-pop-melos');
  const [img, k] = a.children;
  assert.deepEqual([img.tagName, img.className, img.src, img.width, img.height, img.alt], ['IMG', 'k-pop-av', FOTO, 40, 40, '']);
  assert.deepEqual(k.children.map(x => [x.tagName, x.className, x.textContent, x.href]), [
    ['STRONG', 'k-pop-onoma', 'Όνομα Επώνυμο', undefined], ['SPAN', 'k-pop-rolos', 'Μηχανικός', undefined],
    ['A', 'k-pop-tel', '690 000 0000', 'tel:+306900000000'], ['A', 'k-pop-email', 'onoma@example.com', 'mailto:onoma@example.com']]);
  assert.deepEqual([b.children[0].tagName, b.children[0].textContent, b.children[0].attrs['aria-hidden']], ['SPAN', 'ΑΜ', 'true'], 'javascript: → αρχικά');
  assert.equal(b.children[1].children.length, 1, 'άκυρο τηλέφωνο / email δεν γράφονται');
  assert.equal(c.children[0].tagName, 'SPAN', 'http: (όχι https) → αρχικά');
  assert.equal(c.children[1].children[1].href, 'tel:+302100000000');
  assert.equal(asfalisFoto('https://example.com/a.webp'), 'https://example.com/a.webp');
  assert.equal(asfalisFoto('data:text/html;base64,PGI+'), null);
  assert.equal(mailto('onoma@example.com?subject=x'), null);
  assert.equal(tilefono('123'), null);
  assert.match(css, /\.k-pop-av\{[^}]*width:40px;height:40px;border-radius:50%/);
});

test('CSS: αναδυόμενο κρυφό με [hidden], πάνω από το περιεχόμενο· λογαριασμός ≥ 32 px', () => {
  assert.match(css, /\.k-pop\[hidden\]\{display:none\}/);
  assert.match(css, /\.k-pop\{[^}]*z-index:60/);
  assert.match(css, /\.k-kelyfos-logariasmos\{[^}]*width:32px;height:32px/);
});

test('ένα αναδυόμενο τη φορά: το άνοιγμα του ενός κλείνει το άλλο', () => {
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: [{ onoma: 'Α' }], logariasmos: { onoma: 'Χ Υ', exodos() {} } });
  const [, kO, pO, kL, pL] = h.children[2].children;
  kO.akroates.click(); assert.equal(pO.hidden, false);
  kL.akroates.click();
  assert.equal(pL.hidden, false);
  assert.equal(pO.hidden, true);
  assert.equal(kO.getAttribute('aria-expanded'), 'false', 'το κουμπί του κλεισμένου αναδυόμενου δεν μένει ανοιχτό');
  assert.equal(kL.getAttribute('aria-expanded'), 'true');
});

test('CSS: το αναδυόμενο είναι fixed (δεν κόβεται από το overflow της γραμμής) και χρησιμοποιεί τα σύμβολα του θέματος', () => {
  const pop = css.match(/\.k-pop\{[^}]*\}/)[0];
  assert.match(pop, /position:fixed/);
  assert.doesNotMatch(pop, /#[0-9a-f]{3,6}|rgba\(|var\(--white\)/i, 'καμία σταθερή τιμή / λευκό φόντο');
  for (const v of ['--card', '--ink', '--line', '--sk-3']) assert.ok(pop.includes(`var(${v})`), v);
});

test('Chromium: το ανοιχτό αναδυόμενο φαίνεται (δεν κόβεται από τη γραμμή) και είναι πάνω από το περιεχόμενο', EPILOGES, async () => {
  const riza = mkdtempSync(join(tmpdir(), 'kelyfos-'));
  cpSync(new URL('koino.css', PUBLIC), join(riza, 'koino.css'));
  cpSync(new URL('kelyfos.js', PUBLIC), join(riza, 'kelyfos.js'));
  writeFileSync(join(riza, 'index.html'), SELIDA.replace("{ selida, ...o }", "{ selida, ...o, logariasmos: { onoma: 'Γιώργος Παγώνης', email: 'g@example.org', exodos() {} } }"));
  const s = await anoixeSelida({ publicRiza: riza, vasi: {}, query: '' });
  try {
    await s.perimene('window.ETOIMO');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
    const r = await s.trexe(`
      const h = document.getElementById('h-elegxoi'), k = h.querySelector('.k-kelyfos-logariasmos'), p = h.querySelector('.k-pop');
      k.click(); await new Promise(r => requestAnimationFrame(r));
      const b = p.getBoundingClientRect(), x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2;
      const e = document.elementFromPoint(x, y);
      return { orato: !p.hidden && b.height > 20, mesa: p.contains(e), aria: k.getAttribute('aria-expanded') };`);
    assert.deepEqual(r, { orato: true, mesa: true, aria: 'true' });
    assert.deepEqual(s.konsola, []);
  } finally {
    await s.kleise();
    rmSync(riza, { recursive: true, force: true });
  }
});

test('anoiximoMeletis (σελίδα ελέγχων, απόφαση 21/12): η καρτέλα «Κάτοψη μελέτης» ανοίγει το παράθυρο ακινήτων· Ctrl / ⌘ / Shift / μεσαίο = ο σύνδεσμος', () => {
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  let anoixe = 0;
  const k = kelyfos(h, { selida: 'elegxoi', search: '?ergo=k', anoiximoMeletis: () => anoixe++ });
  const m = k.kartela('meleti'), el = k.kartela('elegxoi');
  assert.equal(m.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(m.href, '/meleti.html?ergo=k', 'ο σύνδεσμος μένει (νέα καρτέλα, αντιγραφή)');
  assert.equal(el.akroates.click, undefined, 'η τρέχουσα καρτέλα δεν αλλάζει');
  const klik = (pedia = {}) => { const e = { button: 0, prevented: false, preventDefault() { e.prevented = true; }, ...pedia }; m.akroates.click(e); return e; };
  assert.equal(klik().prevented, true);
  assert.equal(anoixe, 1);
  for (const p of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    assert.equal(klik(p).prevented, false, JSON.stringify(p));
  }
  assert.equal(anoixe, 1);
  // χωρίς την επιλογή (π.χ. στη σελίδα μελέτης) τίποτα δεν αλλάζει
  const g = doc.createElement('header');
  const k2 = kelyfos(g, { selida: 'elegxoi', anoiximoMeletis: 'όχι συνάρτηση' });
  assert.equal(k2.kartela('meleti').getAttribute('aria-haspopup'), null);
  assert.equal(k2.kartela('meleti').akroates.click, undefined);
  const g2 = doc.createElement('header');
  const k3 = kelyfos(g2, { selida: 'meleti', anoiximoMeletis: () => anoixe++ });
  assert.equal(k3.kartela('meleti').getAttribute('aria-haspopup'), null, 'στη μελέτη η καρτέλα είναι η τρέχουσα');
});
