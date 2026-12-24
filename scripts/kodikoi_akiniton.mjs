// ΑΔΡ-471-5 (ADR-0003/ADR-0007, #471 σημείο 5, ομάδα «ακίνητο», #629 Φάση 1): κανένας πραγματικός κωδικός ακινήτου
// (κτίριο × τύπος, π.χ. «A-DI-1.01») δεν ζει μέσα σε κώδικα ή τεστ — μόνο στο IFC του έργου (Κ-099). Παντού αλλού
// (τεστ, παραδείγματα σχολίων) χρησιμοποιείται ο συνθετικός κωδικός: κτίριο A→K, B→N, κάθε τύπος (DI, ME, KA, KX,
// TO) → QQ. Η νέα εντολή: `node scripts/kodikoi_akiniton.mjs`.
//
// Μερικός έλεγχος (docs/adr/README.md): οι ήδη γνωστές περιπτώσεις του πίνακα GNOSTES_EXAIRESEIS παρακάτω μένουν
// εκτός αυτού του ελέγχου· ο έλεγχος κοκκινίζει όμως σε ΚΑΘΕ άλλο (νέο ή μετακινημένο) πραγματικό κωδικό ακινήτου.
// Σε αντίθεση με το scripts/stathere_diadromes.mjs (το πρότυπο αυτού του αρχείου), το __tests__/ ΔΕΝ εξαιρείται:
// ο σκοπός εδώ είναι ακριβώς να μην περάσει πραγματικός κωδικός σε τεστ, όχι μόνο σε κώδικα παραγωγής.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA_KODIKA } from './rythmiseis.mjs';

/** Οι μόνοι πραγματικοί τύποι ακινήτου του έργου (Κ-099: μόνο το IFC είναι η πηγή τους). */
const TYPOI_AKINITOU = ['DI', 'ME', 'KA', 'KX', 'TO'];

/** Πραγματικός κωδικός ακινήτου: ένα γράμμα κτιρίου (λατινικό ή το ελληνικό ομόγραφό του, π.χ. το ελληνικό
 *  κεφαλαίο «Α» μοιάζει με το λατινικό «A») + παύλα + έναν από τους πραγματικούς τύπους, ακολουθούμενο από
 *  παύλα/αριθμό/κενό/τέλος γραμμής — όχι μέρος μεγαλύτερης λέξης (π.χ. όχι «ΠΡΟΜΕΤΟΧΗ»). Ο συνθετικός κωδικός
 *  (SYNTHETIKO_KTIRIO + SYNTHETIKO_TYPOS) δεν ταιριάζει ποτέ, αφού ο συνθετικός τύπος δεν είναι πραγματικός. */
const GRAMMA_KTIRIOU = String.raw`[A-Za-z\u0391-\u03A9\u03B1-\u03C9]`;
const KODIKOS_AKINITOU_PRAGMATIKOS = new RegExp(
  String.raw`(?<![\p{L}\p{N}])${GRAMMA_KTIRIOU}-(?:${TYPOI_AKINITOU.join('|')})(?=[-\s]|$)`,
  'u',
);

/** Συνθετικό πρόθεμα κτιρίου αντί του πραγματικού (#629 Φάση 1): A→K, B→N. */
export const SYNTHETIKO_KTIRIO = { A: 'K', B: 'N' };
/** Συνθετικός τύπος ακινήτου αντί DI/ME/KA/KX/TO (#629 Φάση 1). */
export const SYNTHETIKO_TYPOS = 'QQ';

const PARAGOMENA_PUBLIC = new Set(['public/index.html', 'public/meleti.html']);
/** Βιβλιοθήκη τρίτων, αντίγραφο byte προς byte στο public/ (ίδια σύμβαση ονόματος με scripts/sygxronismos.mjs). */
const VIVLIOTHIKI_TRITOU = /^elegxoi3d_three-.*\.js$/i;

/** Ήδη γνωστές, τεκμηριωμένες περιπτώσεις — καμία αυτή τη στιγμή (#629 Φάση 1 καθάρισε όλα τα __tests__/ και public/).
 *  Ο πίνακας είναι η λίστα ελέγχου: κάθε ΝΕΑ ή ΜΕΤΑΚΙΝΗΜΕΝΗ εμφάνιση πραγματικού κωδικού που δεν είναι εδώ κάνει το
 *  τεστ να κοκκινίσει. */
export const GNOSTES_EXAIRESEIS = [];

/** Αληθές αν το `{ arxeio, grammi }` είναι ήδη γνωστή εξαίρεση (GNOSTES_EXAIRESEIS). */
function einaiGnostiExairesi({ arxeio, grammi }) {
  return GNOSTES_EXAIRESEIS.some(e => e.arxeio === arxeio && e.grammi === grammi);
}

/** Αληθές αν η σχετική διαδρομή `arxeio` (με "/", όπως τη δίνει το git) εξαιρείται από τον έλεγχο κωδικών ακινήτου.
 *  Σκόπιμα ΔΕΝ εξαιρεί το __tests__/ (σε αντίθεση με το stathere_diadromes.mjs): εκεί ακριβώς πρέπει να μην υπάρχει
 *  πραγματικός κωδικός, μόνο ο συνθετικός. */
export function epitrepetaiArxeio(arxeio) {
  // Τα δύο παραγόμενα αρχεία διαβάζουν το πραγματικό IFC/τις πραγματικές μελέτες του έργου (Κ-099) — εκεί η
  // παρουσία πραγματικού κωδικού είναι αναμενόμενη, όχι καρφωμένη τιμή μέσα σε κώδικα.
  if (PARAGOMENA_PUBLIC.has(arxeio)) return true;
  if (arxeio.startsWith('public/') && VIVLIOTHIKI_TRITOU.test(arxeio.slice(arxeio.lastIndexOf('/') + 1))) return true;
  // Ο ίδιος ο σαρωτής: το παράδειγμα κωδικού στα σχόλιά του (τι ταιριάζει/εξαιρείται) δεν είναι καρφωμένη τιμή έργου.
  if (arxeio === 'scripts/kodikoi_akiniton.mjs') return true;
  return false;
}

/** Οι γραμμές του `keimeno` που έχουν πραγματικό κωδικό ακινήτου· [{ grammi, keimeno }], 1-based. */
export function vreSeKeimeno(keimeno) {
  const vrethikan = [];
  const grammes = keimeno.split(/\r?\n/);
  for (let i = 0; i < grammes.length; i++) {
    if (KODIKOS_AKINITOU_PRAGMATIKOS.test(grammes[i])) {
      vrethikan.push({ grammi: i + 1, keimeno: grammes[i].trim() });
    }
  }
  return vrethikan;
}

/** Όλοι οι πραγματικοί κωδικοί ακινήτου στα αρχεία του git (εκτός εξαιρέσεων). [{ arxeio, grammi, keimeno }]. */
export function vreSteousKodikousAkinitou(riza = RIZA_KODIKA) {
  const arxeia = execFileSync('git', ['ls-files'], { cwd: riza, encoding: 'utf8', windowsHide: true })
    .split('\n').filter(Boolean).filter(a => !epitrepetaiArxeio(a));
  const vrethikan = [];
  for (const arxeio of arxeia) {
    let keimeno;
    try { keimeno = readFileSync(join(riza, arxeio), 'utf8'); } catch { continue; } // π.χ. δυαδικό αρχείο
    for (const v of vreSeKeimeno(keimeno)) vrethikan.push({ arxeio, ...v });
  }
  return vrethikan;
}

/** Νέοι (όχι ήδη γνωστοί) πραγματικοί κωδικοί ακινήτου· αυτοί κάνουν τον έλεγχο να κοκκινίσει. */
export function neoiKodikoiAkinitou(riza = RIZA_KODIKA) {
  return vreSteousKodikousAkinitou(riza).filter(v => !einaiGnostiExairesi(v));
}

if (import.meta.url === `file://${process.argv[1]?.replaceAll('\\', '/')}` || process.argv[1]?.endsWith('kodikoi_akiniton.mjs')) {
  const vrethikan = neoiKodikoiAkinitou();
  if (vrethikan.length === 0) {
    console.log('✓ κανένας νέος πραγματικός κωδικός ακινήτου εκτός γνωστών εξαιρέσεων (ADR-0003/ADR-0007)');
  } else {
    for (const { arxeio, grammi, keimeno } of vrethikan) console.error(`${arxeio}:${grammi}: ${keimeno}`);
    const paradeigmata = Object.values(SYNTHETIKO_KTIRIO).map(k => `${k}-${SYNTHETIKO_TYPOS}-…`).join(', ');
    console.error(`\n${vrethikan.length} νέος(οι) πραγματικός(οί) κωδικός(οί) ακινήτου· χρησιμοποίησε τον συνθετικό (${paradeigmata}), όχι πραγματική τιμή έργου (ADR-0003/ADR-0007, Κ-099).`);
    process.exit(1);
  }
}
