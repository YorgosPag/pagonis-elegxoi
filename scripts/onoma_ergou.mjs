// ΑΔΡ-471-5 (ADR-0003/ADR-0007, #471 σημείο 5, ομάδα «όνομα», #629 Φάση 2): το πραγματικό όνομα έργου δεν ζει μέσα
// σε κώδικα — η μία πηγή είναι το PROEPILOGI του public/proepilogi.js (ΠΗΓΗ-01, Twelve-Factor App III. Config).
// Παντού αλλού (κώδικας, σχόλια, τεκμηρίωση) χρησιμοποιείται το σύμβολο <ergo>· στα τεστ συνθετικό όνομα («dokimi») ή,
// όπου η σελίδα ανοίγει χωρίς ?ergo=, το ίδιο το PROEPILOGI με import. Η εντολή: `node scripts/onoma_ergou.mjs`.
//
// Μερικός έλεγχος (docs/adr/README.md): οι ήδη γνωστές περιπτώσεις του πίνακα GNOSTES_EXAIRESEIS παρακάτω μένουν
// εκτός αυτού του ελέγχου· ο έλεγχος κοκκινίζει όμως σε ΚΑΘΕ άλλη (νέα ή μετακινημένη) εμφάνιση του πραγματικού
// ονόματος έργου εκτός της μίας επιτρεπόμενης θέσης του (public/proepilogi.js).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA_KODIKA } from './rythmiseis.mjs';
import { PROEPILOGI } from '../public/proepilogi.js';

/** Η μία επιτρεπόμενη θέση του πραγματικού ονόματος έργου (ΠΗΓΗ-01): η ρύθμιση που διαβάζει το public/fortotis.js. */
const DIKI_RYTHMISI = 'public/proepilogi.js';
const PARAGOMENA_PUBLIC = new Set(['public/index.html', 'public/meleti.html']);
/** Βιβλιοθήκη τρίτων, αντίγραφο byte προς byte στο public/ (ίδια σύμβαση ονόματος με scripts/sygxronismos.mjs). */
const VIVLIOTHIKI_TRITOU = /^elegxoi3d_three-.*\.js$/i;

const DRAPETEYSI_REGEX = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Πραγματικό όνομα έργου ως ακριβής λέξη (όχι μέρος μεγαλύτερης λέξης), όπως στο public/proepilogi.js. */
const ONOMA_ERGOU_PRAGMATIKO = new RegExp(
  String.raw`(?<![\p{L}\p{N}_])${DRAPETEYSI_REGEX(PROEPILOGI)}(?![\p{L}\p{N}_])`,
  'u',
);

/** Ήδη γνωστές, τεκμηριωμένες περιπτώσεις — καμία αυτή τη στιγμή (#629 Φάση 2 καθάρισε όλα τα scripts/*.mjs και
 *  public/*.js). Ο πίνακας είναι η λίστα ελέγχου: κάθε ΝΕΑ ή ΜΕΤΑΚΙΝΗΜΕΝΗ εμφάνιση που δεν είναι εδώ κάνει το τεστ
 *  να κοκκινίσει. */
export const GNOSTES_EXAIRESEIS = [];

/** Ολόκληρα αρχεία που περιμένουν καθάρισμα, με τον λόγο. Χωρίς αριθμούς γραμμών, γιατί τα αλλάζουν ανοιχτά PR. Μόνο
 *  μικραίνει: αρχείο που καθαρίστηκε πρέπει να φύγει από εδώ (το ελέγχει το τεστ). */
export const EKKREMI_ARXEIA = Object.freeze({
  'scripts/__tests__/gefyra_thematon.test.mjs': 'το αλλάζουν ανοιχτά PR της γέφυρας θεμάτων· καθαρίζεται μετά το merge τους',
  'scripts/__tests__/gefyra_nima.test.mjs': 'μαζί με το gefyra_thematon.test.mjs',
});

/** Αληθές αν το `{ arxeio, grammi }` είναι ήδη γνωστή εξαίρεση (GNOSTES_EXAIRESEIS). */
function einaiGnostiExairesi({ arxeio, grammi }) {
  return GNOSTES_EXAIRESEIS.some(e => e.arxeio === arxeio && e.grammi === grammi);
}

/** Αληθές αν η σχετική διαδρομή `arxeio` (με "/", όπως τη δίνει το git) εξαιρείται από τον έλεγχο ονόματος έργου. */
export function epitrepetaiArxeio(arxeio) {
  // Η μία επιτρεπόμενη θέση του πραγματικού ονόματος (ΠΗΓΗ-01)· κάθε άλλη θέση το διαβάζει από εκεί.
  if (arxeio === DIKI_RYTHMISI) return true;
  // Τα δύο παραγόμενα αρχεία διαβάζουν το πραγματικό IFC/τις πραγματικές μελέτες του έργου (Κ-099).
  if (PARAGOMENA_PUBLIC.has(arxeio)) return true;
  if (arxeio.startsWith('public/') && VIVLIOTHIKI_TRITOU.test(arxeio.slice(arxeio.lastIndexOf('/') + 1))) return true;
  // Βιβλιοθήκη τρίτων αντιγραμμένη ως έχει στο public/v3/vendor/ (three.js κ.λπ.): δεν είναι κώδικας του έργου.
  if (arxeio.startsWith('public/v3/vendor/')) return true;
  // Ο ίδιος ο σαρωτής: το παράδειγμα στα σχόλιά του δεν είναι καρφωμένη τιμή έργου (βλ. πιο πάνω, μέσω import).
  if (arxeio === 'scripts/onoma_ergou.mjs') return true;
  return false;
}

/** Αληθές αν το `arxeio` ανήκει στην ομάδα «όνομα»: κάθε .mjs του scripts/ μαζί με τα τεστ, κάθε .js / .html του
 *  public/ και κάθε κείμενο .md. */
export function stoxosSarosisOnomatosErgou(arxeio) {
  return /^scripts\/.+\.mjs$/.test(arxeio) || /^public\/.+\.(?:js|html)$/.test(arxeio) || arxeio.endsWith('.md');
}

/** Οι γραμμές του `keimeno` που έχουν το πραγματικό όνομα έργου· [{ grammi, keimeno }], 1-based. */
export function vreSeKeimeno(keimeno) {
  const vrethikan = [];
  const grammes = keimeno.split(/\r?\n/);
  for (let i = 0; i < grammes.length; i++) {
    if (ONOMA_ERGOU_PRAGMATIKO.test(grammes[i])) {
      vrethikan.push({ grammi: i + 1, keimeno: grammes[i].trim() });
    }
  }
  return vrethikan;
}

/** Όλες οι εμφανίσεις του πραγματικού ονόματος έργου στα αρχεία της ομάδας (εκτός εξαιρέσεων). */
export function vreToOnomaErgou(riza = RIZA_KODIKA) {
  const arxeia = execFileSync('git', ['ls-files'], { cwd: riza, encoding: 'utf8', windowsHide: true })
    .split('\n').filter(Boolean).filter(stoxosSarosisOnomatosErgou).filter(a => !epitrepetaiArxeio(a));
  const vrethikan = [];
  for (const arxeio of arxeia) {
    let keimeno;
    try { keimeno = readFileSync(join(riza, arxeio), 'utf8'); } catch { continue; } // π.χ. δυαδικό αρχείο
    for (const v of vreSeKeimeno(keimeno)) vrethikan.push({ arxeio, ...v });
  }
  return vrethikan;
}

/** Νέες (όχι ήδη γνωστές) εμφανίσεις· αυτές κάνουν τον έλεγχο να κοκκινίσει. */
export function neoOnomaErgou(riza = RIZA_KODIKA) {
  return vreToOnomaErgou(riza).filter(v => !einaiGnostiExairesi(v) && !Object.hasOwn(EKKREMI_ARXEIA, v.arxeio));
}

if (import.meta.url === `file://${process.argv[1]?.replaceAll('\\', '/')}` || process.argv[1]?.endsWith('onoma_ergou.mjs')) {
  const vrethikan = neoOnomaErgou();
  if (vrethikan.length === 0) {
    console.log('✓ το πραγματικό όνομα έργου δεν βρέθηκε εκτός του public/proepilogi.js (ADR-0003/ADR-0007)');
  } else {
    for (const { arxeio, grammi, keimeno } of vrethikan) console.error(`${arxeio}:${grammi}: ${keimeno}`);
    console.error(`\n${vrethikan.length} νέα(ες) εμφάνιση(εις) του πραγματικού ονόματος έργου· χρησιμοποίησε το <ergo> (ADR-0003/ADR-0007, ΠΗΓΗ-01).`);
    process.exit(1);
  }
}
