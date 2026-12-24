// ΣΕΛ-MOD-03 (#104, βήμα 3): το public/v3/katastaseis.js δίνει ΑΚΡΙΒΩΣ ό,τι και τα STN / chip / WR / worst / dot της σελίδας ελέγχων.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { STN, WR, chip, dot, worst } from '../../public/v3/katastaseis.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const ONOMATA = ['esc', 'STN', 'chip', 'WR', 'worst', 'dot'];

/** Οι ορισμοί της σελίδας (ή null, όταν η σελίδα πάψει να τους έχει: τότε κάνει import το module). */
function tisSelidas() {
  const k = ONOMATA.map(n => SELIDA.match(new RegExp(`^const ${n} = .*;$`, 'm'))?.[0] ?? null);
  if (k.some(x => x === null)) return null;
  return new Function(`${k.join('\n')}\nreturn { ${ONOMATA.join(', ')} };`)();
}

const KATASTASEIS = ['ok', 'warn', 'fail', 'info', 'na', '', 'άγνωστο', undefined];
const KEIMENA = ['Εντάξει', '<b>&"\'', '', 12.5, 'Όροφος 1: Δεν περνά'];

test('ίδια αποτελέσματα με τα STN / chip / WR / worst / dot της σελίδας (public/index.html)', () => {
  const S = tisSelidas();
  if (!S) { assert.ok(/katastaseis\.js/.test(SELIDA), 'η σελίδα δεν τα ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  assert.deepEqual(STN, S.STN);
  assert.deepEqual(WR, S.WR);
  for (const s of KATASTASEIS) for (const t of KEIMENA) assert.equal(chip(s, t), S.chip(s, t), `chip(${s}, ${t})`);
  for (const s of KATASTASEIS) {
    assert.equal(dot(s), S.dot(s), `dot(${s})`);
    for (const t of KEIMENA) assert.equal(dot(s, t), S.dot(s, t), `dot(${s}, ${t})`);
  }
  for (const a of [[], ['ok'], ['ok', 'warn'], ['info', 'na'], ['warn', 'fail', 'ok'], ['ok', 'ok', 'info'], ['fail', 'fail']])
    assert.equal(worst(a), S.worst(a), `worst(${a})`);
});

test('worst: δεν περνά > προσοχή > εντάξει· info / na δεν μετρούν', () => {
  assert.equal(worst(['ok', 'fail', 'warn']), 'fail');
  assert.equal(worst(['ok', 'warn', 'info']), 'warn');
  assert.equal(worst(['info', 'na']), '');
  assert.equal(worst([]), '');
});

test('chip / dot: το κείμενο περνά από esc· dot μόνο για κατάσταση με βάρος', () => {
  assert.equal(chip('fail', '<x>'), '<span class="chip s-fail">&lt;x&gt;</span>');
  assert.equal(dot('warn'), '<span class="dot d-warn" title="Προσοχή" aria-label="Προσοχή"></span>');
  assert.equal(dot('ok', 'Α & Β'), '<span class="dot d-ok" title="Α &amp; Β" aria-label="Εντάξει"></span>');
  assert.equal(dot('info'), '');
  assert.equal(dot('na', 'κάτι'), '');
});

test('καθαρό module: χωρίς DOM, δίκτυο ή κατάσταση· import μόνο σχετικό μέσα στο v3', () => {
  const k = readFileSync(new URL('../../public/v3/katastaseis.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(k, /\b(document|window|localStorage|fetch|import\s*\()/);
  for (const [, p] of k.matchAll(/from\s+'([^']+)'/g)) assert.match(p, /^\.\//);
});
