// ΚΑΤ-ΕΡΓ-01: διάταξη εφαρμογής (πάνελ ιδιοτήτων με καρτέλες, ομάδες / φίλτρο ιδιοτήτων, λιτό πέρασμα κάτοψης). Χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KARTELES, ARXIKI, katastasiPanel, pigiEpilogis, pliktroKartelas, omadesIdiotiton, kanonikopoiisi, tairiazei, keimenoPerasmatosKatopsis } from '../../public/v3/diataxi.js';

test('ΚΑΤ-ΕΡΓ-01 πάνελ: ανοίγει με επιλογή (στις Ιδιότητες, όχι αν γράφεις θέμα), κλείνει, καρτέλες', () => {
  assert.deepEqual(KARTELES.map(k => k.etiketa), ['Ιδιότητες', 'Δέντρο', 'Θέματα']);
  assert.deepEqual(ARXIKI, { anoixto: false, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel(ARXIKI, { tipos: 'epilogi' }), { anoixto: true, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel({ anoixto: false, kartela: 'dentro' }, { tipos: 'epilogi' }), { anoixto: true, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'themata' }, { tipos: 'epilogi' }), { anoixto: true, kartela: 'themata' });
  assert.deepEqual(katastasiPanel(ARXIKI, { tipos: 'kartela', id: 'dentro' }), { anoixto: true, kartela: 'dentro' });
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'dentro' }, { tipos: 'kartela', id: 'xxx' }), { anoixto: true, kartela: 'dentro' });
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'dentro' }, { tipos: 'kleise' }), { anoixto: false, kartela: 'dentro' });
  assert.equal(katastasiPanel({ anoixto: true, kartela: 'dentro' }, { tipos: 'enallagi' }).anoixto, false);
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'themata' }, { tipos: 'themataKleisan' }), { anoixto: true, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel(null, {}), ARXIKI);
  assert.deepEqual([pliktroKartelas(0, 'ArrowRight'), pliktroKartelas(2, 'ArrowRight'), pliktroKartelas(0, 'ArrowLeft'), pliktroKartelas(1, 'Home'), pliktroKartelas(0, 'End'), pliktroKartelas(0, 'a')], [1, 0, 2, 0, 2, null]);
});

test('ΚΑΤ-ΕΡΓ-01 ιδιότητες: «Βασικά» πρώτη και ανοιχτή, ομάδες ανά πρόθεμα κλειστές, «Άλλες» τελευταία', () => {
  const o = omadesIdiotiton(['Pset_WallCommon.IsExternal', 'Επίπεδο', 'Σημείωση', 'Pset_WallCommon.FireRating', 'Υλικό', 'Qto: Μήκος']);
  assert.deepEqual(o.map(x => [x.onoma, x.anoixti, x.deiktes]), [
    ['Βασικά', true, [1, 4]], ['Pset_WallCommon', false, [0, 3]], ['Qto', false, [5]], ['Άλλες', false, [2]]]);
  assert.deepEqual(omadesIdiotiton(['Σημείωση']).map(x => [x.onoma, x.anoixti]), [['Άλλες', true]], 'χωρίς βασικά: η πρώτη ανοιχτή');
  assert.deepEqual(omadesIdiotiton(['Σημείωση', 'Κλάση']).map(x => [x.onoma, x.deiktes]), [['Βασικά', [1]], ['Άλλες', [0]]], 'η ελληνική κλάση IFC (#400) στα βασικά');
  assert.deepEqual(omadesIdiotiton([]), []);
});

test('ΚΑΤ-ΕΡΓ-01 φίλτρο ιδιοτήτων: χωρίς τόνους / κεφαλαία, όλες οι λέξεις, σε όνομα ή τιμή', () => {
  assert.equal(kanonikopoiisi('  Ύψος   ΤΟΊΧΟΥ  '), 'υψοσ τοιχου');
  assert.equal(tairiazei('Υλικό', 'Σκυρόδεμα C25', 'σκυροδεμα'), true);
  assert.equal(tairiazei('Υλικό', 'Σκυρόδεμα C25', 'υλικο c25'), true);
  assert.equal(tairiazei('Υλικό', 'Σκυρόδεμα C25', 'ύψος'), false);
  assert.equal(tairiazei('Υλικό', 'x', '   '), true);
});

test('ΚΑΤ-ΕΡΓ-01 πέρασμα κάτοψης: κωδικός, είδος, εμβαδόν· χωρίς όροφο και κτίριο, το πολύ 3 μέρη', () => {
  assert.equal(keimenoPerasmatosKatopsis('K-QQ-3.01 · Διαμέρισμα Α3.1 · 3ΟΣ · κτίριο Α', '62,36 τ.μ.'), 'K-QQ-3.01 · Διαμέρισμα Α3.1 · 62,36 τ.μ.');
  assert.equal(keimenoPerasmatosKatopsis('Κλειστό μόνο στο μοντέλο IFC', '12,30 τ.μ.'), 'Κλειστό μόνο στο μοντέλο IFC · 12,30 τ.μ.');
  assert.equal(keimenoPerasmatosKatopsis('Α · Β · Γ · Δ'), 'Α · Β · Γ');
  assert.equal(keimenoPerasmatosKatopsis('Ισόγειο · Ισόγειο · Πυλωτή', ''), 'Ισόγειο', 'το πρώτο μένει πάντα');
  assert.equal(keimenoPerasmatosKatopsis('', ''), '');
});

test('διόρθωση σφάλματος ΚΑΤ-ΕΡΓ-01: η επιλογή από το δέντρο κρατά την καρτέλα Δέντρο', () => {
  const dentro = { anoixto: true, kartela: 'dentro' };
  assert.deepEqual(katastasiPanel(dentro, { tipos: 'epilogi', pigi: 'dentro' }), dentro, 'επιλογή μέσα στο δέντρο: μένει στο δέντρο');
  assert.deepEqual(katastasiPanel(dentro, { tipos: 'epilogi' }), { anoixto: true, kartela: 'idiotites' }, 'από το 3D / την κάτοψη: Ιδιότητες');
  assert.deepEqual(katastasiPanel(dentro, { tipos: 'epilogi', pigi: '' }), { anoixto: true, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel({ anoixto: false, kartela: 'dentro' }, { tipos: 'epilogi', pigi: 'dentro' }), { anoixto: true, kartela: 'idiotites' }, 'κλειστό πάνελ: ανοίγει στις Ιδιότητες');
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'idiotites' }, { tipos: 'epilogi', pigi: 'dentro' }), { anoixto: true, kartela: 'idiotites' });
  assert.deepEqual(katastasiPanel({ anoixto: true, kartela: 'themata' }, { tipos: 'epilogi', pigi: 'dentro' }), { anoixto: true, kartela: 'themata' });
  // πηγή: η τελευταία ενέργεια του χρήστη μέσα στο δέντρο ή όχι
  const komvos = (...paidia) => ({ contains: x => paidia.includes(x) });
  const grammi = {}, kamvas = {}, d = komvos(grammi);
  assert.equal(pigiEpilogis(grammi, d), 'dentro');
  assert.equal(pigiEpilogis(kamvas, d), '');
  assert.equal(pigiEpilogis(null, d), '');
  assert.equal(pigiEpilogis(grammi, null), '');
});
