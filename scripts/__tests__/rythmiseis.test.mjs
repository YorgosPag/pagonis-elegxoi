// ADR-0012: οι ρυθμίσεις του υπολογιστή ζουν εκτός repo (Twelve-Factor III). Ελέγχει:
// το πρότυπο config.example.json (χωρίς διαδρομές δίσκου, χωρίς απαγορευμένες λέξεις), ότι τα config.json /
// config.local.json δεν παρακολουθούνται από το git, ότι κανένα script δεν διαβάζει το config.json απευθείας,
// και τη σειρά αναζήτησης του scripts/rythmiseis.mjs. Μόνο συνθετικά δεδομένα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALIO, PROTYPO, RIZA_KODIKA, TOPIKO, diadromiConfig, diavaseConfig } from '../rythmiseis.mjs';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));
const SCRIPTS = join(RIZA, 'scripts');

// Τοπική λίστα απαγορευμένων λέξεων (ονόματα, κωδικοί), μία ανά γραμμή· ΠΟΤΕ στο repo. Χωρίς αυτή: μόνο διαδρομές δίσκου.
const LISTA = process.env.PAGONIS_APAGOREVMENA || join(process.env.LOCALAPPDATA || homedir(), 'Pagonis', 'apagorevmenes_lexeis.txt');

function protypo() {
  const keimeno = readFileSync(join(RIZA, PROTYPO), 'utf8');
  return { keimeno, json: JSON.parse(keimeno) };
}

test('ADR-0012: το config.example.json έχει τη δομή των ρυθμίσεων και καμία πραγματική τιμή', () => {
  const { keimeno, json } = protypo();
  assert.equal(typeof json.selida, 'string');
  assert.ok(json.erga && Object.hasOwn(json.erga, json.selida), 'το "selida" δείχνει έργο του προτύπου');
  for (const [id, e] of Object.entries(json.erga)) assert.equal(typeof e.fakelos, 'string', `${id}.fakelos`);
  assert.doesNotMatch(keimeno, /\b[A-Za-z]:[\\/]/, 'διαδρομή δίσκου στο πρότυπο');
  assert.doesNotMatch(keimeno, /\\\\[^\\"]+\\/, 'διαδρομή δικτύου στο πρότυπο');
  if (existsSync(LISTA)) {
    const lexeis = readFileSync(LISTA, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const mikra = keimeno.toLocaleLowerCase('el');
    for (const l of lexeis) assert.ok(!mikra.includes(l.toLocaleLowerCase('el')), `απαγορευμένη λέξη στο πρότυπο (γραμμή ${lexeis.indexOf(l) + 1} της λίστας)`);
  }
});

test('ADR-0012: τα config.json και config.local.json δεν παρακολουθούνται από το git και αγνοούνται', () => {
  const git = (...a) => execFileSync('git', a, { cwd: RIZA, encoding: 'utf8' });
  assert.equal(git('ls-files', '--', PALIO, TOPIKO).trim(), '', 'αρχείο ρυθμίσεων στο git');
  for (const a of [PALIO, TOPIKO]) assert.equal(git('check-ignore', '--no-index', a).trim(), a, `${a} όχι στο .gitignore`);
});

test('ADR-0012: κανένα script δεν διαβάζει το αρχείο ρυθμίσεων απευθείας (μόνο το rythmiseis.mjs)', () => {
  const lathi = readdirSync(SCRIPTS)
    .filter(a => a.endsWith('.mjs') && a !== 'rythmiseis.mjs')
    .filter(a => /join\([^)]*'config(\.local)?\.json'\)/.test(readFileSync(join(SCRIPTS, a), 'utf8')));
  assert.deepEqual(lathi, []);
});

test('ADR-0012: σειρά αναζήτησης (PAGONIS_CONFIG → config.local.json → config.json) και καθαρό σφάλμα', t => {
  const R = mkdtempSync(join(tmpdir(), 'rythm-'));
  t.after(() => rmSync(R, { recursive: true, force: true }));
  const xoris = {};

  // κανένα αρχείο: μήνυμα που παραπέμπει στο πρότυπο
  assert.throws(() => diavaseConfig(R, xoris), e => e.message.includes(PROTYPO) && e.message.includes('PAGONIS_CONFIG'));

  writeFileSync(join(R, PALIO), JSON.stringify({ erga: { palio: {} } }));
  assert.deepEqual(Object.keys(diavaseConfig(R, xoris).erga), ['palio']);

  writeFileSync(join(R, TOPIKO), JSON.stringify({ erga: { topiko: {} } }));
  assert.deepEqual(Object.keys(diavaseConfig(R, xoris).erga), ['topiko']);

  // PAGONIS_CONFIG: μόνο για τη ρίζα του κώδικα· ένα τεστ με δική του ρίζα δεν διαβάζει ποτέ τις αληθινές ρυθμίσεις
  const allo = join(R, 'allo.json');
  writeFileSync(allo, JSON.stringify({ erga: { allo: {} } }));
  assert.equal(diadromiConfig(R, { PAGONIS_CONFIG: allo }), join(R, TOPIKO));
  assert.equal(diadromiConfig(RIZA_KODIKA, { PAGONIS_CONFIG: allo }), allo);

  // χαλασμένο JSON: το σφάλμα του JSON (το πιάνει το αυτόματο ανέβασμα)
  writeFileSync(join(R, TOPIKO), '{');
  assert.throws(() => diavaseConfig(R, xoris), SyntaxError);
});
