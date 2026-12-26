// ΡΟΗ-04 (946): κάθε λωρίδα γράφει στο δικό της ημερολόγιο και ο κωδικός εξόδου φτάνει στο Task Scheduler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VBS = fileURLToPath(new URL('../krymmeno_synexeia.vbs', import.meta.url));
const grammes = readFileSync(VBS, 'utf8').split(/\r?\n/).filter(g => !g.trim().startsWith("'"));

/** Η εντολή που θα έτρεχε το vbs: ενώνει τα κομμάτια του sh.Run( … & … ) όπως η VBScript. */
function entoli(l) {
  const run = grammes.filter(g => /sh\.Run/.test(g));
  assert.equal(run.length, 1, 'ένα μόνο sh.Run');
  const m = run[0].match(/sh\.Run\((.*), 0, True\)\s*$/);
  assert.ok(m, 'κρυφό παράθυρο και αναμονή (0, True), αλλιώς δεν υπάρχει κωδικός εξόδου');
  const kommatia = m[1].match(/"(?:[^"]|"")*"(?!\))|sh\.ExpandEnvironmentStrings\("[^"]*"\)|\bl\b/g);
  return kommatia.map(k => k === 'l' ? l
    : k.startsWith('sh.') ? k.match(/"([^"]*)"/)[1]
      : k.slice(1, -1).replaceAll('""', '"')).join('');
}

test('κάθε λωρίδα τρέχει τη δική της εντολή και γράφει στο δικό της ημερολόγιο', () => {
  for (const l of ['A', 'B']) {
    assert.equal(entoli(l),
      `cmd /c node scripts\\lorides.mjs synexeia-oriou ${l} >> "%LOCALAPPDATA%\\Pagonis\\lorides\\synexeia_${l}.log" 2>&1`);
  }
});

test('το vbs επιστρέφει τον κωδικό εξόδου και δέχεται μόνο A ή B πριν φτιάξει όνομα αρχείου', () => {
  const run = grammes.findIndex(g => /sh\.Run/.test(g));
  assert.match(grammes[run], /^WScript\.Quit sh\.Run\(/);
  const elegxos = grammes.findIndex(g => /If l <> "A" And l <> "B" Then WScript\.Quit 1/.test(g));
  assert.ok(elegxos >= 0 && elegxos < run);
});

test('με ανοιχτό το ημερολόγιο της Β, η Α εκτελείται και ο κωδικός της επιστρέφει', {
  skip: process.platform !== 'win32' && 'χρειάζεται Windows (wscript, κλείδωμα αρχείου από το cmd)', timeout: 60000,
}, async () => {
  const riza = mkdtempSync(join(tmpdir(), 'synexeia-'));
  const imerologia = join(riza, 'Pagonis', 'lorides');
  mkdirSync(join(riza, 'scripts')); mkdirSync(imerologia, { recursive: true });
  const vbs = join(riza, 'scripts', 'krymmeno_synexeia.vbs');
  copyFileSync(VBS, vbs);
  // Ψεύτικο lorides.mjs: η Β μένει ανοιχτή ώσπου να της πούμε «τέλος», η Α τελειώνει με κωδικό 7.
  writeFileSync(join(riza, 'scripts', 'lorides.mjs'), `import { existsSync, writeFileSync } from 'node:fs';
const l = process.argv[3]; console.log('ETREXE ' + l);
if (l === 'A') process.exit(7);
writeFileSync('b.xekinise', '');
const lixi = Date.now() + 40000;
setInterval(() => { if (existsSync('b.telos') || Date.now() > lixi) process.exit(0); }, 100);
`);
  const env = { ...process.env, LOCALAPPDATA: riza };
  const b = spawn('wscript.exe', ['//B', vbs, 'B'], { env });
  const telosB = new Promise((ok, oxi) => { b.on('exit', ok); b.on('error', oxi); });
  try {
    for (let i = 0; i < 200 && !existsSync(join(riza, 'b.xekinise')); i++) await new Promise(r => setTimeout(r, 100));
    assert.ok(existsSync(join(riza, 'b.xekinise')), 'η Β δεν ξεκίνησε');
    const a = spawnSync('wscript.exe', ['//B', vbs, 'A'], { env, timeout: 20000 });
    assert.equal(a.status, 7);
    assert.match(readFileSync(join(imerologia, 'synexeia_A.log'), 'utf8'), /ETREXE A/);
  } finally {
    writeFileSync(join(riza, 'b.telos'), '');
    await telosB;
    rmSync(riza, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
