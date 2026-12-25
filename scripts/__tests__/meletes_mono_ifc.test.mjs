// ADR-0002: καμία χειροποίητη μελέτη δεν ανεβαίνει. Ολόκληρο το meletes.mjs ως διεργασία, σε αντίγραφο σε προσωρινό
// φάκελο, με ΨΕΥΤΙΚΟ firebase στο PATH. Συνθετικά δεδομένα (ADR-0007), καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { aitiaArnisis, apaitisePigiIfc } from '../pigi_meletis.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const SHA = 'ab'.repeat(32);
const APO_IFC = { rooms: [], paragogi: { ifc: 'dokimi.ifc', sha256_ifc: SHA } };
const XEIROPOIITI = { rooms: [] };
const PALIA_VASI = { 'X-1_01': { json: '{"palia":true}', arxeio: 'X-1.01.json' } };

const PSEYTIKO = `import { appendFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.env.PSEYTIKO, [entoli, diadromi, arxeio] = process.argv.slice(2);
appendFileSync(join(D, 'kliseis.txt'), entoli + ' ' + diadromi + '\\n');
if (entoli === 'database:set') copyFileSync(arxeio, join(D, 'vasi.json'));
if (entoli === 'database:get') copyFileSync(join(D, 'vasi.json'), process.argv[process.argv.indexOf('--output') + 1]);
`;

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

function stisimo(meletes, metallaxi = s => s) {
  const R = mkdtempSync(join(tmpdir(), 'mono-ifc-'));
  fakeloi.push(R);
  const p = (...a) => join(R, ...a);
  for (const f of ['scripts', 'public', 'bin', 'meletes']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) cpSync(join(REPO, 'scripts', a), p('scripts', a));
  cpSync(join(REPO, 'public/arxeia.js'), p('public/arxeia.js'));
  cpSync(join(REPO, 'public/v3'), p('public/v3'), { recursive: true });
  writeFileSync(p('package.json'), '{"type":"module"}');
  writeFileSync(p('scripts/meletes.mjs'), metallaxi(readFileSync(join(REPO, 'scripts/meletes.mjs'), 'utf8')));
  writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, meletes: p('meletes') } } }));
  for (const [a, m] of Object.entries(meletes)) writeFileSync(p('meletes', a), JSON.stringify(m));
  writeFileSync(p('vasi.json'), JSON.stringify(PALIA_VASI));
  writeFileSync(p('bin/pseytiko.mjs'), PSEYTIKO);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  return {
    trexe: (...o) => spawnSync(process.execPath, [p('scripts/meletes.mjs'), 'dokimi', ...o],
      { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } }),
    vasi: () => JSON.parse(readFileSync(p('vasi.json'), 'utf8')),
    kliseis: () => (existsSync(p('kliseis.txt')) ? readFileSync(p('kliseis.txt'), 'utf8') : ''),
  };
}

test('ADR-0002: δεκτή μόνο μελέτη με έγκυρο paragogi.sha256_ifc', () => {
  assert.equal(aitiaArnisis(APO_IFC), null);
  assert.equal(aitiaArnisis({ paragogi: { sha256_ifc: ` ${SHA.toUpperCase()} ` } }), null, 'κεφαλαία και κενά: όπως στη σελίδα');
  for (const m of [null, [], {}, { paragogi: null }, { paragogi: {} }, { paragogi: { sha256_ifc: null } }, { paragogi: { sha256_ifc: ' ' } }]) {
    assert.match(aitiaArnisis(m), /χειροποίητη/, JSON.stringify(m));
  }
  for (const s of ['abc', SHA.slice(1), `${SHA}0`, 'z'.repeat(64), 7, true, {}]) {
    assert.match(aitiaArnisis({ paragogi: { sha256_ifc: s } }), /δεν είναι έγκυρο/, String(s));
  }
});

test('ADR-0002: το σφάλμα ονομάζει όλες τις μελέτες που φταίνε, μόνο αυτές, σε μία γραμμή', () => {
  const lista = [['X-1.01.json', APO_IFC], ['X-1.02.json', XEIROPOIITI], ['X-1.03.json', { paragogi: { sha256_ifc: 'abc' } }]];
  assert.throws(() => apaitisePigiIfc(lista.map(([arxeio, meleti]) => ({ arxeio, meleti }))), e => {
    assert.match(e.message, /X-1\.02\.json \(χειροποίητη/);
    assert.match(e.message, /X-1\.03\.json \(το paragogi\.sha256_ifc δεν είναι έγκυρο/);
    assert.doesNotMatch(e.message, /X-1\.01|\n/);
    return true;
  });
  assert.doesNotThrow(() => apaitisePigiIfc([{ arxeio: 'X-1.01.json', meleti: APO_IFC }]));
});

test('ADR-0002: μία χειροποίητη ⇒ καμία κλήση στη βάση, και η μελέτη που υπάρχει εκεί μένει ίδια', () => {
  const t = stisimo({ 'X-1.01.json': XEIROPOIITI, 'X-1.02.json': APO_IFC });
  for (const o of [[], ['--elegxos']]) {
    const r = t.trexe(...o);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /X-1\.01\.json \(χειροποίητη/);
  }
  assert.equal(t.kliseis(), '');
  assert.deepEqual(t.vasi(), PALIA_VASI);
});

test('ADR-0002: όλες από το IFC ⇒ ανεβαίνουν, με το κείμενό τους αναλλοίωτο', () => {
  const t = stisimo({ 'X-1.01.json': APO_IFC, 'X-1.02.json': APO_IFC });
  const r = t.trexe();
  assert.equal(r.status, 0, r.stderr);
  assert.match(t.kliseis(), /^database:set \/meletes\/dokimi\ndatabase:get \/meletes\/dokimi\n$/);
  assert.deepEqual(Object.keys(t.vasi()), ['X-1_01', 'X-1_02']);
  assert.deepEqual(Object.keys(t.vasi()['X-1_01']).sort(), ['arxeio', 'enimerosi', 'json', 'sha256']);
  assert.equal(t.vasi()['X-1_01'].json, JSON.stringify(APO_IFC));
});

test('μετάλλαξη: χωρίς τον έλεγχο στο meletes.mjs η χειροποίητη θα έσβηνε την παλιά (το τεστ δεν περνά από τύχη)', () => {
  const t = stisimo({ 'X-1.01.json': XEIROPOIITI }, s => {
    const m = s.replace(/^\s*apaitisePigiIfc\(meletes\);.*$/m, '');
    assert.notEqual(m, s, 'η γραμμή του ελέγχου άλλαξε μορφή');
    return m;
  });
  assert.equal(t.trexe().status, 0);
  assert.equal(t.vasi()['X-1_01'].json, JSON.stringify(XEIROPOIITI));
});
