// ΜΕΛ-3D: οι πηγές του μοντέλου 3D (κοινές για σελίδα ελέγχων και σελίδα μελέτης), με ψεύτικη βάση.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pigesMontelou } from '../../public/montela_piges.js';

function vasi(dedomena) {
  const log = [];
  const snap = v => ({ exists: () => v !== undefined, val: () => v });
  return { log, db: {}, ref: (db, p) => p, get: async p => { log.push(p); return snap(dedomena[p]); } };
}

test('ευρετήριο και όροφος από /montela/<έργο>', async () => {
  const b = vasi({ 'montela/dokimi/index': '{"orofoi":[]}', 'montela/dokimi/2': '{"sha":"ab","b64":"AA=="}' });
  const p = pigesMontelou({ ...b, ergo: 'dokimi' });
  assert.deepEqual(await p.index(), { orofoi: [] });
  assert.deepEqual(await p.pigi('2'), { sha: 'ab', b64: 'AA==' });
  assert.deepEqual(b.log, ['montela/dokimi/xartis', 'montela/dokimi/index', 'montela/dokimi/2'], 'παλιά βάση: ο χάρτης ρωτιέται μία φορά');
});

test('χωρίς μοντέλο: index null· λείπει όροφος: σφάλμα', async () => {
  const p = pigesMontelou({ ...vasi({}), ergo: 'dokimi' });
  assert.equal(await p.index(), null);
  await assert.rejects(p.pigi('2'), /λείπει από τη βάση/);
});

test('από ποιο IFC βγήκε το 3D: το μικρό κλειδί· βάση που δεν το έχει ακόμη δίνει το ίδιο από ολόκληρο το ευρετήριο', async () => {
  const ktiria = [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: 'a'.repeat(64) }], P = 'montela/dokimi/pigi', I = 'montela/dokimi/index', X = 'montela/dokimi/xartis';
  for (const [ti, dedomena, perimeno, log] of [
    ['μικρό κλειδί', { [P]: JSON.stringify({ ktiria }), [I]: '{"orofoi":[]}' }, { ktiria, plires: false }, [X, P]],
    ['παλιά βάση', { [I]: JSON.stringify({ orofoi: [], pigi: { ktiria } }) }, { ktiria, plires: true }, [X, P, X, I]],
    ...['{}', '[]', 'null', '{"ktiria":[]}', '{"ktiria":"Α"}'].map(keno => [`άδειο μικρό κλειδί ${keno}`, { [P]: keno, [I]: JSON.stringify({ orofoi: [], pigi: { ktiria } }) }, { ktiria, plires: true }, [X, P, X, I]]),
    ['3D χωρίς πηγές', { [I]: '{"orofoi":[]}' }, { ktiria: null, plires: true }, [X, P, X, I]],
    ['χωρίς 3D', {}, { ktiria: null, plires: true }, [X, P, X, I]],
  ]) {
    const b = vasi(dedomena);
    assert.deepEqual(await pigesMontelou({ ...b, ergo: 'dokimi' }).ktiria(), perimeno, ti);
    assert.deepEqual(b.log, log, ti);
  }
});

test('ποτέ διαδρομή έξω από τον όροφο ή το έργο', async () => {
  const b = vasi({});
  const p = pigesMontelou({ ...b, ergo: 'dokimi' });
  for (const id of ['../x', 'a/b', '', 'x'.repeat(21)]) await assert.rejects(p.pigi(id), /μη έγκυρος όροφος/);
  assert.equal(b.log.length, 0);
  for (const ergo of ['', 'a/b', 'a.b', undefined]) assert.throws(() => pigesMontelou({ ...b, ergo }), /μη έγκυρο έργο/);
});

// ΗΛΙΟΣ-ΜΕΛ-01: τα δεδομένα 3D του IFC (/dedomena3d/<έργο>) από τον ΙΔΙΟ κώδικα για τις δύο σελίδες.
test('δεδομένα 3D: index / ids / orofoi/<όροφος> από /dedomena3d/<έργο>· λείπει ⇒ null· κείμενο ή αντικείμενο', async () => {
  const b = vasi({ 'dedomena3d/dokimi/index': '{"sha":"ab","json":"{}"}', 'dedomena3d/dokimi/orofoi/2': { sha: 'cd', json: '{}' } });
  const p = pigesMontelou({ ...b, ergo: 'dokimi' });
  assert.deepEqual(await p.dedomena3d('index'), { sha: 'ab', json: '{}' });
  assert.deepEqual(await p.dedomena3d('orofoi/2'), { sha: 'cd', json: '{}' });
  assert.equal(await p.dedomena3d('ids'), null);
  assert.deepEqual(b.log, ['dedomena3d/dokimi/index', 'dedomena3d/dokimi/orofoi/2', 'dedomena3d/dokimi/ids']);
});

test('δεδομένα 3D: ποτέ άλλη διαδρομή', async () => {
  const b = vasi({});
  const p = pigesMontelou({ ...b, ergo: 'dokimi' });
  for (const d of ['../index', 'orofoi/../x', 'orofoi/a/b', 'montela', '', 'orofoi/']) await assert.rejects(p.dedomena3d(d), /μη έγκυρη διαδρομή/);
  assert.equal(b.log.length, 0);
});
