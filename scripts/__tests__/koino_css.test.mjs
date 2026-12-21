// #116 φάση 1: koino.css — tokens ίδια με τις σελίδες, αντίθεση ≥ 4.5:1 (WCAG 2.2 §1.4.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
  ['--white', '--danger'], ['--on-sea', '--sea'],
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
  const kanones = css.slice(css.indexOf('.k-btn{'));
  assert.doesNotMatch(kanones.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b/i);
  assert.match(css, /\.k-btn:focus-visible\{[^}]*var\(--focus\)/);
  assert.match(css, /\.k-btn\{[^}]*min-height:var\(--touch\)/);
});

test('καμία σελίδα δεν ορίζει δικό της .btn ή .k-btn', () => {
  for (const p of ['index.html', 'meleti.html', 'fortotis.css']) {
    assert.doesNotMatch(ana(p), /(^|[\s,}])\.(k-)?btn[\s{.:,[]/m, p);
  }
});
