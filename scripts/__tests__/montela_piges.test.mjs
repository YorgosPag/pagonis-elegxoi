// ΜΕΛ-3D (#65): οι πηγές του μοντέλου 3D (κοινές για σελίδα ελέγχων και σελίδα μελέτης), με ψεύτικη βάση.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pigesMontelou } from '../../public/montela_piges.js';

function vasi(dedomena) {
  const log = [];
  const snap = v => ({ exists: () => v !== undefined, val: () => v });
  return { log, db: {}, ref: (db, p) => p, get: async p => { log.push(p); return snap(dedomena[p]); } };
}

test('ευρετήριο και όροφος από /montela/<έργο>', async () => {
  const b = vasi({ 'montela/kolokytha/index': '{"orofoi":[]}', 'montela/kolokytha/2': '{"sha":"ab","b64":"AA=="}' });
  const p = pigesMontelou({ ...b, ergo: 'kolokytha' });
  assert.deepEqual(await p.index(), { orofoi: [] });
  assert.deepEqual(await p.pigi('2'), { sha: 'ab', b64: 'AA==' });
  assert.deepEqual(b.log, ['montela/kolokytha/index', 'montela/kolokytha/2']);
});

test('χωρίς μοντέλο: index null· λείπει όροφος: σφάλμα', async () => {
  const p = pigesMontelou({ ...vasi({}), ergo: 'kolokytha' });
  assert.equal(await p.index(), null);
  await assert.rejects(p.pigi('2'), /λείπει από τη βάση/);
});

test('ποτέ διαδρομή έξω από τον όροφο ή το έργο', async () => {
  const b = vasi({});
  const p = pigesMontelou({ ...b, ergo: 'kolokytha' });
  for (const id of ['../x', 'a/b', '', 'x'.repeat(21)]) await assert.rejects(p.pigi(id), /μη έγκυρος όροφος/);
  assert.equal(b.log.length, 0);
  for (const ergo of ['', 'a/b', 'a.b', undefined]) assert.throws(() => pigesMontelou({ ...b, ergo }), /μη έγκυρο έργο/);
});

// ΗΛΙΟΣ-ΜΕΛ-01: τα δεδομένα 3D του IFC (/dedomena3d/<έργο>) από τον ΙΔΙΟ κώδικα για τις δύο σελίδες.
test('δεδομένα 3D: index / ids / orofoi/<όροφος> από /dedomena3d/<έργο>· λείπει ⇒ null· κείμενο ή αντικείμενο', async () => {
  const b = vasi({ 'dedomena3d/kolokytha/index': '{"sha":"ab","json":"{}"}', 'dedomena3d/kolokytha/orofoi/2': { sha: 'cd', json: '{}' } });
  const p = pigesMontelou({ ...b, ergo: 'kolokytha' });
  assert.deepEqual(await p.dedomena3d('index'), { sha: 'ab', json: '{}' });
  assert.deepEqual(await p.dedomena3d('orofoi/2'), { sha: 'cd', json: '{}' });
  assert.equal(await p.dedomena3d('ids'), null);
  assert.deepEqual(b.log, ['dedomena3d/kolokytha/index', 'dedomena3d/kolokytha/orofoi/2', 'dedomena3d/kolokytha/ids']);
});

test('δεδομένα 3D: ποτέ άλλη διαδρομή', async () => {
  const b = vasi({});
  const p = pigesMontelou({ ...b, ergo: 'kolokytha' });
  for (const d of ['../index', 'orofoi/../x', 'orofoi/a/b', 'montela', '', 'orofoi/']) await assert.rejects(p.dedomena3d(d), /μη έγκυρη διαδρομή/);
  assert.equal(b.log.length, 0);
});
