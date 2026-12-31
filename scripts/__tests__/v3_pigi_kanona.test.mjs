// ADR-0005: ένας κανόνας που επικαλείται νόμο ή πρότυπο χωρίς πηγή στο μητρώο κοκκινίζει· οι εσωτερικές εντολές
// της σελίδας δεν επικαλούνται νόμο και δεν χρειάζονται πηγή.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { epikaleitaiNomo, pigesKeimenou, kanonesElegxon, xorisPigi, kanoniko, syngekrimenes, syndesmoiKanona, syndesmoiHtml, valeSyndesmous, antigrafaKanona } from '../../public/v3/pigi_kanona.js';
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

test('σύνδεσμος στο επίσημο κείμενο, στη σελίδα που γράφει ο κανόνας', () => {
  const p = [
    { kodikos: 'FEK-A-1-2001', titlos: 'Ν. 1111/2001', fek: 'ΦΕΚ Α΄ 1/2001', url: 'https://example.org/a.pdf', syntomografies: ['ν. 1111/2001'] },
    { kodikos: 'X', titlos: 'Οδηγός <b>', fek: null, url: 'https://example.org/x.pdf?a=1&b=2', syntomografies: ['ΚΕΝΑΚ'] },
    { kodikos: 'Y', titlos: 'Χωρίς διεύθυνση', fek: null, url: null, syntomografies: ['ΤΟΤΕΕ 9'] },
  ];
  assert.deepEqual(syndesmoiKanona('ν.1111/2001 άρθρο 1 (σελίδα 196 του PDF): «κείμενο»', p),
    [{ etiketa: 'ΦΕΚ Α΄ 1/2001, σελίδα 196 του PDF', url: 'https://example.org/a.pdf#page=196' }]);
  assert.equal(syndesmoiKanona('ν. 1111/2001 άρθρο 1', p)[0].url, 'https://example.org/a.pdf', 'χωρίς σελίδα');
  assert.deepEqual(syndesmoiKanona('ν. 1111/2001 και ΚΕΝΑΚ, σελίδα 3 του PDF', p).map(s => s.url),
    ['https://example.org/a.pdf', 'https://example.org/x.pdf?a=1&b=2'], 'δύο πηγές: δεν μαντεύει σε ποια ανήκει η σελίδα');
  assert.deepEqual(syndesmoiKanona('ΤΟΤΕΕ 9', p), [], 'πηγή χωρίς δημόσια διεύθυνση');
  assert.equal(syndesmoiHtml('Εσωτερική σύμβαση γραφείου', p), '');
  const h = syndesmoiHtml('ΚΕΝΑΚ', p);
  assert.match(h, /href="https:\/\/example\.org\/x\.pdf\?a=1&amp;b=2" target="_blank" rel="noopener"/);
  assert.match(h, /Οδηγός &lt;b&gt;/);
});

test('αντίγραφο με πλήρες sha256 γίνεται σύνδεσμος, με τη λέξη «Αντίγραφο» και ποτέ ως επίσημο κείμενο', () => {
  const sha = 'ab'.repeat(32), k = `Εγκ. 4444/2004, αντίγραφο: https://example.org/egk%201.pdf?a=1&b=2 (sha256 ${sha})`;
  assert.deepEqual(antigrafaKanona(k), [{ url: 'https://example.org/egk%201.pdf?a=1&b=2', sha256: sha }]);
  const h = syndesmoiHtml(k, PIGES);
  assert.match(h, /href="https:\/\/example\.org\/egk%201\.pdf\?a=1&amp;b=2" title="sha256 (ab){32}" target="_blank" rel="noopener">Αντίγραφο, όχι από τον εκδότη: example\.org, sha256 abababababab…</);
  assert.doesNotMatch(h, /Επίσημο/);
  assert.equal(xorisPigi([{ pou: 'x', keimeno: k }], PIGES).length, 1, 'το αντίγραφο δεν καλύπτει την επίσημη πηγή');
  for (const x of [`αντίγραφο: http://example.org/a.pdf (sha256 ${sha})`, 'αντίγραφο: https://example.org/a.pdf', 'αντίγραφο: https://example.org/a.pdf (sha256 abc)',
    `αντίγραφο: javascript:alert(1) (sha256 ${sha})`, undefined]) assert.deepEqual(antigrafaKanona(x), [], x);
});

test('οι σύνδεσμοι μπαίνουν μία φορά σε κάθε κανόνα', () => {
  const li = keimeno => ({ textContent: keimeno, html: '', querySelector() { return this.html ? {} : null; }, insertAdjacentHTML(_, h) { this.html += h; } });
  const L = [li('ν. 1111/2001 άρθρο 1'), li('Εσωτερική σύμβαση γραφείου')];
  const plaisio = { querySelectorAll: s => (assert.equal(s, '.law li'), L) };
  const p = [{ kodikos: 'a', titlos: 't', fek: 'ΦΕΚ Α΄ 1/2001', url: 'https://example.org/a.pdf', syntomografies: ['ν. 1111/2001'] }];
  valeSyndesmous(plaisio, p);
  valeSyndesmous(plaisio, p);
  assert.equal(L[0].html.split('<a ').length - 1, 1);
  assert.equal(L[1].html, '');
  const m = li(`Εγκ. 4444/2004. Αντίγραφο: https://example.org/a.pdf (sha256 ${'ab'.repeat(32)})`);
  valeSyndesmous({ querySelectorAll: () => [m] }, p);
  assert.equal(m.textContent, 'Εγκ. 4444/2004.', 'η ωμή διεύθυνση φεύγει από το κείμενο');
  assert.match(m.html, /Αντίγραφο/);
});
