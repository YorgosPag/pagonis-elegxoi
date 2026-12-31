// Το μοντέλο 3D συμπιεσμένο, σε παρτίδες, μόνο ό,τι λείπει, και ο χάρτης τελευταίος· με ψεύτικη βάση στη μνήμη.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { pigesMontelou } from '../../public/montela_piges.js';
import { seBytes } from '../../public/v3/bytes_glb.js';
import { anevaseDiafora } from '../diafora_montelou.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
/** Bytes που δεν συμπιέζονται, ίδια για ίδιο i. */
const glb = (n, i = 0) => Buffer.concat(Array.from({ length: Math.ceil(n / 32) }, (_, k) => createHash('sha256').update(`${i}/${k}`).digest())).subarray(0, n);
const orofos = b => JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
const montelo = (o = {}) => ({ index: '{"orofoi":[{"id":"0"},{"id":"1"}],"τ":"ά"}', 0: orofos(glb(3000)), 1: orofos(glb(3000, 1)), pigi: '{"ktiria":[{"ktirio":"Α"}]}', fos_aeras: JSON.stringify({ sha: sha('{"α":1}'), json: '{"α":1}' }), ...o });

/** Επίπεδη βάση διαδρομή → κείμενο. prin(εντολή, διαδρομή): για διακοπή ή αλλοίωση. */
function vasi(d = {}, prin = () => {}) {
  const b = { d, log: [],
    diavase(p) { b.log.push(`get ${p}`); if (p in b.d) return b.d[p]; const l = Object.entries(b.d).filter(([k]) => k.startsWith(`${p}/`)); return l.length ? Object.fromEntries(l.map(([k, v]) => [k.slice(p.length + 1), v])) : null; },
    kleidia(p) { b.log.push(`lista ${p}`); return [...new Set(Object.keys(b.d).filter(k => k.startsWith(`${p}/`)).map(k => k.split('/')[1]))]; },
    orise(p, v) { prin('set', p); b.log.push(`set ${p}`); for (const [k, x] of Object.entries(v)) b.d[`${p}/${k}`] = x; prin('meta', p); },
    enimerose(v) { prin('update'); b.log.push('update'); for (const [k, x] of Object.entries(v)) if (x === null) delete b.d[k]; else b.d[k] = x; } };
  return b;
}
const selida = (b, zita = []) => pigesMontelou({ db: {}, ergo: 'e', ref: (_, p) => p, get: async p => { const k = p.slice('montela/e/'.length); zita.push(k); return { exists: () => k in b.d, val: () => b.d[k] }; } });
const kommatia = b => Object.keys(b.d).filter(k => k !== 'xartis').length;
async function idio(b, m) {
  const p = selida(b);
  assert.deepEqual(await p.index(), JSON.parse(m.index));
  assert.deepEqual((await p.ktiria()).ktiria, JSON.parse(m.pigi).ktiria);
  assert.deepEqual(await p.pigi('fos_aeras'), JSON.parse(m.fos_aeras));
  for (const k of Object.keys(m).filter(k => m[k].includes('"b64"'))) { const x = await p.pigi(k), { u, sha: s } = await seBytes(x); assert.deepEqual({ sha: s, b64: Buffer.from(u).toString('base64') }, JSON.parse(m[k])); assert.equal(x.b64, JSON.parse(m[k]).b64, 'και για τον παλιό κώδικα'); }
}

test('πρώτο ανέβασμα: παρτίδες με ανάγνωση πίσω, ο χάρτης τελευταίος, και η σελίδα διαβάζει τα ίδια bytes', async () => {
  const m = montelo(), b = vasi({ index: 'παλιό', 0: 'παλιό' }), r = anevaseDiafora(m, b, { orio: 5000, onoma: 'p' });
  assert.deepEqual([r.grafontai.sort(), r.partides, r.synexeia], [Object.keys(m).sort(), 2, 0]);
  assert.deepEqual(b.log, ['get xartis', 'lista m', 'set m/p_0', 'get m/p_0', 'set m/p_1', 'get m/p_1', 'update', 'get xartis']);
  assert.deepEqual([b.d.index, b.d[0]], ['παλιό', 'παλιό'], 'τα παλιά κλειδιά μένουν μαζί, για σελίδα που ήταν ήδη ανοιχτή');
  await idio(b, m);
  b.log.length = 0;
  assert.deepEqual([anevaseDiafora(m, b).allaxe, b.log], [false, ['get xartis']], 'χωρίς αλλαγή: μία ανάγνωση');
});

test('άλλαξε ένα πακέτο: ανεβαίνει μόνο αυτό και το ευρετήριο· το προηγούμενο μένει για μία φορά ακόμη', async () => {
  const m = [0, 1, 2].map(i => montelo({ index: `{"orofoi":[],"i":${i}}`, 1: orofos(glb(3000, 10 + i)) })), b = vasi();
  anevaseDiafora(m[0], b, { onoma: 'a' });
  const zita = [], anoixti = selida(b, zita); await anoixti.index();
  const r = anevaseDiafora(m[1], b, { onoma: 'b' });
  assert.deepEqual([r.grafontai.sort(), kommatia(b)], [['1', 'index'], 7]);
  await idio(b, m[1]);
  assert.equal((await anoixti.pigi('1')).sha, JSON.parse(m[0][1]).sha, 'σελίδα που άνοιξε πριν παίρνει τον δικό της όροφο, όχι τον νέο');
  assert.equal(zita.filter(k => k === 'xartis').length, 1);
  anevaseDiafora(m[2], b, { onoma: 'c' });
  assert.equal(kommatia(b), 7, 'τα πιο παλιά σβήστηκαν');
  await idio(b, m[2]);
  await assert.rejects(anoixti.pigi('1'), /νεότερο μοντέλο 3D· κάνε ανανέωση/);
});

test('ανέβασμα που κόπηκε: η σελίδα βλέπει το προηγούμενο, και η επόμενη δοκιμή συνεχίζει από όσα υπάρχουν ακέραια', async () => {
  const prin = montelo(), m = montelo({ index: '{"orofoi":[],"i":1}', 0: orofos(glb(3000, 5)), 1: orofos(glb(3000, 6)), 2: orofos(glb(3000, 7)) }), b = vasi();
  anevaseDiafora(prin, b, { onoma: 'a' });
  for (const [ti, telos, synexeia] of [['στη μέση', p => p === 'm/b_2', 2], ['πριν από τον χάρτη', (p, e) => e === 'update', 2]]) {
    const c = vasi({ ...b.d }, (e, p) => { if (e !== 'meta' && telos(p, e)) throw new Error('διακοπή'); });
    assert.throws(() => anevaseDiafora(m, c, { orio: 5000, onoma: 'b' }), /διακοπή/, ti);
    await idio(c, prin);
    const xalasmeno = Object.keys(c.d).find(k => k.startsWith('m/b_1/')); c.d[xalasmeno] = c.d[xalasmeno].replace('"gz":"H4', '"gz":"H5');
    const n = vasi(c.d), r = anevaseDiafora(m, n, { orio: 5000, onoma: 'c' });
    assert.ok(r.synexeia >= 1 && r.grafontai.length === 4 - r.synexeia, `${ti}: ${JSON.stringify(r)}`);
    assert.ok(!(xalasmeno in n.d), 'το χαλασμένο κομμάτι σβήστηκε');
    await idio(n, m);
  }
});

test('μετάβαση και επιστροφή: σελίδα με τον παλιό κώδικα κρατά ολόκληρο το παλιό μοντέλο, και ανέβασμα με τον παλιό κώδικα ξαναδίνει τα παλιά κλειδιά', async () => {
  const palio = montelo(), b = vasi({ ...palio });
  for (const [i, onoma] of ['a', 'b', 'c'].entries()) {
    const m = montelo({ index: `{"orofoi":[],"i":${i}}`, 1: orofos(glb(3000, 20 + i)) });
    anevaseDiafora(m, b, { onoma });
    assert.deepEqual(Object.fromEntries(Object.keys(palio).map(k => [k, b.d[k]])), palio, 'κανένα παλιό κλειδί δεν άλλαξε ούτε σβήστηκε');
    await idio(b, m);
  }
  const { xartis: _, ...xoris } = b.d;
  await idio(vasi(xoris), palio);   // σβήστηκε μόνο ο χάρτης: η νέα σελίδα γυρίζει στα παλιά κλειδιά
  const neo = montelo({ index: '{"orofoi":[],"i":9}' });
  await idio(vasi({ ...neo }), neo);   // το παλιό ανέβασμα γράφει ολόκληρο το /montela/<έργο>: χάρτης και κομμάτια φεύγουν μαζί
});

test('εγγραφή που αλλοιώθηκε: σφάλμα, και ο χάρτης δεν αλλάζει', () => {
  const b = vasi();
  anevaseDiafora(montelo(), b, { onoma: 'a' });
  const x = b.d.xartis, c = vasi(b.d, (e, p) => { if (e === 'meta') c.d[`${p}/k_1`] = 'άλλο'; });
  assert.throws(() => anevaseDiafora(montelo({ 1: orofos(glb(3000, 9)) }), c, { onoma: 'b' }), /ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: 1\./);
  assert.equal(c.d.xartis, x);
});

test('χάρτης νεότερης μορφής, ή κομμάτι με άλλο αποτύπωμα: σφάλμα, ποτέ σιωπηλά τα παλιά κλειδιά', async () => {
  await assert.rejects(selida({ d: { xartis: '{"v":2}', index: '{}' } }).index(), /νεότερη μορφή/);
  const b = vasi(); anevaseDiafora(montelo(), b, { onoma: 'a' });
  b.d['m/a_0/k_0'] = b.d['m/a_0/k_1'];
  await assert.rejects(selida(b).pigi('0'), /δεν ταιριάζει με το αποτύπωμά του/);
  await assert.rejects(selida(b).pigi('9'), /λείπει από τη βάση ο όροφος 9/);
});
