// Ροδέλα στη δεξιά στήλη / στο δέντρο 3D: γρήγορο τεστ χωρίς πρόγραμμα περιήγησης (το αληθινό wheel το τρέχει το CI).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const CSS = readFileSync(resolve(PUBLIC, 'platos.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('η δεξιά στήλη και το δέντρο 3D δεν κρατούν τη ροδέλα (overscroll-behavior:auto)', () => {
  assert.match(CSS, /main>aside\{overscroll-behavior:auto\}/);
  assert.match(CSS, /\.v3-dentro-lista\{overscroll-behavior:auto\}/);
  assert.doesNotMatch(CSS, /overscroll-behavior:\s*contain/);
});
