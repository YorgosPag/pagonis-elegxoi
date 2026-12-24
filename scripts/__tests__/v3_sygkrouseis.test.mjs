// ΣΥΓ-ΜΕΛ-01 (#62): σκληρή σύγκρουση S × άλλα, με κουτιά γνωστών διαστάσεων (τα δύο φρεάτια του K-QQ-2.03 στα μέτρα).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { omadaApoIfc, epikalypsiKoution, vresSygkrouseis, ANOXI_SYGKROUSIS } from '../../public/v3/sygkrouseis.js';

// δοκάρι x 9,134–9,384 · z 10,718–13,718 · κάτω παρειά +2,40 (από το εύρημα του #62), ύψος 0,40
const dokari = { id: 'D', omada: 'S', bb: [9.134, 2.4, 10.718, 9.384, 2.8, 13.718] };
const freatio = { id: 'ΣΤ-Λ3', omada: 'A', bb: [8.959, 0, 13.418, 9.259, 2.75, 13.718] };

test('επικάλυψη > ανοχή = 1 σύγκρουση, με τις διαστάσεις της επικάλυψης', () => {
  const r = vresSygkrouseis([dokari, freatio]);
  assert.equal(r.sygkrouseis.length, 1);
  const e = r.sygkrouseis[0].epikalypsi;
  assert.ok(Math.abs(e.dx - 0.125) < 1e-9 && Math.abs(e.dy - 0.35) < 1e-9 && Math.abs(e.dz - 0.30) < 1e-9);
  assert.deepEqual([r.sygkrouseis[0].s, r.sygkrouseis[0].alla], ['D', 'ΣΤ-Λ3']);
});

test('επαφή χωρίς επικάλυψη = 0· επικάλυψη ίση με την ανοχή = 0', () => {
  const kolla = { id: 'Κ', omada: 'A', bb: [9.384, 2.4, 10.718, 9.9, 2.8, 13.718] };
  assert.equal(vresSygkrouseis([dokari, kolla]).sygkrouseis.length, 0);
  const miso = { id: 'Μ', omada: 'A', bb: [9.384 - ANOXI_SYGKROUSIS, 2.4, 10.718, 9.9, 2.8, 13.718] };
  assert.equal(vresSygkrouseis([dokari, miso]).sygkrouseis.length, 0);
  const ligo = { id: 'Λ', omada: 'A', bb: [9.384 - 0.02, 2.4, 10.718, 9.9, 2.8, 13.718] };
  assert.equal(vresSygkrouseis([dokari, ligo]).sygkrouseis.length, 1);
});

test('κάτω από το δοκάρι (χωρίς επικάλυψη σε ύψος) = 0', () => {
  const xamila = { id: 'Χ', omada: 'A', bb: [8.959, 0, 13.418, 9.259, 2.4, 13.718] };
  assert.equal(vresSygkrouseis([dokari, xamila]).sygkrouseis.length, 0);
});

test('S × S (κολόνα × δοκάρι) δεν μετρά· Α × Α δεν μετρά', () => {
  const kolona = { id: 'Κολ', omada: 'S', bb: [9.2, 0, 10.7, 9.5, 3.1, 11.2] };
  assert.equal(vresSygkrouseis([dokari, kolona]).sygkrouseis.length, 0);
  const a2 = { ...freatio, id: 'Ε2' };
  assert.equal(vresSygkrouseis([freatio, a2]).sygkrouseis.length, 0);
});

test('η ομάδα βγαίνει από την κλάση IFC, όχι από όνομα', () => {
  assert.equal(omadaApoIfc('IfcBeam'), 'S');
  assert.equal(omadaApoIfc('IfcColumn'), 'S');
  assert.equal(omadaApoIfc('IfcWallStandardCase', true), 'S');
  assert.equal(omadaApoIfc('IfcWallStandardCase', false), 'A');
  assert.equal(omadaApoIfc('IfcWall'), 'A');
  assert.equal(omadaApoIfc('IfcFurniture'), 'A');
  assert.equal(omadaApoIfc(null), null);
  assert.equal(omadaApoIfc(undefined), null);
});

test('στοιχεία χωρίς κουτί ή χωρίς ομάδα δεν μαντεύονται: αναφέρονται ως παραλειφθέντα', () => {
  const r = vresSygkrouseis([dokari, freatio, { id: 'Ξ', omada: null, bb: freatio.bb }, { id: 'Υ', omada: 'A' }, { id: 'Ζ', omada: 'A', bb: [1, 1, 1, 0, 0, 0] }]);
  assert.equal(r.sygkrouseis.length, 1);
  assert.deepEqual(r.paraleifthike, ['Ξ', 'Υ', 'Ζ']);
});

test('επικαλυψη: άκυρη είσοδος → null· σταθερή σειρά αποτελεσμάτων', () => {
  assert.equal(epikalypsiKoution(null, dokari.bb), null);
  assert.equal(epikalypsiKoution([0, 0, 0, NaN, 1, 1], dokari.bb), null);
  const f2 = { ...freatio, id: 'ΣΤ-Κ2' };
  assert.deepEqual(vresSygkrouseis([dokari, freatio, f2]).sygkrouseis.map(x => x.alla), ['ΣΤ-Λ3', 'ΣΤ-Κ2']);
  assert.deepEqual(vresSygkrouseis([]), { sygkrouseis: [], paraleifthike: [] });
  assert.deepEqual(vresSygkrouseis(null), { sygkrouseis: [], paraleifthike: [] });
});

test('η ανοχή είναι ρυθμιζόμενη', () => {
  const ligo = { id: 'Λ', omada: 'A', bb: [9.384 - 0.02, 2.4, 10.718, 9.9, 2.8, 13.718] };
  assert.equal(vresSygkrouseis([dokari, ligo], { anoxi: 0.05 }).sygkrouseis.length, 0);
});
