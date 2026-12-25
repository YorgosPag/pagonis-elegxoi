// ADR-0003, ομάδα «sha»: κανένα καρφωμένο αποτύπωμα (git sha 40 ψηφίων ή sha256 64 ψηφίων) αρχείου του έργου
// μέσα σε αρχείο του git. Το sha της πηγής το υπολογίζει η εντολή που παράγει τα δεδομένα· ο κώδικας το συγκρίνει,
// δεν το κρατά. Επιτρέπονται μόνο:
// * συνθετικά: ένας χαρακτήρας επαναλαμβανόμενος ή η σειρά 0123456789abcdef·
// * γνωστά διανύσματα δοκιμής (sha256 του κενού και του «abc», FIPS 180-2), που το τεστ τα υπολογίζει και δεν τα γράφει·
// * φάκελοι με ρητό λόγο στον κατάλογο (κάρφωμα των actions σε SHA, αθροίσματα βιβλιοθηκών τρίτων, αρχεία που
//   παράγει εντολή και γράφουν το sha256 της πηγής τους, Κ-099· αυτά δηλώνουν στην πρώτη γραμμή «ΠΑΡΑΓΟΜΕΝΟ από»).
// Όπως κάνουν οι μεγάλες ομάδες με τα «magic values» (π.χ. κανόνες no-magic-numbers / secret scanning με allowlist):
// σάρωση μορφής, όχι λίστα τιμών, και κάθε εξαίρεση με λόγο.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RIZA = join(import.meta.dirname, '..', '..');
const HEX = /(?<![0-9A-Za-z])(?:[0-9a-fA-F]{64}|[0-9a-fA-F]{40})(?![0-9A-Za-z])/g;
const DIANYSMATA = new Set(['', 'abc'].map(k => createHash('sha256').update(k).digest('hex')));

/** Φάκελοι (πρόθεμα διαδρομής) με λόγο· το πρόθεμα του λόγου ως την άνω-κάτω τελεία είναι η κατηγορία. */
export const EXAIRESEIS = Object.freeze({
  '.github/': 'κάρφωμα: κάθε εξωτερικό action καρφώνεται σε SHA 40 ψηφίων (ΡΟΗ-01)',
  'public/v3/vendor/': 'τρίτων: αθροίσματα και κώδικας βιβλιοθηκών τρίτων, όπως ήρθαν',
  'public/v3/piges_kanonon.js': 'παραγόμενο: η εντολή scripts/piges_kanonon.mjs γράφει το sha256 κάθε πηγής του bim (ADR-0005, Κ-099)',
});
export const ANOTATO_EXAIRESEON = 3;

export function synthetiko(h) {
  const k = h.toLowerCase();
  return new Set(k).size === 1 || '0123456789abcdef'.repeat(4).startsWith(k) || DIANYSMATA.has(k);
}

/** Αποτυπώματα που δεν είναι συνθετικά, ανά αρχείο: [{arxeio, grammi, timi}]. */
export function apotypomata(arxeia) {
  const ev = [];
  for (const [arxeio, keimeno] of Object.entries(arxeia)) {
    keimeno.split('\n').forEach((g, i) => {
      for (const m of g.matchAll(HEX)) if (!synthetiko(m[0])) ev.push({ arxeio, grammi: i + 1, timi: m[0] });
    });
  }
  return ev;
}

/** Το αρχείο δηλώνει στην πρώτη γραμμή ότι το παράγει εντολή. */
export const dilonetaiParagomeno = k => /^\/\/ ΠΑΡΑΓΟΜΕΝΟ από /.test(k);
/** Κλειδί που τελειώνει σε «/» = φάκελος· αλλιώς ένα αρχείο, με ακριβή ισότητα (όχι γειτονικά ονόματα με το ίδιο πρόθεμα). */
export const exairetai = (arxeio, exaireseis) =>
  Object.keys(exaireseis).some(p => (p.endsWith('/') ? arxeio.startsWith(p) : arxeio === p));

function arxeiaGit() {
  const lista = execFileSync('git', ['ls-files'], { cwd: RIZA, encoding: 'utf8' }).split('\n').filter(Boolean);
  const arxeia = {};
  for (const a of lista) {
    if (/\.(?:png|jpe?g|gif|ico|webp|woff2?|ttf|pdf|glb|bin|zip)$/i.test(a)) continue;
    arxeia[a] = readFileSync(join(RIZA, a), 'utf8');
  }
  return arxeia;
}

test('ADR-0003 sha: βρίσκει αποτυπώματα 40 και 64 ψηφίων, όχι τα συνθετικά', () => {
  const a64 = 'c0ffee'.padEnd(64, '9a'), a40 = 'Deadbeef'.padEnd(40, '71');
  const keimeno = [
    `const sha = '${a64}';`,
    `git checkout ${a40}`,
    `x = '${'a'.repeat(64)}'; y = '${'0123456789abcdef'.repeat(3).slice(0, 40)}';`,
    `z = '${[...DIANYSMATA][1]}'; w = '${[...DIANYSMATA][0]}';`,
    `μακρύ ${a64}0 και ${a40.slice(1)} και x${a40}`,
  ].join('\n');
  assert.deepEqual(apotypomata({ 'a.mjs': keimeno }), [
    { arxeio: 'a.mjs', grammi: 1, timi: a64 },
    { arxeio: 'a.mjs', grammi: 2, timi: a40 },
  ]);
  assert.equal(synthetiko('7'.repeat(40)), true);
  assert.equal(synthetiko(a40), false);
  assert.equal(synthetiko([...DIANYSMATA][1].toUpperCase()), true, 'τα κεφαλαία δεν αλλάζουν την τιμή');
  assert.equal(exairetai('.github/workflows/x.yml', EXAIRESEIS), true);
  assert.equal(exairetai('scripts/.github/x', EXAIRESEIS), false);
  assert.equal(exairetai('public/v3/piges_kanonon.js', EXAIRESEIS), true);
  for (const geitonas of ['public/v3/piges_kanonon.json', 'public/v3/piges_kanonon.js.bak', 'public/v3/piges_kanonon.js2.mjs'])
    assert.equal(exairetai(geitonas, EXAIRESEIS), false, `${geitonas}: γειτονικό αρχείο, όχι εξαίρεση`);
  assert.equal(dilonetaiParagomeno('// ΠΑΡΑΓΟΜΕΝΟ από x.mjs\nconst a = 1;'), true);
  assert.equal(dilonetaiParagomeno('const a = 1;\n// ΠΑΡΑΓΟΜΕΝΟ από x.mjs'), false);
  assert.equal(dilonetaiParagomeno('// όχι ΠΑΡΑΓΟΜΕΝΟ από x.mjs'), false);
  assert.equal(dilonetaiParagomeno('// ΠΑΡΑΓΟΜΕΝΟ χωρίς εντολή'), false, 'η δήλωση λέει από ποια εντολή');
});

test('ADR-0003 sha: κανένα καρφωμένο αποτύπωμα στο repo εκτός των εξαιρέσεων', () => {
  const ev = apotypomata(arxeiaGit()).filter(e => !exairetai(e.arxeio, EXAIRESEIS));
  assert.deepEqual(ev.map(e => `${e.arxeio}:${e.grammi}`), [],
    'το sha της πηγής το υπολογίζει η εντολή που παράγει τα δεδομένα· ο κώδικας δεν το κρατά');
});

test('ADR-0003 sha: ο κατάλογος εξαιρέσεων έχει λόγο, ευρήματα και όριο', () => {
  const arxeia = arxeiaGit();
  const ev = apotypomata(arxeia);
  assert.ok(Object.keys(EXAIRESEIS).length <= ANOTATO_EXAIRESEON);
  for (const [p, logos] of Object.entries(EXAIRESEIS)) {
    assert.match(logos, /^(?:κάρφωμα|τρίτων|παραγόμενο): .{10,}/, `${p}: λείπει κατηγορία ή λόγος`);
    if (logos.startsWith('παραγόμενο:')) {
      assert.ok(dilonetaiParagomeno(arxeia[p] ?? ''), `${p}: παραγόμενο χωρίς δήλωση «ΠΑΡΑΓΟΜΕΝΟ από» στην πρώτη γραμμή`);
    }
    assert.ok(ev.some(e => e.arxeio.startsWith(p)), `${p}: δεν έχει πια ευρήματα· βγάλ' το από τον κατάλογο`);
  }
});
