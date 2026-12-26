// ΣΧΟΛ-01: κοκκινίζει όταν νέο σχόλιο κώδικα γράφει «#αριθμό» εισιτηρίου, και όταν ο πίνακας των παλιών έμεινε πίσω.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GNOSTES, ODIGIA, lathi, vreArithmous, vreSeKeimeno } from '../arithmoi_se_sxolia.mjs';

const vres = (k, arxeio) => vreSeKeimeno(k, arxeio).map(v => `${v.grammi} ${v.timi}`);

test('πιάνει σχόλιο γραμμής, στο τέλος κώδικα, πολλών γραμμών και μέσα σε ${…}', () => {
  assert.deepEqual(vres('// βλ. #123'), ['1 #123']);
  assert.deepEqual(vres('const a = 1;   // #45, bim#6789'), ['1 #45', '1 #6789']);
  assert.deepEqual(vres('/**\n * πρώτη\n * (#123) τρίτη\n */\nf();'), ['3 #123']);
  assert.deepEqual(vres('/* α\r\n #123 */'), ['2 #123']);
  assert.deepEqual(vres('const t = `α ${b /* #123 */} #456`;'), ['1 #123']);
});

test('δεν πιάνει συμβολοσειρά, πρότυπο κειμένου, διεύθυνση, regex ή ιδιωτικό πεδίο', () => {
  for (const k of ["const a = '5#123';", 'const a = "// #123";', 'const a = `// #123 ${`/* #456 */`} // #789`;', "const a = 'α\\' // #123';",
    "const u = 'https://example.com/issues#123';", 'const r = /[/] \\/\\/ #123/g;', 'return /\\/* #123/.test(a);', 'const a = b.x / 2, c = "#123" / 3;'])
    assert.deepEqual(vres(k), [], k);
});

test('δεν πιάνει ένα ψηφίο, πέντε ψηφία, χρώμα με γράμματα, οντότητα HTML, κωδικό εργασίας ή ADR', () => {
  assert.deepEqual(vres('// #1 #12345 #12ab #ffffff80 &#123; ΡΟΗ-03 ADR-0017 #n'), []);
});

test('μετά από συμβολοσειρά, regex ή διαίρεση το σχόλιο φαίνεται', () => {
  for (const k of ["f('a // b');   // #123", 'const r = /[/"\'`]/;   // #123', 'const m = (a + b) / 2;   // #123', 'const m = a[0] / 2 / c;   // #123',
    'const t = `${ {a: 1}.a }`;   // #123'])
    assert.deepEqual(vres(k), ['1 #123'], k);
});

test('CSS: μόνο το σχόλιο, όχι το χρώμα ή η συμβολοσειρά', () => {
  assert.deepEqual(vres('.a { color: #333; }\n/* #123 */\n.b::after { content: "/* #456 */"; }', 'x.css'), ['2 #123']);
});

test('HTML: σχόλια σελίδας, script και style· όχι ιδιότητες, κείμενο ή δεδομένα JSON', () => {
  const html = ['<!-- #101 -->', '<a href="#102" style="color:#333">#103</a>', '<style>.a{color:#444} /* #104 */</style>',
    '<script data-a=">">const a = "#105";   // #106', '</script>', '<script type="application/json">{"a":"// #107"}</script>'].join('\n');
  assert.deepEqual(vres(html, 'x.html'), ['1 #101', '3 #104', '4 #106']);
});

test('νέο εύρημα κοκκινίζει με αρχείο, γραμμή και οδηγία', () => {
  const [l, ...alla] = lathi([{ arxeio: 'public/v3/neo.js', grammi: 7, timi: '#123' }], []);
  assert.equal(alla.length, 0);
  assert.ok(l.includes('public/v3/neo.js') && l.includes('γραμμή 7: #123') && l.includes(ODIGIA), l);
});

test('ο πίνακας μόνο μικραίνει: περισσότερα κόκκινο, λιγότερα κόκκινο με τη νέα τιμή, ίσα πράσινο', () => {
  const v = n => Array.from({ length: n }, (_, i) => ({ arxeio: 'a.js', grammi: i + 1, timi: '#123' }));
  const g = [{ arxeio: 'a.js', plithos: 2 }];
  assert.deepEqual(lathi(v(2), g), []);
  assert.match(lathi(v(3), g).join(), /a\.js: 3 .*επιτρέπονται 2/);
  assert.match(lathi(v(1), g).join(), /γράψε plithos: 1/);
  assert.match(lathi([], g).join(), /σβήσε τη γραμμή/);
});

test('ο πίνακας έχει λόγο σε κάθε γραμμή και κανένα διπλό αρχείο', () => {
  assert.ok(GNOSTES.every(g => g.plithos > 0 && g.logos));
  assert.equal(new Set(GNOSTES.map(g => g.arxeio)).size, GNOSTES.length);
});

test('στον κώδικα του git δεν υπάρχει νέο «#αριθμός» σε σχόλιο', () => {
  assert.deepEqual(lathi(vreArithmous()), []);
});
