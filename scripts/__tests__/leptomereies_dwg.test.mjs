// Λήψη DWG των φύλλων για συνεργεία (ADR-0033): ποιο DWG δίνεται, το ανέβασμα (scripts/sxedia_dwg.mjs) και οι κανόνες της βάσης.
// Συνθετικά δεδομένα (ADR-0007), ψεύτικο firebase στο PATH, καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { aitiaArnisisDwg, aitiaXorisDwg, fereDwg, KOMVOS_DWG, onomaDwg, ORIO_DWG } from '../../public/leptomereies-dwg.js';
import { ORIO_SVG, SXEDIO_ID } from '../../public/sxedia-koina.js';
import { diaforesDwg, etoimaseDwg, metavolesDwg } from '../sxedia_dwg.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ana = p => readFileSync(join(REPO, p), 'utf8');
const sha = b => createHash('sha256').update(b).digest('hex');
const DWG = Buffer.from('AC1032\0\0δοκιμή'), SVG = sha('φύλλο');
const MONTELA = [{ ktirio: 'Α', arxeio: 'dokimi.ifc', sha256: 'a'.repeat(64) }];
const fyllo = (id = 'l1', alla = {}) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id}`, onoma: 'Φύλλο δοκιμής', klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P02',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', arxeio: `${id}.svg`, sha256: SVG, bytes: 9,
  kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: [], thesi: 'δοκιμή', montela: MONTELA, egkrisi: null }, ...alla });
const stoixeia = (alla = {}) => ({ svg_sha: SVG, anatheorisi: 'P02', sha: sha(DWG), bytes: DWG.length, ...alla });

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
const neosFakelos = () => { const f = mkdtempSync(join(tmpdir(), 'dwg-')); fakeloi.push(f); return f; };
/** Φάκελος όπως τον γράφει το fyllo-dxf-paketo. */
function paradosi(fylla, arxeia = { 'DOK-l1_P02.dwg': DWG }) {
  const f = neosFakelos();
  mkdirSync(join(f, 'DWG'));
  writeFileSync(join(f, 'lista.json'), JSON.stringify({ v: 1, fylla }));
  for (const [a, b] of Object.entries(arxeia)) writeFileSync(join(f, 'DWG', a), b);
  return f;
}
const eggrafi = (alla = {}, dwg = {}) => ({ kodikos: 'DOK-l1', anatheorisi: 'P02', svg_sha256: SVG, dwg: { arxeio: 'DOK-l1_P02.dwg', sha256: sha(DWG), bytes: DWG.length, ...dwg }, ...alla });

// ---------- ποιο DWG δίνεται ----------
test('δίνεται μόνο το DWG αυτού ακριβώς του φύλλου· το αρχείο δεν κατεβαίνει καν όταν λείπει ή είναι άλλης αναθεώρησης', async () => {
  const zita = async t => {
    const zitithikan = [], vasi = { 'stoixeia/l1': t, 'arxeia/l1': { sha: sha(DWG), dwg: DWG.toString('base64') } };
    const zita = eidos => async id => { zitithikan.push(eidos); return vasi[`${eidos}/${id}`] ?? null; };
    const y = await fereDwg(fyllo(), { stoixeia: zita('stoixeia'), arxeio: zita('arxeia'), krata: (kleidi, bytes, f) => { assert.deepEqual([kleidi, bytes], [`l1/${t.sha}`, t.bytes]); return f(); } })
      .then(b => Buffer.from(b), e => e.message);
    return [y, zitithikan.length];
  };
  assert.deepEqual(await zita(stoixeia()), [DWG, 2]);
  assert.deepEqual(await zita(null), ['δεν υπάρχει ακόμη αρχείο DWG για αυτό το φύλλο', 1]);
  const [palio, n] = await zita(stoixeia({ svg_sha: 'b'.repeat(64), anatheorisi: 'P01' }));
  assert.match(palio, /της αναθεώρησης P01 και το φύλλο P02\. Δεν δίνεται/);
  assert.equal(n, 1);
  assert.match((await zita(stoixeia({ svg_sha: 'b'.repeat(64) })))[0], /παλιότερο φύλλο.*Δεν δίνεται/, 'ίδια αναθεώρηση, άλλο φύλλο');
  assert.equal(aitiaXorisDwg(fyllo(), stoixeia()), null);
});

test('αλλοιωμένο, κομμένο ή ξένο αρχείο δεν δίνεται', async () => {
  const fere = (a, t = stoixeia()) => fereDwg(fyllo(), { stoixeia: async () => t, arxeio: async () => a, krata: (kleidi, bytes, f) => f() });
  const xeno = Buffer.from('<html></html>');
  for (const a of [null, {}, { dwg: '' }, { dwg: '%%%' }, { dwg: DWG.subarray(0, 9).toString('base64') }, { dwg: Buffer.from('AC1032allo').toString('base64') }]) await assert.rejects(fere(a), /δεν ήρθε ακέραιο/);
  await assert.rejects(fere({ dwg: xeno.toString('base64') }, stoixeia({ sha: sha(xeno) })), /δεν ήρθε ακέραιο/, 'σωστό αποτύπωμα, αλλά όχι DWG');
  assert.equal(aitiaArnisisDwg(DWG), null);
  assert.match(aitiaArnisisDwg(Buffer.concat([DWG, Buffer.alloc(ORIO_DWG)])), /πάνω από το όριο/);
  assert.ok(Math.ceil(ORIO_DWG / 3) * 4 < ORIO_SVG, 'σε base64 χωρά σε μία τιμή της βάσης');
});

test('το όνομα λέει κωδικό, αναθεώρηση και κατάσταση, όπως του PDF', () => {
  assert.equal(onomaDwg(fyllo(), 'idio'), 'DOK-l1_P02_ΠΡΟΧΕΙΡΟ.dwg');
  assert.equal(onomaDwg(fyllo(), 'allaxe'), 'DOK-l1_P02_ΠΡΟΧΕΙΡΟ_ΠΑΛΙΟ-ΜΟΝΤΕΛΟ.dwg');
});

// ---------- σελίδα ----------
test('σελίδα: ο ίδιος έλεγχος με το χαρτί πριν δοθεί, κουμπί μόνο σε φύλλα συνεργείων, κλειστό όσο δεν υπάρχει ανοιχτό φύλλο', () => {
  const k = ana('public/sxedia-fortotis.js');
  assert.match(k, /\$\('lipsi-dwg'\)\.onclick = \(\) => dose\(katevaseDwg, \{ protaElegxos: !katevaineiDwg\(\) \}\);/);
  assert.match(k, /\$\('lipsi-dwg'\)\.hidden = !s\.kataskevi;/);
  assert.match(k, /const bytes = await fereDwg\([^\n]*\n    if \(anoixto !== a \|\| await epivevaiose\(\) !== a\) return;\n    katevaBytes\(bytes, TYPOS_DWG/, 'πρώτα το αρχείο, και τελευταίο πριν δοθεί ο έλεγχος ότι το φύλλο ισχύει');
  assert.match(ana('public/sxedia.js'), /KOUMPIA_FYLLOU = '[^']*#lipsi-dwg'/);
  for (const [a, kryfo] of [['leptomereies', false], ['sxedia', true]]) {
    const [b] = /<button id="lipsi-dwg"[^>]*>/.exec(ana(`public/${a}.html`));
    assert.match(b, / disabled/);
    assert.equal(/ hidden/.test(b), kryfo, a);
  }
});

// ---------- ανέβασμα ----------
test('ανέβασμα: μόνο όσα ταιριάζουν με το τωρινό φύλλο· τα υπόλοιπα ονομάζονται', () => {
  const sxedia = [fyllo(), fyllo('l2'), fyllo('l3'), { ...fyllo('a1'), eidos: 'katopsi', kataskevi: null }, { ...fyllo('l4'), arxeio: null }];
  const { dedomena, xoris } = etoimaseDwg(paradosi({ l1: eggrafi(), l2: eggrafi({ svg_sha256: 'b'.repeat(64), anatheorisi: 'P01' }), l3: eggrafi({ dwg: null }), palio: eggrafi() }), sxedia);
  assert.deepEqual(dedomena, { stoixeia: { l1: stoixeia() }, arxeia: { l1: { sha: sha(DWG), dwg: DWG.toString('base64') } } });
  assert.deepEqual(xoris, ['DOK-l2 P02: το DWG βγήκε από άλλο φύλλο (P01)', 'DOK-l3 P02: δεν έχει DWG']);
});

test('ανέβασμα: αρχείο που δεν είναι αυτό της λίστας σταματά τα πάντα', () => {
  for (const [dwg, arxeia, re] of [
    [{}, {}, /λείπει από τον φάκελο DWG/], [{ sha256: 'c'.repeat(64) }, undefined, /δεν είναι το αρχείο που γράφει η λίστα/], [{ bytes: 1 }, undefined, /δεν είναι το αρχείο/],
    [{ arxeio: '../x.dwg' }, undefined, /σκέτο όνομα/], [{ arxeio: 'x.dxf' }, undefined, /σκέτο όνομα/], [{}, { 'DOK-l1_P02.dwg': 'κείμενο' }, /δεν είναι DWG/],
  ]) assert.throws(() => etoimaseDwg(paradosi({ l1: eggrafi({}, dwg) }, arxeia), [fyllo()]), re);
  assert.throws(() => etoimaseDwg(neosFakelos(), [fyllo()]), /λείπει το lista\.json/);
});

test('όριο για όλα τα DWG μαζί, όπως μένουν στη βάση', () => {
  const b64 = DWG.toString('base64').length, fylla = { l1: eggrafi(), l2: eggrafi() }, duo = [fyllo(), fyllo('l2')];
  assert.equal(Object.keys(etoimaseDwg(paradosi(fylla), duo, { orioSynolou: 2 * b64 }).dedomena.arxeia).length, 2);
  assert.throws(() => etoimaseDwg(paradosi(fylla), duo, { orioSynolou: 2 * b64 - 1 }), /όλα τα DWG μαζί: \d+ χαρακτήρες base64, πάνω από το όριο/);
  const { dedomena } = etoimaseDwg(paradosi({ l1: eggrafi() }), duo), zontana = { stoixeia: { l2: stoixeia() }, arxeia: { l2: dedomena.arxeia.l1 } };
  assert.throws(() => metavolesDwg(zontana, dedomena, duo, { orioSynolou: 2 * b64 - 1 }), /όλα τα DWG μαζί/, 'μετρούν και όσα μένουν');
});

test('σύγκριση με τη βάση: κάθε διαφορά, και φύλλο που περισσεύει', () => {
  const d = () => ({ stoixeia: { l1: stoixeia() }, arxeia: { l1: { sha: 's', dwg: 'x' } } });
  assert.deepEqual(diaforesDwg(d(), d()), []);
  assert.deepEqual(diaforesDwg(d(), null), ['l1']);
  const allo = d(); allo.arxeia.l1.dwg = 'y'; allo.stoixeia.l9 = stoixeia();
  assert.deepEqual(diaforesDwg(d(), allo), ['l1', 'l9']);
});

test('μερική λίστα: μένει ό,τι θα έδινε η σελίδα, γράφεται μόνο ό,τι άλλαξε, και ονομάζεται κάθε φύλλο που θα έμενε χωρίς DWG', () => {
  const eg = b => ({ sha: sha(b), dwg: b.toString('base64') }), NEO = Buffer.from('AC1032\0\0νέο'), kala = { stoixeia: stoixeia(), arxeia: eg(DWG) };
  const komvos = o => ({ stoixeia: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.stoixeia])), arxeia: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.arxeia])) });
  const neo = { stoixeia: stoixeia({ sha: sha(NEO), bytes: NEO.length }), arxeia: eg(NEO) }, sxedia = ['l1', 'l2', 'l3', 'l4', 'l5'].map(id => fyllo(id));
  const zontana = komvos({
    l1: kala, l2: kala, l3: kala,
    l4: { ...kala, stoixeia: stoixeia({ svg_sha: 'b'.repeat(64), anatheorisi: 'P01' }) },   // το φύλλο άλλαξε από τότε
    l5: { ...kala, arxeia: { sha: sha(DWG), dwg: 'AAAA' } },                                  // η σελίδα δεν θα το έδινε
    l9: kala,                                                                                // φύλλο που δεν υπάρχει πια
  });
  const m = metavolesDwg(zontana, komvos({ l1: kala, l2: neo }), sxedia);
  assert.deepEqual([m.grafontai, m.menoyn], [['l2'], ['l3']]);
  assert.deepEqual(m.xanontai, ['DOK-l4 P02: βγήκε από άλλο φύλλο (P01)', 'DOK-l5 P02: το αρχείο στη βάση δεν είναι ακέραιο', 'l9: το φύλλο δεν υπάρχει πια για συνεργείο']);
  assert.deepEqual(m.allages, { 'stoixeia/l2': neo.stoixeia, 'arxeia/l2': neo.arxeia, ...Object.fromEntries(['l4', 'l5', 'l9'].flatMap(id => [[`stoixeia/${id}`, null], [`arxeia/${id}`, null]])) });
  assert.deepEqual(m.meta, komvos({ l1: kala, l2: neo, l3: kala }));
  assert.deepEqual(metavolesDwg(null, komvos({ l1: kala }), sxedia).grafontai, ['l1'], 'πρώτο ανέβασμα');
});

test('script ως διεργασία: πρώτα τα σχέδια, μερική λίστα δεν σβήνει τίποτα, και ό,τι χάνεται θέλει ρητή επιλογή', () => {
  const R = neosFakelos(), p = (...a) => join(R, ...a), sx = p('sx'), VASI = p('vasi.json');
  for (const f of ['bin', 'sx']) mkdirSync(p(f));
  const euretirio = (...sxedia) => { const json = JSON.stringify({ v: 1, sxedia }); writeFileSync(join(sx, 'sxedia_index.json'), json); return { sha: sha(json), json }; };
  const fakelos = (fylla, arxeia) => writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, sxedia: sx, sxedia_dwg: paradosi(fylla, arxeia) }, xoris: { fakelos: R, sxedia: sx } } }));
  // βάση σε αρχείο: get μιας διαδρομής, update με πολλές διαδρομές (null = σβήνει), όπως το REST PATCH της Firebase
  writeFileSync(p('bin/pseytiko.mjs'), `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), D = process.env.PSEYTIKO + '/', vasi = JSON.parse(readFileSync(D + 'vasi.json', 'utf8'));
appendFileSync(D + 'kliseis.txt', entoli + ' ' + diadromi + '\\n');
const meri = d => d.split('/').filter(Boolean);
if (entoli === 'database:get') writeFileSync(process.argv[process.argv.indexOf('--output') + 1], JSON.stringify(meri(diadromi).reduce((a, k) => a?.[k], vasi) ?? null));
if (entoli === 'database:update') {
  for (const [k, timi] of Object.entries(JSON.parse(readFileSync(arxeio, 'utf8')))) {
    const m = [...meri(diadromi), ...meri(k)], telos = m.pop(), kato = m.reduce((a, x) => (a[x] ??= {}), vasi);
    if (timi === null) delete kato[telos]; else kato[telos] = timi;
  }
  writeFileSync(D + 'vasi.json', JSON.stringify(vasi));
}
`);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  const trexe = (...o) => {
    rmSync(p('kliseis.txt'), { force: true });
    const r = spawnSync(process.execPath, [join(REPO, 'scripts/sxedia_dwg.mjs'), ...o],
      { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: p('config.json'), [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });
    return { ...r, kliseis: existsSync(p('kliseis.txt')) ? readFileSync(p('kliseis.txt'), 'utf8').trim().split('\n') : [] };
  };
  const vasi = () => JSON.parse(readFileSync(VASI, 'utf8')), komvos = () => vasi()[KOMVOS_DWG]?.dokimi, KOMVOS = `/${KOMVOS_DWG}/dokimi`;
  const anevaseSxedia = (...sxedia) => { const index = euretirio(...sxedia), palia = existsSync(VASI) ? vasi() : {}; writeFileSync(VASI, JSON.stringify({ ...palia, sxedia: { dokimi: { index } } })); };
  writeFileSync(VASI, '{}');

  euretirio(fyllo(), fyllo('l2'));
  fakelos({ l1: eggrafi(), l2: eggrafi() });
  let r = trexe('dokimi', '--elegxos');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^✓ Έλεγχος εντάξει: 2 DWG.*Δεν ανέβηκε τίποτα/);
  assert.deepEqual(r.kliseis, [], 'χωρίς σύνδεση');

  // η βάση δεν έχει ακόμη αυτά τα σχέδια: ούτε την πρώτη φορά, ούτε όταν ο φάκελος προχώρησε
  const PROTA = /Δεν ανέβηκε τίποτα: τα σχέδια στη βάση δεν είναι αυτά του φακέλου\. Ανέβασε πρώτα τα σχέδια: node scripts\/sxedia\.mjs dokimi/;
  r = trexe('dokimi');
  assert.equal(r.status, 1);
  assert.match(r.stderr, PROTA);
  anevaseSxedia(fyllo(), fyllo('l2'));
  r = trexe('dokimi');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.kliseis, ['database:get /sxedia/dokimi/index/sha', `database:get ${KOMVOS}`, `database:update ${KOMVOS}`, `database:get ${KOMVOS}`]);
  assert.deepEqual(komvos().stoixeia, { l1: stoixeia(), l2: stoixeia() });
  euretirio(fyllo(), fyllo('l2', { anatheorisi: 'P03', sha256: 'd'.repeat(64) }));
  r = trexe('dokimi');
  assert.match(r.stderr, PROTA);
  assert.equal(r.kliseis.length, 1, 'ούτε διάβασε ούτε έγραψε DWG');
  anevaseSxedia(fyllo(), fyllo('l2'));

  // μερική λίστα, με νέο DWG για το ένα φύλλο: το άλλο μένει· και δεύτερη φορά δεν γράφεται τίποτα
  const NEO = Buffer.from('AC1032\0\0νέο');
  fakelos({ l1: eggrafi({}, { sha256: sha(NEO), bytes: NEO.length }) }, { 'DOK-l1_P02.dwg': NEO });
  r = trexe('dokimi');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /⚠ ο φάκελος δεν έχει DWG για 1: DOK-l2 P02: δεν έχει DWG\n[^]*✓ Ανέβηκαν και επαληθεύτηκαν 1 DWG.*Η βάση έχει 2\./);
  assert.deepEqual(komvos().stoixeia, { l1: stoixeia({ sha: sha(NEO), bytes: NEO.length }), l2: stoixeia() });
  assert.equal(komvos().arxeia.l2.dwg, DWG.toString('base64'));
  r = trexe('dokimi');
  assert.match(r.stdout, /✓ Η βάση έχει ήδη ό,τι έχει ο φάκελος \(2 DWG\)\. Δεν γράφτηκε τίποτα/);
  assert.equal(r.kliseis.some(k => k.startsWith('database:update')), false);

  // το φύλλο του l2 άλλαξε και δεν βγήκε νέο DWG: σταματά, εκτός αν ζητηθεί ρητά
  anevaseSxedia(fyllo(), fyllo('l2', { anatheorisi: 'P03', sha256: 'd'.repeat(64) }));
  const prin = komvos();
  r = trexe('dokimi');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Δεν ανέβηκε τίποτα\. Από τη βάση θα χάνονταν 1 DWG: DOK-l2 P03: βγήκε από άλλο φύλλο \(P02\).*--afairesi-dwg/);
  assert.deepEqual(komvos(), prin);
  r = trexe('dokimi', '--afairesi-dwg');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /⚠ αφαιρέθηκαν 1: DOK-l2 P03/);
  assert.deepEqual([Object.keys(komvos().stoixeia), Object.keys(komvos().arxeia)], [['l1'], ['l1']]);
  assert.match(trexe('xoris').stderr, /δεν έχει "sxedia_dwg"/);
  assert.match(trexe('dokimi', '--allo').stderr, /Άγνωστη επιλογή/);
});

// ---------- κανόνες βάσης ----------
test('κανόνες: τα διαβάζουν όσοι διαβάζουν τα σχέδια, καμία εγγραφή από client, κλειστό σχήμα, ίδια όρια με τον κώδικα', () => {
  const R = JSON.parse(ana('database.rules.json')).rules, D = R[KOMVOS_DWG].$ergo;
  assert.equal(R[KOMVOS_DWG]['.read'], undefined);
  assert.equal(D['.read'], R.sxedia.$ergo['.read']);
  assert.equal(D['.write'], false);
  assert.equal(D.$allo['.validate'], false);
  for (const k of ['stoixeia', 'arxeia']) {
    assert.equal(D[k].$sxedio.$allo['.validate'], false);
    assert.ok(D[k].$sxedio['.validate'].includes(`matches(/${SXEDIO_ID.source}/)`));
  }
  assert.ok(D.stoixeia.$sxedio.bytes['.validate'].endsWith(`<= ${ORIO_DWG}`));
  assert.ok(D.arxeia.$sxedio.dwg['.validate'].endsWith(`length < ${ORIO_SVG}`));
});
