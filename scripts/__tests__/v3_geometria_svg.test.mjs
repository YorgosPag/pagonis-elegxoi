// ΣΕΛ-MOD-02 (#104, βήμα 2): το public/v3/geometria_svg.js δίνει ΑΚΡΙΒΩΣ ό,τι και οι pt / pd / ld / fl / fsz της σελίδας ελέγχων.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fl, fsz, ld, pd, pt } from '../../public/v3/geometria_svg.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const ONOMATA = ['pt', 'pd', 'ld', 'fl', 'fsz'];

/** Οι ορισμοί της σελίδας (ή null, όταν η σελίδα πάψει να τους έχει: τότε κάνει import το module). */
function tisSelidas() {
  const k = ONOMATA.map(n => SELIDA.match(new RegExp(`^const ${n} = .*;$`, 'm'))?.[0] ?? null);
  if (k.some(x => x === null)) return null;
  return new Function(`${k.join('\n')}\nreturn { ${ONOMATA.join(', ')} };`)();
}

const SIMEIA = [[0, 0], [1.5, 2.25], [-3, -4.125], [1e-7, 12345.678], [0, -0]];
const POLYGONA = [[[0, 0]], [[0, 0], [4, 0], [4, 3]], [[1.25, -2], [3.5, 7.75], [-1, 0], [0, 0.1]]];
const EPIPEDA = [[0, 0], [0, 0, 1, 1], [1.5, -2, 3, 4.25, -5, 0], [0, 0, 1]];
const KOUTIA = [[{}, 'Α1'], [{ wh: [4, 3] }, 'Κουζίνα'], [{ wh: [0.5, 0.4] }, 'ΧΩΛ'], [{ wh: [20, 10] }, 'Σ'],
  [{ wh: [3, 0.2] }, 'WC'], [{ wh: [2.6, 1] }, 12.5], [{ wh: [1, 1] }, '']];

test('ίδια αποτελέσματα με τις pt / pd / ld / fl / fsz της σελίδας (public/index.html)', () => {
  const S = tisSelidas();
  if (!S) { assert.ok(/geometria_svg\.js/.test(SELIDA), 'η σελίδα δεν τις ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const s of SIMEIA) assert.equal(pt(s), S.pt(s), `pt(${s})`);
  for (const p of POLYGONA) {
    assert.equal(pd(p), S.pd(p), `pd(${JSON.stringify(p)})`);
    assert.equal(ld(p), S.ld(p), `ld(${JSON.stringify(p)})`);
  }
  for (const e of EPIPEDA) assert.equal(fl(e), S.fl(e), `fl(${e})`);
  for (const [o, t] of KOUTIA) assert.equal(fsz(o, t), S.fsz(o, t), `fsz(${JSON.stringify(o)}, ${t})`);
});

test('pt / pd / ld: y με αντίθετο πρόσημο (σχέδιο y↑ → SVG y↓)', () => {
  assert.equal(pt([2, 3]), '2 -3');
  assert.equal(pd([[0, 0], [4, 0], [4, 3]]), 'M0 0L4 0L4 -3Z');
  assert.equal(ld([[0, 0], [4, 0], [4, 3]]), 'M0 0L4 0L4 -3');
});

test('fl: επίπεδος πίνακας = ίδιο αποτέλεσμα με το ld των ζευγών', () => {
  assert.equal(fl([0, 0, 4, 0, 4, 3]), ld([[0, 0], [4, 0], [4, 3]]));
  assert.equal(fl([1.5, -2]), 'M1.5 2');
});

test('fsz: όρια 0,14–0,5 μ. και κείμενο με 3 δεκαδικά', () => {
  assert.equal(fsz({ wh: [20, 10] }, 'Σ'), '0.500');
  assert.equal(fsz({ wh: [0.2, 0.2] }, 'Πολύ μεγάλο όνομα'), '0.140');
  assert.equal(fsz({ wh: [1.2, 3] }, 'ΑΒΓΔ'), (1.2 / (4 * .6)).toFixed(3), 'το πλάτος ορίζει το μέγεθος');
  assert.equal(fsz({ wh: [5, 1] }, 'Α'), '0.300', 'το ύψος ορίζει το μέγεθος (30 %)');
  assert.equal(fsz({}, 'ΑΒ'), '0.500', 'χωρίς wh: κουτί 2 × 2 μ.');
});

test('καθαρό module: χωρίς DOM, δίκτυο ή κατάσταση', () => {
  const k = readFileSync(new URL('../../public/v3/geometria_svg.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(k, /\b(document|window|localStorage|fetch|import\s*\()/);
});
