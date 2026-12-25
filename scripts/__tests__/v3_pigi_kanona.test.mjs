// ADR-0005: ένας κανόνας που επικαλείται νόμο ή πρότυπο χωρίς πηγή στο μητρώο κοκκινίζει· οι εσωτερικές εντολές
// της σελίδας δεν επικαλούνται νόμο και δεν χρειάζονται πηγή.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { epikaleitaiNomo, pigesKeimenou, kanonesElegxon, xorisPigi, kanoniko, syngekrimenes } from '../../public/v3/pigi_kanona.js';
import { ENTOLES } from '../../public/v3/entoles.js';
import { KANONAS_DIORTHOSIS } from '../../public/v3/themata_bcf.js';

// Μόνο συνθετικά δεδομένα: φανταστικοί αριθμοί νόμων και ΦΕΚ, κανένα κείμενο κανόνων του έργου.
const PIGES = [
  { kodikos: 'FEK-A-1-2001', syntomografies: ['ΝΟΚ', 'ν. 1111/2001'] },
  { kodikos: 'FEK-B-2-2002', syntomografies: ['ΦΕΚ Β΄ 2222/2002'] },
];

test('αναγνωρίζει παραπομπή σε νόμο ή πρότυπο', () => {
  for (const s of ['ΝΟΚ άρθρο 1', 'ν.3333/2003 άρθρο 3', 'ΦΕΚ Β΄ 2222/2002', 'Εγκ. 4444/2004', 'Κτιριοδομικός Κανονισμός',
    'ΥΑ 5555/2005', 'ΚΕΝΑΚ', 'ΤΟΤΕΕ 1', 'EN 1000'])
    assert.ok(epikaleitaiNomo(s), s);
  for (const s of ['Εντολή μοντέλου: διαγραφή στοιχείου', 'Εσωτερική σύμβαση γραφείου', 'ΚΑΝΟΚ 3', '', undefined])
    assert.ok(!epikaleitaiNomo(s), String(s));
});

test('βρίσκει την πηγή όποια κι αν είναι η γραφή (κενά, τόνοι, πεζά)', () => {
  assert.equal(kanoniko('Ν. 1111/2001'), kanoniko('ν.1111/2001'));
  assert.deepEqual(pigesKeimenou('ΝΟΚ ν.1111/2001 άρθρο 1', PIGES), ['FEK-A-1-2001']);
  assert.deepEqual(pigesKeimenou('Κανόνας (ΦΕΚ Β΄ 2222/2002) άρθρο 2', PIGES), ['FEK-B-2-2002']);
  assert.deepEqual(pigesKeimenou('ν.3333/2003 άρθρο 3', PIGES), []);
  assert.deepEqual(pigesKeimenou('ΝΟΚ', [{ kodikos: 'x', syntomografies: [''] }]), [], 'κενή συντομογραφία δεν ταιριάζει παντού');
});

test('κόκκινο για κανόνα με άρθρο νόμου χωρίς πηγή στο μητρώο', () => {
  const elegxoi = [
    { id: 'nok', nomos: { a: 'ΝΟΚ άρθρο 1', b: 'ν.3333/2003 άρθρο 3', c: 'Εσωτερική σύμβαση γραφείου' } },
    { id: 'xoris' },
  ];
  const kanones = kanonesElegxon(elegxoi);
  assert.equal(kanones.length, 3);
  assert.deepEqual(xorisPigi(kanones, PIGES), [{ pou: 'nok.nomos.b', keimeno: 'ν.3333/2003 άρθρο 3' }]);
  assert.deepEqual(xorisPigi(kanones, [...PIGES, { kodikos: 'FEK-A-3-2003', syntomografies: ['ν. 3333/2003'] }]), []);
});

test('κάθε συγκεκριμένος νόμος του κανόνα θέλει δική του πηγή', () => {
  assert.deepEqual(syngekrimenes('ΝΟΚ (ν.3333/2003 άρθρο 3 και ν. 6666/2006), ΦΕΚ Β΄ 2222/2002'), ['ν.3333/2003', 'ν. 6666/2006', 'ΦΕΚ Β΄ 2222/2002']);
  const k = [{ pou: 'a', keimeno: 'ΝΟΚ άρθρο 1 (ν.3333/2003 άρθρο 3)' }, { pou: 'b', keimeno: 'ν. 1111/2001 άρθρο 1' }];
  assert.deepEqual(xorisPigi(k, PIGES).map(x => x.pou), ['a'], 'ο ΝΟΚ δεν καλύπτει τον ν.3333/2003');
  assert.deepEqual(xorisPigi(k, [...PIGES, { kodikos: 'n', syntomografies: ['ν.3333/2003'] }]), []);
  assert.deepEqual(xorisPigi([{ pou: 'g', keimeno: 'Κτιριοδομικός Κανονισμός άρθρο 9' }], PIGES).map(x => x.pou), ['g'], 'γενική αναφορά χωρίς πηγή');
});

test('οι εσωτερικές εντολές της σελίδας δεν χρειάζονται πηγή', () => {
  const esoterikoi = [...Object.values(ENTOLES).map(e => e.kanonas), KANONAS_DIORTHOSIS];
  assert.ok(esoterikoi.length >= 3);
  assert.deepEqual(xorisPigi(esoterikoi.map(k => ({ pou: k.kodikos, keimeno: k.arthro })), []), []);
});
