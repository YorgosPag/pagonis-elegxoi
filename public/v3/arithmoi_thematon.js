// ΘΕΜ-ΑΡ (Γιώργος 22/12/2026, όπως BIMcollab / ACC / Jira: κάθε θέμα έχει σύντομο αριθμό): ο αριθμός του GitHub issue
// («#336») πάνω στην κάρτα και στην καρφίτσα· το «ΘΕΜ-01» (κωδικός ΚΑΝΟΝΑ, ίδιος για όλα τα χειροποίητα θέματα) πάει στο tooltip.
// Πηγή: themata_ar/<έργο>/<guid> = n. Τον γράφει ΜΟΝΟ η γέφυρα θεμάτων (scripts/gefyra_thematon.mjs, Firebase CLI του
// διαχειριστή), μία φορά ανά θέμα· για τη σελίδα ο κόμβος είναι μόνο ανάγνωσης (database.rules.json: .write false).
// Το module δεν αγγίζει καθολικά της σελίδας: η βάση (fb) δίνεται από τη σελίδα.
import { GUID_RE } from './themata.js';

export const RIZA_ARITHMON = 'themata_ar';

/** Τιμή της βάσης → Map(guid → n): μόνο έγκυρα guid και θετικοί ακέραιοι (ό,τι άλλο αγνοείται). */
export function arithmoiApoTimi(v) {
  const m = new Map();
  if (!v || typeof v !== 'object') return m;
  for (const [g, n] of Object.entries(v)) if (GUID_RE.test(g) && Number.isInteger(n) && n > 0) m.set(g, n);
  return m;
}

/** «#336» ή '' (χωρίς αριθμό ακόμη: π.χ. η γέφυρα δεν έχει ανοίξει issue). */
export const etiketaArithmou = n => (Number.isInteger(n) && n > 0 ? `#${n}` : '');

/**
 * Ζωντανή ακρόαση των αριθμών ενός έργου. allagi(Map) σε κάθε αλλαγή· αποτυχία (π.χ. κανόνες χωρίς τον κόμβο ακόμη) = κενός
 * χάρτης, χωρίς μήνυμα: η σελίδα απλώς δείχνει τον κωδικό του κανόνα, όπως πριν.
 * @param fb { ref(diadromi), onValue(ref, ok, lathos) → unsubscribe }
 * @returns () => void (τέλος ακρόασης)
 */
export function akroasiArithmon({ fb, ergo, allagi = () => {} }) {
  return fb.onValue(fb.ref(`${RIZA_ARITHMON}/${ergo}`), s => allagi(arithmoiApoTimi(s.val())), () => allagi(new Map()));
}
