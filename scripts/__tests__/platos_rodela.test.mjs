// Ροδέλα στη δεξιά στήλη / στο δέντρο 3D: γρήγορο τεστ χωρίς πρόγραμμα περιήγησης (το αληθινό wheel το τρέχει το CI).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const CSS = readFileSync(resolve(PUBLIC, 'platos.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('η δεξιά στήλη και το δέντρο 3D δεν κρατούν τη ροδέλα (overscroll-behavior:auto)', () => {
  // χωρίς @media: ο κανόνας ισχύει παντού, και νικά το `aside{…overscroll-behavior:contain}` του index.html (πιο ειδικός επιλογέας)
  assert.match(CSS, /(^|\})\s*main>aside\{overscroll-behavior:auto\}/);
  assert.doesNotMatch(CSS, /@media\s*\((max|min)-width/, "κανένα όριο πλάτους στο platos.css");
  const INDEX = readFileSync(resolve(PUBLIC, 'index.html'), 'utf8');
  assert.match(INDEX, /aside\{[^}]*overscroll-behavior:contain/, 'το index.html έχει ακόμα το contain που ακυρώνεται εδώ');
  assert.match(INDEX, /\.v3-dentro-lista\{[^}]*overscroll-behavior:contain/);
  assert.match(CSS, /\.v3-dentro-lista\{overscroll-behavior:auto\}/);
  assert.doesNotMatch(CSS, /overscroll-behavior:\s*contain/);
});
