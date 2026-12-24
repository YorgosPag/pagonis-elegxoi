// ΕΚΔ-ΟΝΟΜΑ-01 (εισιτήριο 715): «Αναθεώρηση σχεδίου» (ISO 19650, P01… προκαταρκτική) χωριστά από την «Έκδοση εφαρμογής»
// (Semantic Versioning του λογισμικού). Τα δύο παραγόμενα αρχεία (ΠΗΓΗ-01) διαβάζονται όπως τα σερβίρει η σελίδα.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const diavase = f => readFileSync(resolve(PUBLIC, f), 'utf8');

/** Το μπλοκ της κεφαλίδας της μελέτης, εκτελεσμένο με ψεύτικο document: → {textContent, title}. */
function kefalidaMeletis(D) {
  const html = diavase('meleti.html');
  const m = html.match(/\{\/\* ΕΚΔ-ΟΝΟΜΑ-01[\s\S]*?\*\/([\s\S]*?;)\}/);
  assert.ok(m, 'το μπλοκ ΕΚΔ-ΟΝΟΜΑ-01 υπάρχει στο public/meleti.html');
  const vr = { textContent: '', title: '' };
  const document = { querySelector: s => (s === 'header.top .ver' ? vr : null) };
  new Function('document', 'D', m[1])(document, D);
  return vr;
}

test('σελίδα μελέτης: «Αναθεώρηση P04 · ημερομηνία · σχ.», η ώρα μόνο στο tooltip, εξήγηση ISO 19650', () => {
  const vr = kefalidaMeletis({ ekdosh: '04', hmeromhnia: '15/12/2026 04:48', arithmos: 'A-DI-2.03-ΚΜ-01' });
  assert.equal(vr.textContent, 'Αναθεώρηση P04 · 15/12/2026 · σχ. A-DI-2.03-ΚΜ-01');
  assert.equal(vr.title, 'Αναθεώρηση του σχεδίου κατά ISO 19650 (P = προκαταρκτική) · 15/12/2026 04:48');
  assert.doesNotMatch(vr.textContent, /Έκδοση|04:48/);
});

test('σελίδα μελέτης: μονοψήφια αναθεώρηση ⇒ P0n· χωρίς ώρα / ημερομηνία χωρίς σφάλμα', () => {
  assert.equal(kefalidaMeletis({ ekdosh: 4, hmeromhnia: '23/12/2026', arithmos: 'Χ' }).textContent, 'Αναθεώρηση P04 · 23/12/2026 · σχ. Χ');
  const k = kefalidaMeletis({ ekdosh: '01', arithmos: 'Χ' });
  assert.match(k.textContent, /^Αναθεώρηση P01 · /);
  assert.equal(k.title, 'Αναθεώρηση του σχεδίου κατά ISO 19650 (P = προκαταρκτική)');
  assert.doesNotMatch(diavase('meleti.html'), /'Έκδοση '\s*\+\s*D\.ekdosh/, 'καμία «Έκδοση» για την αναθεώρηση του σχεδίου');
});

test('σελίδα ελέγχων: «Έκδοση εφαρμογής» στο κουμπί, στο tooltip και στο ιστορικό· καμία σκέτη «Έκδοση» αριθμού', () => {
  const html = diavase('index.html');
  assert.match(html, /\$\('#vern'\)\.textContent = 'Έκδοση εφαρμογής ' \+ ev\.v;/);
  assert.match(html, /vb\.title = 'Έκδοση εφαρμογής ' \+ ev\.v/);
  assert.match(html, /n\.textContent = 'Έκδοση εφαρμογής ' \+ x\.v;/);
  assert.match(html, /<h2 id="vdt">Ιστορικό εκδόσεων εφαρμογής<\/h2>/);
  assert.doesNotMatch(html, /'Έκδοση ' \+ (ev|x)\.v/);
  assert.doesNotMatch(html, /Αναθεώρηση P/, 'η αναθεώρηση σχεδίου δεν ανήκει στη σελίδα ελέγχων');
});
