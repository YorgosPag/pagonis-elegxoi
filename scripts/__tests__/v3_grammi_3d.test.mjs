// Τα εργαλεία του 3D της μελέτης: μία γραμμή, ένα πάνελ τη φορά. Εδώ η καθαρή λογική· η αληθινή σελίδα στο selida_grammi_3d.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cssGrammis3d, einaiMinima, epomeniThesi, ERGALEIA, grammi3d, ORIA, thesiPlaisiou } from '../../public/v3/grammi_3d.js';
import { YPSOS_GRAMMIS_PX } from '../../public/v3/fylla_kinitou.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { PLIKTRA_3D } from '../../public/v3/pliktra.js';

test('κάθε εργαλείο έχει μία εντολή του μητρώου, άρα εικονίδιο, όνομα και υπόδειξη', () => {
  for (const e of ERGALEIA) assert.equal(MITROO.filter(x => x.epiloges.includes(`.v3-fylla-grammi [data-ergaleio="${e.id}"]`)).length, 1, e.id);
});

test('ύψος: η γραμμή ως 48 px και χωρά στόχο αφής 44 px', () => {
  assert.ok(YPSOS_GRAMMIS_PX <= 48 && YPSOS_GRAMMIS_PX >= 44 + 3);
});

test('βέλη, Home, End: κυκλικά μέσα στη γραμμή· τα άλλα πλήκτρα περνούν', () => {
  assert.deepEqual([['ArrowRight', 0], ['ArrowRight', 5], ['ArrowLeft', 0], ['Home', 3], ['End', 3], ['a', 3]].map(([k, i]) => epomeniThesi(k, i, 6)), [1, 0, 5, 0, 5, null]);
  assert.equal(epomeniThesi('ArrowRight', -1, 0), null);
});

test('η οδηγία ποντικιού δεν φαίνεται στο 3D και είναι στη βοήθεια «?»· τα μηνύματα φαίνονται', () => {
  assert.equal(einaiMinima('Σύρετε για περιστροφή · ροδέλα για ζουμ'), false);
  assert.equal(einaiMinima(''), false);
  assert.equal(einaiMinima('Το άνοιγμα δεν βρέθηκε στο 3D του IFC'), true);
  for (const p of ['Σύρσιμο', 'Δεξί κλικ + σύρσιμο', 'Ροδέλα', 'Κλικ']) assert.ok(PLIKTRA_3D.some(x => x.pliktra === p), p);
});

test('CSS: κάθε εργαλείο κρύβει όλα τα άλλα, χρώματα μόνο από tokens', () => {
  const css = cssGrammis3d();
  for (const e of ERGALEIA) assert.match(css, new RegExp(`\\[data-ergaleio="${e.id}"\\] :is\\(.*:not\\(${e.mera.join().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)\\{display:none!important\\}`));
  assert.doesNotMatch(css, /:\s*#[0-9a-f]{3,8}\b|rgba?\(/i);
});

test('το πλαίσιο: πάνω από το εικονίδιό του, μέσα στο 3D· τα όρια είναι παράμετροι', () => {
  assert.equal(thesiPlaisiou(700, 300, 1000), 550);
  assert.deepEqual([thesiPlaisiou(20, 300, 1000), thesiPlaisiou(990, 300, 1000)], [ORIA.kenoPx, 1000 - 300 - ORIA.kenoPx]);
  assert.deepEqual([ORIA.platosPx, ORIA.ypsos, ORIA.ypsosStenou], [360, 0.25, 0.35]);
  const css = cssGrammis3d(ERGALEIA, { oria: { ...ORIA, platosPx: 222, ypsos: 0.11, ypsosStenou: 0.22 } });
  for (const x of ['min(222px', 'max-height:11%', 'max-height:22%']) assert.ok(css.includes(x), x);
});

test('χωρίς σελίδα: αδρανές', () => { grammi3d(null)(); });
