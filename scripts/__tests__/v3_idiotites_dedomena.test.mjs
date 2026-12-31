// ΣΥΓ-03 μέρος 2: σύνδεση idiotites_ifc.js ↔ dedomena3d.js. ΣΥΝΘΕΤΙΚΑ δεδομένα, χωρίς Firebase.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';

const { dedomena3d, sha256Keimenou } = await import('../../public/v3/dedomena3d.js');
const { idiotitesDedomena, MINYMA_XORIS_IDIOTITES } = await import('../../public/v3/idiotites_dedomena.js');

const G = n => `0${String(n).padStart(3, '0')}AAAAAAAAAAAAAAAAAA`;
const MD5 = 'e8510cf96be225d93f50f5f594f2a721';
const orofosJson = (id, stoixeia) => JSON.stringify({ ekdosi_sxhmatos: 1, pigi_ifc_md5: MD5, orofos: { id, onoma: `${id}ΟΣ` }, stoixeia });
const TOIXOS = (onoma, ext, w) => ({ klasi: 'IfcWall', onoma, typos: null, psets: { Pset_WallCommon: { IsExternal: ext } }, qtos: { Qto_WallBaseQuantities: { Width: w } } });
const JSON5 = orofosJson('5', { [G(1)]: TOIXOS('Τ1', true, 0.25), [G(2)]: TOIXOS('Τ2', false, 0.1) });
const JSON6 = orofosJson('6', { [G(9)]: TOIXOS('Τ9', true, 0.3) });

/** Βάση-ψεύτης: πόσες φορές ζητήθηκε κάθε διαδρομή. */
async function vasi({ xorisIndex = false, xorisOrofo = [] } = {}) {
  const sha5 = await sha256Keimenou(JSON5), sha6 = await sha256Keimenou(JSON6);
  const indexJson = JSON.stringify({ pigi_ifc: { md5: MD5 }, orofoi: [{ id: '5', sha256: sha5 }, { id: '6', sha256: sha6 }] });
  const eggrafes = { index: { sha: await sha256Keimenou(indexJson), json: indexJson }, 'orofoi/5': { sha: sha5, json: JSON5 }, 'orofoi/6': { sha: sha6, json: JSON6 } };
  const zitiseis = [];
  const fortosi = async d => { zitiseis.push(d); if (xorisIndex && d === 'index') return null; if (xorisOrofo.some(o => d === `orofoi/${o}`)) return null; return eggrafes[d] ?? null; };
  const ded = dedomena3d({ fortosi, sfalma: () => {} });
  return { api: idiotitesDedomena(ded), ded, zitiseis };
}

test('lazy: ο πίνακας ενός στοιχείου με γνωστό όροφο φορτώνει ΜΟΝΟ εκείνον τον όροφο, μία φορά', async () => {
  const { api, zitiseis } = await vasi();
  const p = await api.pinakas(G(1), '5');
  assert.equal(p.ok, true);
  assert.equal(p.omades.find(o => o.onoma === 'Pset_WallCommon').grammes[0].keimeno, 'Ναι');
  await api.pinakas(G(2), '5');
  assert.deepEqual(zitiseis, ['index', 'orofoi/5']);
});

test('στοιχείο που το 3D δείχνει σε όροφο και το IFC χωρίς στάθμη: βρίσκεται στο «xo», και μόνο όταν λείπει από τον όροφό του', async () => {
  const eggrafi = async json => ({ sha: await sha256Keimenou(json), json }), xo = await eggrafi(orofosJson('xo', { [G(7)]: TOIXOS('Τ7', true, 0.2) })), o5 = await eggrafi(JSON5);
  const vasi2 = { 'orofoi/5': o5, 'orofoi/xo': xo, index: await eggrafi(JSON.stringify({ pigi_ifc: { md5: MD5 }, orofoi: [{ id: '5', sha256: o5.sha }, { id: 'xo', sha256: xo.sha }] })) };
  const zitiseis = [], stoixeia = [], ded = dedomena3d({ fortosi: async d => { zitiseis.push(d); return vasi2[d]; } }), api = idiotitesDedomena(ded);
  ded.otanStoixeio(x => stoixeia.push(x.gid));
  assert.equal((await api.pinakas(G(1), '5')).orofos, '5');
  assert.deepEqual(zitiseis, ['index', 'orofoi/5'], 'δεν φορτώνεται χωρίς λόγο');
  assert.equal((await api.pinakas(G(7), '5')).orofos, 'xo');
  assert.ok((await api.epipedes(G(7), '5')).idiotites.some(([k]) => k === 'Pset_WallCommon.IsExternal'));
  assert.deepEqual(stoixeia, [G(1), G(7), G(7)], 'και η κάρτα των στατικών παίρνει το στοιχείο');
  assert.deepEqual(await api.pinakas(G(8), '5'), { ok: false, minyma: 'το στοιχείο δεν έχει ιδιότητες IFC' });
});

test('χωρίς όροφο: ψάχνει τους όροφους με τη σειρά και σταματά μόλις βρει το GlobalId', async () => {
  const { api, zitiseis } = await vasi();
  assert.equal((await api.pinakas(G(1))).orofos, '5');
  assert.ok(!zitiseis.includes('orofoi/6'));
  assert.equal((await api.pinakas(G(9))).orofos, '6');
  assert.equal((await api.pinakas('ΑΓΝΩΣΤΟ0000000000000000')).ok, false);
});

test('επίπεδες ιδιότητες για το φίλτρο του πάνελ', async () => {
  const { api } = await vasi();
  const e = await api.epipedes(G(1), '5');
  assert.equal(e.ok, true);
  assert.ok(e.idiotites.some(([k, v]) => k === 'Pset_WallCommon.IsExternal' && v === 'Ναι'));
});

test('αναζήτηση: ιδιότητα · τελεστής · τιμή σε όλους τους ορόφους → GlobalId', async () => {
  const { api } = await vasi();
  const r = await api.anazitisi({ kanones: [{ idiotita: 'Pset_WallCommon.IsExternal', telestis: 'isa', timi: 'ναι' }] });
  assert.deepEqual(r.apotelesmata, [{ orofos: '5', gid: G(1) }, { orofos: '6', gid: G(9) }]);
  const m = await api.anazitisi({ kanones: [{ idiotita: 'Qto_WallBaseQuantities.Width', telestis: 'mikrotero', timi: '0,2' }] });
  assert.deepEqual(m.apotelesmata, [{ orofos: '5', gid: G(2) }]);
  const p = await api.anazitisi({ kanones: [{ idiotita: 'Pset_WallCommon.IsExternal', telestis: 'isa', timi: 'ναι' }], orofoi: ['6'] });
  assert.deepEqual(p.apotelesmata, [{ orofos: '6', gid: G(9) }]);
  assert.deepEqual((await api.anazitisi({ kanones: [] })).apotelesmata, []);   // κανένας κανόνας ≠ «όλα»
});

test('αποτελέσματα → στοιχεία του 3D (stoixeia) και αποθηκευμένη επιλογή (epilogi)', async () => {
  const { api } = await vasi();
  const feats = { 5: [{ gid: G(2) }, { gid: G(1) }], 6: [{ gid: [G(9), G(8)] }] };
  const r = await api.anazitisi({ kanones: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }] });
  const s = await api.stoixeia(o => feats[o], r.apotelesmata);
  assert.deepEqual(s.stoixeia, [{ orofos: '5', id: 0 }, { orofos: '5', id: 1 }, { orofos: '6', id: 0 }]);
  const e = await api.epilogi({ onoma: 'Εξωτερικοί', eidos: 'anazitisi', kanones: [{ idiotita: 'Pset_WallCommon.IsExternal', telestis: 'isa', timi: 'ναι' }] });
  assert.deepEqual(e.apotelesmata.map(a => a.gid), [G(1), G(9)]);
  const st = await api.epilogi({ onoma: 'Σταθερή', eidos: 'statheri', gids: [G(2)] });
  assert.deepEqual(st.apotelesmata, [{ orofos: '5', gid: G(2) }]);
});

test('διαθέσιμες ιδιότητες για τη λίστα της αναζήτησης', async () => {
  const { api } = await vasi();
  const l = await api.diathesimes();
  assert.equal(l[0].diadromi, 'klasi');
  assert.ok(l.some(x => x.diadromi === 'Qto_WallBaseQuantities.Width' && x.eidos === 'arithmos' && x.plithos === 3));
});

test('λείπουν τα δεδομένα (κανόνες χωρίς ανέβασμα): μήνυμα, τίποτα δεν σπάει', async () => {
  const { api } = await vasi({ xorisIndex: true });
  assert.equal(await api.katastasi(), 'den_yparxoun');
  assert.deepEqual(await api.orofoi(), []);
  assert.deepEqual(await api.pinakas(G(1)), { ok: false, minyma: MINYMA_XORIS_IDIOTITES });
  assert.deepEqual(await api.pinakas(G(1), '5'), { ok: false, minyma: MINYMA_XORIS_IDIOTITES });
  const r = await api.anazitisi({ kanones: [{ idiotita: 'klasi', telestis: 'yparxei' }] });
  assert.equal(r.ok, false); assert.equal(r.minyma, MINYMA_XORIS_IDIOTITES); assert.deepEqual(r.apotelesmata, []);
  assert.equal((await api.epilogi({ onoma: 'x', eidos: 'statheri', gids: [G(1)] })).ok, false);
  assert.deepEqual(await api.diathesimes(), []);
  assert.equal(MINYMA_XORIS_IDIOTITES, 'δεν υπάρχουν ιδιότητες IFC');
});

test('ένας όροφος που λείπει: τα υπόλοιπα δουλεύουν και αναφέρεται στο apotyxan', async () => {
  const { api } = await vasi({ xorisOrofo: ['6'] });
  const r = await api.anazitisi({ kanones: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.apotelesmata.map(a => a.gid), [G(1), G(2)]);
  assert.deepEqual(r.apotyxan, ['6']);
});

test('katharise: νέο ανέβασμα ξαναφορτώνει, αλλιώς δεν ξαναζητά τίποτα', async () => {
  const { api, zitiseis } = await vasi();
  await api.fortose('5'); await api.fortose('5');
  assert.equal(zitiseis.filter(z => z === 'orofoi/5').length, 1);
  api.katharise();
  await api.fortose('5');
  assert.equal(zitiseis.filter(z => z === 'orofoi/5').length, 2);
});

test('άκυρος φορτωτής = σφάλμα· το index.js εξάγει τις νέες μονάδες', () => {
  assert.throws(() => idiotitesDedomena(null), /dedomena3d/);
  const idx = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(idx, /export \{ dedomena3d \} from '\.\/dedomena3d\.js';/);
  assert.match(idx, /export \{ idiotitesDedomena, MINYMA_XORIS_IDIOTITES \} from '\.\/idiotites_dedomena\.js';/);
});
