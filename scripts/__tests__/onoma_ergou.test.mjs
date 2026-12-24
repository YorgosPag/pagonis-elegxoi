// ADR-0003/ADR-0007, #471 σημείο 5 (ομάδα «όνομα», #629 Φάση 2): τεστ που κοκκινίζει όταν το πραγματικό όνομα
// έργου (PROEPILOGI, public/proepilogi.js — ΠΗΓΗ-01) ξαναμπαίνει σε scripts/*.mjs ή public/**/*.js εκτός της μίας
// επιτρεπόμενης θέσης του. Μονάδες στις καθαρές συναρτήσεις, και ένας έλεγχος πάνω στο ίδιο το repo
// (vreToOnomaErgou / neoOnomaErgou) — ο μερικός έλεγχος: γνωστές, τεκμηριωμένες εξαιρέσεις (GNOSTES_EXAIRESEIS)
// μένουν εκτός. Σε αντίθεση με το kodikoi_akiniton.mjs, το __tests__/ ΔΕΝ ανήκει στην ομάδα αυτού του σαρωτή
// (βλ. onoma_ergou.mjs), άρα αυτό το αρχείο μπορεί να χρησιμοποιήσει ελεύθερα το πραγματικό όνομα σε συνθετικό
// κείμενο· το παίρνει πάντα από το PROEPILOGI (τη μία πηγή), ποτέ καρφωμένο.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import {
  GNOSTES_EXAIRESEIS,
  epitrepetaiArxeio,
  neoOnomaErgou,
  stoxosSarosisOnomatosErgou,
  vreSeKeimeno,
  vreToOnomaErgou,
} from '../onoma_ergou.mjs';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));

test('vreSeKeimeno: βρίσκει το πραγματικό όνομα έργου ως ακριβή λέξη, όχι μέρος μεγαλύτερης λέξης', () => {
  assert.deepEqual(vreSeKeimeno(`const ergo = '${PROEPILOGI}';`), [
    { grammi: 1, keimeno: `const ergo = '${PROEPILOGI}';` },
  ]);
  assert.deepEqual(vreSeKeimeno(`// παράδειγμα: node scripts/viewer.mjs ${PROEPILOGI}`), [
    { grammi: 1, keimeno: `// παράδειγμα: node scripts/viewer.mjs ${PROEPILOGI}` },
  ]);
  // δύο γραμμές, δύο ευρήματα
  assert.equal(vreSeKeimeno(`${PROEPILOGI}\n${PROEPILOGI}`).length, 2);
  // δεν είναι μέρος μεγαλύτερης λέξης
  assert.deepEqual(vreSeKeimeno(`${PROEPILOGI}aki`), []);
  assert.deepEqual(vreSeKeimeno(`mega${PROEPILOGI}`), []);
  // το σύμβολο <ergo> δεν ταιριάζει ποτέ με το πραγματικό όνομα
  assert.deepEqual(vreSeKeimeno('node scripts/viewer.mjs <ergo>'), []);
});

test('stoxosSarosisOnomatosErgou: μόνο άμεσα scripts/*.mjs (όχι __tests__/) και public/**/*.js', () => {
  for (const a of ['scripts/viewer.mjs', 'scripts/onoma_ergou.mjs', 'public/fortotis.js', 'public/v3/x.js'])
    assert.equal(stoxosSarosisOnomatosErgou(a), true, a);
  for (const a of ['scripts/__tests__/x.test.mjs', 'public/index.html', 'public/meleti.html', 'README.md', 'docs/adr/0003-x.md'])
    assert.equal(stoxosSarosisOnomatosErgou(a), false, a);
});

test('epitrepetaiArxeio: εξαιρεί μόνο το public/proepilogi.js, τα παραγόμενα public/, τη βιβλιοθήκη τρίτων και τον ίδιο τον σαρωτή', () => {
  for (const a of ['public/proepilogi.js', 'public/index.html', 'public/meleti.html', 'public/elegxoi3d_three-0.170.0.js', 'public/v3/vendor/three/build/three.module.js', 'scripts/onoma_ergou.mjs'])
    assert.equal(epitrepetaiArxeio(a), true, a);
  for (const a of ['scripts/viewer.mjs', 'public/fortotis.js', 'public/v3/x.js'])
    assert.equal(epitrepetaiArxeio(a), false, a);
});

test('ADR-0003/ADR-0007: το πραγματικό όνομα έργου δεν βρίσκεται πουθενά στην ομάδα «όνομα» εκτός των ήδη γνωστών εξαιρέσεων', () => {
  assert.deepEqual(neoOnomaErgou(RIZA), []);
});

test('ADR-0003/ADR-0007: οι γνωστές εξαιρέσεις (GNOSTES_EXAIRESEIS) είναι ακριβώς ό,τι βρίσκει ο έλεγχος — καμία παλιά/μετακινημένη', () => {
  const vrethikan = vreToOnomaErgou(RIZA).map(({ arxeio, grammi }) => ({ arxeio, grammi }))
    .sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.grammi - b.grammi);
  const gnostes = [...GNOSTES_EXAIRESEIS].sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.grammi - b.grammi);
  assert.deepEqual(vrethikan, gnostes);
});

test('#629: ένα νέο πραγματικό όνομα έργου σε συνθετικό (προσωρινό) τεστ-κείμενο κοκκινίζει, το <ergo> όχι', () => {
  // Δεν γράφουμε πραγματικό αρχείο: ο έλεγχος πάνω στο ίδιο κείμενο (vreSeKeimeno) αρκεί για να αποδείξει ότι ο
  // σαρωτής διακρίνει «πραγματικό» από το σύμβολο «<ergo>» — αυτό ακριβώς ελέγχουν και τα δύο πρώτα τεστ παραπάνω.
  assert.notDeepEqual(vreSeKeimeno(`// node scripts/viewer.mjs ${PROEPILOGI}`), []);
  assert.deepEqual(vreSeKeimeno('// node scripts/viewer.mjs <ergo>'), []);
});
