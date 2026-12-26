// Η σελίδα ελέγχων (public/index.html) και τα φύλλα του IFC: μία ομάδα «Φύλλα» (#kinFylla) δίπλα στα Ρολά, τα Έπιπλα και τον
// Ανελκυστήρα, με το markup που δένει το κοινό kiniseis_ui.js. Έλεγχος κειμένου της σελίδας, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const selida = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const fores = (s, x) => s.split(x).length - 1;

test('index.html: μία ομάδα #kinFylla με το markup του kiniseis_ui, ανάμεσα στα Έπιπλα και τον Ανελκυστήρα', () => {
  assert.equal(fores(selida, 'id="kinFylla"'), 1);
  const m = selida.match(/<div class="fl pk" id="kinFylla" role="group" aria-label="Φύλλα κουφωμάτων" hidden>(.*?)<\/div>/);
  assert.ok(m, 'η ομάδα έχει την ίδια class με τις άλλες ομάδες κίνησης, role group και ξεκινά κρυφή');
  for (const t of ['0', '0.5', '1']) assert.ok(m[1].includes(`data-t="${t}"`), `κουμπί ${t}`);
  assert.ok(/<input type="range" min="0" max="100" value="0" aria-label="Άνοιγμα φύλλων, επί τοις εκατό">/.test(m[1]));
  assert.ok(/<details><summary class="k-synopsi"><\/summary><ul><\/ul><\/details>$/.test(m[1]), 'λίστα «Χωρίς πηγή»');
  const epipla = selida.indexOf('id="kinEpipla"'), fylla = selida.indexOf('id="kinFylla"'), anelk = selida.indexOf('id="kinAnelk"');
  assert.ok(epipla > 0 && epipla < fylla && fylla < anelk, 'σειρά: Έπιπλα → Φύλλα → Ανελκυστήρας');
});

test('index.html: τα φύλλα τα δένει μόνο το syndeseKiniseis (κανένας δεύτερος ελεγκτής φύλλων)', () => {
  assert.equal(fores(selida, 'syndeseKiniseis(T, v3, document)'), 1);
  assert.equal(fores(selida, "import('./v3/fylla_ifc.js')"), 0);
  assert.equal(fores(selida, 'fyllaOrofon'), 0);
});
