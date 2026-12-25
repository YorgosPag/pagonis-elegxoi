// ΥΛΙΚΑ-ΚΟΙΝΑ-01: μία πηγή για την αδιαφάνεια του τζαμιού και το χρώμα χωρίς υλικό.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ADIAFANEIA_TZAMIOU, XROMA_XORIS_YLIKO } from '../../public/v3/stathera_ylikou.js';

const V3 = new URL('../../public/v3/', import.meta.url);
const KATANALOTES = ['pyrinas.js', 'realistiki.js', 'emfanisi.js', 'koufomata3d.js', 'gemisma.js', 'parathyro_apomonosis.js'];
const keimeno = f => readFileSync(new URL(f, V3), 'utf8');

test('οι τιμές μένουν ίδιες: η όψη δεν αλλάζει', () => {
  assert.equal(ADIAFANEIA_TZAMIOU, 0.32);
  assert.equal(XROMA_XORIS_YLIKO, '#999999');
});

test('το κοινό module δεν φορτώνει το three (το εισάγει οποιοδήποτε module ή τεστ)', () => {
  assert.doesNotMatch(keimeno('stathera_ylikou.js'), /^\s*import\b/m);
});

test('κανένα αρχείο που τις χρησιμοποιεί δεν τις γράφει απευθείας· όλα τις εισάγουν από το stathera_ylikou.js', () => {
  for (const f of KATANALOTES) {
    // τα χρώματα RGB με τρία νούμερα (π.χ. του εδάφους στη ρεαλιστική) δεν είναι αδιαφάνεια
    const k = keimeno(f).replace(/Color\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*\)/g, 'Color(rgb)');
    assert.doesNotMatch(k, /(?<![\d.])0\.32(?!\d)/, `${f}: γραμμένη αδιαφάνεια τζαμιού`);
    assert.doesNotMatch(k, /['"]#999999['"]/i, `${f}: γραμμένο χρώμα χωρίς υλικό`);
    assert.match(k, /from '\.\/stathera_ylikou\.js'/, `${f}: δεν εισάγει από το stathera_ylikou.js`);
  }
});

test('για συμβατότητα, realistiki και gemisma εξάγουν πάλι τα ίδια ονόματα', () => {
  assert.match(keimeno('realistiki.js'), /export \{ ADIAFANEIA_TZAMIOU \}/);
  assert.match(keimeno('gemisma.js'), /export \{ XROMA_XORIS_YLIKO \}/);
});
