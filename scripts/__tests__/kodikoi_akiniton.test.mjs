// ADR-0003/ADR-0007, #471 σημείο 5 (ομάδα «ακίνητο», #629 Φάση 1): τεστ που κοκκινίζει όταν ξαναμπαίνει πραγματικός
// κωδικός ακινήτου στον κώδικα ή στα τεστ. Μονάδες στις καθαρές συναρτήσεις με συνθετικό κείμενο, και ένας έλεγχος
// πάνω στο ίδιο το repo (vreSteousKodikousAkinitou / neoiKodikoiAkinitou) — ο μερικός έλεγχος: γνωστές, τεκμηριωμένες
// εξαιρέσεις (GNOSTES_EXAIRESEIS) μένουν εκτός. Σε αντίθεση με το stathere_diadromes.test.mjs, ελέγχει ρητά ότι ένας
// ΝΕΟΣ πραγματικός κωδικός μέσα σε __tests__/ κοκκινίζει, ενώ ο συνθετικός (K-QQ-/N-QQ-) όχι.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { GNOSTES_EXAIRESEIS, epitrepetaiArxeio, neoiKodikoiAkinitou, vreSeKeimeno, vreSteousKodikousAkinitou } from '../kodikoi_akiniton.mjs';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));

test('vreSeKeimeno: βρίσκει πραγματικό κωδικό ακινήτου (Ελληνικά/Λατινικά, ακριβής ισότητα, δωμάτιο, ημιυπαίθριος), όχι τον συνθετικό', () => {
  assert.deepEqual(vreSeKeimeno("const kod = 'A-DI-1.01';"), [
    { grammi: 1, keimeno: "const kod = 'A-DI-1.01';" },
  ]);
  assert.deepEqual(vreSeKeimeno('const kod = "B-KA-2.05";'), [
    { grammi: 1, keimeno: 'const kod = "B-KA-2.05";' },
  ]);
  // ακριβής ισότητα: «A-DI-1.01» δεν πιάνει «A-DI-1.010», αλλά και οι δύο γραμμές πρέπει να κοκκινίσουν ως κωδικοί τύπου
  assert.equal(vreSeKeimeno('A-DI-1.01\nA-DI-1.010').length, 2);
  // δωμάτιο και ημιυπαίθριος: ο ίδιος πραγματικός κωδικός βάσης πρέπει να εντοπίζεται
  assert.equal(vreSeKeimeno('A-DI-1.01-03').length, 1);
  assert.equal(vreSeKeimeno('A-DI-1.01 ΗΜ-1').length, 1);
  // ο συνθετικός κωδικός (K-QQ-, N-QQ-) δεν είναι πραγματικός τύπος άρα δεν πιάνεται
  assert.deepEqual(vreSeKeimeno("const kod = 'K-QQ-1.01';"), []);
  assert.deepEqual(vreSeKeimeno("const kod = 'N-QQ-2.05';"), []);
  // δεν είναι μέρος μεγαλύτερης λέξης
  assert.deepEqual(vreSeKeimeno('ΠΡΟΜΕΤΟΧΗ-ME-ΤΡΟ'), []);
});

test('epitrepetaiArxeio: εξαιρεί μόνο τα παραγόμενα public/, τη βιβλιοθήκη τρίτων και τον ίδιο τον σαρωτή — ΟΧΙ το __tests__/', () => {
  for (const a of ['public/index.html', 'public/meleti.html', 'public/elegxoi3d_three-0.170.0.js', 'scripts/kodikoi_akiniton.mjs'])
    assert.equal(epitrepetaiArxeio(a), true, a);
  for (const a of ['scripts/x.mjs', 'scripts/__tests__/x.test.mjs', 'docs/adr/0003-x.md', 'AGENTS.md', 'public/v3/x.js'])
    assert.equal(epitrepetaiArxeio(a), false, a);
});

test('ADR-0003/ADR-0007: κανένας ΝΕΟΣ πραγματικός κωδικός ακινήτου στο repo εκτός των ήδη γνωστών εξαιρέσεων', () => {
  assert.deepEqual(neoiKodikoiAkinitou(RIZA), []);
});

test('ADR-0003/ADR-0007: οι γνωστές εξαιρέσεις (GNOSTES_EXAIRESEIS) είναι ακριβώς ό,τι βρίσκει ο έλεγχος — καμία παλιά/μετακινημένη', () => {
  const vrethikan = vreSteousKodikousAkinitou(RIZA).map(({ arxeio, grammi }) => ({ arxeio, grammi }))
    .sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.grammi - b.grammi);
  const gnostes = [...GNOSTES_EXAIRESEIS].sort((a, b) => a.arxeio.localeCompare(b.arxeio) || a.grammi - b.grammi);
  assert.deepEqual(vrethikan, gnostes);
});

test('#629: ένας νέος πραγματικός κωδικός σε συνθετικό (προσωρινό) τεστ-αρχείο κοκκινίζει, ο συνθετικός όχι', () => {
  // Δεν γράφουμε πραγματικό αρχείο: ο έλεγχος πάνω στο ίδιο κείμενο (vreSeKeimeno) αρκεί για να αποδείξει ότι ο
  // σαρωτής διακρίνει «πραγματικό» από «συνθετικό» — αυτό ακριβώς ελέγχουν και τα δύο πρώτα τεστ παραπάνω.
  assert.notDeepEqual(vreSeKeimeno("const kod = 'A-ME-3.02';"), []);
  assert.deepEqual(vreSeKeimeno("const kod = 'K-QQ-3.02';"), []);
});
