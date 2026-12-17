// Έγκριση σε αναμονή (ΠΥΛΗ-04): το bot ΘΥΜΑΤΑΙ ένα «Εγκρίνω» που πατήθηκε πριν είναι όλα έτοιμα (έλεγχοι που τρέχουν,
// έλεγχος Claude που λείπει) και κάνει μόνο του το merge όταν ετοιμαστούν — όπως το auto-merge του GitHub / GitLab και τα
// merge bots (Mergify, Kodiak), χωρίς GitHub Pro. Η πύλη ΔΕΝ αλλάζει: merge μόνο με πράσινους ελέγχους, μόνο με την ετικέτα
// elegxthike-claude (ΠΥΛΗ-01 / ΠΥΛΗ-02) και μόνο της έκδοσης (sha) που ενέκρινε ο Γιώργος· νέο commit ⇒ η έγκριση ακυρώνεται
// (GitLab: «cancels the request to ensure the new changes receive a review before merge»).
// Εδώ μόνο η μνήμη και η ΚΡΙΣΗ (καθαρή συνάρτηση)· τις ενέργειες τις κάνει το egkriseis_telegram.mjs.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { APOTHETIRIA, ERGASIA_TELEGRAM, ETIKETES, synopsiElegxon, xreiazetaiElegxoClaude } from './egkriseis_koina.mjs';

/** Μετά από τόσο χρόνο χωρίς έλεγχο Claude: ΕΝΑ μήνυμα στον Γιώργο και ένα αίτημα-σχόλιο στο PR. */
export const ORIO_ELEGXOU_MS = 30 * 60_000;
/** Τόσο ζει μια έγκριση σε αναμονή (απόφαση του Γιώργου, 17/12/2026): παλαιότερη ΔΕΝ κάνει ποτέ merge, ακόμη κι αν όλα
 *  είναι έτοιμα (π.χ. ο υπολογιστής ήταν κλειστός το Σαββατοκύριακο)· λήγει με μήνυμα και θέλει νέο πάτημα. */
export const ORIO_LIXIS_MS = 24 * 60 * 60_000;
/** Ανοχή για ρολόι που διορθώθηκε προς τα πίσω: ώρα πατήματος πιο μπροστά από αυτό = άκυρη (αλλιώς δεν θα έληγε ποτέ). */
export const ANOXI_ROLOGIOU_MS = 5 * 60_000;

/** Μόνο εγγραφές που θα μπορούσε να έχει γράψει το ίδιο το bot: γνωστό repository, αριθμός PR, sha 40 ψηφίων. */
export const egkyriAnamoni = e => !!e && Object.values(APOTHETIRIA).includes(e.repo) && Object.hasOwn(APOTHETIRIA, e.kod ?? '')
  && APOTHETIRIA[e.kod ?? ''] === e.repo && Number.isInteger(e.n) && e.n > 0 && /^[0-9a-f]{40}$/.test(String(e.sha || ''))
  && Number.isFinite(e.arxi);

function mnimi(diavase, grapse) {
  const idio = (e, repo, n) => e.repo === repo && e.n === n;
  return {
    oles: () => diavase().filter(egkyriAnamoni),
    /** Μία αναμονή ανά PR: νέα έγκριση (άλλη έκδοση) αντικαθιστά την παλιά. */
    vale(e) {
      if (!egkyriAnamoni(e)) throw new Error('άκυρη έγκριση σε αναμονή');
      grapse([...diavase().filter(x => egkyriAnamoni(x) && !idio(x, e.repo, e.n)), e]);
    },
    /** Επιστρέφει την αναμονή που έσβησε (ή null αν δεν υπήρχε), για να το λέει το μήνυμα. */
    svise(repo, n) {
      const prin = diavase();
      const meta = prin.filter(x => egkyriAnamoni(x) && !idio(x, repo, n));
      if (meta.length !== prin.length) grapse(meta);
      return prin.find(x => egkyriAnamoni(x) && idio(x, repo, n)) || null;
    },
  };
}

/** Μνήμη σε αρχείο του %LOCALAPPDATA%\Pagonis (ποτέ στο repository): επιζεί επανεκκίνησης του bot. Γράψιμο μέσω
 *  προσωρινού + rename. ΜΟΝΟ «δεν υπάρχει αρχείο» ή χαλασμένο περιεχόμενο = καμία αναμονή. Αρχείο που ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ
 *  (κλειδωμένο από antivirus κ.λπ.) = σφάλμα, όχι «καμία αναμονή»: αλλιώς ένα «Απορρίπτω» εκείνη τη στιγμή δεν θα έβρισκε
 *  τι να ακυρώσει και η έγκριση θα ξαναεμφανιζόταν αργότερα. */
export function mnimiAnamononSeArxeio(arxeio) {
  return mnimi(
    () => {
      let keimeno;
      try { keimeno = readFileSync(arxeio, 'utf8'); } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw new Error(`το αρχείο αναμονών δεν διαβάζεται (${e.code || e.message})`);
      }
      try { const x = JSON.parse(keimeno); return Array.isArray(x) ? x : []; } catch { return []; }
    },
    xs => { mkdirSync(dirname(arxeio), { recursive: true }); writeFileSync(`${arxeio}.tmp`, JSON.stringify(xs)); renameSync(`${arxeio}.tmp`, arxeio); },
  );
}

/** Μνήμη μόνο στη διεργασία (δοκιμές, και προεπιλογή όταν δεν δοθεί αρχείο). */
export function mnimiAnamononStiMnimi() {
  let xs = [];
  return mnimi(() => xs, neo => { xs = neo; });
}

/** Τι λείπει για το merge, με λόγια για το μήνυμα. s = synopsiElegxon, thelei = xreiazetaiElegxoClaude. */
export function tiLeipei(s, thelei) {
  const l = [];
  if (s.katastasi === 'trexei') l.push(`έλεγχοι που τρέχουν ακόμη (${s.trexoun.join(', ')})`);
  if (s.katastasi === 'kanenas') l.push('δεν βρέθηκαν ακόμη έλεγχοι');
  if (s.katastasi === 'kokkino') l.push(`έλεγχοι που δεν πέρασαν (${s.kokkina.join(', ')})`);
  if (thelei) l.push('ο έλεγχος του Claude');
  return l.join(' και ');
}

/** Η κρίση για μία έγκριση σε αναμονή e, με το PR όπως το δίνει το ghCli.pr. Σειρά = η σειρά των κανόνων της έγκρισης.
 *    idi-merged | kleisto | aporrifthike | nea-ekdosi | lixi | kokkinoi | etoimo | anamoni
 *  «etoimo» ΜΟΝΟ με ίδιο sha, πράσινους ελέγχους, περασμένη πύλη Claude ΚΑΙ έγκριση έως 24 ωρών· κάθε άγνωστο = όχι έτοιμο.
 *  Η λήξη κρίνεται ΠΡΙΝ από το «etoimo» και το «kokkinoi»: ληγμένη έγκριση ούτε κάνει merge ούτε δίνει εντολή στη λωρίδα.
 *  Ώρα πατήματος στο μέλλον (πέρα από την ανοχή) μετρά ως ληγμένη. Το «etoimo» εδώ δεν είναι ακόμη merge: το
 *  egkriseis_telegram.mjs διαβάζει πρώτα την απόφαση του Claude («αλλαγές» για το ίδιο sha κόβουν το merge). */
export function krisi(e, pr, tora = Date.now()) {
  if (pr?.state === 'MERGED') return { eidos: 'idi-merged' };
  if (pr?.state !== 'OPEN') return { eidos: 'kleisto' };
  if ((pr.etiketes || []).includes(ETIKETES.aporrifthike)) return { eidos: 'aporrifthike' };
  if (pr.sha !== e.sha) return { eidos: 'nea-ekdosi' };
  const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
  const thelei = xreiazetaiElegxoClaude(pr);
  const leipei = tiLeipei(s, thelei);
  const ilikia = tora - e.arxi;
  if (!(ilikia <= ORIO_LIXIS_MS) || ilikia < -ANOXI_ROLOGIOU_MS) return { eidos: 'lixi', s, thelei, leipei, mellon: ilikia < 0 };
  if (s.katastasi === 'kokkino') return { eidos: 'kokkinoi', s };
  if (s.katastasi === 'prasino' && !thelei) return { eidos: 'etoimo', s, thelei };
  return { eidos: 'anamoni', s, thelei, leipei, argei: thelei && s.katastasi === 'prasino' && tora - e.arxi > ORIO_ELEGXOU_MS };
}
