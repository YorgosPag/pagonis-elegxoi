// 3D-ΜΕΣΑ-01 (#44), φάση 4: «Μπες μέσα» ανά ακίνητο — ταίριασμα με τον κωδικό (`kod`) του IfcSpace του ακινήτου (#383).
// Τα σχήματα των πεδίων είναι αυτά της αληθινής εξαγωγής (σχόλιο 7968791958 στο #44): n = περιγραφή, kod = zoni = κωδικός,
// ifc = «IfcSpace.INTERNAL» / «IfcSpace.USERDEFINED»· συνθετικά δεδομένα, κανένα πραγματικό μοντέλο.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { KEIMENA, einaiTouAkinitou, katastasiKoumpiou, koumpiMpesMesa, vresAkinito, xorosAkinitou, xorosEisodou, STO_IDIO_DAPEDO } = await import('../../public/v3/mesa_akinito.js');
const index = await import('../../public/v3/index.js');

// Όροφος Α (στάθμη 3,00): ακίνητο K-QQ-1.01 (κουτί 10×8) με δύο δωμάτια, ακίνητο K-QQ-1.010 δίπλα, πλάκα.
const L = 3;
const orofosA = [
  { n: 'Διαμέρισμα Α1.1', kod: 'K-QQ-1.01', zoni: 'K-QQ-1.01', ifc: 'IfcSpace.INTERNAL', bb: [0, L, -8, 10, L + 2.9, 0] },
  { n: 'ΣΑΛΟΝΙ–ΚΟΥΖΙΝΑ', kod: 'K-QQ-1.01-01', ifc: 'IfcSpace', bb: [0.2, L, -7.8, 6, L + 2.9, -2] }, // ο μεγαλύτερος
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', kod: 'K-QQ-1.01-03', ifc: ['IfcSpace.INTERNAL'], bb: [6.2, L, -7.8, 9.8, L + 2.9, -4] },
  { n: 'Διαμέρισμα Α1.10', kod: 'K-QQ-1.010', ifc: 'IfcSpace.INTERNAL', bb: [11, L, -8, 20, L + 2.9, 0] },
  { n: 'Μεζονέτα', kod: '  K-QQ-1.02 ', ifc: 'IfcSpace.USERDEFINED', bb: [30, L, -8, 34, L + 2.9, -4] }, // κενά γύρω από τον κωδικό
  { n: 'Πλάκα', kod: 'K-QQ-1.01', ifc: 'IfcSlab', bb: [0, L - 0.2, -8, 10, L, 0] },                      // ίδιος κωδικός, όχι χώρος
  // ημιυπαίθριος του K-QQ-1.01, ΜΕΓΑΛΥΤΕΡΟΣ από το σαλόνι, με κέντρο μέσα στο κουτί: ούτε ακίνητο ούτε δωμάτιο εισόδου
  { n: 'Ημιυπαίθριος', kod: 'K-QQ-1.01 ΗΜ-1', ifc: 'IfcSpace.USERDEFINED', bb: [0.1, L, -7.9, 9.9, L + 2.9, -0.1] },
  { n: 'K-QQ-1.05', ifc: 'IfcSpace.INTERNAL', bb: [40, L, -8, 44, L + 2.9, -4] },  // κωδικός μόνο στο Name: δεν ταιριάζει πια
  { n: 'Τύπος', kod: 'K-QQ-1.06', ifc: 'IfcSpaceType', bb: [50, L, -8, 54, L + 2.9, -4] },  // όχι IfcSpace
];
const orofosB = [{ n: 'Διαμέρισμα Α2.1', kod: 'K-QQ-2.01', ifc: 'IfcSpace.INTERNAL', bb: [0, 6, -8, 10, 8.9, 0] }];

test('ακριβής ισότητα: ο κωδικός πιάνει μόνο τον χώρο του ακινήτου (όχι 1.010, όχι δωμάτια, όχι άλλες κλάσεις)', () => {
  const tou = einaiTouAkinitou('K-QQ-1.01');
  assert.deepEqual(orofosA.map(tou), [true, false, false, false, false, false, false, false, false]);
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.01'), 0);
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.010'), 3);
  assert.equal(xorosAkinitou(orofosA, ' K-QQ-1.02'), 4, 'trim και στις δύο πλευρές');
  assert.equal(xorosAkinitou(orofosA, 'a-di-1.01'), null, 'πεζά: όχι (ο κωδικός είναι ακριβής)');
  assert.equal(xorosAkinitou(orofosA, 'Διαμέρισμα Α1.1'), null, 'η περιγραφή (n) δεν είναι κωδικός');
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.05'), null, 'κωδικός μόνο στο Name: όχι');
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.06'), null, 'IfcSpaceType: όχι');
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.01 ΗΜ-1'), 6, 'ο ημιυπαίθριος έχει δικό του κωδικό');
});

test('δωμάτιο: το όνομά του δεν ταιριάζει ως ακίνητο', () => {
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-1.01-0'), null);
  assert.equal(einaiTouAkinitou('K-QQ-1.01')(orofosA[2]), false);
});

test('κωδικός που λείπει / κενός: τίποτα', () => {
  assert.equal(xorosAkinitou(orofosA, 'K-QQ-9.99'), null);
  assert.equal(xorosEisodou(orofosA, 'K-QQ-9.99'), null);
  assert.equal(xorosAkinitou(orofosA, ''), null);
  assert.equal(xorosAkinitou(orofosA, null), null);
  assert.equal(xorosAkinitou(null, 'K-QQ-1.01'), null);
  assert.equal(einaiTouAkinitou('')({ n: '', kod: '', ifc: 'IfcSpace' }), false);
});

test('είσοδος: στο μεγαλύτερο δωμάτιο του ακινήτου· χωρίς δωμάτια, στον χώρο του ακινήτου', () => {
  assert.equal(xorosEisodou(orofosA, 'K-QQ-1.01'), 1, 'στο σαλόνι, όχι στον (μεγαλύτερο) ημιυπαίθριο');
  assert.equal(xorosEisodou(orofosA, 'K-QQ-1.02'), 4);
  assert.equal(xorosEisodou(orofosA, 'K-QQ-1.010'), 3, 'ο γείτονας δεν «κλέβει» δωμάτια');
});

test('μεζονέτα (#696): κουτί δύο σταθμών → είσοδος στο ΚΑΤΩ επίπεδο, όχι στο μεγαλύτερο δωμάτιο του πάνω', () => {
  const H = 2.9, mez = [
    { n: 'Μεζονέτα Μ1', kod: 'K-QQ-1.07', ifc: 'IfcSpace.INTERNAL', bb: [0, L, -8, 10, L + 2 * H, 0] },
    { n: 'ΣΑΛΟΝΙ', kod: 'K-QQ-1.07-01', ifc: 'IfcSpace', bb: [0.2, L, -7.8, 5, L + H, -2] },                 // κάτω, μικρότερο
    { n: 'ΥΠΝΟΔΩΜΑΤΙΑ', kod: 'K-QQ-1.07-05', ifc: 'IfcSpace', bb: [0.2, L + H, -7.8, 9.8, L + 2 * H, -0.2] }, // πάνω, μεγαλύτερο
  ];
  assert.equal(xorosEisodou(mez, 'K-QQ-1.07'), 1);
  assert.equal(xorosEisodou(mez.filter((_, i) => i !== 1), 'K-QQ-1.07'), 0, 'μόνο πάνω δωμάτια: ο χώρος του ακινήτου');
  assert.equal(STO_IDIO_DAPEDO, 0.5);
});

test('πολλοί όροφοι: βρίσκει τον όροφο· πρώτα ο ζητούμενος· δέχεται Map με rec.feats', () => {
  const FL = new Map([['1', { feats: orofosA }], ['2', { feats: orofosB }]]);
  assert.deepEqual(vresAkinito(FL, 'K-QQ-2.01'), { orofos: '2', akinito: 0, xoros: 0 });
  assert.deepEqual(vresAkinito(FL, 'K-QQ-1.01', '2'), { orofos: '1', akinito: 0, xoros: 1 });
  assert.deepEqual(vresAkinito([[1, orofosA]], 'K-QQ-1.01'), { orofos: '1', akinito: 0, xoros: 1 });
  assert.equal(vresAkinito(FL, 'K-QQ-9.99'), null);
  assert.equal(vresAkinito(null, 'K-QQ-1.01'), null);
});

function psevtoDoc() {
  return {
    createElement: tag => {
      const akroates = {}, attrs = {};
      return {
        tag, dataset: {}, style: {}, textContent: '', title: '',
        setAttribute: (k, v) => { attrs[k] = String(v); }, getAttribute: k => attrs[k] ?? null,
        addEventListener: (t, f) => { (akroates[t] ??= []).push(f); },
        click() { (akroates.click ?? []).forEach(f => f({ stopPropagation() {} })); },
      };
    },
  };
}

test('κουμπί: ενεργό με tooltip· χωρίς χώρο aria-disabled + «Ο χώρος του ακινήτου δεν υπάρχει στο μοντέλο»', () => {
  const patimata = [];
  const k = koumpiMpesMesa(psevtoDoc(), { kwd: ' K-QQ-1.01 ', vrethike: true, otanPatithei: kwd => patimata.push(kwd) });
  assert.equal(k.stoixeio.getAttribute('aria-disabled'), 'false');
  assert.equal(k.stoixeio.dataset.akinito, 'K-QQ-1.01');
  assert.match(k.stoixeio.title, /K-QQ-1\.01/);
  k.stoixeio.click();
  assert.deepEqual(patimata, ['K-QQ-1.01']);
  k.enimerose(false);
  assert.equal(k.stoixeio.getAttribute('aria-disabled'), 'true');
  assert.equal(k.stoixeio.title, KEIMENA.xoris);
  assert.equal(KEIMENA.xoris, 'Ο χώρος του ακινήτου δεν υπάρχει στο μοντέλο');
  k.stoixeio.click();
  assert.equal(patimata.length, 1, 'ανενεργό: κανένα πάτημα');
  assert.deepEqual(katastasiKoumpiou('X', false), { energo: false, title: KEIMENA.xoris });
});

test('εξάγονται από το index του v3', () => {
  for (const k of ['einaiTouAkinitou', 'xorosAkinitou', 'xorosEisodou', 'vresAkinito', 'koumpiMpesMesa']) assert.equal(typeof index[k], 'function', k);
});
