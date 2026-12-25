// Σύγκριση «αντίγραφο της μελέτης ↔ IFC»: μόνο συνθετικά δεδομένα (κανένα στοιχείο του πραγματικού έργου).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ANOXI_SYGKRISIS, katigoriaIfc, metatopisi, perioxiMeletis, stoixeiaIfc, stoixeiaMeletis, sygkrise, synopsi,
} from '../../public/v3/sygkrisi_meletis.js';

// Πλαίσιο: αρχή (0, 0) μ., 100 εκ./μ., στάθμη δαπέδου 3,00 μ.
const PL = { x0: 0, y0: 0, k: 100, stathmi: 3 };
// Feature του GLB από ορθογώνιο της σελίδας [x0, y0, x1, y1] εκ. και ύψη [κάτω, πάνω] εκ. (αντίστροφο του stoixeiaIfc).
const feat = (ifc, [x0, y0, x1, y1], [h0, h1]) => ({
  ifc, bb: [x0 / 100, 3 + h0 / 100, -y1 / 100, x1 / 100, 3 + h1 / 100, -y0 / 100],
});
const toixos = (bb, h = [0, 275], ar = 0) => ({ kat: 'toixoi', ar, bb, h: [null, h[1]] });
const ifcToixos = (bb, h = [-10, 275], ar = 0) => ({ kat: 'toixoi', ar, bb, h });

test('stoixeiaMeletis: τοίχοι από το περίγραμμα, δοκοί με τα ύψη του αντιγράφου, ανοίγματα από τα υπέρθυρα', () => {
  const D = {
    walls3d: [{ p: [[0, 0], [100, 0], [100, 20], [0, 20]], y1: 275 }, { p: [] }],
    beams: [[100, 50, 0, 25]],
    lintels: [[10, 0, 90, 20, 220, 'Θ1']],
  };
  assert.deepEqual(stoixeiaMeletis(D), [
    { kat: 'toixoi', ar: 0, bb: [0, 0, 100, 20], h: [null, 275] },
    { kat: 'dokoi', ar: 0, bb: [0, 25, 100, 50], h: [240, 275] },
    { kat: 'anoigmata', ar: 0, bb: [10, 0, 90, 20], h: [null, 220] },
  ]);
  assert.deepEqual(stoixeiaMeletis(D, { dokos: { kato: 250, pano: 280 } })[1].h, [250, 280]);
  assert.deepEqual(stoixeiaMeletis(null), []);
});

test('katigoriaIfc: τοίχοι, δοκοί χωρίς υπέρθυρα και σενάζ, πόρτες και παράθυρα', () => {
  assert.equal(katigoriaIfc({ ifc: 'IfcWall' }), 'toixoi');
  assert.equal(katigoriaIfc({ ifc: 'IfcBeam.BEAM' }), 'dokoi');
  assert.equal(katigoriaIfc({ ifc: 'IfcBeam.LINTEL' }), null);
  assert.equal(katigoriaIfc({ ifc: 'IfcBeam.USERDEFINED' }), null);
  assert.equal(katigoriaIfc({ ifc: 'IfcWindow' }), 'anoigmata');
  assert.equal(katigoriaIfc({ ifc: 'IfcSlab' }), null);
});

test('stoixeiaIfc: αντίστροφο του πλαισίου (z = −y) και φίλτρο περιοχής', () => {
  const F = [
    feat('IfcWall', [0, 0, 100, 20], [-10, 275]),
    feat('IfcWall', [900, 900, 1000, 920], [-10, 275]),
    feat('IfcSlab', [0, 0, 100, 100], [-10, 0]),
    { ifc: 'IfcWall', bb: [0, 0] },
  ];
  const L = stoixeiaIfc(F, PL);
  assert.equal(L.length, 2);
  assert.deepEqual(L[0].bb.map(Math.round), [0, 0, 100, 20]);
  assert.deepEqual(L[0].h.map(Math.round), [-10, 275]);
  assert.equal(stoixeiaIfc(F, PL, { perioxi: perioxiMeletis([toixos([0, 0, 100, 20])]) }).length, 1);
});

test('sygkrise: ίδιο αποτύπωμα, χωρισμένο αλλιώς στο IFC, χωρίς διαφορές', () => {
  const M = [toixos([0, 0, 200, 20])];
  const I = [ifcToixos([0, 0, 120, 20]), ifcToixos([120, 0, 200, 20], [-10, 240]), ifcToixos([120, 0, 200, 20], [240, 275])];
  const r = sygkrise(M, I);
  assert.deepEqual(r.diafores, []);
  assert.deepEqual(r.plithos, { toixoi: { meleti: 1, ifc: 3 } });
  assert.deepEqual(r.metatopisi, { dx: 0, dy: 0 });
});

test('sygkrise: τοίχος που λείπει από το IFC και τοίχος μόνο στο IFC', () => {
  const M = [toixos([0, 0, 200, 20]), toixos([0, 100, 20, 300], undefined, 1)];
  const I = [ifcToixos([0, 0, 200, 20]), ifcToixos([400, 0, 420, 200])];
  const r = sygkrise(M, I, { metatopisi: false });
  assert.deepEqual(r.diafores.map(d => [d.eidos, d.bb, d.embado]), [
    ['mono_meleti', [0, 100, 20, 300], 4000],
    ['mono_ifc', [400, 0, 420, 200], 4000],
    ['xoris_ifc', undefined, undefined],
  ]);
  assert.equal(r.diafores[2].meleti, 1);
});

test('sygkrise: η ανοχή θέσης κρίνει το πάχος της περιοχής (ίση με την ανοχή = καμία διαφορά)', () => {
  const M = [toixos([0, 0, 200, 20])];
  const mesa = sygkrise(M, [ifcToixos([0, 0, 200, 25])], { metatopisi: false });
  assert.deepEqual(mesa.diafores, []);
  const exo = sygkrise(M, [ifcToixos([0, 0, 200, 26])], { metatopisi: false });
  assert.deepEqual(exo.diafores.map(d => [d.eidos, d.bb]), [['mono_ifc', [0, 20, 200, 26]]]);
  assert.deepEqual(sygkrise(M, [ifcToixos([0, 0, 200, 26])], { metatopisi: false, anoxi: { thesi: 6, ypsos: 5 } }).diafores, []);
});

test('sygkrise: ύψος της στοίβας του IFC, με ανοχή (ίση με την ανοχή = καμία διαφορά)', () => {
  const M = [toixos([0, 0, 200, 20])];
  assert.deepEqual(sygkrise(M, [ifcToixos([0, 0, 200, 20], [-10, 270])]).diafores, []);
  const r = sygkrise(M, [ifcToixos([0, 0, 200, 20], [-10, 240])]);
  assert.deepEqual(r.diafores, [{ kat: 'toixoi', eidos: 'ypsos', meleti: 0, timi: 35 }]);
  const d = { kat: 'dokoi', ar: 0, bb: [0, 0, 200, 25], h: [240, 275] };
  assert.deepEqual(sygkrise([d], [{ ...d, h: [221, 231] }]).diafores, [{ kat: 'dokoi', eidos: 'ypsos', meleti: 0, timi: 44 }]);
});

test('metatopisi: σταθερή μετατόπιση του πλαισίου, αφαιρείται πριν από τη σύγκριση', () => {
  const M = [toixos([0, 0, 200, 20]), toixos([0, 100, 20, 300], undefined, 1), toixos([300, 0, 320, 300], undefined, 2)];
  const I = M.map((m, ar) => ifcToixos([m.bb[0] - 6, m.bb[1] + 4, m.bb[2] - 6, m.bb[3] + 4], undefined, ar));
  assert.deepEqual(metatopisi(M, I), { dx: -6, dy: 4 });
  const r = sygkrise(M, I);
  assert.deepEqual(r.metatopisi, { dx: -6, dy: 4 });
  assert.deepEqual(r.diafores, []);
  assert.ok(sygkrise(M, I, { metatopisi: false }).diafores.length > 0);
});

test('synopsi: πλήθη, εμβαδά και μέγιστη απόκλιση ύψους ανά κατηγορία', () => {
  const M = [toixos([0, 0, 200, 20]), toixos([0, 100, 20, 300], undefined, 1)];
  const I = [ifcToixos([0, 0, 200, 20], [-10, 240]), ifcToixos([400, 0, 420, 200])];
  assert.deepEqual(synopsi(sygkrise(M, I, { metatopisi: false })).toixoi, {
    meleti: 2, ifc: 2, mono_meleti: 1, mono_ifc: 1, embado_meleti: 4000, embado_ifc: 4000,
    ypsos: 1, megisto_ypsos: 35, xoris_ifc: 1,
  });
  assert.equal(ANOXI_SYGKRISIS.thesi, 5);
});

test('εργαλείο σύγκρισης: τα δωμάτια του ορόφου του ακινήτου δίνουν το πλαίσιο όπως στη σελίδα· άλλου ορόφου όχι', async () => {
  const { sygkrisiAkinitou } = await import('../sygkrisi_meletis.mjs');
  const D = { rooms: [{ global_id: 'R1', p: [[0, 0], [300, 0], [300, 400], [0, 400]] }] };
  const xoroi = [{ kod: 'K-1', f: '2', ifc: 'IfcSpace.INTERNAL', bb: [19.9, 3, -34.1, 23.1, 5.85, -29.9] }];
  const euretirio = { orofoi: [{ id: '2', stathmes: { FFL: 3 } }] };
  const r = { kodikos: 'K-1', D, xoroi, euretirio, orofoiFeats: () => [] };
  const dom = f => [{ gid: 'R1', f, bb: [20, 3, -34, 23, 5.85, -30] }];
  assert.equal(sygkrisiAkinitou({ ...r, domatia: dom('2') }).pigi, 'domatia');
  assert.equal(sygkrisiAkinitou({ ...r, domatia: dom('1') }).pigi, 'eythygrammisi');
  assert.equal(sygkrisiAkinitou(r).pigi, 'eythygrammisi', 'χωρίς GLB δωματίων: όπως πριν');
});
