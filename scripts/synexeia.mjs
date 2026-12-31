// Ανέβασμα που δεν χωρά σε έναν γύρο (ADR-0040): το script σταματά μόνο του πριν από το όριο χρόνου και βγαίνει με δικό του κωδικό.
// Το sygxronismos.mjs τον ξεχωρίζει από το σφάλμα και συνεχίζει στον επόμενο γύρο.
export const KODIKOS_SYNEXEIAS = 75;             // «προσωρινά όχι, ξαναδοκίμασε» (EX_TEMPFAIL)
export const ORIO_ENV = 'ANEVASMA_ORIO_MS';      // το όριο που έδωσε το sygxronismos.mjs· με το χέρι δεν υπάρχει, άρα δεν σταματά
const PERITHORIO = 0.05;                         // μέρος του ορίου που μένει πάντα ελεύθερο: 15'' στα 300''
const ARGOTERA = 1.25;                           // η επόμενη δόση ίσως είναι πιο αργή από την πιο αργή ως τώρα

/** Μετρά πόσο κράτησε κάθε είδος δουλειάς, και λέει αν προλαβαίνει άλλη μία. orio: ms από την αρχή της διεργασίας· χωρίς όριο χωράνε όλα. */
export function xronometro(orio = Number(process.env[ORIO_ENV]), perase = () => performance.now()) {
  const argoteri = {};
  return {
    argoteri,
    metra(eidos, fn) {
      const apo = perase(), r = fn();
      argoteri[eidos] = Math.max(argoteri[eidos] ?? 0, perase() - apo);
      return r;
    },
    xoraei: ms => !(orio > 0) || perase() + ms * ARGOTERA + orio * PERITHORIO <= orio,
  };
}

/** Το σήμα «σταμάτησα καθαρά, συνέχισέ με»: ό,τι γράφτηκε ως εδώ έχει ήδη διαβαστεί πίσω. */
export const synexizetai = proodos => Object.assign(new Error(`συνεχίζεται, ${proodos}`), { synexizetai: true });
