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
/** Μετά από τόσο χρόνο χωρίς κατάληξη η έγκριση λήγει (με μήνυμα): καμία έγκριση δεν μένει ξεχασμένη να «πυροδοτήσει» αργότερα. */
export const ORIO_LIXIS_MS = 24 * 60 * 60_000;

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
    svise(repo, n) {
      const prin = diavase();
      const meta = prin.filter(x => egkyriAnamoni(x) && !idio(x, repo, n));
      if (meta.length !== prin.length) grapse(meta);
    },
  };
}

/** Μνήμη σε αρχείο του %LOCALAPPDATA%\Pagonis (ποτέ στο repository): επιζεί επανεκκίνησης του bot. Χαλασμένο αρχείο =
 *  καμία αναμονή (ασφαλές από προεπιλογή: χωρίς εγγραφή δεν γίνεται merge). Γράψιμο μέσω προσωρινού + rename. */
export function mnimiAnamononSeArxeio(arxeio) {
  return mnimi(
    () => { try { const x = JSON.parse(readFileSync(arxeio, 'utf8')); return Array.isArray(x) ? x : []; } catch { return []; } },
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
  if (thelei) l.push('ο έλεγχος του Claude');
  return l.join(' και ');
}

/** Η κρίση για μία έγκριση σε αναμονή e, με το PR όπως το δίνει το ghCli.pr. Σειρά = η σειρά των κανόνων της έγκρισης.
 *    idi-merged | kleisto | aporrifthike | nea-ekdosi | kokkinoi | etoimo | lixi | anamoni
 *  «etoimo» ΜΟΝΟ με ίδιο sha, πράσινους ελέγχους και περασμένη πύλη Claude· κάθε άγνωστο = όχι έτοιμο. */
export function krisi(e, pr, tora = Date.now()) {
  if (pr?.state === 'MERGED') return { eidos: 'idi-merged' };
  if (pr?.state !== 'OPEN') return { eidos: 'kleisto' };
  if ((pr.etiketes || []).includes(ETIKETES.aporrifthike)) return { eidos: 'aporrifthike' };
  if (pr.sha !== e.sha) return { eidos: 'nea-ekdosi' };
  const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
  if (s.katastasi === 'kokkino') return { eidos: 'kokkinoi', s };
  const thelei = xreiazetaiElegxoClaude(pr);
  if (s.katastasi === 'prasino' && !thelei) return { eidos: 'etoimo', s };
  const leipei = tiLeipei(s, thelei);
  if (tora - e.arxi > ORIO_LIXIS_MS) return { eidos: 'lixi', s, thelei, leipei };
  return { eidos: 'anamoni', s, thelei, leipei, argei: thelei && s.katastasi === 'prasino' && tora - e.arxi > ORIO_ELEGXOU_MS };
}
