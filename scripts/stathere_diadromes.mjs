// ΑΔΡ-471-5 (ADR-0003, #471 σημείο 5, ομάδα «διαδρομή»): καμία πλήρης διαδρομή δίσκου (Windows ή δικτύου) δεν ζει
// καρφωμένη μέσα σε κώδικα — μόνο στις ρυθμίσεις του έργου (ADR-0012) ή σε συνθετικά τεστ. Εξαιρούνται οι περιοχές όπου
// τέτοια διαδρομή είναι τεκμηρίωση της σταθερής σύμβασης των λωρίδων (AGENTS.md, README.md, docs/), συνθετικά δεδομένα
// τεστ (__tests__/), το πρότυπο ρυθμίσεων (έχει δικό του τεστ, ADR-0012) και τα παραγόμενα/καρφωμένα αρχεία (public/
// index.html & meleti.html, .github/ με SHA, vendor/). Η νέα εντολή: `node scripts/stathere_diadromes.mjs`.
//
// Μερικός έλεγχος (docs/adr/README.md): οι ήδη γνωστές περιπτώσεις του πίνακα GNOSTES_EXAIRESEIS παρακάτω είναι κείμενο
// οδηγιών/αναφοράς προς τη σταθερή, τεκμηριωμένη σύμβαση των λωρίδων του AGENTS.md (όχι τιμή συγκεκριμένου έργου) και
// μένουν εκτός αυτού του PR· ο έλεγχος κοκκινίζει όμως σε ΚΑΘΕ άλλη (νέα ή μετακινημένη) καρφωμένη διαδρομή.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA_KODIKA } from './rythmiseis.mjs';

/** Πλήρης διαδρομή δίσκου Windows (`C:\…`, `C:/…`)· όχι URL (https://, http://…) χάρη στο \b πριν το γράμμα, ούτε
 *  διαφυγή regex όπως `\d:\d` (π.χ. ώρα ISO) χάρη στο (?<!\\) — εκεί το γράμμα έρχεται μετά από ανάστροφη κάθετο. */
const DIADROMI_WINDOWS = /(?<!\\)\b[A-Za-z]:[\\/]/;
/** Διαδρομή δικτύου (`\\υπολογιστής\μερίδιο…`)· το όνομα υπολογιστή θέλει τουλάχιστον ένα γράμμα/ψηφίο/τελεία/παύλα,
 *  ώστε να μην ταιριάζει σε διπλή ανάστροφη κάθετο μέσα σε (απο)διαφυγή JSON/regex (π.χ. `"\\/(jpeg|webp)…\\/"`). */
const DIADROMI_DIKTYOU = /\\\\[A-Za-z0-9_.-]+\\[A-Za-z0-9_.$-]/;
/** Βιβλιοθήκη τρίτων, αντίγραφο byte προς byte στο public/ (ίδια σύμβαση ονόματος με scripts/sygxronismos.mjs). */
const VIVLIOTHIKI_TRITOU = /^elegxoi3d_three-.*\.js$/i;

const PARAGOMENA_PUBLIC = new Set(['public/index.html', 'public/meleti.html']);

/** Ήδη γνωστές, τεκμηριωμένες αναφορές στη σταθερή σύμβαση των λωρίδων (AGENTS.md ΡΟΗ-02: `C:\pagonis-bim` = Α,
 *  `C:\pagonis-elegxoi` = Β) μέσα σε κείμενο οδηγιών/αναφοράς προς πράκτορα ή άνθρωπο — όχι τιμή συγκεκριμένου έργου,
 *  άρα όχι «σταθερή τιμή» του ADR-0003. Μένουν εκτός αυτού του PR (ένα PR ανά ομάδα, #471)· ο πίνακας είναι η λίστα
 *  ελέγχου: κάθε ΝΕΑ ή ΜΕΤΑΚΙΝΗΜΕΝΗ καρφωμένη διαδρομή που δεν είναι εδώ κάνει το τεστ να κοκκινίσει.
 *  Ταιριάζει με αρχείο + το ίδιο το κείμενο της γραμμής (χωρίς κενά στην αρχή/τέλος), όχι με αριθμό γραμμής (#617):
 *  ένα PR που προσθέτει/σβήνει γραμμή πιο πάνω στο ίδιο αρχείο δεν μετακινεί την εξαίρεση. */
export const GNOSTES_EXAIRESEIS = [
  { arxeio: 'scripts/lorides.mjs', keimeno: "const SC = 'C:\\\\pagonis-elegxoi\\\\scripts';" },
  { arxeio: 'scripts/lorides.mjs', keimeno: "'Κάνε ΤΩΡΑ το πρώτο που ισχύει (κανόνες: C:\\\\pagonis-elegxoi\\\\AGENTS.md, ΡΟΗ-03 και ΕΡΩΤ-01):'," },
  { arxeio: 'scripts/sygxronismos.mjs', keimeno: "`Αυτόματο ανέβασμα ελέγχων στο https://pagonis-elegxoi.web.app/?ergo=${ergo}  (C:\\\\pagonis-elegxoi\\\\scripts\\\\sygxronismos.mjs)`," },
  { arxeio: 'scripts/sygxronismos_fakelou.mjs', keimeno: "// Αυτόματος συγχρονισμός (GitOps) του φακέλου C:\\pagonis-elegxoi με το origin/main (ΡΟΗ-01)." },
];

/** Αληθές αν το `{ arxeio, keimeno }` είναι ήδη γνωστή εξαίρεση (GNOSTES_EXAIRESEIS), με βάση το κείμενο, όχι τη γραμμή. */
export function einaiGnostiExairesi({ arxeio, keimeno }) {
  return GNOSTES_EXAIRESEIS.some(e => e.arxeio === arxeio && e.keimeno === keimeno);
}

/** Αληθές αν η σχετική διαδρομή `arxeio` (με "/", όπως τη δίνει το git) εξαιρείται από τον έλεγχο σταθερών διαδρομών. */
export function epitrepetaiArxeio(arxeio) {
  if (arxeio.startsWith('.github/') || arxeio.startsWith('.githooks/')) return true;
  if (/(^|\/)vendor\//.test(arxeio)) return true;
  if (arxeio.startsWith('docs/')) return true;
  if (arxeio.includes('/__tests__/')) return true;
  if (arxeio === 'AGENTS.md' || arxeio === 'README.md') return true;
  if (arxeio === 'config.example.json') return true;
  // Ο ίδιος ο σαρωτής: τα παραδείγματα διαδρομών στα σχόλιά του (τι ταιριάζει/εξαιρείται) δεν είναι σταθερή τιμή έργου.
  if (arxeio === 'scripts/stathere_diadromes.mjs') return true;
  if (PARAGOMENA_PUBLIC.has(arxeio)) return true;
  if (arxeio.startsWith('public/') && VIVLIOTHIKI_TRITOU.test(arxeio.slice(arxeio.lastIndexOf('/') + 1))) return true;
  return false;
}

/** Οι γραμμές του `keimeno` που έχουν πλήρη διαδρομή δίσκου· [{ grammi, keimeno }], 1-based. */
export function vreSeKeimeno(keimeno) {
  const vrethikan = [];
  const grammes = keimeno.split(/\r?\n/);
  for (let i = 0; i < grammes.length; i++) {
    if (DIADROMI_WINDOWS.test(grammes[i]) || DIADROMI_DIKTYOU.test(grammes[i])) {
      vrethikan.push({ grammi: i + 1, keimeno: grammes[i].trim() });
    }
  }
  return vrethikan;
}

/** Όλες οι σταθερές διαδρομές δίσκου στα αρχεία του git (εκτός εξαιρέσεων). [{ arxeio, grammi, keimeno }]. */
export function vreStatheresDiadromes(riza = RIZA_KODIKA) {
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

/** Νέες (όχι ήδη γνωστές) καρφωμένες διαδρομές δίσκου· αυτές κάνουν τον έλεγχο να κοκκινίσει. */
export function neesStatheresDiadromes(riza = RIZA_KODIKA) {
  return vreStatheresDiadromes(riza).filter(v => !einaiGnostiExairesi(v));
}

if (import.meta.url === `file://${process.argv[1]?.replaceAll('\\', '/')}` || process.argv[1]?.endsWith('stathere_diadromes.mjs')) {
  const vrethikan = neesStatheresDiadromes();
  if (vrethikan.length === 0) {
    console.log('✓ καμία νέα καρφωμένη διαδρομή δίσκου εκτός γνωστών εξαιρέσεων (ADR-0003)');
  } else {
    for (const { arxeio, grammi, keimeno } of vrethikan) console.error(`${arxeio}:${grammi}: ${keimeno}`);
    console.error(`\n${vrethikan.length} νέα καρφωμένη(ες) διαδρομή(ές) δίσκου· βάλ' τις στις ρυθμίσεις του έργου (ADR-0012) ή στο .gitignore, όχι στον κώδικα (ADR-0003).`);
    process.exit(1);
  }
}
