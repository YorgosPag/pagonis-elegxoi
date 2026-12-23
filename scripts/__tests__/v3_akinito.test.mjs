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
  // το ρολό προεξέχει 0,15 μ. από την όψη z = −3: το κουτί το περικλείει (#533)
  assert.deepEqual(k, { min: [0 - PERITHORIO, L - KATO, -8 - PERITHORIO], max: [9 + PERITHORIO, 9.0, -2.85 + PERITHORIO] });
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

// ΚΟΥΤΙ-ΑΚΙΝ-01 (#533): όπως το A-DI-1.01 του αληθινού μοντέλου (στάθμη 0,00). Ο εξώστης 2 μ. μπροστά από την όψη z = 37
// (πλάκα κοινή με τον διπλανό, χωρίς IfcSpace), ο ημιυπαίθριος ως IfcSpace της ζώνης του ακινήτου, πίσω εξώστης 1,3 μ.
const A = 'A-DI-1.01';
const ekso = [
  { kod: A, zoni: A, ifc: 'IfcSpace.INTERNAL', bb: [-37.5, 0, 27.8, -28.2, 2.85, 37] },
  { kod: `${A} ΗΜ-1`, zoni: A, ifc: 'IfcSpace.USERDEFINED', bb: [-35.2, 0, 35.9, -31.7, 2.85, 37] },
  { kod: 'A-DI-1.02', zoni: 'A-DI-1.02', ifc: 'IfcSpace.INTERNAL', bb: [-45.2, 0, 30, -37.5, 2.85, 37] },
  { kod: 'A-DI-1.02 ΗΜ-1', zoni: 'A-DI-1.02', ifc: 'IfcSpace.USERDEFINED', bb: [-44, 0, 35, -40, 2.85, 37] },
  { p: 'ΟΡΟΦΟΣ_1/IfcSlab/ΠΛΑΚΑ_ΔΑΠΕΔΟΥ_1', bb: [-46, -0.15, 16.1, -28.2, 0, 37] },
  { p: 'ΟΡΟΦΟΣ_1/IfcSlab/ΠΛΑΚΑ_ΕΞΩΣΤΗ_1_06', bb: [-44, -0.15, 37, -29.3, 0, 39] },
  { p: 'ΟΡΟΦΟΣ_1/IfcRailing/ΤΖΑΜΙ_1_04', bb: [-44, 0.13, 38.97, -29.25, 1.2, 39.01] },
  { p: 'ΟΡΟΦΟΣ_1/IfcRailing/ΤΖΑΜΙ_1_05', bb: [-29.29, 0.13, 37, -29.25, 1.2, 38.97] },
  { p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice/ΟΔΗΓΟΣ_2', bb: [-38.6, 0.1, 36.88, -37.1, 2.29, 36.91] },
  { p: 'ΟΡΟΦΟΣ_1/IfcSlab/ΠΛΑΚΑ_ΕΞΩΣΤΗ_1_11', bb: [-35.2, -0.15, 26.5, -29.6, 0, 27.8] },
  { p: 'ΟΡΟΦΟΣ_1/IfcRailing/ΚΑΓΚΕΛΟ_1_11', bb: [-35.2, 0.16, 26.54, -29.6, 1.13, 27.8] },
  { p: 'ΟΡΟΦΟΣ_1/IfcSlab/ΠΛΑΚΑ_ΕΞΩΣΤΗ_1_01', bb: [-47.2, -0.15, 33.5, -46, 0, 36.3] },   // του διπλανού, στο πλάι
  { p: 'ΟΡΟΦΟΣ_2/IfcSlab/ΠΛΑΚΑ_ΕΞΩΣΤΗ_2_06', bb: [-44, 2.85, 37, -29.3, 3.0, 39] },   // ο εξώστης του από πάνω (πάνω από το κουτί)
];
const mesa = (k, bb) => bb[0] >= k.min[0] && bb[2] >= k.min[2] && bb[3] <= k.max[0] && bb[5] <= k.max[2];

test('#533: οι χώροι του ακινήτου = ο ίδιος + ό,τι ανήκει στη ζώνη του (IfcZone), ποτέ του διπλανού', async () => {
  const { einaiXorosTouAkinitou, einaiTouAkinitou } = await import('../../public/v3/mesa_akinito.js');
  assert.deepEqual(xoroiAkinitou(ekso, einaiXorosTouAkinitou(A)), [0, 1], 'με τον ημιυπαίθριο');
  assert.deepEqual(xoroiAkinitou(ekso, einaiTouAkinitou(A)), [0], 'το «Μπες μέσα» μένει στον ίδιο τον χώρο');
  assert.deepEqual(xoroiAkinitou(ekso, einaiXorosTouAkinitou('A-DI-1.0')), [], 'ακριβής κωδικός');
  assert.deepEqual(xoroiAkinitou(ekso, einaiXorosTouAkinitou('')), []);
  // εξώστης ως IfcSpace (IsExternal) της ζώνης, όταν τον βάλει η λωρίδα Α: μπαίνει χωρίς άλλη αλλαγή
  const meXoro = [...ekso, { kod: `${A} ΕΞ-1`, zoni: A, ifc: 'IfcSpace.EXTERNAL', bb: [-37.5, 0, 37, -29.3, 2.85, 39] }];
  assert.deepEqual(xoroiAkinitou(meXoro, einaiXorosTouAkinitou(A)), [0, 1, 13]);
});

test('#533: διαμέρισμα με εξώστη 2 μ. → ο εξώστης, το κάγκελο και το ρολό μέσα στο κουτί, ο διπλανός όχι', () => {
  const k = koutiAkinitou({ feats: ekso, xoroi: [0, 1], stathmi: 0, perithorio: 0 });
  for (const i of [5, 6, 7, 8, 9, 10]) {
    const bb = ekso[i].bb;
    assert.ok(bb[2] >= k.min[2] && bb[5] <= k.max[2], `${ekso[i].p}: όλο το βάθος του μέσα`);
  }
  assert.equal(k.max[2], 39.01, 'ως την εξωτερική παρειά του κάγκελου (2 μ. + τζάμι)');
  assert.equal(k.min[2], 26.5, 'και ο πίσω εξώστης');
  assert.deepEqual([k.min[0], k.max[0]], [-37.5, -28.2], 'πλάτος: μόνο του ακινήτου, όχι όλη η κοινή πλάκα εξώστη');
  assert.ok(mesa(k, ekso[0].bb) && mesa(k, ekso[1].bb));
  assert.ok(!mesa(k, ekso[11].bb), 'ο εξώστης του διπλανού στο πλάι μένει έξω');
  assert.equal(k.max[1], 2.85, 'ο εξώστης του από πάνω δεν ανεβάζει το κουτί');
  // με το περιθώριο της σελίδας
  const p = koutiAkinitou({ feats: ekso, xoroi: [0, 1], stathmi: 0 });
  assert.equal(p.max[2], 39.01 + PERITHORIO);
});

test('#533: η πλάκα του ορόφου, στοιχεία μακριά ή στο ακριβές όριο δεν μεγαλώνουν το κουτί· όριο προεξοχής', async () => {
  const { MEGISTI_PROEXOXI, proektasiKleisimaton } = await import('../../public/v3/akinito.js');
  const e = [0, 0, 0, 10, 3, 10];
  const plaka = bb => ({ ifc: 'IfcSlab', bb });
  assert.deepEqual(proektasiKleisimaton([plaka([-5, -0.2, -5, 20, 0, 20])], e, -0.5, 3), e, 'πλάκα ορόφου που περιέχει τους χώρους');
  assert.deepEqual(proektasiKleisimaton([plaka([0, -0.2, 11, 10, 0, 13])], e, -0.5, 3), e, 'πιο μακριά από EPAFI');
  assert.deepEqual(proektasiKleisimaton([plaka([10, -0.2, 10, 12, 0, 12])], e, -0.5, 3), e, 'στη γωνία (μόνο άκρη)');
  assert.deepEqual(proektasiKleisimaton([plaka([10, -0.2, 0, 12, 0, 10])], e, -0.5, 3), [0, 0, 0, 12, 3, 10], 'στο πλάι x');
  assert.deepEqual(proektasiKleisimaton([plaka([2, -0.2, -20, 8, 0, 0])], e, -0.5, 3), [0, 0, -MEGISTI_PROEXOXI, 10, 3, 10], 'ως MEGISTI_PROEXOXI');
  assert.deepEqual(proektasiKleisimaton([{ ifc: 'IfcWall', bb: [2, 0, 10, 8, 3, 12] }], e, -0.5, 3), e, 'τοίχος: όχι στοιχείο κλεισίματος');
  assert.deepEqual(proektasiKleisimaton([plaka([2, 5, 10, 8, 5.2, 12])], e, -0.5, 3), e, 'άλλος όροφος');
  assert.deepEqual(proektasiKleisimaton([{ ifc: 'IfcRailing' }, null], e, -0.5, 3), e, 'χωρίς bb');
});

test('#533: στοιχεία του από πάνω ορόφου (κάτω παρειά στο πάνω των χώρων) δεν μεγαλώνουν το κουτί', async () => {
  const { proektasiKleisimaton } = await import('../../public/v3/akinito.js');
  // βαθύτερη πλάκα εξώστη (3 μ.) και κάγκελο στον από πάνω όροφο, ακριβώς πάνω από τον εξώστη 2 μ. του ακινήτου
  const pano = [
    { p: 'ΟΡΟΦΟΣ_2/IfcSlab/ΠΛΑΚΑ_ΕΞΩΣΤΗ_2_06', bb: [-44, 2.85, 37, -29.3, 3.0, 40] },
    { p: 'ΟΡΟΦΟΣ_2/IfcRailing/ΤΖΑΜΙ_2_04', bb: [-44, 2.8499999, 37, -29.25, 4.2, 40.01] },   // στρογγύλευση GLB
  ];
  const feats = [...ekso.slice(0, 12), ...pano];
  const k = koutiAkinitou({ feats, xoroi: [0, 1], stathmi: 0, perithorio: 0 });
  assert.equal(k.max[2], 39.01, 'μόνο ο εξώστης 2 μ. του ακινήτου, όχι του από πάνω');
  assert.equal(k.max[1], 2.85);
  const e = [-37.5, 0, 27.8, -28.2, 2.85, 37];
  assert.deepEqual(proektasiKleisimaton(pano, e, -0.5, 2.85), e);
  // ο εξώστης του ορόφου (κάτω παρειά κάτω από το πάνω των χώρων) μετρά ακόμα
  assert.equal(proektasiKleisimaton([{ ifc: 'IfcSlab', bb: [-37, 2.83, 37, -30, 2.85, 38] }], e, -0.5, 2.85)[5], 38);
});

test('#533 (όριο, καταγραφή): πλάκα μπροστά από εσωτερική όψη μεγαλώνει κι αυτή το κουτί ως MEGISTI_PROEXOXI', async () => {
  const { MEGISTI_PROEXOXI, proektasiKleisimaton } = await import('../../public/v3/akinito.js');
  // πλατύσκαλο 4 μ. δίπλα στον κοινό τοίχο x = 10: η όψη δεν ξέρει ότι είναι εσωτερική (λύση: IsExternal, λωρίδα Α)
  const e = [0, 0, 0, 10, 3, 10];
  const platyskalo = { p: 'ΟΡΟΦΟΣ_1/IfcSlab/ΠΛΑΤΥΣΚΑΛΟ', bb: [10, -0.2, 2, 14, 0, 8] };
  assert.equal(proektasiKleisimaton([platyskalo], e, -0.5, 3)[3], 10 + MEGISTI_PROEXOXI);
});
