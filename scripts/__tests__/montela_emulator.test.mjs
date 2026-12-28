// Το montela.mjs απέναντι σε αληθινή Realtime Database (emulator): κείμενα στη ρίζα μιας διαδρομής, μία εγγραφή με πολλά κλειδιά, λίστα κλειδιών.
// Όπως στο sxedia_emulator.test.mjs, ένα μικρό πρόγραμμα κάνει τις κλήσεις REST στη θέση του Firebase CLI: το CLI θέλει σύνδεση.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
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
// ανέβασμα που κόβεται από το όριο χρόνου: η δεύτερη παρτίδα δεν φεύγει ποτέ
if (process.env.KOPSE && method === 'PUT' && /"PUT"/.test(readFileSync(process.env.KLISEIS, 'utf8'))) {
  writeFileSync(process.env.KOPSE, '');
  await new Promise(r => setTimeout(r, 3000));
  process.exit(1);
}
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
  const trexe = async (o, kopse = null) => {   // ασύγχρονα: ο emulator μπορεί να γράφει στην έξοδο αυτής της διεργασίας
    for (const a of readdirSync(p('3d'))) rmSync(p('3d', a));
    for (const [id, x] of Object.entries(o)) writeFileSync(p('3d', `montelo_3d_${id}.glb`), x);
    writeFileSync(p('3d/montelo_3d_index.json'), JSON.stringify({ orofoi: Object.entries(o).map(([id, x]) => ({ id, sha256: sha(x) })) }));
    if (existsSync(p('kliseis'))) rmSync(p('kliseis'));
    const c = spawn(process.execPath, [p('scripts/montela.mjs'), 'dokimi'], { env: { ...process.env, PAGONIS_CONFIG: undefined, KLISEIS: p('kliseis'), ...(kopse ? { KOPSE: kopse } : {}), [PATH]: p('bin') + delimiter + process.env[PATH] } });
    let exodos = '';
    for (const s of [c.stdout, c.stderr]) s.setEncoding('utf8').on('data', x => { exodos += x; });
    const telos = new Promise(r => c.on(kopse ? 'exit' : 'close', r));
    if (kopse) {
      while (!existsSync(kopse) && c.exitCode === null) await new Promise(r => setTimeout(r, 50));
      assert.ok(existsSync(kopse), exodos);
      c.kill('SIGKILL'); await telos;
      return null;
    }
    assert.equal(await telos, 0, exodos);
    return readFileSync(p('kliseis'), 'utf8').trim().split('\n').map(x => JSON.parse(x)).map(k => (k[0] === 'GET' ? 'GET' : k[2] ?? k[1])).filter((k, i, l) => k !== 'GET' || l[i - 1] !== 'GET');
  };
  const rest = async k => (await fetch(`http://${HOST}/${k}.json?ns=${NS}`, { headers: { Authorization: 'Bearer owner' } })).json();
  const zita = [], nea = () => pigesMontelou({ db: {}, ergo: 'dokimi', ref: (_, k) => k, get: async k => { zita.push(k.split('/').at(-1)); const v = await rest(k); return { exists: () => v !== null, val: () => v }; } });
  const idio = async o => {
    zita.length = 0; const piges = nea();
    assert.deepEqual((await piges.index()).orofoi.map(x => x.id), Object.keys(o));
    for (const [id, x] of Object.entries(o)) { const d = await piges.pigi(id); assert.deepEqual([d.sha, Buffer.from(d.u).toString()], [sha(x), x]); }
    assert.deepEqual(zita, ['xartis', 'k_index', ...Object.keys(o).map(id => `k_${id}`)]);
  };
  const A = { 0: 'α'.repeat(5000), 1: 'β'.repeat(5000), kal_1: 'γ'.repeat(5000), kal_2: 'δ'.repeat(5000) }, { kal_2: _, ...B } = { ...A, 1: 'ζ'.repeat(5000), kal_1: 'η'.repeat(5000) };
  const morfi = l => l.map(x => (Array.isArray(x) ? x.map(k => k.replace(/m\/[^/]+/, 'm')) : x.replace(/m\/.*/, 'm')));
  assert.deepEqual(morfi(await trexe(A)), ['GET', '/montela/dokimi/m', 'GET', ['xartis'], 'GET']);
  await idio(A);
  assert.deepEqual(await trexe(A), ['GET'], 'ίδια αρχεία: καμία εγγραφή');
  assert.deepEqual(morfi(await trexe(B)), ['GET', '/montela/dokimi/m', 'GET', ['xartis'], 'GET']);
  await idio(B);
  // ό,τι άφησε ανέβασμα που κόπηκε, και ό,τι δεν χρειάζεται πια, φεύγουν με την ίδια εγγραφή του χάρτη
  await fetch(`http://${HOST}/montela/dokimi/m/kommeno.json?ns=${NS}`, { method: 'PUT', body: '{"k_x":"x"}', headers: { Authorization: 'Bearer owner' } });
  assert.deepEqual(morfi(await trexe(A)).at(-2), ['m/k_x', 'xartis'], 'και η προηγούμενη έκδοση γυρίζει χωρίς να ξανανέβει');
  await idio(A);

  // το όριο χρόνου κλείνει το script στη δεύτερη παρτίδα: η σελίδα μένει στο προηγούμενο, και η επόμενη δοκιμή στέλνει μόνο ό,τι λείπει
  const G = { 0: randomBytes(2.6e6).toString('base64'), 1: randomBytes(2.6e6).toString('base64') };
  await trexe(G, p('kopike'));
  await idio(A);
  const partides = () => rest('montela/dokimi/m').then(m => Object.values(m).map(x => Object.keys(x)));
  const prin = await partides();
  assert.equal((await trexe(G)).filter(k => typeof k === 'string' && k.startsWith('/montela/')).length, 1, 'μία παρτίδα έμενε');
  assert.ok(prin.some(k => k.includes('k_0')), 'το πρώτο κομμάτι ήταν ήδη στη βάση');
  await idio(G);
});
