// ΣΥΓ-ΜΕΛ-01, μέρος 2: προσαρμογέας μελέτης → πυρήνας συγκρούσεων, με τα νούμερα του K-QQ-2.03 από το εισιτήριο.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  stoixeiaApoMeleti, sygkrouseisMeletis, evrimataSygkrouseon, orthogonioApoPolygono, EIDOS_SYGKROUSIS,
} from '../../public/v3/sygkrouseis_meletis.js';
import { KANONAS_S_ALLA } from '../../public/v3/sygkrouseis.js';

// Ύψη του συνθετικού παραδείγματος (εκ. από το τελικό δάπεδο)· ο προσαρμογέας δεν έχει δικά του (ADR-0003).
const YPSI = Object.freeze({ dokari: Object.freeze({ katw: 240, panw: 275 }), ypsosToixou: 275 });
const orth = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Απόσπασμα του D της μελέτης K-QQ-2.03 (εκ.): δύο δοκάρια, τα δύο φρεάτια, μια κολόνα/τοιχίο από σκυρόδεμα που
// ακουμπά δοκάρι, ένας τοίχος από τούβλο, μια ζώνη και ένα χαμηλό έπιπλο κάτω από δοκάρι.
const D = {
  beams: [[913.4, 1071.8, 938.4, 1371.8], [913.4, 521.8, 938.4, 1021.8]],
  walls: [
    { m: 'ΣΚΥΡΟΔΕΜΑ', p: orth(913.4, 1021.8, 938.4, 1071.8) },          // κόμβος ανάμεσα στα δύο δοκάρια: S × S
    { m: 'ΤΟΥΒΛΟ', p: orth(900, 600, 910, 700) },
  ],
  epipla: [
    { n: 'ΦΡΕΑΤΙΟ_ΣΤ-Λ3', kwd: 'ΣΤ-Λ3', p: orth(895.9, 1341.8, 925.9, 1371.8), y0: 0, y1: 275 },
    { n: 'ΦΡΕΑΤΙΟ_ΣΤ-Κ2', kwd: 'ΣΤ-Κ2', p: orth(895.9, 686.8, 925.9, 716.8), y0: 0, y1: 275 },
    { n: 'ΖΩΝΗ_ΚΟΥΖΙΝΑΣ', p: orth(800, 500, 1000, 1400), y0: 0, y1: 275 },
    { n: 'ΚΟΥΖ_ΠΑΓΚΟΣ', kwd: 'Π1', p: orth(900, 800, 960, 900), y0: 0, y1: 90 },
  ],
};

test('K-QQ-2.03: δύο συγκρούσεις, ΣΤ-Λ3 και ΣΤ-Κ2 με δοκάρι (κριτήριο αποδοχής)', () => {
  const { sygkrouseis, paraleifthike } = sygkrouseisMeletis(D, YPSI);
  assert.deepEqual(sygkrouseis.map(c => [c.s, c.alla]), [['dokari:0', 'epiplo:0'], ['dokari:1', 'epiplo:1']]);
  assert.ok(sygkrouseis.every(c => c.kanonas === KANONAS_S_ALLA));
  const e = sygkrouseis[0].epikalypsi;   // 12,5 × 30 εκ. σε ύψος 2,40–2,75
  assert.ok(Math.abs(e.dx - 0.125) < 1e-9 && Math.abs(e.dz - 0.30) < 1e-9 && Math.abs(e.dy - 0.35) < 1e-9);
  assert.deepEqual(paraleifthike, []);
});

test('κολόνα/τοιχίο σκυροδέματος που ακουμπά ή μπαίνει σε δοκάρι δεν μετρά (S × S)', () => {
  const st = stoixeiaApoMeleti(D, YPSI);
  assert.equal(st.find(s => s.id === 'toixos:0').omada, 'S');
  assert.equal(st.find(s => s.id === 'dokari:0').omada, 'S');
  const { sygkrouseis } = sygkrouseisMeletis(D, YPSI);
  assert.ok(!sygkrouseis.some(c => c.s.startsWith('toixos') && c.alla.startsWith('dokari')));
});

test('ζώνες δεν είναι αντικείμενα, ο μη φέρων τοίχος δεν μπαίνει, το χαμηλό έπιπλο κάτω από δοκάρι = 0', () => {
  const st = stoixeiaApoMeleti(D, YPSI);
  assert.ok(!st.some(s => s.onoma.startsWith('ΖΩΝΗ')));
  assert.equal(st.filter(s => s.id.startsWith('toixos')).length, 1);
  assert.ok(!sygkrouseisMeletis(D, YPSI).sygkrouseis.some(c => c.alla === 'epiplo:3'));
});

test('επαφή χωρίς επικάλυψη = 0· επικάλυψη 2 εκ. > ανοχή 1 εκ. = 1', () => {
  const dokari = [[0, 0, 25, 300]];
  const akoumpa = { beams: dokari, epipla: [{ n: 'Α', p: orth(25, 0, 55, 30), y0: 0, y1: 275 }] };
  assert.equal(sygkrouseisMeletis(akoumpa, YPSI).sygkrouseis.length, 0);
  const kato = { beams: dokari, epipla: [{ n: 'Α', p: orth(0, 0, 25, 30), y0: 0, y1: 240 }] };   // έως την κάτω παρειά
  assert.equal(sygkrouseisMeletis(kato, YPSI).sygkrouseis.length, 0);
  const mesa = { beams: dokari, epipla: [{ n: 'Α', p: orth(23, 0, 53, 30), y0: 0, y1: 275 }] };
  assert.equal(sygkrouseisMeletis(mesa, YPSI).sygkrouseis.length, 1);
});

test('μεταλλάξεις: χωρίς ύψος δοκαριού μετρά και ο πάγκος· με τεράστια ανοχή δεν μετρά τίποτα', () => {
  assert.ok(sygkrouseisMeletis(D, { ...YPSI, dokari: { katw: 0, panw: 275 } }).sygkrouseis.some(c => c.alla === 'epiplo:3'));
  assert.equal(sygkrouseisMeletis(D, { ...YPSI, anoxi: 1 }).sygkrouseis.length, 0);
});

test('φέρων τοίχος που δεν είναι ορθογώνιος δεν μαντεύεται: πάει στο paraleifthike', () => {
  assert.deepEqual(orthogonioApoPolygono(orth(0, 0, 10, 20)), [0, 0, 10, 20]);
  const G = [[0, 0], [100, 0], [100, 20], [20, 20], [20, 100], [0, 100]];
  assert.equal(orthogonioApoPolygono(G), null);
  const { paraleifthike } = sygkrouseisMeletis({ walls: [{ m: 'ΣΚΥΡΟΔΕΜΑ', p: G }] }, YPSI);
  assert.deepEqual(paraleifthike, ['toixos:0']);
  assert.deepEqual(sygkrouseisMeletis({}).sygkrouseis, []);
});

test('ευρήματα στη μορφή της σελίδας: κείμενο με εκ., refs με πολύγωνο κάτοψης και ύψη', () => {
  const ev = evrimataSygkrouseon(D, YPSI);
  assert.equal(ev.length, 2);
  assert.equal(ev[0].k, EIDOS_SYGKROUSIS);
  assert.equal(ev[0].t, 'ΣΤ-Λ3 × Δοκάρι: επικάλυψη 12.5 × 30 εκ. σε ύψος 240–275 εκ.');
  assert.deepEqual(ev[0].refs[0], { n: 'ΣΤ-Λ3', t: 'm', polys: [orth(895.9, 1341.8, 925.9, 1371.8)], y0: 0, y1: 275 });
  assert.deepEqual(ev[0].refs[1].y0, 240);
});

test('ADR-0003: χωρίς ύψος κανένα δοκάρι ή τοίχος δεν ελέγχεται με μαντεψιά, και φαίνεται στο paraleifthike', () => {
  const { sygkrouseis, paraleifthike } = sygkrouseisMeletis(D);
  assert.deepEqual(sygkrouseis, []);
  assert.deepEqual([...paraleifthike].sort(), ['dokari:0', 'dokari:1', 'toixos:0']);
  assert.deepEqual(sygkrouseisMeletis(D, { ...YPSI, dokari: { katw: 240 } }).paraleifthike, ['dokari:0', 'dokari:1']);
  const meYpsos = { walls: [{ m: 'ΣΚΥΡΟΔΕΜΑ', p: orth(0, 0, 25, 100), y1: 300 }] };   // ύψος γραμμένο στον ίδιο τον τοίχο
  assert.deepEqual(sygkrouseisMeletis(meYpsos).paraleifthike, []);
});
