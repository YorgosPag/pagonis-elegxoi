// koino.css — tokens ίδια με τις σελίδες, αντίθεση ≥ 4.5:1 (WCAG 2.2 §1.4.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ana = (p) => readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8');
const css = ana('koino.css');

function tokens(block) {
  const t = {};
  for (const d of block.split(';')) {
    const i = d.indexOf(':');
    if (i < 0) continue;
    const k = d.slice(0, i).trim();
    if (k.startsWith('--')) t[k] = d.slice(i + 1).trim();
  }
  return t;
}
const rootSelidas = (html) => tokens(html.match(/:root\{color-scheme:light dark;([\s\S]*?)\}/)[1]);
const blocks = [...css.matchAll(/:root\{([\s\S]*?)\}/g)].map((m) => tokens(m[1]));
const T = Object.assign({}, ...blocks);

function xroma(onoma, thema) {
  let v = T[onoma];
  for (let n = 0; n < 5 && v?.startsWith('var('); n++) v = T[v.slice(4, -1).trim()];
  const ld = v?.match(/^light-dark\(\s*(#[0-9a-f]+)\s*,\s*(#[0-9a-f]+)\s*\)$/i);
  if (ld) v = thema === 'fotino' ? ld[1] : ld[2];
  assert.match(v ?? '', /^#[0-9a-f]{6}$/i, `${onoma}: ${v}`);
  return v;
}
function fotinotita(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function antithesi(a, b) {
  const [l1, l2] = [fotinotita(a), fotinotita(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test('το πρώτο :root του koino.css είναι ίδιο με των index.html και meleti.html', () => {
  for (const p of ['index.html', 'meleti.html']) {
    assert.deepEqual(blocks[0], rootSelidas(ana(p)), p);
  }
});

test('η αντίθεση μετριέται σωστά (μαύρο/λευκό = 21)', () => {
  assert.equal(Math.round(antithesi('#000000', '#ffffff')), 21);
});

const ZEVGARIA = [
  ['--ink', '--bg'], ['--ink', '--card'], ['--ink', '--panel'], ['--ink', '--paper'], ['--ink', '--hover'],
  ['--mute', '--bg'], ['--mute', '--card'], ['--mute', '--panel'],
  ['--okc', '--okb'], ['--wac', '--wab'], ['--fac', '--fab'], ['--inc', '--inb'],
  ['--on-orange', '--orange'], ['--on-orange', '--orange-hover'],
  ['--white', '--danger'], ['--on-sea', '--sea'], ['--on-sea-mute', '--sea'],
];
for (const thema of ['fotino', 'skoteino']) {
  test(`αντίθεση κειμένου ≥ 4.5:1 — ${thema}`, () => {
    for (const [k, f] of ZEVGARIA) {
      const r = antithesi(xroma(k, thema), xroma(f, thema));
      assert.ok(r >= 4.5, `${k} σε ${f} (${thema}): ${r.toFixed(2)}`);
    }
  });
}

test('το πατημένο κουμπί ξεχωρίζει από το μη πατημένο (WCAG 1.4.11, ≥ 3:1)', () => {
  const kanonas = css.match(/\.k-btn\[aria-pressed="true"\]\{([^}]*)\}/)[1];
  assert.match(kanonas, /border-color:var\(--sky\)/);
  assert.match(kanonas, /box-shadow:inset 0 0 0 1px var\(--sky\)/);
  const r = antithesi(xroma('--sky', 'skoteino'), xroma('--card', 'skoteino'));
  assert.ok(r >= 3, `--sky σε --card (σκοτεινό): ${r.toFixed(2)}`);
  const f = antithesi(xroma('--sea', 'fotino'), xroma('--card', 'fotino'));
  assert.ok(f >= 3, `--sea σε --card (φωτεινό): ${f.toFixed(2)}`);
});

test('τα κουμπιά χρησιμοποιούν μόνο tokens και έχουν ορατή εστίαση', () => {
  const kanones = css.slice(css.indexOf('.k-btn{')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kanones.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b/i);
  assert.match(css, /\.k-btn:focus-visible\{[^}]*var\(--focus\)/);
  assert.match(css, /\.k-btn\{[^}]*min-height:var\(--touch\)/);
});

test('καμία σελίδα δεν ορίζει δικό της .btn ή .k-btn', () => {
  for (const p of ['index.html', 'meleti.html', 'fortotis.css']) {
    assert.doesNotMatch(ana(p), /(^|[\s,}])\.(k-)?btn[\s{.:,[]/m, p);
  }
});

// ---- ADR-0020: τα χειρόγραφα css παίρνουν μορφή μόνο από tokens ----
test('επιλογή σε λίστα: το ίδιο «πατημένο» με τα κουμπιά (ADR-0020)', () => {
  assert.match(css, /\.k-epilogi\[aria-selected="true"\]\{background:var\(--sea\);color:var\(--on-sea\);box-shadow:inset 0 0 0 1px var\(--sky\)\}/);
});

test('anazitisi, fortotis, platos: κανένα μέγεθος, γωνία, βάρος ή χρώμα με το χέρι (ADR-0020)', () => {
  for (const p of ['anazitisi.css', 'fortotis.css', 'platos.css']) {
    const k = ana(p).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(k, /#[0-9a-f]{3,8}\b(?=[^{}]*\})|rgba?\(/i, `${p}: χρώμα`);
    assert.doesNotMatch(k, /font(-size)?:[^;}]*\d(px|rem)/, `${p}: μέγεθος`);
    assert.doesNotMatch(k, /border-radius:[^;}]*\dpx/, `${p}: γωνία`);
    assert.doesNotMatch(k, /font-weight:\d/, `${p}: βάρος`);
  }
});

// ---- Φάση 2: segmented, chip, καρτέλες, πάνελ, σήμα, πίνακας ----
const fasi2 = css.slice(css.indexOf('/* ---- 5.')).replace(/\/\*[\s\S]*?\*\//g, '');

test('φάση 2: μόνο tokens, κανένα hex στα νέα συστατικά', () => {
  assert.ok(fasi2.length > 500);
  assert.doesNotMatch(fasi2.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b/i);
});

test('φάση 2: κάθε διαδραστικό συστατικό έχει ορατή εστίαση', () => {
  for (const k of ['.k-seg-epilogi', '.k-chip', '.k-tab']) {
    assert.ok(fasi2.includes(`${k}:focus-visible{outline:3px solid var(--focus)`), k);
  }
});

test('φάση 2: «επιλεγμένο» και «σήμα» ξεχωρίζουν και χωρίς χρώμα (WCAG 1.4.1)', () => {
  assert.match(fasi2, /\.k-seg-epilogi\[aria-checked="true"\]::before,[^{]*\{content:"\\2713"\}/);
  assert.match(fasi2, /\.k-chip\[aria-pressed="true"\]::before\{content:"\\2713"\}/);
  for (const m of ['ok', 'prosoxi', 'sfalma']) assert.match(fasi2, new RegExp(`\\.k-sima--${m}::before\\{content:"`));
  assert.match(fasi2, /\.k-tab\[aria-selected="true"\]\{[^}]*border-bottom-color/);
});

test('φάση 2: ύψη — επιφάνεια εργασίας ≤ 40 px, αφή ≥ 44 px (WCAG 2.2 §2.5.8)', () => {
  for (const m of fasi2.matchAll(/min-height:(\d+)px/g)) assert.ok(Number(m[1]) <= 40, m[0]);
  for (const k of ['.k-seg-epilogi', '.k-chip', '.k-tab']) {
    assert.ok(fasi2.includes(`@media (pointer:coarse){${k}{min-height:var(--touch)}}`), k);
  }
});

test('φάση 2: πυκνότητα πίνακα 48 / 32 / 24 px (Carbon)', () => {
  assert.match(fasi2, /\.k-pinakas td,\.k-pinakas th\{height:48px/);
  assert.match(fasi2, /data-pykn="simpagis"\] td[^{]*\{height:32px\}/);
  assert.match(fasi2, /data-pykn="pykni"\] td[^{]*\{height:24px/);
});

test('ADR-0020 §4: επιλεγμένη σειρά πίνακα — κείμενο ≥ 4.5:1, γραμμή ≥ 3:1 πάνω στο --hover', () => {
  assert.match(css, /tr\[aria-selected="true"\]\{background:var\(--hover\)\}/);
  assert.match(css, /tr\[aria-selected="true"\]>:first-child\{box-shadow:inset 3px 0 0 var\(--focus\)\}/);
  for (const thema of ['fotino', 'skoteino']) {
    assert.ok(antithesi(xroma('--ink', thema), xroma('--hover', thema)) >= 4.5, `--ink ${thema}`);
    assert.ok(antithesi(xroma('--focus', thema), xroma('--hover', thema)) >= 3, `--focus ${thema}`);
  }
});

/** Βάρη εκτός ADR-0020 §1 σε κώδικα: ιδιότητα font-weight / fontWeight, χαρακτηριστικό SVG, συντομογραφία font, tokens light / bold. */
function lathosVari(k) {
  const v = [];
  for (const m of k.matchAll(/font-?weight['"]?\s*:\s*['"]?([^;,}'"`\n]*)/gi)) {
    if (!/^(400|600|var\(--fw-(regular|semibold)\)|inherit)(\s*!important)?$/.test(m[1].trim())) v.push(m[0]);
  }
  for (const m of k.matchAll(/font-weight\s*=\s*\\?["']?([^\s"'\\>]*)/gi)) {
    if (!/^(400|600|inherit)$/.test(m[1])) v.push(m[0]);
  }
  for (const m of k.matchAll(/(?<![\w-])font['"]?\s*:\s*['"`]?([^;}'"`\n]*)/g)) {
    // αριθμός χωρίς μονάδα που δεν είναι διάστιχο (/1.2) = βάρος
    const varos = m[1].replace(/var\([^)]*\)/g, ' ').match(/(?<![\w./-])(?:bold(?:er)?|lighter|\d+)(?![\w.%-])/gi) ?? [];
    if (varos.some((x) => x !== '400' && x !== '600')) v.push(m[0]);
  }
  // καμβάς: ανάθεση g.font = …, ή σταθερά με ολόκληρη τη γραμματοσειρά ('600 40px Inter')· το μέγεθος μπορεί να είναι έκφραση,
  // άρα βάρος λογαριάζεται μόνο εκατοντάδα χωρίς μονάδα ή λέξη
  for (const m of k.matchAll(/\.font\s*=(?!=)\s*([^;\n]*)|=\s*['"`]((?:italic\s+)?(?:bold(?:er)?|lighter|\d+)\s+[\d.]+px[^;\n]*)/g)) {
    const varos = (m[1] ?? m[2]).match(/(?<![\w./#-])(?:bold(?:er)?|lighter|[1-9]00)(?![\w.%-])/gi) ?? [];
    if (varos.some((x) => x !== '400' && x !== '600')) v.push(m[0]);
  }
  return [...v, ...(k.match(/--fw-(?:light|bold)/g) ?? [])];
}

test('ADR-0020 §1: ο έλεγχος των βαρών πιάνει κάθε μορφή', () => {
  for (const k of ['font: 700 12px/1.2 Inter', "font: '700 12px/1.2 Inter'", 'font:italic 500 var(--fs-xs) var(--font)', 'font:bold 12px Inter',
    'font-weight: 500', 'font-weight:300', 'font-weight:800;', "fontWeight: '900'", 'fontWeight: 700,', 'font-weight:bolder', 'font:var(--fw-bold) 12px Inter',
    '<text font-weight="700">', "<text font-weight='bold'>", '<text font-weight="500" x="0">',
    "g.font = '700 44px Inter';", 'x.font = `${v ? 800 : 600} ${v ? 46 : 36}px Inter`;', 'g.font = `bold ${n}px Inter`;', "const GRAMMATA = '500 40px Inter';"]) {
    assert.notDeepEqual(lathosVari(k), [], k);
  }
  for (const k of ['font:var(--fw-semibold) var(--fs-xs)/1.2 var(--font)', "font: '600 12px/1.4 Inter'", 'font:400 12px/18px Inter', "font: 'inherit'",
    'font:var(--fs-sm) var(--font)', 'font-weight:600', 'font-weight:var(--fw-regular)', "fontWeight: 'var(--fw-semibold)'", 'font-weight:inherit}',
    '<text font-weight="600" fill="#fff">', '<text font-weight="400">',
    "g.font = '600 44px Inter';", 'g.font = `600 ${n > 6 ? 19 : 24}px Inter`;', 'g.font = `${m}px sans-serif`;', "const GRAMMATA = '600 40px Inter';", 'g.font = GRAMMATA;']) {
    assert.deepEqual(lathosVari(k), [], k);
  }
});

test('ADR-0020 §1: δύο βάρη γραμμάτων — μόνο 400 / 600 (ή τα tokens τους, ή inherit) στα modules', () => {
  const v3 = readdirSync(new URL('../../public/v3/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `v3/${f}`);
  const rizas = readdirSync(new URL('../../public/', import.meta.url)).filter((f) => f.endsWith('.js'));
  for (const f of [...v3, ...rizas]) assert.deepEqual(lathosVari(ana(f)), [], f);
});

test('ADR-0020 §1: δύο βάρη γραμμάτων και στους κανόνες του koino.css (τα tokens του :root μένουν όπως στις σελίδες)', () => {
  const kanones = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\{[\s\S]*?\}/g, '').replace(/@font-face\{[^}]*\}/g, ''); // @font-face: εύρος βαρών του αρχείου
  assert.match(kanones, /\.k-seg-epilogi\[aria-checked="true"\]/);
  assert.deepEqual(lathosVari(kanones), []);
});

test('ADR-0020 §1: το έντονο κείμενο των modules έχει την κλάση k-entono, με βάρος 600', () => {
  assert.match(ana('koino.css'), /^\.k-entono\{font-weight:var\(--fw-semibold\)\}$/m);
  for (const f of readdirSync(new URL('../../public/v3/', import.meta.url)).filter((x) => x.endsWith('.js'))) {
    assert.doesNotMatch(ana(`v3/${f}`), /<(?:b|strong)>/, `${f}: σκέτο <b> παίρνει 700 από τον browser`);
  }
});

test('φάση 2: το πάνελ κρύβει το σώμα όταν είναι κλειστό, η κεφαλίδα μένει', () => {
  assert.match(fasi2, /\.k-pane\[data-anoikto="false"\] \.k-pane-soma\{display:none\}/);
  assert.doesNotMatch(fasi2, /\.k-pane-kefali\{[^}]*display:none/);
});

test('φάση 2: αντίθεση των σημάτων ≥ 4.5:1 σε φωτεινό και σκοτεινό (ήδη στα ζεύγη)', () => {
  for (const thema of ['fotino', 'skoteino']) {
    for (const [k, f] of [['--okc', '--okb'], ['--wac', '--wab'], ['--fac', '--fab'], ['--inc', '--inb'], ['--mute', '--panel']]) {
      assert.ok(antithesi(xroma(k, thema), xroma(f, thema)) >= 4.5, `${k}/${f} ${thema}`);
    }
  }
});
