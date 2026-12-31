// Δοκιμές του αυτόματου συγχρονισμού φακέλου (ΡΟΗ-01), με ΠΡΑΓΜΑΤΙΚΟ git σε προσωρινά repositories του %TEMP%:
// ένα «GitHub» (bare), ο «φάκελος του γραφείου» (κλώνος) και ένας «άλλος υπολογιστής» που κάνει push.
// Ποτέ ο πραγματικός φάκελος, ποτέ το πραγματικό Telegram.
//   node --test "scripts/__tests__/*.test.mjs"
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { KATHE_MS, KLEIDARIA_MS, META_KLEIDARIA_MS, diastimaMeta, metaKleidariaApoRythmiseis, mnimiArxeio, prepeiSygxronismos, sygxronise, xreiazetaiEpanekkinisi } from '../sygxronismos_fakelou.mjs';

const ENV = {
  ...process.env, GIT_AUTHOR_NAME: 'Δοκιμή', GIT_AUTHOR_EMAIL: 'dokimi@example.invalid',
  GIT_COMMITTER_NAME: 'Δοκιμή', GIT_COMMITTER_EMAIL: 'dokimi@example.invalid', GIT_CONFIG_NOSYSTEM: '1',
};
function git(cwd, ...args) {
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8', env: ENV });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
const commit = (cwd, arxeio, periexomeno, minima) => {
  writeFileSync(join(cwd, arxeio), periexomeno);
  git(cwd, 'add', arxeio);
  git(cwd, 'commit', '-q', '-m', minima);
};

let riza, origin, fakelos, allos, minimata, mnimi;
beforeEach(() => {
  riza = mkdtempSync(join(tmpdir(), 'roi01-sygx-'));
  origin = join(riza, 'origin.git');
  fakelos = join(riza, 'fakelos');
  allos = join(riza, 'allos');
  git(riza, 'init', '-q', '--bare', '-b', 'main', origin);
  git(riza, 'clone', '-q', origin, allos);
  git(allos, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  commit(allos, 'a.txt', 'ένα\n', 'αρχή');
  git(allos, 'push', '-q', 'origin', 'main');
  git(riza, 'clone', '-q', origin, fakelos);
  minimata = [];
  mnimi = mnimiArxeio(join(riza, 'mnimi.json'));
});
afterEach(() => rmSync(riza, { recursive: true, force: true }));

const neoStoGitHub = (minima = 'νέα έκδοση') => {
  commit(allos, 'a.txt', `${minima}\n`, minima);
  git(allos, 'push', '-q', 'origin', 'main');
  return git(allos, 'rev-parse', 'HEAD');
};
const head = () => git(fakelos, 'rev-parse', 'HEAD');
const trexe = () => sygxronise({ riza: fakelos, mnimi, steile: async t => { minimata.push(t); }, log: () => {} });

describe('συγχρονισμός φακέλου με το GitHub (sygxronismos_fakelou.mjs)', () => {
  test('καθαρός και πίσω → fast-forward + «Ο φάκελος ενημερώθηκε στο <commit>», η κλειδαριά ελευθερώνεται', async () => {
    const neo = neoStoGitHub('σελίδα 45.1.1');
    const r = await trexe();
    assert.equal(r.apotelesma, 'enimerothike');
    assert.equal(head(), neo);
    assert.deepEqual(minimata, [`🔄 Ο φάκελος ενημερώθηκε στο ${neo.slice(0, 7)}: σελίδα 45.1.1`]);
    assert.equal(existsSync(join(fakelos, '.katastasi', 'lock')), false);
    assert.equal(git(fakelos, 'log', '-1', '--format=%P').split(' ').length, 1, 'κανένα merge commit');
    assert.deepEqual(r.allaxan, ['a.txt'], 'λέει ποια αρχεία ήρθαν (για την επανεκκίνηση)');
  });

  test('αρχείο εκτός git (π.χ. HANDOFF.md) → ΔΕΝ μπλοκάρει, και μένει ανέγγιχτο', async () => {
    writeFileSync(join(fakelos, 'HANDOFF.md'), 'ξένο\n');
    const neo = neoStoGitHub();
    assert.equal((await trexe()).apotelesma, 'enimerothike');
    assert.equal(head(), neo);
    assert.equal(readFileSync(join(fakelos, 'HANDOFF.md'), 'utf8'), 'ξένο\n');
  });

  test('αρχείο εκτός git που θα σβηνόταν από το main → όχι, το αρχείο μένει, μία ειδοποίηση', async () => {
    writeFileSync(join(fakelos, 'b.txt'), 'τοπικό\n');
    commit(allos, 'b.txt', 'από GitHub\n', 'νέο b');
    git(allos, 'push', '-q', 'origin', 'main');
    const prin = head();
    const r = await trexe();
    assert.equal(r.aitia, 'merge');
    assert.equal(head(), prin);
    assert.equal(readFileSync(join(fakelos, 'b.txt'), 'utf8'), 'τοπικό\n');
    assert.equal(minimata.length, 1);
  });

  test('αλλαγή σε αρχείο του git → όχι + ειδοποίηση με το αρχείο, η αλλαγή μένει', async () => {
    writeFileSync(join(fakelos, 'a.txt'), 'μισογραμμένο\n');
    const prin = head();
    neoStoGitHub();
    const r = await trexe();
    assert.equal(r.aitia, 'allages');
    assert.equal(head(), prin);
    assert.equal(readFileSync(join(fakelos, 'a.txt'), 'utf8'), 'μισογραμμένο\n');
    assert.equal(minimata.length, 1);
    assert.match(minimata[0], /ΔΕΝ ενημερώθηκε.*a\.txt/s);
  });

  test('κλειδαριά του αυτόματου ανεβάσματος → όχι, κανένα μήνυμα, η κλειδαριά του άλλου μένει', async () => {
    mkdirSync(join(fakelos, '.katastasi'));
    writeFileSync(join(fakelos, '.katastasi', 'lock'), '');
    const prin = head();
    neoStoGitHub();
    assert.equal((await trexe()).apotelesma, 'kleidaria');
    assert.equal(head(), prin);
    assert.deepEqual(minimata, []);
    assert.equal(existsSync(join(fakelos, '.katastasi', 'lock')), true);
  });

  test('κλειδαριά πιο παλιά από 15\' (κόλλησε) → αγνοείται, ο φάκελος ενημερώνεται', async () => {
    mkdirSync(join(fakelos, '.katastasi'));
    const kl = join(fakelos, '.katastasi', 'lock');
    writeFileSync(kl, '');
    const palia = (Date.now() - KLEIDARIA_MS - 60_000) / 1000;
    utimesSync(kl, palia, palia);
    const neo = neoStoGitHub();
    assert.equal((await trexe()).apotelesma, 'enimerothike');
    assert.equal(head(), neo);
  });

  test('χωρίς δίκτυο / GitHub (το fetch αποτυγχάνει) → όχι + μία ειδοποίηση, τίποτα δεν αλλάζει', async () => {
    const prin = head();
    renameSync(origin, `${origin}.leipei`);
    const r = await trexe();
    assert.equal(r.aitia, 'fetch');
    assert.equal(head(), prin);
    await trexe();
    assert.equal(minimata.length, 1);
    renameSync(`${origin}.leipei`, origin);
    neoStoGitHub();
    assert.equal((await trexe()).apotelesma, 'enimerothike', 'όταν γυρίσει το δίκτυο, συνεχίζει μόνος του');
  });

  test('άλλος κλάδος → όχι + ειδοποίηση', async () => {
    git(fakelos, 'checkout', '-q', '-b', 'dokimi');
    neoStoGitHub();
    const r = await trexe();
    assert.equal(r.aitia, 'klados');
    assert.equal(git(fakelos, 'rev-parse', '--abbrev-ref', 'HEAD'), 'dokimi');
    assert.equal(minimata.length, 1);
  });

  test('ήδη ενημερωμένος → τίποτα, κανένα μήνυμα', async () => {
    const prin = head();
    assert.equal((await trexe()).apotelesma, 'enimeros');
    assert.equal(head(), prin);
    assert.deepEqual(minimata, []);
  });

  test('αποκλίνων (τοπικό commit) → όχι + ειδοποίηση, το τοπικό commit μένει', async () => {
    commit(fakelos, 'c.txt', 'τοπικό\n', 'τοπικό commit');
    const topiko = head();
    neoStoGitHub();
    const r = await trexe();
    assert.equal(r.aitia, 'apoklisi');
    assert.equal(head(), topiko);
    assert.equal(minimata.length, 1);
  });

  test('ίδια αιτία δύο φορές → ένα μήνυμα· μετά από επιτυχία, νέο εμπόδιο ειδοποιεί ξανά', async () => {
    writeFileSync(join(fakelos, 'a.txt'), 'μισογραμμένο\n');
    neoStoGitHub();
    await trexe();
    const r2 = await trexe();
    assert.equal(r2.eidopoiithike, false);
    assert.equal(minimata.length, 1);
    git(fakelos, 'checkout', '--', 'a.txt');          // ο Γιώργος καθάρισε
    assert.equal((await trexe()).apotelesma, 'enimerothike');
    assert.equal(minimata.length, 2);
    writeFileSync(join(fakelos, 'a.txt'), 'ξανά\n');
    neoStoGitHub('τρίτη');
    await trexe();
    assert.equal(minimata.length, 3, 'η μνήμη καθαρίζει μετά την επιτυχία');
  });

  test('το Telegram δεν απάντησε → η αιτία δεν «θυμάται», το μήνυμα ξαναστέλνεται στον επόμενο γύρο', async () => {
    writeFileSync(join(fakelos, 'a.txt'), 'μισογραμμένο\n');
    neoStoGitHub();
    const xalasmeno = { riza: fakelos, mnimi, steile: async () => { throw new Error('δίκτυο'); }, log: () => {} };
    assert.equal((await sygxronise(xalasmeno)).eidopoiithike, false);
    assert.equal(mnimi.diavase(), null);
    assert.equal((await trexe()).eidopoiithike, true);
  });

  test('πότε τρέχει: αμέσως μετά από έγκριση, στην εκκίνηση, και κάθε 15\' — όχι νωρίτερα', () => {
    const tora = 10 * KATHE_MS;
    assert.equal(prepeiSygxronismos([], 0, tora), true, 'στην εκκίνηση');
    assert.equal(prepeiSygxronismos(['minima', 'egkrithike'], tora - 1000, tora), true, 'μετά από έγκριση, χωρίς αναμονή');
    assert.equal(prepeiSygxronismos(['aporrifthike', 'idi'], tora - 1000, tora), false, 'απόρριψη: δεν αλλάζει το main');
    assert.equal(prepeiSygxronismos([], tora - KATHE_MS + 1, tora), false);
    assert.equal(prepeiSygxronismos([], tora - KATHE_MS, tora), true);
  });

  test('κλειδαριά δύο γύρους στη σειρά: ξαναδοκιμάζει κάθε φορά στο μικρό διάστημα, και μόλις λυθεί ενημερώνει και γυρίζει στα 15\'', async () => {
    mkdirSync(join(fakelos, '.katastasi'));
    const kl = join(fakelos, '.katastasi', 'lock');
    writeFileSync(kl, '');
    neoStoGitHub();
    let tora = 10 * KATHE_MS;
    for (let i = 0; i < 2; i++) {
      const d = diastimaMeta(await trexe());
      assert.equal(d, META_KLEIDARIA_MS);
      assert.equal(prepeiSygxronismos([], tora, tora + d - 1, d), false);
      assert.equal(prepeiSygxronismos([], tora, tora += d, d), true);
    }
    rmSync(kl);
    const s = await trexe();
    assert.equal(s.apotelesma, 'enimerothike');
    assert.equal(diastimaMeta(s), KATHE_MS);
    for (const allo of [null, { apotelesma: 'enimeros' }, { apotelesma: 'empodio' }]) assert.equal(diastimaMeta(allo), KATHE_MS);
  });

  test('το μικρό διάστημα από τις ρυθμίσεις· παράλογες τιμές αγνοούνται', () => {
    assert.equal(metaKleidariaApoRythmiseis({ sygxronismos_kleidaria_s: 90 }), 90_000);
    assert.equal(diastimaMeta({ apotelesma: 'kleidaria' }, 90_000), 90_000);
    for (const kako of [0, -1, 4, 901, 'x', null]) assert.equal(metaKleidariaApoRythmiseis({ sygxronismos_kleidaria_s: kako }), META_KLEIDARIA_MS, String(kako));
    assert.equal(metaKleidariaApoRythmiseis(null), META_KLEIDARIA_MS);
    assert.ok(META_KLEIDARIA_MS < 60_000, 'χωρά στον επόμενο γύρο του bot');
  });

  test('ο βρόχος των εγκρίσεων χρησιμοποιεί τον συγχρονισμό (σύνδεση στο egkriseis_telegram.mjs)', () => {
    const kodikas = readFileSync(new URL('../egkriseis_telegram.mjs', import.meta.url), 'utf8');
    assert.match(kodikas, /\(\{ offset, apotelesmata \} = await gyros\(/);
    assert.match(kodikas, /if \(prepeiSygxronismos\(apotelesmata, teleytaioSygx, Date\.now\(\), diastimaSygx\)\) \{\s*teleytaioSygx = Date\.now\(\);\s*const s = await sygxronise\(fakelos\)/);
    assert.match(kodikas, /diastimaSygx = diastimaMeta\(s, metaKleidariaApoRythmiseis\(rythmiseis\)\);/);
    assert.match(kodikas, /riza: RIZA/);
  });

  test('επανεκκίνηση του bot ΜΟΝΟ όταν ήρθε νέος κώδικας των scripts', () => {
    assert.equal(xreiazetaiEpanekkinisi(['scripts/egkriseis_telegram.mjs']), true);
    assert.equal(xreiazetaiEpanekkinisi(['AGENTS.md', 'scripts/koina.mjs']), true);
    assert.equal(xreiazetaiEpanekkinisi(['AGENTS.md', 'public/index.html']), false);
    assert.equal(xreiazetaiEpanekkinisi(['scripts/__tests__/x.test.mjs']), false, 'τα τεστ δεν τρέχουν στο bot');
    assert.equal(xreiazetaiEpanekkinisi(undefined), false);
  });

  test('ο βρόχος ξαναξεκινά το bot ΜΕΤΑ την απελευθέρωση της κλειδαριάς (αλλιώς το νέο θα έβλεπε «τρέχει ήδη»)', () => {
    const kodikas = readFileSync(new URL('../egkriseis_telegram.mjs', import.meta.url), 'utf8');
    assert.match(kodikas, /xreiazetaiEpanekkinisi\(s\.allaxan\)\) \{[^}]*epanekkinisi = !mia;\s*break;/);
    // σειρά: τέλος του worker της πύλης → απελευθέρωση κλειδαριάς → spawn του νέου bot (κανένα διπλό μήνυμα)
    const eleftherosi = kodikas.indexOf('} finally { await ergatis.stamata(); closeSync(fd); rmSync(kl, { force: true }); }');
    const spawnThesi = kodikas.indexOf('spawn(process.execPath');
    assert.ok(eleftherosi > 0 && spawnThesi > eleftherosi, 'το spawn πρέπει να έρχεται μετά το finally της κλειδαριάς');
    assert.equal(kodikas.split('closeSync(fd)').length, 2, 'η κλειδαριά απελευθερώνεται μόνο σε ένα σημείο');
  });

  test('το όριο της κλειδαριάς = KLEIDARIA_MS του sygxronismos.mjs', () => {
    const kodikas = readFileSync(new URL('../sygxronismos.mjs', import.meta.url), 'utf8');
    const m = /const KLEIDARIA_MS = ([^;]+);/.exec(kodikas);
    assert.ok(m, 'δεν βρέθηκε το KLEIDARIA_MS στο sygxronismos.mjs');
    assert.equal(Function(`return (${m[1].replace(/\/\/.*$/, '')})`)(), KLEIDARIA_MS);
  });
});
