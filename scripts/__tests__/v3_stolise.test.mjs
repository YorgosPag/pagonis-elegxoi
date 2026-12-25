// Στόλισμα κουμπιού από το μητρώο εντολών (grammi_ergaleion.js): όνομα για τον αναγνώστη οθόνης. Ψεύτικο έγγραφο, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { stolise } = await import('../../public/v3/grammi_ergaleion.js');
const { vresEntoli } = await import('../../public/v3/mitroo_entolon.js');

/** όσο DOM χρειάζεται το stolise: ιδιότητες, παιδιά, κείμενο */
const doc = { createElement: ftiaxe, createElementNS: (_, tag) => ftiaxe(tag) };
function ftiaxe(tag, keimeno = '', idiotites = {}) {
  const attrs = new Map(Object.entries(idiotites));
  let paidia = keimeno ? [keimeno] : [];
  return {
    tag, ownerDocument: doc, dataset: {}, className: '',
    get classList() { return { contains: k => (attrs.get('class') ?? this.className).split(' ').includes(k) }; },
    get childNodes() { return paidia; },
    get firstElementChild() { return paidia.find(p => typeof p !== 'string') ?? null; },
    get textContent() { return paidia.map(p => (typeof p === 'string' ? p : p.textContent)).join(''); },
    hasAttribute: k => attrs.has(k), getAttribute: k => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, String(v)); }, removeAttribute: k => { attrs.delete(k); },
    append: (...p) => { paidia.push(...p); }, prepend: (...p) => { paidia.unshift(...p); }, replaceChildren: (...p) => { paidia = p; },
  };
}
const x = vresEntoli('plaisiosi');

test('κουμπί μόνο με σύμβολο: το εικονίδιο αντικαθιστά το σύμβολο και μένει το δικό του aria-label', () => {
  const b = ftiaxe('button', '⌂', { 'aria-label': 'Πλαισίωση των απομονωμένων' });
  stolise(b, x);
  assert.equal(b.getAttribute('aria-label'), 'Πλαισίωση των απομονωμένων');
  assert.deepEqual(b.childNodes.map(p => p.tag), ['svg']);
});

test('κουμπί μόνο με σύμβολο, χωρίς aria-label: παίρνει το όνομα της εντολής, και το δεύτερο πέρασμα δεν αλλάζει τίποτα', () => {
  const b = ftiaxe('button', '×');
  stolise(b, x);
  const svg = b.firstElementChild;
  stolise(b, x);
  assert.equal(b.getAttribute('aria-label'), x.onoma);
  assert.deepEqual(b.childNodes, [svg]);
});

test('κουμπί με λέξη: η λέξη είναι το όνομα, χωρίς aria-label, και δηλώνει όλα τα πλήκτρα της εντολής', () => {
  const b = ftiaxe('button', 'Κρύψε', { title: 'Κρύβει την επιλογή' });
  stolise(b, vresEntoli('krypse'));
  assert.equal(b.getAttribute('aria-label'), null);
  assert.equal(b.textContent, 'Κρύψε');
  assert.equal(b.dataset.perigrafi, 'Κρύβει την επιλογή');
  assert.equal(b.getAttribute('aria-keyshortcuts'), 'H Control+H');
});
