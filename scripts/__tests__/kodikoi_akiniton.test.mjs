// ADR-0003/ADR-0007, #471 σημείο 5 (ομάδα «ακίνητο», #629 Φάση 1): τεστ που κοκκινίζει όταν ξαναμπαίνει πραγματικός
// κωδικός ακινήτου στον κώδικα ή στα τεστ. Μονάδες στις καθαρές συναρτήσεις με συνθετικό κείμενο, και ένας έλεγχος
// πάνω στο ίδιο το repo (vreSteousKodikousAkinitou / neoiKodikoiAkinitou) — ο μερικός έλεγχος: γνωστές, τεκμηριωμένες
// εξαιρέσεις (GNOSTES_EXAIRESEIS) μένουν εκτός. Σε αντίθεση με το stathere_diadromes.test.mjs, ελέγχει ρητά ότι ένας
// ΝΕΟΣ πραγματικός κωδικός μέσα σε __tests__/ κοκκινίζει, ενώ ο συνθετικός όχι.
//
// Το ίδιο το __tests__/ ΔΕΝ εξαιρείται από τον σαρωτή (βλ. kodikoi_akiniton.mjs), άρα αυτό το αρχείο δεν γράφει ποτέ
// πραγματικό κωδικό ως συνεχόμενο literal στην πηγή του: τους χτίζει από κομμάτια (πρόθεμα + παύλα + τύπος) ώστε να
// υπάρχουν μόνο σε runtime strings, ποτέ στο ίδιο το κείμενο της πηγής.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  GNOSTES_EXAIRESEIS,
  SYNTHETIKO_KTIRIO,
  SYNTHETIKO_TYPOS,
  epitrepetaiArxeio,
  neoiKodikoiAkinitou,
  vreSeKeimeno,
  vreSteousKodikousAkinitou,
} from '../kodikoi_akiniton.mjs';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));

/** Χτίζει έναν πραγματικό κωδικό ακινήτου (κτίριο + τύπος + μονάδα) από κομμάτια, για να μην υπάρχει ο ίδιος ο
 *  πραγματικός κωδικός ως συνεχόμενο literal στην πηγή αυτού του αρχείου (βλ. σχόλιο στην κορυφή). */
const pragmatikos = (ktirio, typos, monada) => `${ktirio}-${typos}-${monada}`;
/** Το συνθετικό αντίστοιχο ενός κτιρίου (SYNTHETIKO_KTIRIO/SYNTHETIKO_TYPOS του ίδιου του σαρωτή). */
const synthetikos = (ktirio, monada) => `${SYNTHETIKO_KTIRIO[ktirio]}-${SYNTHETIKO_TYPOS}-${monada}`;
/** Το ελληνικό κεφαλαίο ομόγραφο ενός λατινικού γράμματος κτιρίου (π.χ. το ελληνικό Alpha μοιάζει με το λατινικό A). */
const ellinikoOmografo = { A: '\u0391', B: '\u0392' };

test('vreSeKeimeno: βρίσκει πραγματικό κωδικό ακινήτου (λατινικό ή ελληνικό ομόγραφο κτιρίου, ακριβής ισότητα, δωμάτιο, ημιυπαίθριος), όχι τον συνθετικό', () => {
  const kodA = pragmatikos('A', 'DI', '1.01');
  const kodB = pragmatikos('B', 'KA', '2.05');
  assert.deepEqual(vreSeKeimeno(`const kod = '${kodA}';`), [
    { grammi: 1, keimeno: `const kod = '${kodA}';` },
  ]);
  assert.deepEqual(vreSeKeimeno(`const kod = "${kodB}";`), [
    { grammi: 1, keimeno: `const kod = "${kodB}";` },
  ]);
  // ακριβής ισότητα: ο κωδικός βάσης δεν μπερδεύεται με μια μεγαλύτερη μονάδα με το ίδιο πρόθεμα, αλλά και οι δύο
  // γραμμές πρέπει να κοκκινίσουν ως κωδικοί τύπου
  assert.equal(vreSeKeimeno(`${kodA}\n${pragmatikos('A', 'DI', '1.010')}`).length, 2);
  // δωμάτιο και ημιυπαίθριος: ο ίδιος πραγματικός κωδικός βάσης πρέπει να εντοπίζεται
  assert.equal(vreSeKeimeno(`${kodA}-03`).length, 1);
  assert.equal(vreSeKeimeno(`${kodA} ΗΜ-1`).length, 1);
  // το ελληνικό ομόγραφο του γράμματος κτιρίου (π.χ. ελληνικό κεφαλαίο αντί λατινικού) πιάνεται το ίδιο
  assert.equal(vreSeKeimeno(`${ellinikoOmografo.A}-DI-1.01`).length, 1);
  // ο συνθετικός κωδικός δεν είναι πραγματικός τύπος άρα δεν πιάνεται
  assert.deepEqual(vreSeKeimeno(`const kod = '${synthetikos('A', '1.01')}';`), []);
  assert.deepEqual(vreSeKeimeno(`const kod = '${synthetikos('B', '2.05')}';`), []);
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

test('#629: ένας νέος πραγματικός κωδικός σε συνθετικό (προσωρινό) τεστ-κείμενο κοκκινίζει, ο συνθετικός όχι', () => {
  // Δεν γράφουμε πραγματικό αρχείο: ο έλεγχος πάνω στο ίδιο κείμενο (vreSeKeimeno) αρκεί για να αποδείξει ότι ο
  // σαρωτής διακρίνει «πραγματικό» από «συνθετικό» — αυτό ακριβώς ελέγχουν και τα δύο πρώτα τεστ παραπάνω.
  assert.notDeepEqual(vreSeKeimeno(`const kod = '${pragmatikos('A', 'ME', '3.02')}';`), []);
  assert.deepEqual(vreSeKeimeno(`const kod = '${synthetikos('A', '3.02')}';`), []);
});
