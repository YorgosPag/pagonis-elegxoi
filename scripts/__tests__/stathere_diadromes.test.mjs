// ADR-0003, #471 σημείο 5 (ομάδα «διαδρομή»): τεστ που κοκκινίζει όταν ξαναμπαίνει καρφωμένη διαδρομή δίσκου στον
// κώδικα. Μονάδες στα καθαρά συναρτήσεις με συνθετικό κείμενο, και ένας έλεγχος πάνω στο ίδιο το repo (vreStatheresDiadromes
// / neesStatheresDiadromes) — ο μερικός έλεγχος: γνωστές, τεκμηριωμένες εξαιρέσεις (GNOSTES_EXAIRESEIS) μένουν εκτός.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { GNOSTES_EXAIRESEIS, einaiGnostiExairesi, epitrepetaiArxeio, neesStatheresDiadromes, vreSeKeimeno, vreStatheresDiadromes } from '../stathere_diadromes.mjs';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));

test('vreSeKeimeno: βρίσκει διαδρομή δίσκου Windows και δικτύου, όχι URL ή διαφυγή regex', () => {
  assert.deepEqual(vreSeKeimeno('const a = 1;\nhttps://example.com/x\n'), []);
  assert.deepEqual(vreSeKeimeno(String.raw`const p = 'C:\pagonis-elegxoi\scripts';`), [
    { grammi: 1, keimeno: String.raw`const p = 'C:\pagonis-elegxoi\scripts';` },
  ]);
  assert.deepEqual(vreSeKeimeno("const p = 'C:/pagonis-elegxoi/scripts';"), [
    { grammi: 1, keimeno: "const p = 'C:/pagonis-elegxoi/scripts';" },
  ]);
  assert.deepEqual(vreSeKeimeno(String.raw`const d = '\\server\share\arxeio.txt';`), [
    { grammi: 1, keimeno: String.raw`const d = '\\server\share\arxeio.txt';` },
  ]);
  // ώρα ISO σε regex (π.χ. scripts/lorides.mjs): \d:\d δεν είναι διαδρομή δίσκου
  assert.deepEqual(vreSeKeimeno(String.raw`/\d\d:\d\d(?::\d\d)?/`), []);
  // JSON-escaped regex (π.χ. database.rules.json): \\/ δεν είναι διαδρομή δικτύου
  assert.deepEqual(vreSeKeimeno(String.raw`"matches(/^data:image\\/(jpeg|webp)\\/)"`), []);
});

test('epitrepetaiArxeio: εξαιρεί docs/, __tests__/, vendor/ (και εμφωλευμένο), πρότυπο, παραγόμενα public/, τη βιβλιοθήκη τρίτων και τον ίδιο τον σαρωτή', () => {
  for (const a of ['docs/adr/0003-x.md', 'scripts/__tests__/x.test.mjs', 'vendor/x.js', 'public/v3/vendor/three/build/three.module.min.js',
    'AGENTS.md', 'README.md', 'config.example.json', 'public/index.html', 'public/meleti.html', '.github/workflows/x.yml',
    '.githooks/pre-commit', 'public/elegxoi3d_three-0.170.0.js', 'scripts/stathere_diadromes.mjs'])
    assert.equal(epitrepetaiArxeio(a), true, a);
  for (const a of ['scripts/x.mjs', 'public/elegxoi3d_three-0.170.0.js.tmp', 'src/vendor_x.js'])
    assert.equal(epitrepetaiArxeio(a), false, a);
});

test('ADR-0003: καμία ΝΕΑ καρφωμένη διαδρομή δίσκου στο repo εκτός των ήδη γνωστών εξαιρέσεων', () => {
  assert.deepEqual(neesStatheresDiadromes(RIZA), []);
});

test('ADR-0003: οι γνωστές εξαιρέσεις (GNOSTES_EXAIRESEIS) είναι ακριβώς ό,τι βρίσκει ο έλεγχος — καμία παλιά/μετακινημένη (όχι νεκρή: #617)', () => {
  const vrethikan = vreStatheresDiadromes(RIZA).map(({ arxeio, keimeno }) => ({ arxeio, keimeno }))
    .sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.keimeno.localeCompare(b.keimeno));
  const gnostes = [...GNOSTES_EXAIRESEIS].sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.keimeno.localeCompare(b.keimeno));
  assert.deepEqual(vrethikan, gnostes);
});

test('#617: η εξαίρεση ταιριάζει με αρχείο + κείμενο γραμμής, όχι με αριθμό — νέα γραμμή πιο πάνω στο ίδιο αρχείο δεν την κοκκινίζει', () => {
  const arxeio = 'scripts/lorides.mjs';
  const keimeno = GNOSTES_EXAIRESEIS.find(e => e.arxeio === arxeio).keimeno;
  // η ίδια γραμμή, μετακινημένη σε άλλο αριθμό (σαν να προστέθηκαν γραμμές από πάνω) — παραμένει γνωστή εξαίρεση
  const vrethikan = vreSeKeimeno(`// σχόλιο 1\n// σχόλιο 2\n${keimeno}\n`);
  assert.equal(vrethikan.length, 1);
  assert.equal(vrethikan[0].grammi, 3);
  assert.equal(vrethikan[0].keimeno, keimeno);
});

test('#617: νέα καρφωμένη διαδρομή στο ίδιο ήδη-εξαιρεμένο αρχείο κοκκινίζει (η εξαίρεση δεν καλύπτει άλλο κείμενο)', () => {
  const arxeio = 'scripts/lorides.mjs';
  const gnostoKeimeno = GNOSTES_EXAIRESEIS.find(e => e.arxeio === arxeio).keimeno;
  const neoKeimeno = "const alli = 'C:\\\\pagonis-elegxoi\\\\alli-diadromi';";
  const vrethikan = vreSeKeimeno(`${gnostoKeimeno}\n${neoKeimeno}\n`)
    .filter(v => !einaiGnostiExairesi({ arxeio, keimeno: v.keimeno }));
  assert.deepEqual(vrethikan.map(v => v.keimeno), [neoKeimeno]);
});

test('#617: εξαίρεση που δεν βρίσκεται πια (διαφορετικό κείμενο στην ίδια γραμμή) κοκκινίζει — καμία νεκρή εξαίρεση', () => {
  const arxeio = 'scripts/sygxronismos_fakelou.mjs';
  assert.equal(einaiGnostiExairesi({ arxeio, keimeno: '// άλλο σχόλιο, όχι η παλιά διαδρομή' }), false);
});
