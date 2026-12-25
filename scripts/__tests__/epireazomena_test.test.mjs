// CI-ΕΠΗΡ-01: επιλογή των τεστ που επηρεάζει ένα PR. Ψεύτικο repository (λίστα αρχείων + κείμενα), κάθε κανόνας και κάθε
// περίπτωση «ΟΛΗ η σουίτα». Και μία κλήση του CLI στο αληθινό repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { epireazomena, motivo, xorisSxolia } from '../epireazomena_test.mjs';

const T = 'scripts/__tests__/';
const ARXEIA = {
  'scripts/a.mjs': "import { b } from './b.mjs';\nexport const a = 1;",
  'scripts/b.mjs': 'export const b = 2;',
  'scripts/c.mjs': "// παλιό: το b.mjs δεν χρειάζεται πια\nexport const c = 3;",
  'scripts/kanones.mjs': "const x = readFileSync(join(RIZA, 'docs', 'kanones.json')) + readFileSync(join(RIZA, 'docs', 'kanones.md'));",
  'docs/kanones.json': '{}',
  'docs/odigos.md': '# οδηγός',
  'docs/kanones.md': '# κανόνες (τα διαβάζει το kanones.mjs)',
  'public/v3/m1.js': "import { m2 } from './m2.js';",
  'public/v3/m2.js': 'export const m2 = 1;',
  'public/v3/m3.js': 'export const m3 = 1;',
  'public/index.html': "<script type=module>Promise.all(['m1'].map(m => import(`./v3/${m}.js`)))</script>",
  'public/meleti.html': '<p>μελέτη</p>',
  'public/logo.svg': '<svg/>',
  [`${T}a.test.mjs`]: "import { a } from '../a.mjs';",
  [`${T}b.test.mjs`]: "const { b } = await import('../b.mjs');",
  [`${T}c.test.mjs`]: "import { c } from '../c.mjs';",
  [`${T}kanones.test.mjs`]: "import '../kanones.mjs';",
  [`${T}v3_m3.test.mjs`]: "const { m3 } = await import('../../public/v3/m3.js');",
  [`${T}selida_a.test.mjs`]: "import { anoixe } from './selida_chromium.mjs';",
  [`${T}selida_b.test.mjs`]: "import { anoixe } from './selida_chromium.mjs';",
  [`${T}selida_chromium.mjs`]: "const html = readFileSync(join(PUBLIC, 'index.html'));",
  [`${T}olo_v3.test.mjs`]: "for (const f of readdirSync(V3)) check(f);",
  '.github/workflows/elegxoi-pr.yml': 'on: pull_request',
  'package.json': '{}',
  'scripts/koina.mjs': 'export const k = 1;',
  'scripts/epireazomena_test.mjs': '// το script',
};
const repo = (arxeia = ARXEIA, svismena = []) => ({
  arxeia: Object.keys(arxeia).filter(p => !svismena.includes(p)),
  keimeno: p => { if (!(p in arxeia)) throw new Error(`δεν υπάρχει ${p}`); return arxeia[p]; },
  yparxei: p => p in arxeia && !svismena.includes(p),
});
const OLA = Object.keys(ARXEIA).filter(p => /\.test\.mjs$/.test(p)).sort();
const PANTA = `${T}olo_v3.test.mjs`;
const epilogi = (lista, r = repo()) => epireazomena(lista, r);
const xoris = r => r.tests.filter(t => t !== PANTA);

test('αλλαγμένο τεστ: τρέχει το ίδιο (και όσα σαρώνουν φακέλους)', () => {
  const r = epilogi([`${T}c.test.mjs`]);
  assert.equal(r.pliris, false);
  assert.deepEqual(r.tests, [`${T}c.test.mjs`, PANTA]);
  assert.ok(r.logoi.some(l => l.includes('αλλαγμένο τεστ')));
});

test('αλλαγμένο module: τα τεστ που το εισάγουν, και μεταβατικά (στατικό και δυναμικό import)', () => {
  assert.deepEqual(xoris(epilogi(['scripts/b.mjs'])), [`${T}a.test.mjs`, `${T}b.test.mjs`]);
  assert.deepEqual(xoris(epilogi(['scripts/a.mjs'])), [`${T}a.test.mjs`]);
  // το m3 το φορτώνει και η σελίδα (import(`./v3/${m}.js`)) ⇒ και τα selida_*
  assert.deepEqual(xoris(epilogi(['public/v3/m3.js'])), [`${T}selida_a.test.mjs`, `${T}selida_b.test.mjs`, `${T}v3_m3.test.mjs`]);
});

test('αρχείο που διαβάζει ο κώδικας με join(…, όνομα): τα τεστ του κώδικα αυτού', () => {
  assert.deepEqual(xoris(epilogi(['docs/kanones.json'])), [`${T}kanones.test.mjs`]);
});

test('σχόλιο που αναφέρει ένα αρχείο δεν είναι εξάρτηση', () => {
  assert.ok(!epilogi(['scripts/b.mjs']).tests.includes(`${T}c.test.mjs`));
  assert.equal(xorisSxolia('// a.mjs\n  /* b.mjs */\n<!-- c.html -->\nimport x from "./d.mjs"; // e.mjs'),
    '\n\n\nimport x from "./d.mjs"; // e.mjs');
});

test('public/index.html ή meleti.html: όλα τα selida_* (και ό,τι διαβάζει τη σελίδα)', () => {
  for (const s of ['public/index.html', 'public/meleti.html']) {
    const r = epilogi([s]);
    assert.equal(r.pliris, false);
    assert.deepEqual(xoris(r), [`${T}selida_a.test.mjs`, `${T}selida_b.test.mjs`], s);
  }
});

test('import(`./v3/${m}.js`) στη σελίδα: κάθε public/v3/*.js οδηγεί στα selida_*', () => {
  const r = epilogi(['public/v3/m2.js']);
  assert.deepEqual(xoris(r), [`${T}selida_a.test.mjs`, `${T}selida_b.test.mjs`]);
  assert.equal(String(motivo('public/index.html', '`./v3/${m}.js`')), String(/^public\/v3\/[^/]*\.js$/));
  assert.equal(String(motivo('public/index.html', 'onoma')), String(/./), 'όχι σταθερό κείμενο ⇒ όλα');
});

test('import() χωρίς σταθερό κείμενο: το αρχείο εξαρτάται από ΟΛΑ', () => {
  const a = { ...ARXEIA, [`${T}dyn.test.mjs`]: 'const m = await import(onoma);' };
  assert.ok(epilogi(['scripts/b.mjs'], repo(a)).tests.includes(`${T}dyn.test.mjs`));
  assert.ok(epilogi(['public/logo.svg'], repo(a)).tests.includes(`${T}dyn.test.mjs`));
});

test('τεστ που σαρώνει φάκελο (readdirSync, git ls-files, glob): τρέχει σε κάθε PR', () => {
  for (const l of [['scripts/b.mjs'], [`${T}c.test.mjs`], ['docs/odigos.md']]) assert.ok(epilogi(l).tests.includes(PANTA), l[0]);
});

test('τεκμηρίωση: μόνο όσα σαρώνουν φακέλους· χωρίς αυτά ⇒ ΟΛΗ η σουίτα (ποτέ μηδέν τεστ)', () => {
  assert.deepEqual(epilogi(['docs/odigos.md']).tests, [PANTA]);
  assert.deepEqual(xoris(epilogi(['docs/kanones.md'])), [`${T}kanones.test.mjs`], '.md που το διαβάζει κώδικας: τα τεστ του');
  const { [PANTA]: _, ...xorisSarosi } = ARXEIA;
  const r = epilogi(['docs/odigos.md'], repo(xorisSarosi));
  assert.equal(r.pliris, true);
  assert.ok(r.tests.length > 0);
});

for (const [arxeio, logos] of [
  ['.github/workflows/elegxoi-pr.yml', 'workflow'],
  ['package.json', 'package.json'],
  ['package-lock.json', 'package.json'],
  [`${T}selida_chromium.mjs`, 'βοηθητικό'],
  [`${T}v3_three.mjs`, 'βοηθητικό'],
  ['scripts/koina.mjs', 'koina'],
  ['scripts/epireazomena_test.mjs', 'το ίδιο το script'],
]) test(`ΟΛΗ η σουίτα: ${arxeio}`, () => {
  const r = epilogi(['scripts/b.mjs', arxeio]);
  assert.equal(r.pliris, true);
  assert.deepEqual(r.tests, OLA);
  assert.ok(r.logoi.at(-1).includes(logos), r.logoi.at(-1));
});

test('ΟΛΗ η σουίτα σε αβεβαιότητα: κενή λίστα, σβησμένο αρχείο, αρχείο που δεν φτάνει κανένα τεστ', () => {
  for (const l of [[], [''], undefined]) assert.equal(epilogi(l).pliris, true);
  const r = epilogi(['scripts/b.mjs'], repo(ARXEIA, ['scripts/b.mjs']));
  assert.equal(r.pliris, true);
  assert.match(r.logoi.at(-1), /σβήστηκε/);
  const k = epilogi(['public/logo.svg']);
  assert.equal(k.pliris, true);
  assert.match(k.logoi.at(-1), /κανένα τεστ/);
});

test('σβησμένο τεστ: δεν τρέχει (και δεν ρίχνει την επιλογή)', () => {
  const r = epilogi([`${T}c.test.mjs`, 'scripts/a.mjs'], repo(ARXEIA, [`${T}c.test.mjs`]));
  assert.equal(r.pliris, false);
  assert.deepEqual(xoris(r), [`${T}a.test.mjs`]);
});

test('διαδρομές των Windows (\\) και κενά: κανονικοποιούνται', () => {
  assert.deepEqual(xoris(epilogi([' scripts\\a.mjs '])), [`${T}a.test.mjs`]);
});

test('CLI στο αληθινό repository: workflow ⇒ όλα τα τεστ, ένα ανά γραμμή στο stdout', () => {
  const riza = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const out = execFileSync(process.execPath, ['scripts/epireazomena_test.mjs', '--arxeia', '.github/workflows/elegxoi-pr.yml'],
    { cwd: riza, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const grammes = out.trim().split('\n');
  assert.ok(grammes.length > 100);
  assert.ok(grammes.every(g => /^scripts\/__tests__\/[^/]+\.test\.mjs$/.test(g)));
  assert.ok(grammes.includes('scripts/__tests__/epireazomena_test.test.mjs'));
});

test('module που ζητά από το git τη λίστα των αρχείων: τα τεστ του τρέχουν σε κάθε PR, και μεταβατικά', () => {
  const r = repo({ ...ARXEIA,
    'scripts/saro.mjs': "export const saro = riza => execFileSync('git', ['ls-files'], { cwd: riza });",
    'scripts/mesa.mjs': "export { saro } from './saro.mjs';",
    'scripts/fakelos.mjs': 'export const lista = fakelos => readdirSync(fakelos);',
    'scripts/sxolio.mjs': "// παλιά: git ls-files\nexport const s = 1;",
    [`${T}saro.test.mjs`]: "import { saro } from '../saro.mjs';",
    [`${T}mesa.test.mjs`]: "import { saro } from '../mesa.mjs';",
    [`${T}fakelos.test.mjs`]: "import { lista } from '../fakelos.mjs';",
    [`${T}sxolio.test.mjs`]: "import { s } from '../sxolio.mjs';" });
  assert.deepEqual(xoris(epilogi([`${T}c.test.mjs`], r)), [`${T}c.test.mjs`, `${T}mesa.test.mjs`, `${T}saro.test.mjs`]);
});

test('αληθινό repository: με ένα νέο αρχείο σελίδας επιλέγεται κάθε τεστ που το module του σαρώνει όλο το repository', () => {
  const riza = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const lista = execFileSync('git', ['ls-files'], { cwd: riza, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n').filter(Boolean);
  const neo = 'public/v3/neo_arxeio_dokimis.js';
  const keimeno = p => (p === neo ? 'export const YPSOS_PX = 53;' : readFileSync(join(riza, p), 'utf8'));
  const r = epireazomena([neo], { arxeia: [...lista, neo], keimeno, yparxei: p => p === neo || existsSync(join(riza, p)) });
  assert.equal(r.pliris, false);
  // Ανεξάρτητα από το γράφημα: τα modules με κλήση git που δίνει λίστα αρχείων, και τα τεστ που τα εισάγουν απευθείας.
  const saronoun = lista.filter(p => /^scripts\/[^/]+\.mjs$/.test(p) && /\bls-(?:files|tree)\b|['"]grep['"]/.test(xorisSxolia(keimeno(p))));
  const prepei = lista.filter(p => /^scripts\/__tests__\/[^/]+\.test\.mjs$/.test(p)
    && saronoun.some(m => keimeno(p).includes(`'../${m.slice('scripts/'.length)}'`)));
  for (const t of ['stathere_diastaseis', 'stathere_diadromes', 'kodikoi_akiniton', 'onoma_ergou']) {
    assert.ok(prepei.includes(`${T}${t}.test.mjs`), `δεν βρέθηκε το ${t}: ο έλεγχος δεν ελέγχει τίποτα`);
  }
  assert.deepEqual(prepei.filter(t => !r.tests.includes(t)), [], 'σαρώνουν όλο το repository και δεν επιλέγονται');
  // Ο έλεγχος προσωπικών στοιχείων σαρώνει μόνος του (χωρίς module): τρέχει σε κάθε PR
  assert.ok(r.tests.includes(`${T}adr07_times_ergou.test.mjs`), 'ο έλεγχος προσωπικών στοιχείων δεν επιλέγεται');
  assert.ok(!r.tests.includes(`${T}eidopoiiseis_anevasmatos.test.mjs`), 'σαρώνει μόνο φάκελο που του δίνει το τεστ');
});
