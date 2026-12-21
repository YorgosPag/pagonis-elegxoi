// ΕΚΔ-02 (εισιτήριο 139): η έκδοση του κώδικα. (1) scripts/ekdosi_kodika.mjs: το commit από τα αρχεία του .git και το
// public/ekdosi.json. (2) public/ekdosi.js: μορφή «Κώδικας: ηη/μμ ωω:λλ · abc1234», και στην αληθινή σελίδα σε Chromium.
// Το ekdosi.js μπαίνει στη σελίδα μόνο για το τεστ (allagi)· τη σύνδεση στο index.html την κάνει ο Claude.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ARXEIO_EKDOSIS, asfalesGrapseEkdosiKodika, grapseEkdosiKodika, shaApoGit } from '../ekdosi_kodika.mjs';
import { ARXEIO, URL_COMMIT, egkyri, ekdosiKodika, keimenoKodika, oraKeimeno } from '../../public/ekdosi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PUBLIC = join(REPO, 'public');
const A = 'a'.repeat(40), B = 'b'.repeat(40), C = '0123456789abcdef0123456789abcdef01234567';

function fakelos(t) {
  const d = mkdtempSync(join(tmpdir(), 'ekd02-'));
  try { return t(d, (a, k) => { mkdirSync(dirname(join(d, a)), { recursive: true }); writeFileSync(join(d, a), k); }); }
  finally { rmSync(d, { recursive: true, force: true }); }
}

test('git: κλάδος με αρχείο ref · packed-refs · detached HEAD · worktree (gitdir + commondir) · όχι repository', () => {
  fakelos((d, g) => {
    assert.equal(shaApoGit(d), null, 'χωρίς .git');
    g('.git/HEAD', 'ref: refs/heads/main\n');
    assert.equal(shaApoGit(d), null, 'ref χωρίς sha');
    g('.git/packed-refs', `# pack-refs with: peeled fully-peeled sorted\n${B} refs/heads/main\n^${A}\n`);
    assert.deepEqual(shaApoGit(d), { sha: B, kladi: 'main' }, 'από το packed-refs');
    g('.git/refs/heads/main', `${A}\n`);
    assert.deepEqual(shaApoGit(d), { sha: A, kladi: 'main' }, 'το αρχείο του ref πριν από το packed-refs');
    g('.git/HEAD', `${C}\n`);
    assert.deepEqual(shaApoGit(d), { sha: C, kladi: null }, 'detached');
    g('.git/HEAD', 'ref: refs/heads/main\n');
    // worktree: .git = αρχείο «gitdir:», HEAD στον δικό του φάκελο, refs στον κοινό
    g('wt/.git', `gitdir: ${join(d, '.git/worktrees/wt')}\n`);
    g('.git/worktrees/wt/HEAD', 'ref: refs/heads/claude/ekd02\n');
    g('.git/worktrees/wt/commondir', '../..\n');
    assert.equal(shaApoGit(join(d, 'wt')), null, 'ο κλάδος δεν έχει sha ακόμα');
    g('.git/refs/heads/claude/ekd02', `${C}\n`);
    assert.deepEqual(shaApoGit(join(d, 'wt')), { sha: C, kladi: 'claude/ekd02' });
    g('.git/HEAD', 'σκουπίδια');
    assert.equal(shaApoGit(d), null);
  });
});

test('git: το ίδιο το repository δίνει το ίδιο commit με το git', { skip: !existsSync(join(REPO, '.git')) && 'χωρίς .git' }, async () => {
  const { execFileSync } = await import('node:child_process');
  let git;
  try { git = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8', timeout: 15_000 }).trim(); } catch { return; }
  assert.equal(shaApoGit(REPO)?.sha, git);
});

test('ekdosi.json: γράφεται με sha / κλάδο / ώρα · άγνωστο commit ⇒ σβήνεται το παλιό', () => {
  fakelos((d, g) => {
    g('.git/HEAD', 'ref: refs/heads/main\n');
    g('.git/refs/heads/main', `${A}\n`);
    mkdirSync(join(d, 'public'));
    const tora = new Date('2026-12-21T01:05:00Z');
    assert.deepEqual(grapseEkdosiKodika(join(d, 'public'), d, tora), { sha: A, kladi: 'main', ora: '2026-12-21T01:05:00.000Z' });
    const ap = join(d, 'public', ARXEIO_EKDOSIS);
    assert.deepEqual(JSON.parse(readFileSync(ap, 'utf8')), { sha: A, kladi: 'main', ora: '2026-12-21T01:05:00.000Z' });
    rmSync(join(d, '.git'), { recursive: true });
    assert.equal(grapseEkdosiKodika(join(d, 'public'), d, tora), null);
    assert.equal(existsSync(ap), false, 'καμία λάθος ένδειξη από παλιό deploy');
  });
  assert.equal(ARXEIO_EKDOSIS, ARXEIO, 'ίδιο όνομα αρχείου στο script και στη σελίδα');
});

test('ekdosi.json: δεν μπαίνει στο git, δεν μετρά στο «άλλαξε;», γράφεται πριν από το deploy', () => {
  assert.match(readFileSync(join(REPO, '.gitignore'), 'utf8'), /^public\/ekdosi\.json$/m);
  const s = readFileSync(join(REPO, 'scripts/sygxronismos.mjs'), 'utf8');
  assert.match(s, /arxeiaPublic\(\)\.filter\(a => a !== ARXEIO_EKDOSIS/);
  const grafi = s.indexOf('asfalesGrapseEkdosiKodika(PUBLIC, RIZA)'), deploy = s.indexOf("firebase(['deploy', '--only', 'hosting'");
  assert.ok(grafi > 0 && deploy > grafi, 'εγγραφή ακριβώς πριν από το deploy');
  assert.ok(s.lastIndexOf('const meta = hashPublic()', grafi) > 0, 'το αποτύπωμα μετρήθηκε πριν από την εγγραφή');
});

test('σελίδα: μορφή «Κώδικας: ηη/μμ ωω:λλ · abc1234» σε ώρα Ελλάδας · έλεγχος περιεχομένου', () => {
  assert.equal(oraKeimeno('2026-12-21T01:05:00Z'), '21/12 03:05');
  assert.equal(oraKeimeno('2026-07-01T21:30:00Z'), '02/07 00:30', 'θερινή ώρα, αλλαγή ημέρας');
  assert.equal(keimenoKodika({ sha: C, ora: '2026-12-21T01:05:00Z' }), 'Κώδικας: 21/12 03:05 · 0123456');
  assert.ok(egkyri({ sha: C, ora: '2026-12-21T01:05:00Z' }));
  for (const k of [null, 'x', {}, { sha: C }, { sha: C.slice(1), ora: '2026-12-21T01:05:00Z' }, { sha: C.toUpperCase(), ora: '2026-12-21T01:05:00Z' },
    { sha: `${C}<`, ora: '2026-12-21T01:05:00Z' }, { sha: C, ora: 'χθες' }]) assert.equal(egkyri(k), false, JSON.stringify(k));
});

test('σελίδα: διαβάζει το ekdosi.json δίπλα στη σελίδα, χωρίς cache · αποτυχία = σιωπηλά false', async () => {
  const kliseis = [];
  const doc = (apantisi) => ({ baseURI: 'https://x.example/v/index.html', getElementById: () => null,
    defaultView: { fetch: async (url, o) => { kliseis.push([String(url), o.cache]); return apantisi(); } } });
  assert.equal(await ekdosiKodika(doc(() => ({ ok: true, json: async () => ({ sha: C, ora: '2026-12-21T01:05:00Z' }) }))), false, 'χωρίς #ver');
  assert.deepEqual(kliseis, [['https://x.example/v/ekdosi.json', 'no-store']]);
  assert.equal(await ekdosiKodika(doc(() => ({ ok: false }))), false);
  assert.equal(await ekdosiKodika(doc(() => { throw new Error('δίκτυο'); })), false);
  assert.equal(await ekdosiKodika(doc(() => ({ ok: true, json: async () => { throw new SyntaxError('όχι json'); } }))), false);
});

const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const EKDOSI = { sha: C, kladi: 'main', ora: '2026-12-21T01:05:00Z' };
const SYNDESI = `<script type="module">import { ekdosiKodika } from './ekdosi.js';
  window.__xoris = ekdosiKodika(document);
  window.__me = new Promise(r => setTimeout(r, 500)).then(() => ekdosiKodika(document, { fortose: async () => (${JSON.stringify(EKDOSI)}) }));</script>`;
const allagi = (p, k) => (p === '/index.html' ? k.replace('</body>', `${SYNDESI}</body>`) : k);

test('σελίδα σε Chromium: χωρίς ekdosi.json τίποτα · με ekdosi.json ένδειξη, πλήρες SHA στο title, σύνδεσμος στο commit · κονσόλα καθαρή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi });
  try {
    await s.perimene('window.__me');
    assert.equal(await s.trexe('return window.__xoris;'), false, 'το ekdosi.json δεν υπάρχει στο τεστ');
    assert.equal(await s.trexe('return window.__me;'), true);
    assert.ok(s.zitithikan.includes('/ekdosi.json'));
    const m = await s.trexe(`const v = document.getElementById('ver'), a = document.querySelector('#vdk a');
      return { k: document.getElementById('verk').textContent, mesa: document.getElementById('verk').parentNode === v, title: v.title,
        n: document.querySelectorAll('#verk, #vdk').length, meta: document.getElementById('vdf').nextElementSibling?.id,
        a: a && [a.href, a.target, a.rel, a.textContent], p: document.getElementById('vdk').textContent };`);
    assert.equal(m.k, 'Κώδικας: 21/12 03:05 · 0123456');
    assert.ok(m.mesa);
    assert.equal(m.title, `Κώδικας: commit ${C} (main)`);
    assert.equal(m.n, 2);
    assert.equal(m.meta, 'vdk', 'μετά το υποσέλιδο του διαλόγου');
    assert.deepEqual(m.a, [URL_COMMIT + C, '_blank', 'noopener', C]);
    assert.equal(m.p, `Κώδικας: 21/12 03:05 · 0123456 — commit ${C}`);
    // δεύτερη κλήση: ενημερώνει, δεν διπλασιάζει
    await s.trexe(`return import('./ekdosi.js').then(e => e.ekdosiKodika(document, { fortose: async () => (${JSON.stringify(EKDOSI)}) }));`);
    assert.equal(await s.trexe("return document.querySelectorAll('#verk, #vdk, #vdk a').length;"), 3);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('ασφαλής εγγραφή: αποτυχία εγγραφής δεν ρίχνει σφάλμα (το deploy γίνεται χωρίς ένδειξη)· το sygxronismos την καλεί', () => {
  const d = mkdtempSync(join(tmpdir(), 'ekd02-asf-'));
  try {
    mkdirSync(join(d, '.git'));
    writeFileSync(join(d, '.git', 'HEAD'), `${A}\n`);
    const ok = asfalesGrapseEkdosiKodika(d, d, new Date('2026-12-21T10:00:00Z'));
    assert.equal(ok.sfalma, null);
    assert.equal(ok.ekdosi.sha, A);
    // ανύπαρκτος φάκελος public ⇒ η writeFileSync ρίχνει· δεν διαδίδεται
    const r = asfalesGrapseEkdosiKodika(join(d, 'den-yparxei'), d);
    assert.equal(r.ekdosi, null);
    assert.ok(r.sfalma);
    assert.throws(() => grapseEkdosiKodika(join(d, 'den-yparxei'), d), 'η απλή συνάρτηση ρίχνει');
    const src = readFileSync(join(REPO, 'scripts', 'sygxronismos.mjs'), 'utf8');
    assert.match(src, /asfalesGrapseEkdosiKodika\(PUBLIC, RIZA\)/);
    assert.doesNotMatch(src, /[^e]grapseEkdosiKodika\(PUBLIC/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
