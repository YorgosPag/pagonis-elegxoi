// Συμπιεσμένα αντίγραφα του μοντέλου 3D και ανέβασμα μόνο όσων άλλαξαν, με ψεύτικη βάση στη μνήμη.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { pigesMontelou } from '../../public/montela_piges.js';
import { seBytes } from '../../public/v3/bytes_glb.js';
import { KLEIDI_APOTYPOMATON, anevaseDiafora, apotypomata, einaiDesmevmeno, meGzip } from '../diafora_montelou.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const glb = (n, i = 0) => Buffer.from(Array.from({ length: n }, (_, k) => (k * 7 + i) % 251));
const orofos = b => JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
const montelo = (o = {}) => meGzip({ index: '{"orofoi":[{"id":"0"},{"id":"1"}],"τ":"ά"}', 0: orofos(glb(70_000)), 1: orofos(glb(70_000, 1)), pigi: '{"ktiria":[]}', fos_aeras: JSON.stringify({ sha: sha('{"α":1}'), json: '{"α":1}' }), ...o });

function vasi(arxika = null, xalase = () => {}) {
  const b = {
    d: arxika, log: [],
    diavase(k) { b.log.push(`get ${k ?? '*'}`); return k === null ? b.d && { ...b.d } : b.d?.[k] ?? null; },
    kleidia() { b.log.push('kleidia'); return Object.keys(b.d ?? {}); },
    orise(k, v) { b.log.push(`set ${k ?? '*'}`); if (k === null) b.d = { ...v }; else b.d = { ...b.d, [k]: v }; xalase(b.d, k); },
    enimerose(v) { b.log.push('update'); b.d = Object.fromEntries(Object.entries({ ...b.d, ...v }).filter(([, x]) => x !== null)); xalase(b.d); },
  };
  return b;
}
const anevasmeni = d => ({ ...d, [KLEIDI_APOTYPOMATON]: apotypomata(d) });

test('κάθε GLB, το ευρετήριο και τα κείμενα έχουν συμπιεσμένο αντίγραφο· τα παλιά κλειδιά μένουν ίδια', async () => {
  const d = montelo(), piges = v => pigesMontelou({ db: {}, ergo: 'dokimi', ref: (_, p) => p, get: async p => { const x = v[p.slice('montela/dokimi/'.length)]; return { exists: () => x !== undefined, val: () => x }; } });
  assert.deepEqual(Object.keys(d).sort(), ['0', '1', 'fos_aeras', 'gz_0', 'gz_1', 'gz_fos_aeras', 'gz_index', 'index', 'pigi']);
  assert.ok(d.gz_0.length < d[0].length / 4);
  const monoGz = Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith('gz_')));
  const x = await piges(monoGz).pigi('0'), { u, sha: s } = await seBytes(x);
  assert.deepEqual([Buffer.from(u).equals(glb(70_000)), s, sha(u), x.b64], [true, sha(glb(70_000)), s, glb(70_000).toString('base64')], 'και το b64, για τον παλιό κώδικα');
  assert.deepEqual(await piges(monoGz).index(), JSON.parse(d.index));
  assert.deepEqual(await piges(monoGz).pigi('fos_aeras'), JSON.parse(d.fos_aeras));
});

test('browser χωρίς αποσυμπίεση, ή χαλασμένο συμπιεσμένο: το παλιό κλειδί', async t => {
  t.mock.method(console, 'warn', () => {});
  const d = montelo(), zita = [];
  const p = v => pigesMontelou({ db: {}, ergo: 'dokimi', ref: (_, x) => x, get: async x => { const k = x.split('/').at(-1); zita.push(k); return { exists: () => k in v, val: () => v[k] }; } });
  assert.deepEqual(await p({ ...d, gz_0: JSON.stringify({ sha: 'x', gz: 'AAAA' }) }).pigi('0'), JSON.parse(d[0]));
  const D = globalThis.DecompressionStream;
  try {
    delete globalThis.DecompressionStream;
    zita.length = 0;
    assert.deepEqual([await p(d).pigi('0'), zita], [JSON.parse(d[0]), ['0']], 'ούτε ζητείται το συμπιεσμένο');
  } finally { globalThis.DecompressionStream = D; }
});

test('πρώτο ανέβασμα: μία εγγραφή, έλεγχος, και μετά τα αποτυπώματα· χωρίς αλλαγή δεν γράφεται τίποτα', () => {
  const d = montelo(), b = vasi({ palio: 'x' });
  const r = anevaseDiafora(d, b);
  assert.deepEqual([r.diafores, r.grafontai.length, r.bytes === r.ola, b.log], [[], 9, true, ['get apotypomata', 'set *', 'get *', 'set apotypomata']]);
  assert.deepEqual(b.d, anevasmeni(d), 'το παλιό έφυγε');
  b.log.length = 0;
  assert.deepEqual([anevaseDiafora(d, b).grafontai, b.log], [[], ['get apotypomata', 'kleidia']]);
});

test('άλλαξε ένας όροφος και έφυγε ένα κλειδί: γράφονται και διαβάζονται πίσω μόνο αυτά, σε μία εγγραφή', () => {
  const prin = montelo({ palio: orofos(glb(50)) }), d = montelo({ 1: orofos(glb(70_000, 9)) }), b = vasi(anevasmeni(prin));
  const r = anevaseDiafora(d, b);
  assert.deepEqual([r.diafores, r.grafontai, r.svinontai], [[], ['1', 'gz_1'], ['palio', 'gz_palio']]);
  assert.deepEqual(b.log, ['get apotypomata', 'kleidia', 'update', 'get *', 'set apotypomata'].flatMap(x => (x === 'get *' ? ['kleidia', 'get 1', 'get gz_1'] : [x])));
  assert.deepEqual(b.d, anevasmeni(d));
});

test('εγγραφή που αλλοιώθηκε: σφάλμα, κανένα αποτύπωμα, και το επόμενο ανέβασμα γράφει τα πάντα', () => {
  const d = montelo({ 1: orofos(glb(70_000, 9)) });
  let fores = 0;
  const b = vasi(anevasmeni(montelo()), x => { if (!fores++) x.gz_1 = 'άλλο'; });
  assert.deepEqual(anevaseDiafora(d, b).diafores, ['gz_1']);
  assert.equal(b.d[KLEIDI_APOTYPOMATON], undefined);
  assert.deepEqual([anevaseDiafora(d, b).diafores, b.d], [[], anevasmeni(d)]);
});

test('κλειδί που λείπει ή περισσεύει στη βάση διορθώνεται, και με σωστά αποτυπώματα', () => {
  const d = montelo(), v = anevasmeni(d);
  delete v[0]; v.kseno = 'x';
  const b = vasi(v), r = anevaseDiafora(d, b);
  assert.deepEqual([r.grafontai, r.svinontai, r.diafores, b.d], [['0'], ['kseno'], [], anevasmeni(d)]);
});

test('όροφος δεν παίρνει όνομα που κρατά η συμπίεση', () => assert.deepEqual(['gz_0', 'apotypomata', '0', 'kal_b_0'].map(einaiDesmevmeno), [true, true, false, false]));
