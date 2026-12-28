// 3D-ΕΛΑΦ-08 (ADR-0036): πόσο ελαφριά γίνεται η εικόνα της κίνησης, και πότε γυρίζει η πλήρης. Καθαρή λογική, χωρίς σκηνή και χωρίς
// renderer: τη συνδέουν το apodosi.js (μετρημένα καρέ, στάση) και το pyrinas.js (μέγεθος καμβά, επίπεδα). Κρίνει μόνο ο χρόνος
// των καρέ, όχι το όνομα της κάρτας γραφικών: μηχάνημα που προλαβαίνει δεν αλλάζει ποτέ ανάλυση.
import { PROEPILOGES_PROSTASIAS } from './prostasia_kinisis.js';

/** Σχεδιαστικές τιμές (ADR-0003): αλλάζουν ανά σελίδα με `parametroi` στις ρυθμίσεις του viewer. */
export const PROEPILOGES_KINISIS_ELAFRIAS = Object.freeze({
  klimakesKinisis: Object.freeze([1, 0.66, 0.5]),  // κλίμακα της ανάλυσης στην κίνηση, από την κανονική προς τα κάτω. Απόφαση για το αργό μηχάνημα του γραφείου· χωρίς εξωτερική πηγή
  kerdosAnalysis: 0.15,      // το κατέβασμα μένει μόνο αν ο χρόνος έπεσε τουλάχιστον τόσο: αλλιώς φταίνε τα τρίγωνα και η θολή εικόνα δεν κερδίζει τίποτα. Χωρίς εξωτερική πηγή
  kareSygkrisis: 4,          // με τόσα καρέ συγκρίνεται ο χρόνος πριν και μετά το κατέβασμα. Ζυγός: ο browser εναλλάσσει σύντομα και μεγάλα διαστήματα όταν ένα καρέ αργεί. Χωρίς εξωτερική πηγή
  dokimiAnalysisMeta: 5,     // μετά από τόσες κινήσεις ξαναδοκιμάζεται κατέβασμα που δεν είχε ωφελήσει (ο υπολογιστής ίσως ήταν απασχολημένος). Χωρίς εξωτερική πηγή
  anamoniPlirousMs: 1500,    // ως τόσα ms περιμένει η πλήρης εικόνα μετά τη στάση, όσα κράτησε και η προηγούμενη πλήρης. Χωρίς εξωτερική πηγή
});

const mesos = a => a.reduce((s, x) => s + x, 0) / a.length;

/**
 * Κλίμακα της ανάλυσης όσο κινείται η ελαφριά εικόνα. Κατεβαίνει ένα σκαλί με `argaKare` πολύ αργά στα τελευταία `argaSeKare` καρέ, όπως
 * ανάβει και η προστασία (όχι στη σειρά: ο browser δίνει συχνά ένα σύντομο και ένα μεγάλο διάστημα εναλλάξ), και κρατά το
 * σκαλί μόνο αν ωφέλησε. Ανεβαίνει μετά από `kareDokimis` καρέ, όταν και με όλα τα pixel του επάνω σκαλιού θα έμενε κάτω από το
 * όριο (υστέρηση: όποιος ανέβηκε δεν ξανακατεβαίνει για τα pixel).
 */
export function analysiKinisis(parametroi) {
  const P = { ...PROEPILOGES_PROSTASIAS, ...PROEPILOGES_KINISIS_ELAFRIAS, ...parametroi }, K = P.klimakesKinisis;
  let i = 0, katotato = K.length - 1, deigma = [], prin = null, kiniseis = 0;
  const pane = (neo, apo = null) => { i = neo; prin = apo; deigma = []; };
  return {
    get klimaka() { return K[i]; },
    /** Ένα καρέ της ελαφριάς κίνησης: πόσο κράτησε, και με ποια κλίμακα σχεδιάστηκε. Καρέ με άλλη κλίμακα δεν λέει τίποτα για την τωρινή. */
    kare(ms, klimaka) {
      if (klimaka !== K[i]) return;
      deigma = [...deigma, ms].slice(-Math.max(P.argaSeKare, P.kareDokimis, P.kareSygkrisis));
      if (deigma.length < P.kareSygkrisis) return;
      const telos = deigma.slice(-P.kareSygkrisis);
      if (prin !== null) {
        const ofelise = mesos(telos) <= prin * (1 - P.kerdosAnalysis);
        prin = null;
        if (!ofelise) { katotato = i - 1; kiniseis = 0; pane(i - 1); return; }
      }
      if (i < katotato && deigma.slice(-P.argaSeKare).filter(x => x > P.argoKareMs).length >= P.argaKare) { pane(i + 1, mesos(telos)); return; }
      if (i > 0 && deigma.length >= P.kareDokimis && mesos(deigma) * (K[i - 1] / K[i]) ** 2 < P.argoKareMs) pane(i - 1);
    },
    /** Σταμάτησε η κίνηση. */
    telos() { if (katotato < K.length - 1 && ++kiniseis >= P.dokimiAnalysisMeta) { katotato = K.length - 1; kiniseis = 0; } },
    /** Το μέτρημα διακόπηκε (φόρτωση, καρτέλα στο παρασκήνιο): το σκαλί μένει. */
    diakopi() { deigma = []; },
    /** Άλλη εικόνα: ό,τι δεν ωφέλησε στην προηγούμενη ίσως ωφελεί εδώ. */
    xana() { deigma = []; prin = null; katotato = K.length - 1; kiniseis = 0; },
  };
}

/**
 * Πόσο περιμένει η πλήρης εικόνα μετά την τελευταία κίνηση: όσο κράτησε η προηγούμενη πλήρης, από stopMs ως anamoniPlirousMs.
 * Ένα καρέ που άρχισε δεν διακόπτεται, άρα όσο πιο ακριβό είναι, τόσο πιο σίγουρη πρέπει να είναι η στάση.
 */
export const anamoniPlirous = (plirisMs, stopMs, anamoniPlirousMs = PROEPILOGES_KINISIS_ELAFRIAS.anamoniPlirousMs) => Math.max(stopMs, Math.min(plirisMs || 0, anamoniPlirousMs));

/** Περιμένει στον browser πάτημα ή πλήκτρο που η σελίδα δεν πρόλαβε να δει; Όπου δεν υπάρχει το Input Pending API: όχι. */
export const perimeneiPatima = (nav = globalThis.navigator) => !!nav?.scheduling?.isInputPending?.();

/** Επίπεδα που δεν σχεδιάζονται όσο κινείται η εικόνα. Όνομα με «*» στο τέλος = πρόθεμα, όπως στο synodeutika.js. */
export const ELAFRIA_EPIPEDA = Object.freeze(['ΚΟΥΦΩΜΑΤΑ', 'ΚΑΓΚΕΛΑ', 'ΕΠΙΧΩΣΗ_*', 'ΣΤΡΩΣΗ_*']);
export function einaiElafry(lista = ELAFRIA_EPIPEDA) {
  const onomata = new Set(lista), prothemata = lista.filter(x => x.endsWith('*')).map(x => x.slice(0, -1));
  return ly => onomata.has(ly) || prothemata.some(p => String(ly ?? '').startsWith(p));
}
