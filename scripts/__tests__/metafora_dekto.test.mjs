// ADR-0019: το ΔΕΚΤΟ περνά στη νέα έκδοση μόνο με καθαρή συγχώνευση του main και ίδιες ακριβώς αλλαγές.
// Συνθετικό αποθετήριο σε προσωρινό φάκελο, αληθινό git.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ORIO_KRIKON, gitStoFakelo, metaferetaiAlysida, metaferetaiDekto } from '../metafora_dekto.mjs';

let f, palio, mainAllo, mainIdio, mainSygkrousi;
const g = (...a) => execFileSync('git', ['-C', f, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false',
  '-c', 'core.hooksPath=', '-c', 'core.autocrlf=false', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const grapse = (onoma, keimeno) => writeFileSync(join(f, onoma), keimeno);
const commit = m => { g('add', '-A'); g('commit', '-q', '-m', m); return g('rev-parse', 'HEAD'); };
const seires = (prota, telos) => [prota, ...Array.from({ length: 20 }, (_, i) => `γραμμή ${i}`), telos, ''].join('\n');
const apo = sha => g('checkout', '-q', '--detach', sha);
const krine = (neo, main) => metaferetaiDekto({ git: gitStoFakelo(f), palio, neo, main });
const sygxoneuse = m => { apo(palio); g('merge', '-q', '--no-ff', '--no-edit', m); return g('rev-parse', 'HEAD'); };

before(() => {
  f = mkdtempSync(join(tmpdir(), 'metafora-'));
  g('init', '-q');
  grapse('a.txt', seires('αρχή', 'τέλος')); grapse('b.txt', 'β\n');
  const vasi = commit('βάση');
  grapse('a.txt', seires('αρχή', 'τέλος του PR')); palio = commit('PR');
  apo(vasi); grapse('b.txt', 'β από το main\n'); mainAllo = commit('main: άλλο αρχείο');
  apo(vasi); grapse('a.txt', seires('αρχή του main', 'τέλος')); mainIdio = commit('main: ίδιο αρχείο, άλλη γραμμή');
  apo(vasi); grapse('a.txt', seires('αρχή', 'τέλος του main')); mainSygkrousi = commit('main: ίδια γραμμή');
});
after(() => rmSync(f, { recursive: true, force: true, maxRetries: 5 }));

test('καθαρή συγχώνευση του main με ίδιες αλλαγές ⇒ μεταφέρεται, και όταν το main προχώρησε κι άλλο', async () => {
  const neo = sygxoneuse(mainAllo);
  assert.deepEqual(await krine(neo, mainAllo), { metaferetai: true, giati: null });
  apo(mainAllo); grapse('c.txt', 'γ\n');
  assert.equal((await krine(neo, commit('main: επόμενο'))).metaferetai, true);
});

test('νέο commit στο PR, ή συγχώνευση κλάδου που δεν είναι το main ⇒ δεν μεταφέρεται', async () => {
  apo(palio); grapse('b.txt', 'νέο\n');
  assert.match((await krine(commit('νέα δουλειά'), mainAllo)).giati, /δεν είναι μία συγχώνευση/);
  assert.match((await krine(sygxoneuse(mainAllo), mainIdio)).giati, /δεν έφερε το main/);
});

test('αλλαγή με το χέρι κρυμμένη μέσα στη συγχώνευση ⇒ δεν μεταφέρεται', async () => {
  sygxoneuse(mainAllo); grapse('kryfo.txt', 'κρυφό\n'); g('add', '-A'); g('commit', '-q', '--amend', '--no-edit');
  assert.match((await krine(g('rev-parse', 'HEAD'), mainAllo)).giati, /με το χέρι/);
});

test('το main άλλαξε το ίδιο αρχείο χωρίς σύγκρουση ⇒ δεν μεταφέρεται', async () => {
  assert.match((await krine(sygxoneuse(mainIdio), mainIdio)).giati, /αρχείο που αλλάζει και το PR/);
});

test('σύγκρουση που λύθηκε με το χέρι ⇒ δεν μεταφέρεται', async () => {
  apo(palio); assert.throws(() => g('merge', '-q', '--no-edit', mainSygkrousi));
  grapse('a.txt', seires('αρχή', 'τέλος του PR'));
  assert.match((await krine(commit('λύση'), mainSygkrousi)).giati, /σύγκρουση/);
});

test('σφάλμα του git ή ελλιπές sha ⇒ δεν μεταφέρεται και δεν πετά', async () => {
  assert.equal((await krine('0'.repeat(40), mainAllo)).metaferetai, false);
  assert.match((await krine('abc', mainAllo)).giati, /sha/);
  const r = await metaferetaiDekto({ git: () => { throw new Error('χωρίς git'); }, palio, neo: palio, main: mainAllo });
  assert.deepEqual(r, { metaferetai: false, giati: 'χωρίς git' });
});

/** Το main προχωρά n φορές σε άλλο αρχείο και το PR ενημερώνεται κάθε φορά· allagi(i) γράφει κάτι με το χέρι στον κρίκο i. */
const alysida = (n, allagi = () => false) => {
  let main = mainAllo, pr = palio;
  for (let i = 0; i < n; i++) {
    apo(main); grapse('c.txt', `γ ${i}\n`); main = commit(`main ${i}`);
    apo(pr); g('merge', '-q', '--no-ff', '--no-edit', main);
    if (allagi(i)) { g('add', '-A'); g('commit', '-q', '--amend', '--no-edit'); }
    pr = g('rev-parse', 'HEAD');
  }
  return { neo: pr, main };
};
const krineAlysida = (a, git = gitStoFakelo(f)) => metaferetaiAlysida({ git, palio, ...a });

test('αλυσίδα: δύο διαδοχικές καθαρές ενημερώσεις ⇒ μεταφέρεται, ενώ ο απλός έλεγχος δεν τις δέχεται', async () => {
  const a = alysida(2);
  assert.deepEqual(await krineAlysida(a), { metaferetai: true, giati: null });
  assert.equal((await krine(a.neo, a.main)).metaferetai, false);
});

test('αλυσίδα: αλλαγή με το χέρι στον μεσαίο κρίκο ⇒ δεν μεταφέρεται, κι ας είναι καθαρός ο τελευταίος', async () => {
  const a = alysida(3, i => i === 1 && (grapse('kryfo.txt', 'κρυφό\n'), true));
  assert.match((await krineAlysida(a)).giati, /με το χέρι/);
});

test('αλυσίδα: απλό commit ανάμεσα, ή περισσότεροι κρίκοι από το όριο ⇒ δεν μεταφέρεται', async () => {
  apo(sygxoneuse(mainAllo)); grapse('d.txt', 'δ\n'); commit('νέα δουλειά');
  apo(g('rev-parse', 'HEAD')); const dikoMou = g('rev-parse', 'HEAD');
  apo(mainAllo); grapse('e.txt', 'ε\n'); const main = commit('main: ε');
  apo(dikoMou); g('merge', '-q', '--no-ff', '--no-edit', main);
  assert.match((await krineAlysida({ neo: g('rev-parse', 'HEAD'), main })).giati, /δεν είναι μία συγχώνευση/);
  assert.match((await krineAlysida(alysida(ORIO_KRIKON + 1))).giati, /δεν βγαίνει/);
});

test('επανεκκίνηση: κομμένη κλήση git σε οποιοδήποτε σημείο ⇒ όχι, ποτέ εικασία· ο νέος έλεγχος από την αρχή ⇒ ίδια απάντηση', async () => {
  const a = alysida(2), git = gitStoFakelo(f);
  let kliseis = 0; await krineAlysida(a, x => { kliseis++; return git(x); });
  for (let koph = 0; koph < kliseis; koph++) {
    let i = 0;
    const kommeno = x => (i++ === koph ? { status: null, stdout: null, error: new Error('ETIMEDOUT') } : git(x));
    assert.equal((await krineAlysida(a, kommeno)).metaferetai, false, `κοπή στην κλήση ${koph}`);
  }
  assert.equal((await krineAlysida(a)).metaferetai, true);
});
