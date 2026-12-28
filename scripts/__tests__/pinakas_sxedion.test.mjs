// ADR-0037: ένας πίνακας γραμμών και διαγραμμίσεων. Όποιος σχεδιάζει κάτοψη ή τομή διαβάζει από εκεί, και τίποτα δεν βγαίνει αχνό.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../../public/pinakas_sxedion.js';
import { PLATOS_AKMON, PLATOS_PERIGRAMMATOS } from '../../public/v3/tomi_iso.js';

const P = globalThis.PINAKAS_SXEDION, { grammes: G } = P;
const keimeno = p => readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8');
const fotinotita = hex => {
  const h = hex.length === 4 ? [...hex.slice(1)].map(x => x + x) : hex.slice(1).match(/../g);
  const [r, g, b] = h.map(x => parseInt(x, 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const antithesi = hex => 1.05 / (fotinotita(hex) + 0.05);

test('πίνακας: κάθε είδος έχει πάχος του πίνακα και χρώμα που διαβάζεται σε λευκό', () => {
  for (const [k, e] of Object.entries(G.eidi)) {
    assert.ok(['lepti', 'mesaia', 'paxia'].includes(e.paxos), k);
    if (e.xroma) assert.ok(antithesi(e.xroma) >= G.min_antithesi, `${k}: αντίθεση ${antithesi(e.xroma).toFixed(1)}`);
  }
  for (const o of G.omades) assert.ok(o.mesaia / o.lepti > 1.8 && o.paxia / o.mesaia > 1.8, `ομάδα έως ${o.platos_eos}`);
});

test('οθόνη: ό,τι κόβεται ξεχωρίζει, και το πάχος δεν εξαρτάται από το ζουμ', () => {
  const { lepti, mesaia, paxia } = G.efarmogi;
  assert.ok(lepti >= 0.7 && mesaia >= 1.5 * lepti && paxia >= 1.5 * mesaia);
  const t = P.grammi('tomi');
  assert.equal(t['stroke-width'], paxia);
  assert.equal(t['vector-effect'], 'non-scaling-stroke');
  assert.match(P.grammi('provoli')['stroke-dasharray'], /^[\d.]+ [\d.]+$/);
  assert.throws(() => P.grammi('xxx'), /άγνωστο/);
  assert.throws(() => P.grammi('opi'), /χρώμα/);
});

test('υλικά: κάθε διαγράμμιση υπάρχει, σκυρόδεμα προς τη μία μεριά και τούβλο προς την άλλη', () => {
  for (const [k, y] of Object.entries(P.ylika)) assert.ok(y.diagrammisi === null || P.diagrammiseis[y.diagrammisi], k);
  assert.equal(P.diagrammisi('skyr', 5)[0].strofi, 45);     // κατακόρυφη στραμμένη δεξιόστροφα: /
  assert.equal(P.diagrammisi('touvlo', 5)[0].strofi, -45);  // \
  assert.equal(P.diagrammisi('touvlo', 5)[0].vima, P.diagrammiseis[135].grammes[0][1] * 5);
  assert.throws(() => { P.ylika.skyr.gemisma = '#fff'; }, TypeError);
});

test('κάτοψη μελέτης: τοίχοι, μόνωση, δοκάρια, κουφώματα και διαστάσεις από τον πίνακα', () => {
  const s = keimeno('meleti.html');
  assert.ok(s.indexOf('src="pinakas_sxedion.js"') < s.indexOf('function __start('), 'ο πίνακας φορτώνει πριν από τη σελίδα');
  const grammi = arxi => s.split('\n').find(l => l.startsWith(arxi)) || assert.fail(arxi);
  for (const a of ['D.rooms.forEach', 'D.walls.forEach', 'D.etics.forEach', 'D.portes_syskeywn.forEach', 'D.fylla_ntoulapas.forEach', 'D.epipla.forEach']) {
    const l = grammi(a) + (a === 'D.epipla.forEach' ? s.split('\n')[s.split('\n').indexOf(grammi(a)) + 1] : '');
    assert.match(l, /\.\.\.GR\(/, `${a}: γραμμή από τον πίνακα`);
    assert.doesNotMatch(l, /'stroke-width':|stroke:'#/, `${a}: κανένα δικό του πάχος ή χρώμα`);
  }
  assert.match(s, /\.\.\.GR\('dokari'\)/);
  assert.match(s, /\.\.\.GR\('diastasi'\)/);
  assert.doesNotMatch(s, /\bMATF\b|pat\('p(OB|MT|KX|T10|ET)'/, 'καμία δεύτερη λίστα διαγραμμίσεων');
});

test('τομή του 3D: πάχη από τον πίνακα', () => {
  assert.deepEqual([PLATOS_AKMON, PLATOS_PERIGRAMMATOS], [G.tomi_3d.akmes, G.tomi_3d.perigramma]);
  assert.match(keimeno('v3/tomi_iso.js'), /PINAKAS_SXEDION\.grammes\.tomi_3d/);
});
