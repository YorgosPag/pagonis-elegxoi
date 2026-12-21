// PDF του κελύφους (απόφαση Γιώργου 21/12): αναφορά ελέγχων A4 — σύνοψη ανά έλεγχο / σοβαρότητα, ημερομηνία, CSS εκτύπωσης.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SOVAROTITES, imerominia, synopsi } from '../../public/ektyposi.js';

const CSS = readFileSync(new URL('../../public/ektyposi.css', import.meta.url), 'utf8');
const JS = readFileSync(new URL('../../public/ektyposi.js', import.meta.url), 'utf8');
const INDEX = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

test('synopsi: μετρά ανά έλεγχο και συνολικά, με σειρά δεν περνά → προσοχή → εντάξει → πληροφορία → χωρίς στοιχεία', () => {
  assert.deepEqual(SOVAROTITES.map(s => s.k), ['fail', 'warn', 'ok', 'info', 'na']);
  const r = synopsi([
    { onoma: 'ΝΟΚ', katastaseis: ['ok', 'fail', 'fail', 'warn', 'na'] },
    { onoma: 'Στάθμευση', katastaseis: ['ok', 'ok', 'info', 'άγνωστο'] },
    { onoma: 'Κενός', katastaseis: [] },
  ]);
  assert.deepEqual(r.grammes, [
    { onoma: 'ΝΟΚ', metra: { fail: 2, warn: 1, ok: 1, info: 0, na: 1 } },
    { onoma: 'Στάθμευση', metra: { fail: 0, warn: 0, ok: 2, info: 1, na: 1 } },
    { onoma: 'Κενός', metra: { fail: 0, warn: 0, ok: 0, info: 0, na: 0 } },
  ]);
  assert.deepEqual(r.synolo, { fail: 2, warn: 1, ok: 3, info: 1, na: 2 });
  assert.deepEqual(synopsi(undefined), { grammes: [], synolo: { fail: 0, warn: 0, ok: 0, info: 0, na: 0 } });
  assert.deepEqual(synopsi([{ katastaseis: ['__proto__', 'constructor'] }]).grammes[0].metra.na, 2, 'κανένα κλειδί του Object');
});

test('imerominia: ηη/μμ/εεεε ωω:λλ', () => {
  assert.equal(imerominia(new Date(2026, 11, 21, 9, 5)), '21/12/2026 09:05');
  assert.equal(imerominia(new Date(2027, 0, 1, 23, 59)), '01/01/2027 23:59');
});

test('CSS: A4, στην οθόνη κρυφό, στο χαρτί χωρίς κουμπιά / μενού / μπάρες / πεδία, μόνο μεταβλητές χρωμάτων που έχει η σελίδα', () => {
  assert.match(CSS, /^\.k-typ,\.k-typ-3d\{display:none\}$/m);
  const print = CSS.slice(CSS.indexOf('@media print{'));
  assert.match(print, /@page\{size:A4;margin:12mm\}/);
  for (const s of ['button', 'input', 'select', 'summary', 'nav', '[role="toolbar"]', '[role="menu"]', '.k-kelyfos', '.k-menou', '.k-seg', '.bar', '.v3bar', '#platos', '.k-pop']) {
    assert.ok(print.includes(s), s);
  }
  assert.match(print, /\{display:none!important\}/);
  assert.match(print, /canvas\{display:none!important\}/);
  assert.match(print, /\.k-typ-3d\{display:block/);
  const xoris = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(xoris.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i, 'μόνο μεταβλητές');
  for (const [, v] of xoris.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(INDEX.includes(`${v}:`), `η μεταβλητή ${v} υπάρχει στη σελίδα`);
});

test('JS: καμία καθολική μεταβλητή του browser (όλα από το έγγραφο)', () => {
  const kodikas = JS.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kodikas, /(?<![.\w])(window|document|location|localStorage)\b/);
});
