// 3D-ΚΟΥΦ-01: LOD απόστασης κουφωμάτων (υστέρηση, όριο ταυτόχρονων, αντιστοίχιση με GlobalId).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LOD_KOUFOMATOS, MEGISTO_KONTA, epipedoLod, kentroKoutiou, koufomataKonta, exeiKonta, antistoixisi,
} from '../../public/v3/lod_koufomaton.js';

test('επίπεδο με υστέρηση: μπαίνει κάτω από το «konta», βγαίνει πάνω από το «makria», ανάμεσα κρατά το προηγούμενο', () => {
  const { konta, makria } = LOD_KOUFOMATOS;
  assert.ok(konta < makria);
  assert.equal(epipedoLod(konta), 'konta');
  assert.equal(epipedoLod(makria), 'makria');
  const mesi = (konta + makria) / 2;
  assert.equal(epipedoLod(mesi, 'makria'), 'makria');
  assert.equal(epipedoLod(mesi, 'konta'), 'konta');
  for (const k of [NaN, 0, -1, Infinity, undefined]) assert.equal(epipedoLod(k, 'konta'), 'makria');
});

test('κέντρο κουτιού και άκυρο κουτί', () => {
  assert.deepEqual(kentroKoutiou([0, 0, 0, 2, 4, 6]), [1, 2, 3]);
  assert.equal(kentroKoutiou([0, 0, 0]), null);
  assert.equal(kentroKoutiou(null), null);
});

// μ./px ανάλογο με την απόσταση από την κάμερα στο (0,0,0): ~0,000765 ανά μέτρο (FOV 38°, 900 px)
const mAnaPx = c => Math.hypot(...c) * 0.000765;
const kouti = (x, id) => ({ id, bb: [x - 0.75, 0, -0.05, x + 0.75, 2.4, 0.05] });

test('κοντά τα κοντινά, μακριά τα μακρινά· αλλαγές «μπήκαν / βγήκαν»', () => {
  const k = [kouti(5, 'a'), kouti(10, 'b'), kouti(30, 'c')];
  const r1 = koufomataKonta(k, mAnaPx);
  assert.deepEqual([...r1.konta], ['a']);
  assert.deepEqual(r1.mpikan, ['a']);
  // το b στα 10 μ. είναι στη ζώνη υστέρησης: μένει όπως ήταν
  const r2 = koufomataKonta(k, mAnaPx, new Set(['a', 'b', 'c']));
  assert.deepEqual([...r2.konta].sort(), ['a', 'b']);
  assert.deepEqual(r2.mpikan, []);
  assert.deepEqual(r2.vgikan, ['c']);
});

test('όριο ταυτόχρονων: κρατά τα πιο κοντινά, σταθερή σειρά', () => {
  const k = Array.from({ length: 10 }, (_, i) => kouti(1 + i * 0.3, `k${i}`));
  const r = koufomataKonta(k, mAnaPx, new Set(), { megisto: 3 });
  assert.deepEqual([...r.konta], ['k0', 'k1', 'k2']);
  assert.equal(koufomataKonta(k, mAnaPx, new Set(), { megisto: 0 }).konta.size, 0);
  assert.ok(MEGISTO_KONTA > 0);
  assert.equal(koufomataKonta(null, mAnaPx).konta.size, 0);
  assert.equal(koufomataKonta([{ id: 'x' }], mAnaPx).konta.size, 0);   // χωρίς κουτί δεν μετρά
});

test('ευρετήριο: κοντινό αρχείο μόνο με έγκυρο sha256', () => {
  assert.equal(exeiKonta({ koufomata_konta: { sha256: 'a'.repeat(64) } }), true);
  assert.equal(exeiKonta({ koufomata_konta: { sha256: 'xyz' } }), false);
  assert.equal(exeiKonta({}), false);
  assert.equal(exeiKonta(null), false);
});

test('αντιστοίχιση μακρινού ↔ κοντινού μόνο με GlobalId (όχι όνομα), ενωμένα στοιχεία χωριστά', () => {
  const makria = [
    { n: 'ΚΟΥΦΩΜΑ_1', gid: 'G1' },
    { n: 'ΚΟΥΦΩΜΑ_2', gid: ['G2'] },
    { n: 'ΚΟΥΦΩΜΑ_3', gid: 'G3' },
    { n: 'ΡΟΛΑ', gid: ['G4', 'G5'] },
    { n: 'ΚΟΥΦΩΜΑ_1' },
  ];
  const konta = [
    { n: 'ΚΑΣΑ', gid: 'G1' }, { n: 'ΦΥΛΛΟ', gid: 'G1' }, { n: 'ΤΖΑΜΙ', gid: 'G1' },
    { n: 'ΚΑΣΑ', gid: 'G2' }, { n: 'ΚΟΥΦΩΜΑ_3' }, { n: 'ΦΥΛΛΟ', gid: 'G4' },
  ];
  const r = antistoixisi(makria, [0, 1, 2, 3, 4], konta);
  assert.deepEqual([...r.zevgaria], [[0, [0, 1, 2]], [1, [3]]]);
  assert.deepEqual(r.xorisZevgari, [2, 4]);   // το ίδιο όνομα δεν αρκεί
  assert.deepEqual(r.polla, [3]);
  assert.deepEqual(antistoixisi(makria, [0], null).xorisZevgari, [0]);
});

test('αντιστοίχιση: ίδιο GlobalId σε δύο στοιχεία του ορόφου: ένα προς ένα με τη σειρά, ποτέ δύο σχήματα στην ίδια θέση', () => {
  const diplo = [{ gid: 'G1' }, { gid: 'G1' }];
  assert.deepEqual([...antistoixisi(diplo, [0, 1], [{ gid: 'G1' }, { gid: 'G1' }]).zevgaria], [[0, [0]], [1, [1]]]);
});
