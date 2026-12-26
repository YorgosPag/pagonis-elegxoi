// ΠΥΛΗ-08: η κρίση του katharoMerge πάνω σε αληθινό git. Το ψεύτικο GitHub του pyli08 δίνει έτοιμες διαφορές, άρα δεν δείχνει
// αν η διαφορά αλλάζει όταν πρέπει. Εδώ οι απαντήσεις βγαίνουν από συνθετικό αποθετήριο, με τη μορφή του compare.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { katharoMerge } from '../trexon_main.mjs';

let f, vasi;
const g = (...a) => execFileSync('git', ['-C', f, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false',
  '-c', 'core.hooksPath=', '-c', 'core.autocrlf=false', ...a], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const grapse = (onoma, keimeno) => writeFileSync(join(f, onoma), keimeno);
const commit = m => { g('add', '-A'); g('commit', '-q', '-m', m); return g('rev-parse', 'HEAD'); };
const apo = sha => g('checkout', '-q', '--detach', sha);
const seires = (prota, telos) => [prota, ...Array.from({ length: 20 }, (_, i) => `γραμμή ${i}`), telos, ''].join('\n');
/** Commit πάνω στη βάση με ό,τι κάνει η allagi. */
const kane = (m, allagi) => { apo(vasi); allagi(); return commit(m); };
const gh = {
  goneis: sha => g('rev-list', '--parents', '-n', '1', sha).split(' ').slice(1),
  mesaSti: (main, sha) => { try { g('merge-base', '--is-ancestor', sha, main); return true; } catch { return false; } },
  diafora: (a, b) => g('diff', '-M', `${a}...${b}`),   // όπως το compare: από το κοινό σημείο, με μετονομασίες
};
const sygxoneuse = (palio, main) => { apo(palio); g('merge', '-q', '--no-ff', '--no-edit', main); return g('rev-parse', 'HEAD'); };
const krine = (palio, neo, main) => katharoMerge(gh, { vasi: main, palio, neo }).katharo;

before(() => {
  f = mkdtempSync(join(tmpdir(), 'trexon-'));
  g('init', '-q');
  grapse('a.txt', seires('αρχή', 'τέλος')); grapse('b.txt', 'β\n');
  vasi = commit('βάση');
});
after(() => rmSync(f, { recursive: true, force: true, maxRetries: 5 }));

const prA = () => kane('PR', () => grapse('a.txt', seires('αρχή', 'τέλος του PR')));
const mainB = () => kane('main: άλλο αρχείο', () => grapse('b.txt', 'β από το main\n'));
const mainA = () => kane('main: ίδιο αρχείο, άλλη γραμμή', () => grapse('a.txt', seires('αρχή του main', 'τέλος')));

test('το main άλλαξε άλλο αρχείο ⇒ καθαρό', () => {
  const palio = prA(), main = mainB();
  assert.equal(krine(palio, sygxoneuse(palio, main), main), true);
});

test('το main άλλαξε το ίδιο αρχείο χωρίς σύγκρουση ⇒ όχι', () => {
  const palio = prA(), main = mainA();
  assert.equal(krine(palio, sygxoneuse(palio, main), main), false);
});

test('σύγκρουση που λύθηκε με το χέρι ⇒ όχι', () => {
  const palio = prA(), main = kane('main: ίδια γραμμή', () => grapse('a.txt', seires('αρχή', 'τέλος του main')));
  apo(palio); assert.throws(() => g('merge', '-q', '--no-edit', main));
  grapse('a.txt', seires('αρχή', 'τέλος του PR'));
  assert.equal(krine(palio, commit('λύση'), main), false);
});

test('αλλαγή με το χέρι μέσα στη συγχώνευση ⇒ όχι', () => {
  const palio = prA(), main = mainB();
  sygxoneuse(palio, main); grapse('kryfo.txt', 'κρυφό\n'); g('add', '-A'); g('commit', '-q', '--amend', '--no-edit');
  assert.equal(krine(palio, g('rev-parse', 'HEAD'), main), false);
});

test('σκέτη μετονομασία στο PR και το main άλλαξε το ίδιο αρχείο ⇒ όχι', () => {
  const palio = kane('PR: μετονομασία', () => renameSync(join(f, 'a.txt'), join(f, 'neo.txt'))), main = mainA();
  assert.equal(krine(palio, sygxoneuse(palio, main), main), false);
});

test('σκέτη αλλαγή δικαιώματος στο PR και το main άλλαξε το ίδιο αρχείο ⇒ όχι', () => {
  apo(vasi); g('update-index', '--chmod=+x', 'a.txt'); g('commit', '-q', '-m', 'PR: εκτελέσιμο');
  const palio = g('rev-parse', 'HEAD'); g('reset', '-q', '--hard');
  const main = mainA();
  assert.equal(krine(palio, sygxoneuse(palio, main), main), false);
});
