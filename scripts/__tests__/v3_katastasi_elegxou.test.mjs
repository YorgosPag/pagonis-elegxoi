// ΣΕΛ-MOD-03 (#104, βήμα 3): το public/v3/katastasi_elegxou.js δίνει ΑΚΡΙΒΩΣ ό,τι και τα STN / chip της σελίδας ελέγχων.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { esc } from '../../public/v3/morfopoiisi.js';
import { STN, chip } from '../../public/v3/katastasi_elegxou.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

/** Οι ορισμοί της σελίδας (ή null, όταν η σελίδα πάψει να τους έχει: τότε κάνει import το module). */
function tisSelidas() {
  const stn = SELIDA.match(/^const STN = .*;$/m)?.[0] ?? null;
  const chipDef = SELIDA.match(/^const chip = .*;$/m)?.[0] ?? null;
  if (stn === null || chipDef === null) return null;
  return new Function('esc', `${stn}\n${chipDef}\nreturn { STN, chip };`)(esc);
}

const ZEYGI = [['ok', 'Εντάξει'], ['warn', 'Δ1'], ['fail', '<script>alert(1)</script>'], ['info', ''], ['na', `"διπλά" & 'μονά'`]];

test('ίδια αποτελέσματα με τα STN / chip της σελίδας (public/index.html)', () => {
  const S = tisSelidas();
  if (!S) { assert.ok(/katastasi_elegxou\.js/.test(SELIDA), 'η σελίδα δεν τα ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  assert.deepEqual(STN, S.STN);
  for (const [s, t] of ZEYGI) assert.equal(chip(s, t), S.chip(s, t), `chip(${s}, ${t})`);
});

test('STN: πέντε καταστάσεις, [σύμβολο, ετικέτα]', () => {
  assert.deepEqual(Object.keys(STN), ['ok', 'warn', 'fail', 'info', 'na']);
  for (const v of Object.values(STN)) assert.equal(v.length, 2);
  assert.deepEqual(STN.fail, ['✗', 'Δεν περνά']);
});

test('chip: HTML span με κλάση κατάστασης, κείμενο μέσα από esc', () => {
  assert.equal(chip('ok', 'Εντάξει'), '<span class="chip s-ok">Εντάξει</span>');
  assert.equal(chip('fail', '<b>x</b>'), '<span class="chip s-fail">&lt;b&gt;x&lt;/b&gt;</span>');
});

test('καθαρό module: χωρίς DOM, δίκτυο ή κατάσταση', () => {
  const k = readFileSync(new URL('../../public/v3/katastasi_elegxou.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(k, /\b(document|window|localStorage|fetch|import\s*\()/);
});
