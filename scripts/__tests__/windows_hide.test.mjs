// ΠΑΡΑΘ-01 (#468): καμία διεργασία των scripts δεν ανοίγει παράθυρο κονσόλας στα Windows (gh.exe, git, powershell
// που αναβόσβηναν στην οθόνη του Γιώργου από το bot εγκρίσεων). Κάθε κλήση spawn / spawnSync / exec* / fork, και κάθε
// κλήση μέσω ενός injected `trexe(εντολή, …)`, έχει `windowsHide` στα ορίσματά της. Όπως ένας κανόνας lint, με σάρωση.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const KLISI = /(?<![\w.$])(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork|trexe)\s*\(/g;

/** Χωρίς σχόλια μπλοκ και γραμμές-σχόλια (εκεί τα ονόματα εμφανίζονται ως κείμενο). */
const xorisSxolia = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, '');

/** Τα ορίσματα της κλήσης που ανοίγει στη θέση i (μετά την παρένθεση), με παράκαμψη των συμβολοσειρών. */
export function orismata(s, i) {
  let vathos = 1;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === "'" || c === '"' || c === '`') {
      for (j++; j < s.length && s[j] !== c; j++) if (s[j] === '\\') j++;
    } else if (c === '(') vathos++;
    else if (c === ')' && --vathos === 0) return s.slice(i, j);
  }
  return s.slice(i);
}

/** Οι κλήσεις χωρίς windowsHide: [{ grammi, klisi }]. */
export function xorisWindowsHide(pigi) {
  const s = xorisSxolia(pigi);
  const lathi = [];
  for (const m of s.matchAll(KLISI)) {
    if (/\bfunction\s*$/.test(s.slice(Math.max(0, m.index - 20), m.index))) continue;   // ορισμός, όχι κλήση
    const args = orismata(s, m.index + m[0].length);
    // `trexe` = injected spawnSync μόνο όταν το 1ο όρισμα είναι εντολή (συμβολοσειρά ή όνομα) και ακολουθούν κι άλλα
    if (m[1] === 'trexe' && !/^\s*(['"`]|[\w$.]+\s*,)/.test(args)) continue;
    if (!/\bwindowsHide\b/.test(args)) lathi.push({ grammi: s.slice(0, m.index).split('\n').length, klisi: `${m[1]}(${args.slice(0, 50)}…` });
  }
  return lathi;
}

test('κάθε κλήση διεργασίας στα scripts/*.mjs έχει windowsHide (κανένα παράθυρο κονσόλας)', () => {
  const lathi = readdirSync(SCRIPTS).filter(f => f.endsWith('.mjs'))
    .flatMap(f => xorisWindowsHide(readFileSync(join(SCRIPTS, f), 'utf8')).map(l => `${f}:${l.grammi} ${l.klisi}`));
  assert.deepEqual(lathi, []);
});

test('ο σαρωτής πιάνει όσα πρέπει και αγνοεί τα υπόλοιπα', () => {
  const pigi = [
    "spawnSync('gh', ['pr'], { encoding: 'utf8' });",                              // 1: λείπει
    "spawnSync('gh', ['x'], { timeout: 5, windowsHide: true });",                  // εντάξει
    "const r = trexe('gh', args, { encoding: 'utf8', timeout });",                 // 3: λείπει (injected)
    "execFile('git', ['log'], (e, out) => f(out));",                               // 4: λείπει
    "spawnSync('powershell.exe', ['-Command', '(a) (b)'], { windowsHide: true });",// παρενθέσεις σε συμβολοσειρά
    "export function trexe({ ergo }) {}",                                          // ορισμός
    "trexe().catch(e => e);",                                                      // κλήση χωρίς εντολή
    "trexe({ ergo, fakelos });",                                                   // όχι διεργασία
    "/^x$/.exec(s); re.exec(s);",                                                  // RegExp.exec
    "// spawnSync('gh') σε σχόλιο",
    "/** spawnSync(entoli, orismata) σε σχόλιο */",
  ].join('\n');
  assert.deepEqual(xorisWindowsHide(pigi).map(l => l.grammi), [1, 3, 4]);
});
