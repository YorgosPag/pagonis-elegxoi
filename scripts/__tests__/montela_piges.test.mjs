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
