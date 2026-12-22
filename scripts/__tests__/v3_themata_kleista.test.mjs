// ΘΕΜ-ΚΛΕΙΣΤΑ-01 (#333, Γιώργος 22/12/2026: «όταν κλείνει ένα θέμα να εξαφανίζεται η πινέζα»): το «Εμφάνιση κλειστών» του
// ΚΟΙΝΟΥ φίλτρου θυμάται την επιλογή (localStorage)· όταν φαίνονται, οι καρφίτσες «Κλειστό» (2D + 3D) είναι αχνές και μικρότερες.
// Καθαρή λογική, ψεύτικη αποθήκη, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { KLEIDI_KLEISTON, diavaseKleista, grapseKleista, neoFiltro, filtroThematon } = await import('../../public/v3/filtro_thematon.js');
const { ADIAFANEIA_KLEISTOU, KLIMAKA_KLEISTOU, opsiKarfitsas, XROMATA_KATASTASIS } = await import('../../public/v3/karfitses.js');
const { karfitsesKatopsis, svgKarfitson } = await import('../../public/v3/themata_katopsis.js');

const apothiki = (arxi = {}) => {
  const m = new Map(Object.entries(arxi));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } };
};
const arnitiki = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };

test('μνήμη «Εμφάνιση κλειστών»: ανάγνωση / εγγραφή, άγνωστη τιμή ή αποθήκη που αρνείται = προεπιλογή', () => {
  assert.equal(diavaseKleista(apothiki({ [KLEIDI_KLEISTON]: '1' })), true);
  assert.equal(diavaseKleista(apothiki({ [KLEIDI_KLEISTON]: '0' })), false);
  assert.equal(diavaseKleista(apothiki({ [KLEIDI_KLEISTON]: 'true' })), null, 'μόνο «1» / «0»');
  assert.equal(diavaseKleista(apothiki()), null);
  assert.equal(diavaseKleista(null), null);
  assert.equal(diavaseKleista(arnitiki), null);
  const a = apothiki();
  grapseKleista(a, true); assert.equal(a.m.get(KLEIDI_KLEISTON), '1');
  grapseKleista(a, false); assert.equal(a.m.get(KLEIDI_KLEISTON), '0');
  assert.doesNotThrow(() => grapseKleista(arnitiki, true));
  assert.doesNotThrow(() => grapseKleista(null, true));
});

test('κοινό φίλτρο με αποθήκη: ξεκινά από τη μνήμη, γράφει ΜΟΝΟ όταν αλλάζει το «Εμφάνιση κλειστών», όχι τις καταστάσεις', () => {
  const a = apothiki({ [KLEIDI_KLEISTON]: '1' });
  const f = neoFiltro(undefined, { apothiki: a });
  assert.equal(f.pare().emfanisiKleiston, true, 'θυμάται');
  assert.ok(f.orates().includes('Κλειστό'));
  let grafes = 0; const set = a.setItem; a.setItem = (k, v) => { grafes++; set(k, v); };
  f.enallagi('Ανοιχτό');
  assert.equal(grafes, 0, 'οι καταστάσεις δεν αποθηκεύονται');
  f.orise({ emfanisiKleiston: false });
  assert.equal(a.m.get(KLEIDI_KLEISTON), '0'); assert.equal(grafes, 1);
  f.orise({ emfanisiKleiston: false });
  assert.equal(grafes, 1, 'ίδια τιμή = καμία εγγραφή');
  assert.equal(neoFiltro(undefined, { apothiki: a }).pare().emfanisiKleiston, false, 'νέα φόρτωση = η τελευταία επιλογή');
  assert.equal(neoFiltro(undefined, { apothiki: apothiki() }).pare().emfanisiKleiston, false, 'χωρίς μνήμη = κλειστά κρυφά');
  assert.equal(neoFiltro(undefined, { apothiki: arnitiki }).orise({ emfanisiKleiston: true }), true, 'αποθήκη που αρνείται: το φίλτρο δουλεύει');
  assert.deepEqual(filtroThematon.pare(), { emfanisiKleiston: false, katastaseis: [] }, 'το κοινό φίλτρο ξεκινά από την προεπιλογή (χωρίς αποθήκη)');
});

test('syndeseApothiki: η σελίδα δίνει την αποθήκη μετά· εφαρμόζει τη μνήμη, ειδοποιεί, και από εκεί και πέρα γράφει', () => {
  const f = neoFiltro(), kliseis = [];
  f.on(x => kliseis.push(x.emfanisiKleiston));
  assert.equal(f.syndeseApothiki(apothiki()), false, 'τίποτα αποθηκευμένο = καμία αλλαγή');
  const a = apothiki({ [KLEIDI_KLEISTON]: '1' });
  assert.equal(f.syndeseApothiki(a), true);
  assert.deepEqual(kliseis, [true], 'οι καρφίτσες ξαναϋπολογίζονται');
  f.orise({ emfanisiKleiston: false });
  assert.equal(a.m.get(KLEIDI_KLEISTON), '0');
  assert.equal(f.syndeseApothiki(arnitiki), false, 'αποθήκη που αρνείται = σιωπηλά τίποτα');
  assert.equal(f.syndeseApothiki(null), false);
});

test('όψη καρφίτσας: «Κλειστό» αχνή και μικρότερη, οι άλλες ως έχουν (ίδιες τιμές 2D / 3D)', () => {
  assert.ok(KLIMAKA_KLEISTOU < 1 && KLIMAKA_KLEISTOU >= 0.5);
  assert.ok(ADIAFANEIA_KLEISTOU < 1 && ADIAFANEIA_KLEISTOU >= 0.4, 'αχνή αλλά ορατή');
  assert.deepEqual(opsiKarfitsas('Κλειστό', 22), { m: 15, adiafaneia: ADIAFANEIA_KLEISTOU });
  assert.deepEqual(opsiKarfitsas('Κλειστό', 44), { m: 31, adiafaneia: ADIAFANEIA_KLEISTOU });
  for (const k of ['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο']) assert.deepEqual(opsiKarfitsas(k, 22), { m: 22, adiafaneia: 1 });
  assert.equal(XROMATA_KATASTASIS['Κλειστό'], '#2e9d4f', 'πράσινη');
});

test('κάτοψη 2D: κλειστά κρυφά από προεπιλογή· με «Εμφάνιση κλειστών» αχνά, μικρότερα, η κλίμακα ζουμ (data-k2s) ανέγγιχτη', () => {
  const me = (g, katastasi) => ({ thema: { guid: g, titlos: `Θέμα ${g[0]}`, katastasi, stoixeia: [] }, katopsi: { x: 1, y: 2, orofos: '5' } });
  const l = [me('a1111111-2222-4333-8444-555555555555', 'Ανοιχτό'), me('c1111111-2222-4333-8444-555555555555', 'Κλειστό')];
  assert.deepEqual(karfitsesKatopsis(l, '5').map(p => p.katastasi), ['Ανοιχτό']);
  const k = karfitsesKatopsis(l, '5', { katastaseis: ['Ανοιχτό', 'Κλειστό'] });
  const s = svgKarfitson(k, 0.02);
  const [anoixti, kleisti] = s.split('<g class="k2-karfitsa"').slice(1);
  assert.doesNotMatch(anoixti, /opacity|data-kleisto|scale\(0\.7\)/, 'η ανοιχτή ως έχει');
  assert.match(kleisti, new RegExp(`data-kleisto="1" opacity="${ADIAFANEIA_KLEISTOU}"`));
  assert.match(kleisti, /<g data-k2s="1" transform="scale\(0\.02\)"><g transform="scale\(0\.7\)"><path/, 'μικρότερη ΜΕΣΑ στην ομάδα του ζουμ');
  assert.equal((s.match(/class="k2-karfitsa"/g) || []).length, 2, 'ίδια κλάση (η σελίδα τη χρησιμοποιεί)');
  assert.equal((s.match(/<g/g) || []).length, (s.match(/<\/g>/g) || []).length, 'ισορροπημένες ομάδες');
});
