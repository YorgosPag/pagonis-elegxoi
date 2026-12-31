// Δεδομένα 3D (προετοιμασία): λογική sha του scripts/dedomena3d.mjs, φορτωτής v3/dedomena3d.js, κανόνες βάσης.
// Τίποτα δεν συνδέεται με Firebase (ο έλεγχος κανόνων στον emulator βρίσκεται στο kanones_dedomena3d.test.mjs).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { readFileSync } from 'node:fs';
const awaitRules = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const S = await import('../dedomena3d.mjs');
const { dedomena3d, sha256Keimenou } = await import('../../public/v3/dedomena3d.js');

const orofos = id => JSON.stringify({ ekdosi_sxhmatos: 1, orofos: { id }, stoixeia: {} });
const fakelos = (afairese = []) => {
  const f = mkdtempSync(join(tmpdir(), 'dedomena3d-'));
  const orofoi = ['1', '2'].map(id => ({ id, sha256: S.sha256(orofos(id)) }));
  writeFileSync(join(f, 'dedomena_3d_index.json'), JSON.stringify({ orofoi }));
  for (const id of ['1', '2']) if (!afairese.includes(id)) writeFileSync(join(f, `dedomena_3d_${id}.json`), orofos(id));
  return f;
};
const me = (f, fn) => { try { return fn(f); } finally { rmSync(f, { recursive: true, force: true }); } };

test('script: etoimase διαβάζει index + ορόφους και ελέγχει το sha256', () => me(fakelos(), f => {
  const t = S.etoimase(f);
  assert.deepEqual(Object.keys(t.orofoi), ['1', '2']);
  assert.equal(t.orofoi['1'].sha, S.sha256(orofos('1')));
  assert.equal(t.index.sha, S.sha256(t.index.json));
}));

test('script: λείπει όροφος, λάθος sha ή περισσευούμενο αρχείο = σφάλμα', () => {
  me(fakelos(['2']), f => assert.throws(() => S.etoimase(f), /λείπει το dedomena_3d_2\.json/));
  me(fakelos(), f => { writeFileSync(join(f, 'dedomena_3d_2.json'), orofos('2') + ' '); assert.throws(() => S.etoimase(f), /sha256/); });
  me(fakelos(), f => { writeFileSync(join(f, 'dedomena_3d_9.json'), '{}'); assert.throws(() => S.etoimase(f), /δεν είναι στο dedomena_3d_index/); });
  assert.throws(() => S.etoimase(null), /--fakelos/);
});

test('script: sxedio ανεβάζει μόνο ό,τι άλλαξε και διαγράφει τους περιττούς ορόφους', () => me(fakelos(), f => {
  const t = S.etoimase(f);
  assert.deepEqual(S.sxedio(t, null).grapse.map(g => g[0]).sort(), ['index', 'orofoi/1', 'orofoi/2']);
  const vasi = { index: t.index, orofoi: { 1: t.orofoi['1'], 2: { ...t.orofoi['2'], sha: 'a'.repeat(64) }, 3: { sha: 'b'.repeat(64), json: '{}' } } };
  const s = S.sxedio(t, vasi);
  assert.deepEqual(s.grapse.map(g => g[0]), ['orofoi/2']);
  assert.deepEqual(s.sviste, ['orofoi/3']);
  assert.deepEqual(S.sxedio(t, { index: t.index, orofoi: t.orofoi }), { grapse: [], sviste: [] });
}));

test('script: μοντέλο και δεδομένα μόνο από το ίδιο IFC· αποτύπωμα που λείπει δεν μαντεύεται', () => {
  const ix = sha256 => ({ pigi_ifc: { sha256 } }), A = 'a'.repeat(64), B = 'b'.repeat(64);
  S.elegxosZeugous(ix(A), ix(A));
  assert.throws(() => S.elegxosZeugous(ix(A), ix(B)), /από άλλο IFC \(aaaaaaaaaaaa και bbbbbbbbbbbb\)/);
  assert.throws(() => S.elegxosZeugous(ix(null), ix(A)), /λείπει το pigi_ifc\.sha256 από montelo_3d_index\.json\./);
  assert.throws(() => S.elegxosZeugous({ pigi: { sha256: A } }, {}), /από montelo_3d_index\.json και dedomena_3d_index\.json/);
});

// ΣΥΓ-09: προαιρετικό ids_apotelesma.json στον ίδιο φάκελο → /dedomena3d/<έργο>/ids
const IDS = JSON.stringify({ ekdosi_sxhmatos: 1, synopsi: { katastasi: 'apotyxia' }, prodiagrafes: [], stoixeia: { a: { katastasi: 'apotyxia', elleipseis: [] } } });
test('script: ids_apotelesma.json προαιρετικό· με sha256· λάθος σχήμα ή JSON = σφάλμα', () => {
  me(fakelos(), f => assert.equal(S.etoimase(f).ids, null, 'χωρίς αρχείο ⇒ null, όχι σφάλμα'));
  me(fakelos(), f => {
    writeFileSync(join(f, 'ids_apotelesma.json'), IDS);
    const t = S.etoimase(f);
    assert.deepEqual(t.ids, { sha: S.sha256(IDS), json: IDS });
  });
  me(fakelos(), f => { writeFileSync(join(f, 'ids_apotelesma.json'), JSON.stringify({ ekdosi_sxhmatos: 2, stoixeia: {} })); assert.throws(() => S.etoimase(f), /ekdosi_sxhmatos 1/); });
  me(fakelos(), f => { writeFileSync(join(f, 'ids_apotelesma.json'), JSON.stringify({ ekdosi_sxhmatos: 1 })); assert.throws(() => S.etoimase(f), /stoixeia/); });
  me(fakelos(), f => { writeFileSync(join(f, 'ids_apotelesma.json'), '{"ekdosi_sxhmatos":1,'); assert.throws(() => S.etoimase(f), /ids_apotelesma\.json: μη έγκυρο JSON/); });
});

test('script: sxedio για το ids — νέο ⇒ γράφεται, ίδιο ⇒ τίποτα, λείπει από τον φάκελο ⇒ σβήνεται', () => me(fakelos(), f => {
  writeFileSync(join(f, 'ids_apotelesma.json'), IDS);
  const t = S.etoimase(f), idia = { index: t.index, orofoi: t.orofoi };
  assert.deepEqual(S.sxedio(t, idia), { grapse: [['ids', t.ids]], sviste: [] });
  assert.deepEqual(S.sxedio(t, { ...idia, ids: t.ids }), { grapse: [], sviste: [] });
  assert.deepEqual(S.sxedio(t, { ...idia, ids: { ...t.ids, sha: 'c'.repeat(64) } }).grapse.map(g => g[0]), ['ids']);
  assert.deepEqual(S.sxedio({ ...t, ids: null }, { ...idia, ids: t.ids }), { grapse: [], sviste: ['ids'] });
  assert.deepEqual(S.sxedio({ index: t.index, orofoi: t.orofoi }, idia), { grapse: [], sviste: [] }, 'χωρίς ids πουθενά');
}));

test('script: ορίσματα (--dokimi, --fakelos, env) και κανένα όριο πάνω από τους κανόνες', () => {
  assert.deepEqual(S.orismata(['dokimi', '--fakelos=/x', '--dokimi'], {}), { ergo: 'dokimi', fakelos: '/x', dokimi: true, epalithefsi: false });
  assert.equal(S.orismata(['dokimi', '--elegxos'], {}).dokimi, true);
  assert.equal(S.orismata(['dokimi', '--epalithefsi'], {}).epalithefsi, true);
  assert.equal(S.orismata(['dokimi'], { DEDOMENA3D_FAKELOS: '/y' }).fakelos, '/y');
  assert.throws(() => S.orismata(['dokimi', '--oxi'], {}), /Άγνωστη επιλογή/);
  assert.throws(() => S.orismata([], {}), /όνομα έργου/);
  const R = JSON.parse(awaitRules).rules.dedomena3d.$ergo;
  assert.match(R.index.json['.validate'], new RegExp(`length <= ${S.ORIO_INDEX}\\b`));
  assert.match(R.orofoi.$orofos.json['.validate'], new RegExp(`length <= ${S.ORIO_OROFOU}\\b`));
  assert.match(R.ids.json['.validate'], new RegExp(`length <= ${S.ORIO_IDS}\\b`));
});

test('κανόνες: ίδια ανάγνωση με montela, καμία εγγραφή από client, κλειστό σχήμα', () => {
  const R = JSON.parse(awaitRules).rules, D = R.dedomena3d.$ergo;
  assert.equal(D['.read'], R.montela.$ergo['.read']);
  assert.equal(D['.write'], false);
  assert.equal(D.$allo['.validate'], false);
  assert.equal(D.index.$allo['.validate'], false);
  assert.equal(D.orofoi.$orofos.$allo['.validate'], false);
  assert.equal(D.ids.$allo['.validate'], false);
  assert.equal(D.ids['.validate'], D.index['.validate']);
  assert.equal(D.ids.sha['.validate'], D.index.sha['.validate']);
  assert.equal(R.montela.$ergo['.write'], undefined, 'οι υπόλοιποι κόμβοι δεν αλλάζουν');
});

// ── φορτωτής ──
const eggrafi = keimeno => ({ sha: S.sha256(keimeno), json: keimeno });
function vasi(ekfrasi = {}) {
  const t = { index: JSON.stringify({ orofoi: [{ id: '1', sha256: S.sha256(orofos('1')) }] }), 'orofoi/1': orofos('1'), ...ekfrasi };
  const klisis = [];
  return { klisis, fortosi: async d => { klisis.push(d); const k = t[d]; return k == null ? null : (typeof k === 'object' ? k : eggrafi(k)); } };
}

test('φορτωτής: index → kanavos.vale· όροφος με έλεγχο sha· cache μία φορά', async () => {
  const { klisis, fortosi } = vasi(); const vale = []; const f = dedomena3d({ fortosi, kanavos: { vale: x => vale.push(x) } });
  const ix = await f.index(); await f.index();
  assert.equal(ix.orofoi.length, 1); assert.equal(vale.length, 1);
  const d = await f.orofos('1'); await f.orofos('1');
  assert.equal(d.orofos.id, '1');
  assert.deepEqual(klisis, ['index', 'orofoi/1']);
  assert.equal(await sha256Keimenou('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('φορτωτής: λείπουν δεδομένα ⇒ null + ειδοποίηση, χωρίς σφάλμα', async () => {
  const sf = []; const f = dedomena3d({ fortosi: async () => null, sfalma: (d, m) => sf.push([d, m]) });
  assert.equal(await f.index(), null); assert.equal(await f.orofos('1'), null);
  assert.ok(sf.length >= 2);
  const g = dedomena3d({ fortosi: async () => { throw new Error('δίκτυο'); } });
  assert.equal(await g.index(), null);
  assert.throws(() => dedomena3d({}), /fortosi/);
});

test('φορτωτής: λάθος sha, λάθος μορφή, ξένο md5 ή όροφος εκτός index ⇒ null', async () => {
  const sf = [];
  const ok = (t) => dedomena3d({ ...vasi(t), sfalma: (d, m) => sf.push(`${d}: ${m}`) });
  assert.equal(await ok({ index: { sha: 'a'.repeat(64), json: '{"orofoi":[]}' } }).index(), null);
  assert.equal(await ok({ index: { sha: 'oxi', json: '{}' } }).index(), null);
  assert.equal(await ok({ index: '[1' }).index(), null);
  const f = ok({ 'orofoi/1': orofos('1') + ' ' });   // αρχείο διαφορετικό από το sha του index
  f.katharise(); assert.equal(await f.orofos('1'), null);
  assert.equal(await ok().orofos('2'), null, 'όροφος που δεν είναι στο index');
  assert.equal(await ok().orofos('../x'), null);
  assert.ok(sf.some(s => /sha256/.test(s)) && sf.some(s => /μη έγκυρο JSON/.test(s)));
});

test('φορτωτής: ids() — έλεγχος sha256 και cache όπως το index· λείπει ή λάθος ⇒ null', async () => {
  const { klisis, fortosi } = vasi({ ids: IDS });
  const f = dedomena3d({ fortosi });
  const a = await f.ids(); await f.ids();
  assert.equal(a.ekdosi_sxhmatos, 1); assert.equal(a.stoixeia.a.katastasi, 'apotyxia');
  assert.deepEqual(klisis, ['ids'], 'μία φόρτωση, χωρίς να χρειαστεί το index');
  assert.equal(await dedomena3d(vasi()).ids(), null, 'δεν υπάρχει στη βάση');
  assert.equal(await dedomena3d(vasi({ ids: { sha: 'a'.repeat(64), json: IDS } })).ids(), null, 'λάθος sha256');
});

test('montela_piges.js (κοινό για fortotis.js και meleti-fortotis.js, ΗΛΙΟΣ-ΜΕΛ-01): η διαδρομή ids επιτρέπεται, άλλη άγνωστη όχι', () => {
  const k = readFileSync(new URL('../../public/montela_piges.js', import.meta.url), 'utf8');
  assert.match(k, /d !== 'index' && d !== 'ids' && !\(d\.startsWith\('orofoi\/'\)/);
  assert.match(readFileSync(new URL('../../public/fortotis.js', import.meta.url), 'utf8'), /X3\.dedomena3d = diadromi => pigesMontelou\(/);
});
