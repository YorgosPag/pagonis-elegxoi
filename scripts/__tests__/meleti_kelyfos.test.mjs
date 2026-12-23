// #117: η σελίδα μελέτης (public/meleti.html, από το scripts/meleti.mjs) φορτώνει από νωρίς το κοινό κέλυφος kelyfos.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const ana = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const arxi = ana('scripts/meleti.mjs').match(/const ARXI = `([\s\S]*?)`;/)[1];

test('η αρχή της σελίδας μελέτης κάνει modulepreload το kelyfos.js μία φορά, πριν από τον φορτωτή', () => {
  const link = '<link rel="modulepreload" href="kelyfos.js">';
  assert.equal(arxi.split(link).length - 1, 1);
  assert.ok(arxi.indexOf(link) < arxi.indexOf('<script type="module" src="meleti-fortotis.js">'));
  assert.ok(existsSync(new URL('../../public/kelyfos.js', import.meta.url)), 'το kelyfos.js υπάρχει στο public/');
});

test('το kelyfos.js είναι σκέτο module: φορτώνεται χωρίς να αλλάξει τη σελίδα (καμία ενέργεια στο επίπεδο του αρχείου)', async () => {
  const m = await import('../../public/kelyfos.js');
  assert.equal(typeof m.kelyfos, 'function');
  assert.equal(m.syndesmos('meleti', '?ergo=k'), '/meleti.html?ergo=k');
});

// ΜΕΛ-3D (#65): ο viewer v3 στη σελίδα μελέτης θέλει τον ίδιο importmap με τη σελίδα ελέγχων, πριν από κάθε module.
test('η αρχή της σελίδας μελέτης έχει τον importmap του three (τοπικά, χωρίς CDN) πριν από κάθε module', () => {
  const im = arxi.indexOf('<script type="importmap">');
  assert.ok(im >= 0);
  assert.ok(im < arxi.indexOf('<link rel="modulepreload"') && im < arxi.indexOf('<script type="module"'));
  const xartis = JSON.parse(arxi.slice(arxi.indexOf('>', im) + 1, arxi.indexOf('</script>', im)));
  assert.equal(xartis.imports.three, './v3/vendor/three/build/three.module.min.js');
  assert.ok(existsSync(new URL('../../public/v3/vendor/three/build/three.module.min.js', import.meta.url)));
  assert.ok(ana('public/index.html').includes(arxi.slice(im, arxi.indexOf('</script>', im) + 9)), 'ίδιος χάρτης με τη σελίδα ελέγχων');
});

test('η παραγόμενη σελίδα μελέτης ανοίγει τον κοινό v3 (meleti3d_selida.js) και τις πηγές του φορτωτή (MELETI3D)', () => {
  const html = ana('public/meleti.html');
  assert.ok(html.includes("import('./v3/meleti3d_selida.js')"));
  assert.ok(html.includes('window.MELETI3D'));
  assert.ok(ana('public/meleti-fortotis.js').includes('window.MELETI3D = pigesMontelou('));
});

// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466): ένα 3D. Το σχηματικό αποσύρθηκε· οι στρώσεις της μελέτης μπαίνουν στον v3, με τον έλεγχο έκδοσης.
test('η σελίδα μελέτης δεν έχει σχηματικό 3D ούτε three από CDN· οι στρώσεις και η μελέτη περνούν στον v3', () => {
  const html = ana('public/meleti.html');
  for (const x of ['build3', 'cdnjs.cloudflare.com/ajax/libs/three', 'OrbitControls.js', 'otanSxhmatiko', '(D.walls3d||D.walls).forEach(w=>(CURK=', "CURK='dokaria';D.beams", '// kasa (plaisio) ana anoigma', 'new T.WebGLRenderer'])
    assert.ok(!html.includes(x), `δεν υπάρχει: ${x}`);
  assert.ok(html.includes('const stroseis3=T=>'));
  assert.ok(html.includes('meleti:D'), 'η μελέτη (με paragogi.sha256_ifc) πάει στον έλεγχο έκδοσης');
  assert.ok(html.includes('stroseis:({THREE:T,v3})=>'), 'οι στρώσεις χτίζονται με το three του v3');
  assert.ok(html.includes('[SC,ROOT3].forEach('), 'τα ίδια φίλτρα στρώσεων (apply) και στις στρώσεις του v3');
});
