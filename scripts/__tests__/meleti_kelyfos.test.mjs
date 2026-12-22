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
