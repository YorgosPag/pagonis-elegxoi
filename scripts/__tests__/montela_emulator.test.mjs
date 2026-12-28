// Το montela.mjs απέναντι σε αληθινή Realtime Database (emulator): κείμενα στη ρίζα μιας διαδρομής, μία εγγραφή με πολλά κλειδιά, λίστα κλειδιών.
// Όπως στο sxedia_emulator.test.mjs, ένα μικρό πρόγραμμα κάνει τις κλήσεις REST στη θέση του Firebase CLI: το CLI θέλει σύνδεση.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pigesMontelou } from '../../public/montela_piges.js';
import { hostEmulator } from './emulator_vasis.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url)), HOST = await hostEmulator(), NS = 'demo-montela-default-rtdb';
const sha = b => createHash('sha256').update(b).digest('hex');
const CLI = `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), shallow = process.argv.includes('--shallow');
const method = { 'database:get': 'GET', 'database:set': 'PUT', 'database:update': 'PATCH' }[entoli];
if (!method) throw new Error('άγνωστη εντολή: ' + entoli);
const body = method === 'GET' ? undefined : readFileSync(arxeio, 'utf8');
appendFileSync(process.env.KLISEIS, JSON.stringify([method, diadromi, method === 'PATCH' ? Object.keys(JSON.parse(body)).sort() : null]) + '\\n');
const r = await fetch('http://${HOST}' + diadromi + '.json?ns=${NS}' + (shallow ? '&shallow=true' : ''), { method, body, headers: { Authorization: 'Bearer owner' } });
if (!r.ok) { console.error('Error: ' + r.status + ' ' + await r.text()); process.exit(1); }
if (!body) writeFileSync(process.argv[process.argv.indexOf('--output') + 1], await r.text());
`;

test('emulator: το μοντέλο ανεβαίνει ολόκληρο μία φορά, μετά μόνο όσα άλλαξαν, και διαβάζεται από τα συμπιεσμένα', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const R = mkdtempSync(join(tmpdir(), 'montela-emu-')), p = (...a) => join(R, ...a);
  t.after(() => rmSync(R, { recursive: true, force: true }));
  for (const f of ['scripts', 'bin', '3d']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  cpSync(join(REPO, 'public'), p('public'), { recursive: true, filter: a => !/\.(html|css|svg|png|woff2?)$/.test(a) });
  writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, montela: p('3d') } } }));
  writeFileSync(p('bin/cli.mjs'), CLI);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0cli.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/cli.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  const trexe = async o => {   // ασύγχρονα: ο emulator μπορεί να γράφει στην έξοδο αυτής της διεργασίας
    for (const [id, x] of Object.entries(o)) writeFileSync(p('3d', `montelo_3d_${id}.glb`), x);
    writeFileSync(p('3d/montelo_3d_index.json'), JSON.stringify({ orofoi: Object.entries(o).map(([id, x]) => ({ id, sha256: sha(x) })) }));
    if (existsSync(p('kliseis'))) rmSync(p('kliseis'));
    const c = spawn(process.execPath, [p('scripts/montela.mjs'), 'dokimi'], { env: { ...process.env, PAGONIS_CONFIG: undefined, KLISEIS: p('kliseis'), [PATH]: p('bin') + delimiter + process.env[PATH] } });
    let exodos = '';
    for (const s of [c.stdout, c.stderr]) s.setEncoding('utf8').on('data', x => { exodos += x; });
    assert.equal(await new Promise(r => c.on('close', r)), 0, exodos);
    return readFileSync(p('kliseis'), 'utf8').trim().split('\n').map(x => JSON.parse(x)).filter(k => k[0] !== 'GET').map(k => k[2] ?? k[1]);
  };
  const rest = async k => (await fetch(`http://${HOST}/${k}.json?ns=${NS}`, { headers: { Authorization: 'Bearer owner' } })).json();
  const zita = [], piges = pigesMontelou({ db: {}, ergo: 'dokimi', ref: (_, k) => k, get: async k => { zita.push(k.split('/').at(-1)); const v = await rest(k); return { exists: () => v !== null, val: () => v }; } });
  const idio = async o => {
    zita.length = 0;
    assert.deepEqual((await piges.index()).orofoi.map(x => x.id), Object.keys(o));
    for (const [id, x] of Object.entries(o)) { const d = await piges.pigi(id); assert.deepEqual([d.sha, Buffer.from(d.u).toString()], [sha(x), x]); }
    assert.deepEqual(zita, ['gz_index', ...Object.keys(o).map(id => `gz_${id}`)]);
  };
  const TELOS = '/montela/dokimi/apotypomata', A = { 0: 'α'.repeat(5000), 1: 'β'.repeat(5000), 2: 'γ'.repeat(5000) }, B = { 0: A[0], 1: 'δ'.repeat(5000) };
  assert.deepEqual(await trexe(A), ['/montela/dokimi', TELOS]);
  await idio(A);
  assert.deepEqual(await trexe(A), [], 'ίδια αρχεία: καμία εγγραφή');
  assert.deepEqual(await trexe(B), [['1', '2', 'apotypomata', 'gz_1', 'gz_2', 'gz_index', 'index'], TELOS]);
  await idio(B);
  assert.equal(await rest('montela/dokimi/2'), null);
});
