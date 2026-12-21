// ΘΕΜ-01 (#61), φάση 3β: περιοχή / πολλαπλά στοιχεία (public/v3/perioxi.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bcfEpipedaPerioxis, epipedaPerioxis, kouti, perigrafiPerioxis, stoixeiaPerioxis } from '../../public/v3/perioxi.js';
import { ORIO_BCF } from '../../public/v3/logiki.js';

const P = { min: [0, 0, 0], max: [10, 3, 10] };
const S = [
  { gid: 'G-MESA', min: [1, 0, 1], max: [2, 3, 2] },
  { gid: ['G-L1', 'G-L2', 'G-MESA'], min: [3, 0, 3], max: [4, 1, 4] },
  { gid: 'G-ORIO', min: [0, 0, 0], max: [10, 3, 10] },
  { gid: 'G-TEMNEI', min: [9, 0, 9], max: [12, 3, 12] },
  { gid: 'G-EXO', min: [20, 0, 20], max: [21, 3, 21] },
  { gid: '', min: [1, 0, 1], max: [2, 1, 2] },
  { gid: 'G-XOIS-KOUTI' },
];

test('kouti: τακτοποιεί τις γωνίες και απορρίπτει άκυρα / μηδενικού όγκου', () => {
  assert.deepEqual(kouti([10, 3, 10], [0, 0, 0]), P);
  assert.equal(kouti([0, 0, 0], [0, 1, 1]), null);
  assert.equal(kouti([0, 0], [1, 1, 1]), null);
  assert.equal(kouti([0, 0, NaN], [1, 1, 1]), null);
});

test('στοιχεία περιοχής: «μέσα» = ολόκληρο το κουτί, «τέμνει» = αρκεί η τομή· χωρίς διπλά και χωρίς κενά GlobalId', () => {
  const m = stoixeiaPerioxis(S, P);
  assert.deepEqual(m.gid, ['G-MESA', 'G-L1', 'G-L2', 'G-ORIO']);
  assert.equal(m.plithos, 4);
  assert.equal(m.pano_apo_orio, false);
  assert.deepEqual(stoixeiaPerioxis(S, P, 'temnei').gid, ['G-MESA', 'G-L1', 'G-L2', 'G-ORIO', 'G-TEMNEI']);
  assert.deepEqual(stoixeiaPerioxis(S, null).gid, []);
  assert.deepEqual(stoixeiaPerioxis(null, P).gid, []);
});

test('πάνω από το όριο του BCF κόβεται και το δηλώνει', () => {
  const πολλά = Array.from({ length: ORIO_BCF + 5 }, (_, i) => ({ gid: `G${i}`, min: [1, 1, 1], max: [2, 2, 2] }));
  const r = stoixeiaPerioxis(πολλά, P);
  assert.equal(r.gid.length, ORIO_BCF);
  assert.equal(r.plithos, ORIO_BCF + 5);
  assert.equal(r.pano_apo_orio, true);
  assert.match(perigrafiPerioxis(r), /πρώτα 1000/);
});

test('επίπεδα: 6, κάθε location πάνω στη δική του έδρα και direction προς τα ΕΞΩ', () => {
  const pl = epipedaPerioxis(P);
  assert.equal(pl.length, 6);
  const dir = pl.map(p => p.direction.join());
  assert.deepEqual(dir, ['-1,0,0', '1,0,0', '0,-1,0', '0,1,0', '0,0,-1', '0,0,1']);
  assert.deepEqual(pl[0].location, [0, 1.5, 5]);
  assert.deepEqual(pl[1].location, [10, 1.5, 5]);
  assert.deepEqual(pl[3].location, [5, 3, 5]);
  assert.deepEqual(pl[4].location, [5, 1.5, 0]);
  assert.deepEqual(epipedaPerioxis({ min: [0, 0, 0], max: [0, 1, 1] }), []);
  // το κέντρο του κουτιού είναι στη «κρατούμενη» πλευρά κάθε επιπέδου (direction · (κέντρο − location) < 0)
  for (const p of pl) assert.ok(p.direction.reduce((a, d, i) => a + d * ([5, 1.5, 5][i] - p.location[i]), 0) < 0);
});

test('BCF: άξονες IFC (Z πάνω) και μέσα στο όριο των 8', () => {
  const b = bcfEpipedaPerioxis(P);
  assert.equal(b.length, 6);
  assert.deepEqual(b[0], { location: { x: 0, y: -5, z: 1.5 }, direction: { x: -1, y: 0, z: 0 } });
  assert.deepEqual(b[5].direction, { x: 0, y: -1, z: 0 }); // 3D «πάνω» (Z του IFC) = Y του 3D
  assert.deepEqual(bcfEpipedaPerioxis(null), []);
});

test('περιγραφή για τη λίστα', () => {
  assert.equal(perigrafiPerioxis(null), 'Περιοχή: κανένα στοιχείο');
  assert.equal(perigrafiPerioxis({ plithos: 1, pano_apo_orio: false }), 'Περιοχή: 1 στοιχείο');
  assert.equal(perigrafiPerioxis({ plithos: 12, pano_apo_orio: false }), 'Περιοχή: 12 στοιχεία');
});

test('μονάδα χωρίς καθολικά + δηλωμένη στο πακέτο v3 και στο ευρετήριο', () => {
  const src = readFileSync(new URL('../../public/v3/perioxi.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /\b(document|window|localStorage|location|navigator|globalThis|self)\b(?!\s*:)/);
  const pk = JSON.parse(readFileSync(new URL('../../public/v3/package.json', import.meta.url), 'utf8'));
  assert.equal(pk.exports['./*'], './*.js');   // ΠΑΚΕΤΟ-01: κάθε module εξάγεται μέσω του wildcard
  assert.ok(pk.files.includes('*.js'));
  assert.match(readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8'), /stoixeiaPerioxis[^\n]*'\.\/perioxi\.js'/);
});
