// ΣΕΛ-MOD-01 (#104, βήμα 1): το public/v3/morfopoiisi.js δίνει ΑΚΡΙΒΩΣ ό,τι και οι esc / md / fmt της σελίδας ελέγχων.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { meEntono } from './entono_selidas.mjs';
import { esc, fmt, md } from '../../public/v3/morfopoiisi.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

/** Οι ορισμοί της σελίδας (ή null, όταν η σελίδα πάψει να τους έχει: τότε κάνει import το module). */
function tisSelidas() {
  const orismos = onoma => SELIDA.match(new RegExp(`^const ${onoma} = .*;$`, 'm'))?.[0] ?? null;
  const k = ['esc', 'md', 'fmt'].map(orismos);
  if (k.some(x => x === null)) return null;
  return new Function(`${k.join('\n')}\nreturn { esc, md, fmt };`)();
}

const KEIMENA = ['', 'απλό', 'a & b', '<script>alert(1)</script>', `"διπλά" και 'μονά'`, '**έντονο** και **άλλο**',
  '**χωρίς κλείσιμο', '****', '**<i>x</i>**', 0, 12.5, null, undefined, '&amp;'];
const ARITHMOI = [[0], [1234.5], [-0.005], [1e6, 0], [3.14159, 3], ['12.3'], [NaN], [1 / 3, 1], [99.995], [-1234567.891, 2]];

test('ίδια αποτελέσματα με τις esc / md / fmt της σελίδας (public/index.html)', () => {
  const S = tisSelidas();
  if (!S) { assert.ok(/morfopoiisi\.js/.test(SELIDA), 'η σελίδα δεν τις ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const k of KEIMENA) {
    assert.equal(esc(k), S.esc(k), `esc(${String(k)})`);
    assert.equal(md(k), meEntono(S.md(k)), `md(${String(k)})`);
  }
  for (const a of ARITHMOI) assert.equal(fmt(...a), S.fmt(...a), `fmt(${a.join(', ')})`);
});

test('esc: οι πέντε χαρακτήρες της HTML, τίποτε άλλο', () => {
  assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(esc('Ελληνικά 123 · €'), 'Ελληνικά 123 · €');
  assert.equal(esc(null), 'null');
});

test('md: μόνο **έντονο**, πάντα μετά το esc (καμία ετικέτα από το κείμενο)', () => {
  assert.equal(md('Το **Δ1** δεν περνά'), 'Το <b class="k-entono">Δ1</b> δεν περνά');
  assert.equal(md('**<img src=x onerror=1>**'), '<b class="k-entono">&lt;img src=x onerror=1&gt;</b>');
  assert.equal(md('*πλάγια* μένουν'), '*πλάγια* μένουν');
});

test('fmt: ελληνική μορφή, σταθερά δεκαδικά', () => {
  assert.equal(fmt(1234.5), '1.234,50');
  assert.equal(fmt(1234567, 0), '1.234.567');
  assert.equal(fmt(0.125, 1), '0,1');
  assert.equal(fmt('7'), '7,00');
});

test('καθαρό module: χωρίς DOM, δίκτυο ή κατάσταση', () => {
  const k = readFileSync(new URL('../../public/v3/morfopoiisi.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(k, /\b(document|window|localStorage|fetch|import\s*\()/);
});
