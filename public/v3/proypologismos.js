// «Ποιότητα 3D» (ADR-0036): πόσο βάρος αντέχει η συσκευή. Καθαρή λογική, χωρίς σκηνή και χωρίς DOM· τη συνδέει το poiotita3d.js.
// Ελαφριά: χωρίς ακμές όταν φαίνεται πολύ μοντέλο, και στην κίνηση κουφώματα και κάγκελα κρύβονται από το πρώτο καρέ.
// Κανονική: όλα στη στάση, και η προστασία της κίνησης ανάβει μόνο σε αργό μηχάνημα (prostasia_kinisis.js). Πλήρης: τίποτα δεν κρύβεται ποτέ.
import { LOGISMIKO } from './grafika_logismikou.js';

export const POIOTITES3D = Object.freeze(['aytomata', 'elafria', 'kanoniki', 'pliris']);
export const ONOMATA_POIOTITAS = Object.freeze({ aytomata: 'Αυτόματα', elafria: 'Ελαφριά', kanoniki: 'Κανονική', pliris: 'Πλήρης' });

/** Σχεδιαστικές τιμές (ADR-0003): αλλάζουν ανά σελίδα με `parametroi` στις ρυθμίσεις του viewer. */
export const PROEPILOGES_PROYPOLOGISMOU = Object.freeze({
  trigonaAkmon: 550_000,   // «ελαφριά»: με ακμές το μοντέλο σχεδιάζεται δύο φορές· πάνω από τόσα τρίγωνα στα δύο περάσματα, χωρίς ακμές. Χωρίς εξωτερική πηγή: χωρά ένας όροφος, όχι όλο το κτίριο
  pyrinesElafrias: 4,      // ως τόσους πυρήνες το αυτόματο ξεκινά ελαφριά. Χωρίς εξωτερική πηγή: μετά αποφασίζει η μέτρηση
  argesKiniseis: 2,        // τόσες αργές κινήσεις κατεβάζουν το αυτόματο. Χωρίς εξωτερική πηγή: η μία μπορεί να είναι τυχαίο κόλλημα
  kareAnodou: 20,          // τόσα γρήγορα καρέ σε μία κίνηση το ανεβάζουν, μία φορά. Ίδιο με το kareDokimis της προστασίας
});

/** Η αρχική κατηγορία από τη συσκευή. Οι πυρήνες δεν λένε τίποτα για την κάρτα: τον τελικό λόγο τον έχει η μέτρηση. */
export const katigoriaSyskevis = ({ gpu, pyrines } = {}, P = PROEPILOGES_PROYPOLOGISMOU) =>
  (LOGISMIKO.test(gpu || '') || (Number.isFinite(pyrines) && pyrines <= P.pyrinesElafrias) ? 'elafria' : 'kanoniki');

/** Χωρούν οι ακμές στην ελαφριά με τόσα τρίγωνα ορατά; */
export const xoroynAkmes = (trigona, P = PROEPILOGES_PROYPOLOGISMOU) => 2 * trigona <= P.trigonaAkmon;

/** Η αποθηκευμένη κατάσταση· ό,τι λείπει ή δεν διαβάζεται = αυτόματα, χωρίς μέτρηση. → { epilogi, katigoria: null | 'elafria' | 'kanoniki', dokimastike } */
export function diavasePoiotita(keimeno) {
  let x = null;
  try { x = JSON.parse(keimeno); } catch { /* χαλασμένο: από την αρχή */ }
  return { epilogi: POIOTITES3D.includes(x?.epilogi) ? x.epilogi : 'aytomata', katigoria: ['elafria', 'kanoniki'].includes(x?.katigoria) ? x.katigoria : null, dokimastike: x?.dokimastike === true };
}

/**
 * Η επιλογή του χρήστη και, στο αυτόματο, η κατηγορία που βγάζει η μέτρηση. Κατεβαίνει μετά από argesKiniseis αργές κινήσεις. Ανεβαίνει το πολύ μία
 * φορά, ώστε να μην πηγαινοέρχεται: ό,τι αποδείχτηκε αργό στην κανονική μένει ελαφρύ.
 */
export function epilogiPoiotitas({ apothikevmeni = diavasePoiotita(null), syskevi = 'kanoniki' } = {}, P = PROEPILOGES_PROYPOLOGISMOU) {
  let { epilogi, katigoria, dokimastike } = apothikevmeni, arges = 0;
  katigoria ??= syskevi;
  return {
    get epilogi() { return epilogi; },
    /** Τι ισχύει τώρα: 'elafria' | 'kanoniki' | 'pliris'. */
    get katigoria() { return epilogi === 'aytomata' ? katigoria : epilogi; },
    katastasi: () => ({ epilogi, katigoria, dokimastike }),
    /** Ο χρήστης διάλεξε. → άλλαξε κάτι; */
    dialexe(x) { if (!POIOTITES3D.includes(x) || x === epilogi) return false; epilogi = x; arges = 0; return true; },
    /** Τέλειωσε μία κίνηση της κάμερας. argi: είχε πολύ αργά καρέ· grigora: πόσα καρέ της ήταν γρήγορα, 0 αν κάποιο δεν ήταν. → άλλαξε η κατηγορία; */
    kinisi({ argi, grigora }) {
      if (epilogi !== 'aytomata') return false;
      if (katigoria === 'kanoniki') { if (!argi || ++arges < P.argesKiniseis) return false; katigoria = 'elafria'; dokimastike = true; arges = 0; return true; }
      if (dokimastike || argi || grigora < P.kareAnodou) return false;
      katigoria = 'kanoniki'; dokimastike = true;
      return true;
    },
  };
}
