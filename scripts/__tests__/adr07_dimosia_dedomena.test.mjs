// ADR-0007: το repo είναι δημόσιο, άρα κανένα αρχείο του git δεν γράφει πού ζουν τα δεδομένα του έργου στο γραφείο.
// Το τεστ σαρώνει όλα τα αρχεία κειμένου του git για ΜΟΡΦΕΣ διαδρομής, ποτέ για ονόματα (το ίδιο το τεστ δεν περιέχει
// κανένα στοιχείο έργου):
// * κοινόχρηστος φάκελος σε δίσκο ή διακομιστή (`<γράμμα>:\Shared\…`, `\\<διακομιστής>\Shared\…`)·
// * φάκελος `_CLAUDE` κάτω από φάκελο δίσκου (`<γράμμα>:\…\_CLAUDE`)·
// * φάκελος `ΕΡΓΑ` σε διαδρομή δίσκου.
// Οι διαδρομές του έργου ζουν στο config.json (εκτός git). Εξαιρέσεις μόνο στον κατάλογο EXAIRESEIS, με λόγο και με
// ακριβή αριθμό ευρημάτων, ώστε μια νέα διαδρομή στο ίδιο αρχείο να κοκκινίζει. Όπως κάνουν οι μεγάλες ομάδες με
// τα secret scanners (gitleaks / GitHub secret scanning): κανόνες μορφής και allowlist ανά αρχείο με αιτιολόγηση.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RIZA = join(import.meta.dirname, '..', '..');

/** Μορφές διαδρομής που δείχνουν δεδομένα του γραφείου. Ο διαχωριστής: `\`, `\\` (μέσα σε συμβολοσειρά) ή `/`. */
const S = String.raw`(?:\\{1,2}|/)`;
export const MORFES = Object.freeze({
  koinoxristos: new RegExp(String.raw`(?<![A-Za-z0-9])[A-Za-z]:${S}+Shared${S}|(?:^|[\s'"\`(])\\{2,4}[\w.-]+${S}+Shared${S}`, 'i'),
  claude: new RegExp(String.raw`(?<![A-Za-z0-9])[A-Za-z]:${S}[^\s'"\`]*?${S}+_CLAUDE(?![\w])`),
  erga: new RegExp(String.raw`(?<![A-Za-z0-9])[A-Za-z]:${S}[^\s'"\`]*?${S}*ΕΡΓΑ${S}`),
});

/** Κατάλογος εξαιρέσεων {αρχείο: {logos, eyrimata}}. Ο λόγος αρχίζει με «συνθετικό: »· τα ευρήματα είναι ακριβή. */
export const EXAIRESEIS = Object.freeze({
  'scripts/__tests__/v3_eggrafa_stoixeiou.test.mjs': Object.freeze({
    logos: 'συνθετικό: ελέγχει ότι η σελίδα απορρίπτει τοπική διαδρομή αρχείου ως σύνδεσμο',
    eyrimata: 3,
  }),
});
const ANOTATO_EXAIRESEON = 1;

/** Αρχεία που δεν σαρώνονται: βιβλιοθήκες τρίτων αντιγραμμένες ως έχουν και δυαδικά. */
const EKTOS = /^public\/v3\/vendor\/|\.(?:png|jpe?g|gif|ico|webp|woff2?|ttf|otf|pdf|zip|glb|gltf|bin)$/i;

/** Ευρήματα ενός κειμένου: [{ grammi, morfi }], 1-based, μία φορά ανά γραμμή και μορφή. */
export const vreSeKeimeno = keimeno => keimeno.split(/\r?\n/).flatMap((l, i) =>
  Object.entries(MORFES).filter(([, re]) => re.test(l)).map(([morfi]) => ({ grammi: i + 1, morfi })));

/** Παραβάσεις: αρχεία (όνομα → κείμενο) με ευρήματα, εκτός αν ο κατάλογος έχει ακριβώς τόσα ευρήματα για αυτό. */
export function paravaseis(arxeia, exaireseis = EXAIRESEIS) {
  return Object.entries(arxeia).flatMap(([arxeio, keimeno]) => {
    const ev = vreSeKeimeno(keimeno);
    if (!ev.length || ev.length === exaireseis[arxeio]?.eyrimata) return [];
    return [{ arxeio, eyrimata: ev.length, grammes: ev.map(e => e.grammi) }];
  }).sort((a, b) => a.arxeio.localeCompare(b.arxeio));
}

const arxeiaGit = () => Object.fromEntries(
  execFileSync('git', ['ls-files', '-z'], { cwd: RIZA, encoding: 'utf8' }).split('\0')
    .filter(f => f && !EKTOS.test(f))
    .map(f => { try { return [f, readFileSync(join(RIZA, f), 'utf8')]; } catch { return null; } })
    .filter(Boolean));

// Συνθετικές διαδρομές, φτιαγμένες με συνένωση ώστε το ίδιο το τεστ να μην ταιριάζει με τις μορφές του.
const D = 'X:';
const synth = (...m) => m.join('\\');

test('vreSeKeimeno: πιάνει κάθε μορφή, με κάθε διαχωριστή', () => {
  const periptoseis = [
    [synth(D, 'Shared', 'fakelos', 'a.pdf'), 'koinoxristos'],
    [`'${synth(D, '', 'Shared', '', 'a.pdf')}'`, 'koinoxristos'],
    [`${D}/Shared/a.pdf`, 'koinoxristos'],
    [`${D}/shared/a.pdf`, 'koinoxristos'],
    [` ${synth('', '', 'diakomistis', 'Shared', 'a.pdf')}`, 'koinoxristos'],
    [synth(D, 'fakelos', 'ypofakelos', '_CLAUDE', 'a.md'), 'claude'],
    [`${D}/fakelos/_CLAUDE`, 'claude'],
    [synth(D, 'fakelos', 'ΕΡΓΑ', 'ergo'), 'erga'],
  ];
  for (const [k, morfi] of periptoseis) assert.deepEqual(vreSeKeimeno(k), [{ grammi: 1, morfi }], k);
  assert.deepEqual(vreSeKeimeno(`a\n${synth(D, 'Shared', 'x')}\nb`), [{ grammi: 2, morfi: 'koinoxristos' }]);
});

test('vreSeKeimeno: δεν πιάνει σχετικές διαδρομές, τη λέξη μόνη της ή διαδρομές του repo', () => {
  for (const k of ['_CLAUDE/ΥΦΟΣ/a.css', 'ο φάκελος _CLAUDE του έργου', 'Shared/a.pdf', 'ΕΡΓΑ και μελέτες',
    `${D}/_CLAUDE/a.md`, synth(D, 'pagonis-elegxoi', 'scripts'), 'https://example.org/Shared/a', `${D}/SharedX/a`,
    `${D}/fakelos/_CLAUDEX`, 'ABC:/Shared/a', synth(D, 'fakelos', 'ΕΡΓΑΣΙΕΣ', 'a')]) assert.deepEqual(vreSeKeimeno(k), [], k);
});

test('paravaseis: εξαίρεση μόνο με ακριβή αριθμό ευρημάτων', () => {
  const k = synth(D, 'Shared', 'a.pdf');
  const ex = { 'a.mjs': { logos: 'συνθετικό: δοκιμή δοκιμή δοκιμή', eyrimata: 1 } };
  assert.deepEqual(paravaseis({ 'a.mjs': k }, ex), []);
  assert.deepEqual(paravaseis({ 'a.mjs': `${k}\n${k}` }, ex), [{ arxeio: 'a.mjs', eyrimata: 2, grammes: [1, 2] }]);
  assert.deepEqual(paravaseis({ 'a.mjs': k }, { 'a.mjs': { ...ex['a.mjs'], eyrimata: 2 } }),
    [{ arxeio: 'a.mjs', eyrimata: 1, grammes: [1] }], 'λιγότερα ευρήματα: ο κατάλογος θέλει ενημέρωση');
  assert.deepEqual(paravaseis({ 'b.mjs': k, 'a.mjs': 'x' }, ex), [{ arxeio: 'b.mjs', eyrimata: 1, grammes: [1] }]);
});

test('αρχεία του git: καμία διαδρομή δεδομένων του γραφείου εκτός καταλόγου', () => {
  const arxeia = arxeiaGit();
  assert.ok(Object.hasOwn(arxeia, 'docs/adr/0007-dimosia-repos-synthetika-dedomena.md'), 'η σάρωση βλέπει το repo');
  assert.deepEqual(paravaseis(arxeia), [],
    'διαδρομή δεδομένων του γραφείου σε δημόσιο αρχείο: διάβασέ τη από το config.json ή γράψε συνθετική (ADR-0007)');
});

test('κατάλογος εξαιρέσεων: λόγος, υπαρκτό αρχείο με ευρήματα, δεν μεγαλώνει χωρίς απόφαση', () => {
  const arxeia = arxeiaGit();
  for (const [arxeio, { logos, eyrimata }] of Object.entries(EXAIRESEIS)) {
    assert.ok(logos.startsWith('συνθετικό: ') && logos.length >= 30, `${arxeio}: ο λόγος αρχίζει με «συνθετικό: » και εξηγεί`);
    assert.ok(Object.hasOwn(arxeia, arxeio), `${arxeio}: δεν υπάρχει πια, βγάλ' το από τον κατάλογο`);
    assert.equal(vreSeKeimeno(arxeia[arxeio]).length, eyrimata, `${arxeio}: άλλαξε ο αριθμός ευρημάτων`);
  }
  assert.ok(Object.keys(EXAIRESEIS).length <= ANOTATO_EXAIRESEON, 'ο κατάλογος μεγάλωσε: θέλει απόφαση (ADR-0007)');
});
