// Το sxedia.mjs απέναντι σε αληθινή Realtime Database (emulator): φύλλα, ευρετήριο, διαγραφή με null, λίστα και εύρος κλειδιών.
// Στη θέση του Firebase CLI μπαίνει ένα μικρό πρόγραμμα που κάνει τις ίδιες κλήσεις REST στον emulator: το CLI θέλει σύνδεση.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';
import { hostEmulator } from './emulator_vasis.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url)), HOST = await hostEmulator(), NS = 'demo-sxedia-default-rtdb';
const sha = b => createHash('sha256').update(b).digest('hex');
const CLI = `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), shallow = process.argv.includes('--shallow');
const timi = o => encodeURIComponent(JSON.stringify(process.argv[process.argv.indexOf(o) + 1]));
const evros = process.argv.includes('--order-by-key') ? '&orderBy=' + encodeURIComponent('"$key"') + '&startAt=' + timi('--start-at') + '&endAt=' + timi('--end-at') : '';
const pano = entoli === 'database:update' ? readFileSync(arxeio, 'utf8') : undefined;
if (!pano && entoli !== 'database:get') throw new Error('άγνωστη εντολή: ' + entoli);
appendFileSync(process.env.KLISEIS, JSON.stringify([entoli, diadromi, pano ? Object.keys(JSON.parse(pano)) : null]) + '\\n');
const r = await fetch('http://${HOST}' + diadromi + '.json?ns=${NS}' + (shallow ? '&shallow=true' : '') + evros, { method: pano ? 'PATCH' : 'GET', body: pano, headers: { Authorization: 'Bearer owner' } });
if (!r.ok) { console.error('Error: ' + r.status + ' ' + await r.text()); process.exit(1); }
if (!pano) writeFileSync(process.argv[process.argv.indexOf('--output') + 1], await r.text());
`;

test('emulator: ανέβασμα μόνο όσων άλλαξαν, και η βάση μένει ακριβώς ίδια με τον φάκελο', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const R = mkdtempSync(join(tmpdir(), 'sxedia-emu-')), p = (...a) => join(R, ...a);
  t.after(() => rmSync(R, { recursive: true, force: true }));
  for (const f of ['scripts', 'public', 'bin', 'sx']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  for (const a of ['arxeia.js', 'fyllo_vasis.js', 'sxedia-koina.js', 'leptomereies-koina.js', 'v3/kodikos_akinitou.js', 'v3/syndesmos_stoixeiou.js']) cpSync(join(REPO, 'public', a), p('public', a), { recursive: true });
  writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, sxedia: p('sx') } } }));
  writeFileSync(p('bin/cli.mjs'), CLI);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0cli.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/cli.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  // ασύγχρονα: ο emulator μπορεί να γράφει στην έξοδο αυτής της διεργασίας
  const trexe = async (...o) => {
    if (existsSync(p('kliseis'))) rmSync(p('kliseis'));
    const c = spawn(process.execPath, [p('scripts/sxedia.mjs'), 'dokimi', ...o], { env: { ...process.env, PAGONIS_CONFIG: undefined, KLISEIS: p('kliseis'), [PATH]: p('bin') + delimiter + process.env[PATH] } });
    let exodos = '';
    for (const s of [c.stdout, c.stderr]) s.setEncoding('utf8').on('data', x => { exodos += x; });
    const kodikos = await new Promise(r => c.on('close', r));
    const kliseis = existsSync(p('kliseis')) ? readFileSync(p('kliseis'), 'utf8').trim().split('\n').map(x => JSON.parse(x)) : [];
    return { kodikos, exodos, egrapse: kliseis.filter(k => k[2]).map(k => k[2].sort()) };
  };
  const rest = async (methodos, d, soma) => (await fetch(`http://${HOST}/sxedia/dokimi${d}.json?ns=${NS}`, { method: methodos, headers: { Authorization: 'Bearer owner' }, body: soma && JSON.stringify(soma) })).json();
  const svg = x => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"><path d="M0 0h${x}"/></svg>`;
  const fylla = o => {
    for (const a of readdirSync(p('sx'))) rmSync(p('sx', a));
    for (const [id, x] of Object.entries(o)) writeFileSync(p('sx', `${id}.svg`), svg(x));
    writeFileSync(p('sx/sxedia_index.json'), JSON.stringify({ v: 1, sxedia: Object.entries(o).map(([id, x]) => ({ id, eidos: 'katopsi', kodikos: `Α-${id}`, onoma: 'Δοκιμή', klimaka: '1:50',
      katastasi: 'etoimo', anatheorisi: null, imerominia: '2026-01-31', pigi: 'δοκιμή', nomos: null, arxeio: `${id}.svg`, sha256: sha(svg(x)), bytes: Buffer.byteLength(svg(x)) })) }));
  };
  const K = x => kleidiFyllou(sha(svg(x))), KLEIDIA = (...x) => x.map(K).sort();
  const idia = async o => {
    const { index, ...v } = await rest('GET', '');
    assert.equal(index.json, readFileSync(p('sx/sxedia_index.json'), 'utf8'));
    assert.deepEqual(Object.fromEntries(Object.entries(v).map(([k, t]) => [k, [t.sha, gunzipSync(Buffer.from(t.svg, 'base64')).toString()]])),
      Object.fromEntries(Object.values(o).map(x => [K(x), [sha(svg(x)), svg(x)]])));
  };
  const vima = async (ti, o, egrapse, ...epiloges) => {
    if (o) fylla(o);
    const r = await trexe(...epiloges);
    assert.equal(r.kodikos, 0, `${ti}: ${r.exodos}`);
    assert.deepEqual(r.egrapse, egrapse, ti);
  };

  // στη βάση η παλιά μορφή: μένει ώσπου να ισχύσει το νέο ευρετήριο, και τότε σβήνεται
  await rest('PUT', '/f1', { sha: sha(svg(1)), svg: svg(1) });
  const A = { f1: 1, f2: 2, f3: 3, f4: 4, f5: 5 }, B = { f1: 1, f2: 7, f3: 3, f4: 4, f6: 6 };
  await vima('πρώτο ανέβασμα', A, [KLEIDIA(1, 2, 3, 4, 5), ['index'], ['f1']]);
  await idia(A);
  await vima('ίδια αρχεία', null, []);
  await vima('ένα άλλαξε, ένα νέο, ένα έφυγε', B, [KLEIDIA(6, 7), ['index'], KLEIDIA(2, 5)]);
  await idia(B);

  // φύλλο χαλασμένο στη βάση, στο σωστό κλειδί: το βρίσκει όποτε δεν υπάρχει μνήμη επαλήθευσης
  await rest('PUT', `/${K(3)}`, { sha: sha(svg(3)), svg: 'x' });
  rmSync(p('.katastasi'), { recursive: true });
  const r = await trexe('--epalithefsi');
  assert.equal(r.kodikos, 1);
  assert.match(r.exodos, /δεν είναι ίδια με τα τοπικά αρχεία: f3/);
  assert.deepEqual(r.egrapse, [], 'η επαλήθευση δεν γράφει');
  await vima('επιδιόρθωση', null, [[K(3)]]);
  await idia(B);
  await rest('PUT', '/xeno', { sha: 'x', svg: 'x' });
  await vima('ξένο κλειδί', null, [['xeno']]);
  await idia(B);
  await vima('επαλήθευση', null, [], '--epalithefsi');
});
