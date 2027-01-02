// Η σελίδα μελέτης (public/meleti.html) και τα φύλλα του IFC: μία μόνο ομάδα «Φύλλα» (#kinFylla, κοινό kiniseis_ui.js) τα
// κινεί. Ο παλιός ελεγκτής (fyllaOrofon) δεν φορτώνεται, και το κουμπί «Άνοιγμα φύλλων» (#opn) κρύβεται όταν υπάρχει το 3D του
// IFC. Χωρίς αυτό μένει όπως πριν. Έλεγχος κειμένου της σελίδας, χωρίς browser. Τη συμπεριφορά την ελέγχει το selida_meleti_fylla.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const selida = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8');
const fores = (s, x) => s.split(x).length - 1;

test('meleti.html: μία ομάδα #kinFylla με το markup του kiniseis_ui, μετά τα Έπιπλα, μέσα στο #cut', () => {
  assert.equal(fores(selida, 'id="kinFylla"'), 1);
  const m = selida.match(/<div class="kin" id="kinFylla" role="group" aria-label="Φύλλα κουφωμάτων" hidden>(.*?)<\/div>/);
  assert.ok(m, 'η ομάδα έχει class "kin", role group και ξεκινά κρυφή');
  for (const t of ['0', '0.5', '1']) assert.ok(m[1].includes(`data-t="${t}"`), `κουμπί ${t}`);
  assert.ok(/<input type="range" min="0" max="100" value="0" aria-label="Άνοιγμα φύλλων, επί τοις εκατό">/.test(m[1]));
  assert.ok(/<details><summary class="k-synopsi"><\/summary><ul><\/ul><\/details>$/.test(m[1]), 'λίστα «Χωρίς πηγή»');
  const cut = selida.indexOf('<div id="cut"'), epipla = selida.indexOf('id="kinEpipla"'), fylla = selida.indexOf('id="kinFylla"');
  assert.ok(cut > 0 && cut < epipla && epipla < fylla, 'σειρά: #cut → Έπιπλα → Φύλλα');
});

test('meleti.html: ο παλιός ελεγκτής φύλλων του IFC δεν φορτώνεται (ένας μηχανισμός για τα ίδια φύλλα)', () => {
  assert.equal(fores(selida, "import('./v3/fylla_ifc.js')"), 0);
  assert.equal(fores(selida, 'fyllaOrofon'), 0);
  assert.equal(fores(selida, "import('./v3/kiniseis_ui.js')"), 1, 'η ομάδα «Φύλλα» δένεται από το syndeseKiniseis');
});

test('meleti.html: το #opn κρύβεται μόνο με το 3D του IFC (neo3), στη μία αλλαγή προβολής', () => {
  assert.equal(fores(selida, "document.getElementById('opn').hidden=neo3(m);"), 1);
  const setMode = selida.match(/^const setMode=m=>\{.*\};$/m)?.[0] ?? '';
  assert.ok(setMode.includes("document.getElementById('opn').hidden=neo3(m);"), 'μέσα στο setMode');
  assert.ok(setMode.indexOf("getElementById('opn').hidden") < setMode.indexOf('return v3Meletis(true)'),
    'πριν από το return του v3, ώστε να ισχύει και στα δύο σκέλη');
});
