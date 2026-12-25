// ΣΕΛ-MOD-03 (#104, βήμα 3): το public/v3/katastaseis.js δίνει ΑΚΡΙΒΩΣ ό,τι και τα STN / chip / WR / worst / dot της σελίδας ελέγχων.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { meEntono } from './entono_selidas.mjs';
import { SOVAROTITA, STN, WR, chip, dot, simataSynopsis, worst } from '../../public/v3/katastaseis.js';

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

// --- ΣΕΛ-MOD-04 (#104, βήμα 4): simataSynopsis, με τους ορόφους ως παράμετρο αντί για το καθολικό E.orofoi
/** Η simataSynopsis της σελίδας, με E = {orofoi} (ή null, όταν η σελίδα πάψει να την ορίζει). */
function synopsiSelidas() {
  const sov = SELIDA.match(/^const SOVAROTITA = .*;$/m)?.[0];
  const f = SELIDA.match(/^function simataSynopsis\(v\) \{\n[\s\S]*?\n\}$/m)?.[0];
  const k = ['esc', 'md', 'STN'].map(n => SELIDA.match(new RegExp(`^const ${n} = .*;$`, 'm'))?.[0] ?? null);
  if (!sov || !f || k.some(x => x === null)) return null;
  return new Function('E', `${k.join('\n')}\n${sov}\n${f}\nreturn { SOVAROTITA, simataSynopsis };`);
}

const OROFOI = [{ f: 0, name: 'Ισόγειο' }, { f: 1, name: '1ος' }, { f: 2, name: '2ος' }];
const PROTASEIS = [
  {},
  { headline: 'Δόμηση **εντάξει** · κάλυψη 60 %' },
  { headline: '<b> & "x"', plot: { st: 'warn' } },
  { headline: 'Α', plot: { st: 'fail', badge: 'Ρυμοτομία <!>' } },
  { plot: {} },
  { orofoi: { 0: { st: 'ok' }, 1: { st: 'ok' } } },
  { orofoi: { 0: { st: 'warn' }, 1: { st: 'fail', badge: 'Ύψος' }, 2: { st: 'fail' } } },
  { orofoi: { 0: { st: 'info' }, 2: { st: 'warn', badge: 'Εμβαδό & όψη' } } },
  { orofoi: { 0: { st: 'άγνωστο' }, 1: { st: 'ok' } } },
  { orofoi: { 0: {}, 5: { st: 'fail' } } },
  { headline: 'Χ · Ψ', plot: { st: 'ok' }, orofoi: { 1: { st: 'warn' }, 2: { st: 'warn' } } },
];

test('simataSynopsis: ίδιο HTML με τη σελίδα (public/index.html), με τους ορόφους ως παράμετρο', () => {
  const ftiaxe = synopsiSelidas();
  if (!ftiaxe) { assert.ok(/katastaseis\.js/.test(SELIDA), 'η σελίδα δεν την ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const orofoi of [OROFOI, [], OROFOI.slice(1)]) {
    const S = ftiaxe({ orofoi });
    assert.deepEqual(SOVAROTITA, S.SOVAROTITA);
    for (const v of PROTASEIS) assert.equal(simataSynopsis(v, orofoi), meEntono(S.simataSynopsis(v)), JSON.stringify(v));
  }
});

test('simataSynopsis: ο χειρότερος όροφος με «+N»· όλοι εντάξει ⇒ ένα σήμα', () => {
  assert.match(simataSynopsis(PROTASEIS[6], OROFOI), /s-fail.*1ος: Ύψος · \+1 όροφοι/);
  assert.match(simataSynopsis(PROTASEIS[5], OROFOI), /Όλοι οι όροφοι: εντάξει/);
  assert.equal(simataSynopsis({}, undefined), '<span></span>', 'χωρίς ορόφους: μόνο η (κενή) πρόταση');
});
