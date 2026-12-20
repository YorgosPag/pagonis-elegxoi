// ΜΕΛ-3D (#65), φάση 1: απομόνωση ακινήτου = όροφος «Μόνο» + κουτί τομής από τους IfcSpace του ακινήτου (+ περιθώριο).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KATO, PANO_OROFIS, PERITHORIO, apomonoseAkinito, koutiAkinitou, xoroiAkinitou } from '../../public/v3/akinito.js';

// Όροφος στη στάθμη 6,00· επόμενη 9,20. Δύο χώροι του A-DI-2.03, ένας του διπλανού, πλάκα οροφής (κάτω παρειά 9,00), ρολό.
const L = 6, EP = 9.2;
const feats = [
  { n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', akinito: 'A-DI-2.03', bb: [0, L, -8, 5, L + 2.9, -3] },
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', ifc: 'IfcSpace', akinito: 'A-DI-2.03', bb: [5, L, -8, 9, L + 2.9, -4] },
  { n: 'ΔΙΠΛΑΝΟ', ifc: 'IfcSpace', akinito: 'A-DI-2.04', bb: [9.3, L, -8, 14, L + 2.9, -3] },
  { n: 'ΠΛΑΚΑ ΟΡΟΦΗΣ', ifc: 'IfcSlab', bb: [-1, 9.0, -9, 15, 9.2, 0] },
  { n: 'ΠΛΑΚΑ ΔΑΠΕΔΟΥ', ifc: 'IfcSlab', bb: [-1, 5.8, -9, 15, 6.0, 0] },
  { n: 'ΡΟΛΟ', ifc: 'IfcShadingDevice', bb: [1, 8.5, -2.95, 3, 8.8, -2.85] },
  { n: 'ΧΩΡΟΣ ΧΩΡΙΣ bb', ifc: 'IfcSpace', akinito: 'A-DI-2.03' },
];
const touAkinitou = f => f.akinito === 'A-DI-2.03';

test('χώροι του ακινήτου: μόνο IfcSpace με bb που ανήκουν σε αυτό', () => {
  assert.deepEqual(xoroiAkinitou(feats, touAkinitou), [0, 1]);
  assert.deepEqual(xoroiAkinitou(feats, () => true), [0, 1, 2], 'ποτέ πλάκα ή ρολό ως «χώρος»');
  assert.deepEqual(xoroiAkinitou([{ ifc: ['IfcSpace'], bb: [0, 0, 0, 1, 1, 1] }], () => true), [0], 'κλάση ως λίστα');
  assert.deepEqual(xoroiAkinitou(feats, null), []);
  assert.deepEqual(xoroiAkinitou(null, touAkinitou), []);
});

test('κουτί: χώροι ± περιθώριο οριζόντια, πλάκα δαπέδου με πάχος, πάνω στην κάτω παρειά της πλάκας οροφής', () => {
  const k = koutiAkinitou({ feats, xoroi: [0, 1], stathmi: L, epomeniStathmi: EP });
  assert.deepEqual(k, { min: [0 - PERITHORIO, L - KATO, -8 - PERITHORIO], max: [9 + PERITHORIO, 9.0, -3 + PERITHORIO] });
  assert.ok(k.min[1] <= 5.8, 'φαίνεται όλο το πάχος της πλάκας δαπέδου');
  assert.ok(k.max[2] > -2.85, 'το ρολό της πρόσοψης μέσα στο περιθώριο');
  assert.ok(k.max[0] < 9.3 + 0.1 + PERITHORIO, 'ο διπλανός μένει (σχεδόν όλος) έξω');
});

test('κουτί: με πλάκα οροφής (διακόπτης) ή χωρίς πλάκα στο μοντέλο', () => {
  const k = koutiAkinitou({ feats, xoroi: [0, 1], stathmi: L, epomeniStathmi: EP, orofi: true });
  assert.equal(k.max[1], 9.2 + PANO_OROFIS);
  const xoris = feats.filter(f => f.n !== 'ΠΛΑΚΑ ΟΡΟΦΗΣ');
  assert.equal(koutiAkinitou({ feats: xoris, xoroi: [0, 1], stathmi: L, epomeniStathmi: EP }).max[1], EP, 'η επόμενη στάθμη');
  assert.equal(koutiAkinitou({ feats: xoris, xoroi: [0, 1], stathmi: L }).max[1], L + 2.9, 'το πάνω των χώρων');
  const makria = [...feats.slice(0, 3), { ifc: 'IfcSlab', bb: [40, 8.0, -9, 50, 8.2, 0] }];
  assert.equal(koutiAkinitou({ feats: makria, xoroi: [0, 1], stathmi: L, epomeniStathmi: EP }).max[1], EP, 'πλάκα αλλού δεν μετρά');
  const pentaKato = koutiAkinitou({ feats, xoroi: [0], stathmi: L, perithorio: 0 });
  assert.deepEqual(pentaKato.min, [0, L - KATO, -8]);
});

test('κουτί: μεταλλάξεις → null (ποτέ κουτί από το πουθενά)', () => {
  const v = { feats, xoroi: [0, 1], stathmi: L, epomeniStathmi: EP };
  assert.equal(koutiAkinitou({ ...v, xoroi: [] }), null, 'χωρίς χώρο');
  assert.equal(koutiAkinitou({ ...v, xoroi: [3] }), null, 'πλάκα αντί για χώρο');
  assert.equal(koutiAkinitou({ ...v, xoroi: [6] }), null, 'χώρος χωρίς bb');
  assert.equal(koutiAkinitou({ ...v, xoroi: [99] }), null, 'ανύπαρκτος δείκτης');
  assert.equal(koutiAkinitou({ ...v, stathmi: undefined }), null, 'χωρίς στάθμη');
  assert.equal(koutiAkinitou({ ...v, epomeniStathmi: L - 1 }), null, 'επόμενη στάθμη από κάτω');
  assert.equal(koutiAkinitou({ ...v, perithorio: -1 }), null);
  assert.equal(koutiAkinitou({ ...v, perithorio: 50 }), null);
  assert.equal(koutiAkinitou({ ...v, perithorio: NaN }), null);
  assert.equal(koutiAkinitou(), null);
});

function pseytikosV3() {
  const klisi = [];
  const v3 = {
    euretirio: { orofoi: [{ id: '1', stathmes: { L: 3, tomi: 4 } }, { id: '2', stathmes: { L, tomi: L + 1 } }, { id: '3', stathmes: { L: EP, tomi: EP + 1 } }] },
    orofos: async (id, l) => { klisi.push(['orofos', id, l]); },
    stoixeia: id => (klisi.push(['stoixeia', id]), id === '2' ? feats : []),
    tomi: { orizontia: on => klisi.push(['orizontia', on]), kouti: (on, o) => klisi.push(['kouti', on, o]) },
  };
  return { v3, klisi };
}

test('απομόνωση στον v3: όροφος «Μόνο», χωρίς οριζόντια, κουτί από τους χώρους', async () => {
  const { v3, klisi } = pseytikosV3();
  const r = await apomonoseAkinito(v3, { orofos: 2, einaiTouAkinitou: touAkinitou });
  assert.equal(r.ok, true);
  assert.equal(r.xoroi, 2);
  assert.deepEqual(klisi, [['orofos', '2', 'one'], ['stoixeia', '2'], ['orizontia', false], ['kouti', true, r.kouti]]);
  assert.equal(r.kouti.max[1], 9.0);
});

test('απομόνωση: χωρίς όροφο ή χωρίς χώρους του ακινήτου → μήνυμα, η τομή δεν αλλάζει', async () => {
  let { v3, klisi } = pseytikosV3();
  assert.equal((await apomonoseAkinito(v3, { orofos: '9', einaiTouAkinitou: touAkinitou })).ok, false);
  assert.deepEqual(klisi, []);
  ({ v3, klisi } = pseytikosV3());
  const r = await apomonoseAkinito(v3, { orofos: '1', einaiTouAkinitou: touAkinitou });
  assert.deepEqual(r, { ok: false, minima: 'Το μοντέλο του ορόφου δεν έχει χώρους (IfcSpace) του ακινήτου.' });
  assert.ok(!klisi.some(([k]) => k === 'kouti' || k === 'orizontia'));
  ({ v3, klisi } = pseytikosV3());
  assert.equal((await apomonoseAkinito(v3, { orofos: '2', einaiTouAkinitou: touAkinitou, perithorio: -3 })).ok, false);
  assert.ok(!klisi.some(([k]) => k === 'kouti'));
});
