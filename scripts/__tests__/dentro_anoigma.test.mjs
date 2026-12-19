// 3D-ΔΕΝΤΡΟ-02: syndeseAnoigma (public/v3/dentro.js), ο κοινός κώδικας για κάθε σελίδα με v3. Χωρίς DOM: ψεύτικο <details> και v3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const { syndeseAnoigma } = await import('../../public/v3/dentro.js');

function stisi() {
  let akoyei = null, ftiaxe = 0;
  const v3 = { on: (o, f) => { assert.equal(o, 'epilogi'); akoyei = f; return () => { akoyei = null; }; } };
  const details = { open: false, parentElement: null, ownerDocument: { defaultView: { getComputedStyle: () => ({ overflowY: 'visible' }) } } };
  const lysi = syndeseAnoigma(details, v3, () => { ftiaxe++; });
  return { details, epilogi: p => akoyei?.(p), lysi, ftiaxe: () => ftiaxe, akoyei: () => akoyei };
}
const p = (id, apo = '3d') => ({ orofos: '2', id, apo });

test('νέα επιλογή από το 3D ⇒ ανοίγει και φτιάχνει το δέντρο· ίδια επιλογή μετά το χειροκίνητο κλείσιμο ⇒ μένει κλειστό', () => {
  const s = stisi();
  s.epilogi(p(5));
  assert.equal(s.details.open, true); assert.equal(s.ftiaxe(), 1);
  s.details.open = false;
  s.epilogi(p(5));
  assert.equal(s.details.open, false, 'ίδια επιλογή (ανανέωση) ⇒ όχι άνοιγμα');
  s.epilogi(p(6));
  assert.equal(s.details.open, true, 'νέα επιλογή ⇒ ανοίγει');
});

test('επιλογή από το δέντρο ή καθαρισμός επιλογής ⇒ τίποτα· μετά τον καθαρισμό η ίδια επιλογή είναι νέα', () => {
  const s = stisi();
  s.epilogi(p(5, 'dentro')); s.epilogi(null);
  assert.equal(s.details.open, false); assert.equal(s.ftiaxe(), 0);
  s.epilogi(p(5, 'katopsi'));
  assert.equal(s.details.open, true);
  s.details.open = false; s.epilogi(null); s.epilogi(p(5));
  assert.equal(s.details.open, true);
});

test('ήδη ανοιχτό δέντρο ⇒ δεν ξαναφτιάχνεται· η αποσύνδεση σταματά το άκουσμα', () => {
  const s = stisi();
  s.details.open = true; s.epilogi(p(1));
  assert.equal(s.ftiaxe(), 0);
  s.lysi();
  assert.equal(s.akoyei(), null);
});