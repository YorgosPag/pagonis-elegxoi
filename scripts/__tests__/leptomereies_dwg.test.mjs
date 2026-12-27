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
import { diaforesDwg, etoimaseDwg } from '../sxedia_dwg.mjs';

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
    const y = await fereDwg(fyllo(), async k => { zitithikan.push(k); return vasi[k] ?? null; }).then(b => Buffer.from(b), e => e.message);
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
  const fere = (a, t = stoixeia()) => fereDwg(fyllo(), async k => (k.startsWith('stoixeia') ? t : a));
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
  assert.match(k, /\$\('lipsi-dwg'\)\.onclick = \(\) => dose\(katevaseDwg\);/);
  assert.match(k, /\$\('lipsi-dwg'\)\.hidden = !s\.kataskevi;/);
  assert.match(k, /const bytes = await fereDwg\([^]*?if \(anoixto !== a\) return;[^]*?katevaBytes\(bytes, TYPOS_DWG/, 'άλλαξε το φύλλο όσο κατέβαινε: δεν δίνεται');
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

test('σύγκριση με τη βάση: κάθε διαφορά, και φύλλο που περισσεύει', () => {
  const d = () => ({ stoixeia: { l1: stoixeia() }, arxeia: { l1: { sha: 's', dwg: 'x' } } });
  assert.deepEqual(diaforesDwg(d(), d()), []);
  assert.deepEqual(diaforesDwg(d(), null), ['l1']);
  const allo = d(); allo.arxeia.l1.dwg = 'y'; allo.stoixeia.l9 = stoixeia();
  assert.deepEqual(diaforesDwg(d(), allo), ['l1', 'l9']);
});

test('script ως διεργασία: --elegxos χωρίς σύνδεση, ανέβασμα με μία εγγραφή και ανάγνωση πίσω', () => {
  const R = neosFakelos(), p = (...a) => join(R, ...a), sx = p('sx');
  for (const f of ['bin', 'sx']) mkdirSync(p(f));
  writeFileSync(join(sx, 'sxedia_index.json'), JSON.stringify({ v: 1, sxedia: [fyllo(), fyllo('l2')] }));
  writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, sxedia: sx, sxedia_dwg: paradosi({ l1: eggrafi() }) }, xoris: { fakelos: R, sxedia: sx } } }));
  writeFileSync(p('bin/pseytiko.mjs'), `import { appendFileSync, copyFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), D = process.env.PSEYTIKO + '/';
appendFileSync(D + 'kliseis.txt', entoli + ' ' + diadromi + '\\n');
if (entoli === 'database:set') copyFileSync(arxeio, D + 'vasi.json');
if (entoli === 'database:get') copyFileSync(D + 'vasi.json', process.argv[process.argv.indexOf('--output') + 1]);
`);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  const trexe = (...o) => spawnSync(process.execPath, [join(REPO, 'scripts/sxedia_dwg.mjs'), ...o],
    { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: p('config.json'), [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });
  let r = trexe('dokimi', '--elegxos');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /χωρίς DWG μένουν 1: DOK-l2 P02: δεν έχει DWG\n✓ Έλεγχος εντάξει: 1 DWG.*Δεν ανέβηκε τίποτα/);
  assert.equal(existsSync(p('kliseis.txt')), false);
  r = trexe('dokimi');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readFileSync(p('kliseis.txt'), 'utf8').trim().split('\n'), [`database:set /${KOMVOS_DWG}/dokimi`, `database:get /${KOMVOS_DWG}/dokimi`]);
  assert.deepEqual(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).stoixeia.l1, stoixeia());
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
