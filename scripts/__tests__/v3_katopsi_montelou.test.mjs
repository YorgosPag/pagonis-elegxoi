// ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): η στρώση «Κάτοψη μοντέλου» της σελίδας (public/v3/katopsi_montelou.js), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  KATASTASEIS, oratotita, katastasiApo, epomeni, klasiStrosis, dGrammis, etiketa, strosi, enoseSeKatopsi, svgOrofou, koumpiaHtml, CSS, ID_STROSIS,
} from '../../public/v3/katopsi_montelou.js';

const KM = {
  ekdosi: 1,
  pigi: { anatheorisi: 'P07', imerominia: '21/12/2026' },
  floors: { 1: [{ l: 'A-WALL', s: [[0, 0, 2, -1.5]] }, { l: 'A-FLOR-OVHD', s: [[0, 0, 1, 1]] }], 2: [] },
  keimena: { 1: [[1, 2, 0.2, 'Σ<Α>Λ', 90, 'A-AREA-IDEN'], [0, 0, 1, 'ΤΙΤΛΟΣ', 0, 'G-ANNO-TITL']] },
};

test('τρεις καταστάσεις: ορατότητα και αντίστροφα', () => {
  assert.deepEqual(KATASTASEIS, ['dwg', 'montelo', 'sygkrisi']);
  assert.deepEqual(oratotita('dwg'), { base: true, montelo: false });
  assert.deepEqual(oratotita('montelo'), { base: false, montelo: true });
  assert.deepEqual(oratotita('sygkrisi'), { base: true, montelo: true });
  assert.deepEqual(oratotita('άγνωστη'), oratotita('dwg'));
  for (const k of KATASTASEIS) { const o = oratotita(k); assert.equal(katastasiApo(o.base, o.montelo), k); }
  assert.equal(katastasiApo(false, false), 'dwg');
  assert.equal(epomeni('dwg'), 'montelo'); assert.equal(epomeni('sygkrisi'), 'dwg');
});

test('klasiStrosis: επίπεδα AIA του pagonis_bim', () => {
  const p = { 'A-WALL': 'tomi', 'S-COLS': 'tomi', 'A-WALL-INSU': 'monosi', 'A-DOOR': 'porta', 'A-FLOR-OVHD': 'pano', 'A-FLOR-STRS-OTLN': 'skala',
    'A-FLOR-BALC': 'provoli', 'A-AREA-IDEN': 'xoros', 'A-EQPM': 'exoplismos', 'G-ANNO-TITL': 'titlos', 'A-GLAZ-SILL': 'parathyro', '0': 'allo', 'A-WALLX': 'allo' };
  for (const [l, k] of Object.entries(p)) assert.equal(klasiStrosis(l), k, l);
});

test('dGrammis: y αναστρέφεται όπως η κάτοψη της σελίδας, κανένα −0', () => {
  assert.equal(dGrammis([0, 0, 2, -1.5, 3, 1]), 'M0 0L2 1.5L3 -1');
  assert.equal(dGrammis([1, 2]), '');
  assert.equal(dGrammis(null), '');
});

test('enoseSeKatopsi: γεμίζει τους ορόφους και βάζει τη στρώση μία φορά', () => {
  const K = { layers: [{ id: 'base' }], floors: { 1: { base: [1], texts: [] } } };
  assert.deepEqual(enoseSeKatopsi(K, KM), ['1']);
  assert.deepEqual(K.floors[1].base, [1], 'το DWG μένει');
  assert.equal(K.floors[1].montelo, KM.floors[1]);
  enoseSeKatopsi(K, KM);
  assert.equal(K.layers.filter(l => l.id === ID_STROSIS).length, 1);
  const L = K.layers.find(l => l.id === ID_STROSIS);
  assert.equal(L.name, 'Κάτοψη μοντέλου (IFC P07 · 21/12/2026)');
  assert.equal(L.off, 1, 'η σελίδα ανοίγει όπως πριν (DWG)');
  assert.deepEqual(enoseSeKatopsi(K, null), []);
  assert.deepEqual(enoseSeKatopsi({}, { ...KM, ekdosi: 2 }), []);
});

test('svgOrofou: path ανά επίπεδο, κείμενα escaped, χωρίς τίτλο φύλλου', () => {
  const K = { layers: [], floors: {} };
  enoseSeKatopsi(K, KM);
  const s = svgOrofou(K.floors[1]);
  assert.match(s, /^<g data-l="montelo" class="km">/);
  assert.match(s, /<path class="km-tomi" data-layer="A-WALL" d="M0 0L2 1.5"\/>/);
  assert.match(s, /class="km-pano"/);
  assert.match(s, /Σ&lt;Α&gt;Λ/);
  assert.match(s, /rotate\(-90 1 -2\)/);
  assert.doesNotMatch(s, /ΤΙΤΛΟΣ/);
  assert.equal(svgOrofou(K.floors[2]), '');
  assert.equal(svgOrofou(undefined), '');
  assert.doesNotMatch(svgOrofou(K.floors[1], { keimena: false }), /<text/);
});

test('κουμπιά και CSS', () => {
  const h = koumpiaHtml('sygkrisi', KM);
  assert.equal((h.match(/class="k-seg-epilogi"/g) || []).length, 3);
  assert.match(h, /data-km="sygkrisi" aria-pressed="true"/);
  assert.match(h, /data-km="dwg" aria-pressed="false"/);
  assert.match(h, /DWG προμελέτης/); assert.match(h, /Και τα δύο \(σύγκριση\)/);
  assert.match(koumpiaHtml('x'), /data-km="dwg" aria-pressed="true"/);
  assert.match(CSS, /vector-effect:non-scaling-stroke/);
  assert.match(CSS, /--km:#e8590c/);
  assert.equal(etiketa({}), 'Κάτοψη μοντέλου');
  assert.equal(strosi(KM).key, 'ν');
});
