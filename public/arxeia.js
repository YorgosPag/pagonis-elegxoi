// Η ΜΙΑ αντιστοίχιση «όνομα αρχείου -> κλειδί στη βάση -> συνάρτηση του viewer».
// Τη χρησιμοποιούν και η σελίδα (fortotis.js) και το ανέβασμα (scripts/anevasma.mjs).

export const ERGO_ID = /^[a-z0-9_-]{1,40}$/;

/** @returns {{kleidi: string[], synartisi: string}} */
export function antistoixia(arxeio) {
  if (arxeio === 'ergo.js') return { kleidi: ['ergo'], synartisi: 'ergo' };
  if (arxeio === 'katopsi.js') return { kleidi: ['katopsi'], synartisi: 'katopsi' };
  const m = /^elegxos_([A-Za-z0-9_-]{1,40})\.js$/.exec(arxeio);
  if (m) return { kleidi: ['elegxoi', m[1]], synartisi: 'elegxos' };
  throw new Error(`Άγνωστο αρχείο δεδομένων: ${arxeio}`);
}

export const diavase = (dedomena, kleidi) => kleidi.reduce((d, k) => d?.[k], dedomena);

// Μελέτες ακινήτων: <κωδικός>.json -> /meletes/<έργο>/<κλειδί>. Τη χρησιμοποιούν και η σελίδα (meleti-fortotis.js)
// και το ανέβασμα (scripts/meletes.mjs).
export const KODIKOS_AKINITOU = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}$/u;

/** Κωδικός ακινήτου -> κλειδί στη βάση: κάθε «.» γίνεται «_», γιατί η Realtime Database δεν δέχεται τελεία σε κλειδί. */
export function kleidiMeletis(kodikos) {
  if (!KODIKOS_AKINITOU.test(kodikos || '')) throw new Error(`μη έγκυρος κωδικός ακινήτου: ${kodikos}`);
  return kodikos.replaceAll('.', '_');
}

/**
 * Βορράς της μελέτης (τοπογραφικό) → γωνία βορρά του viewer, σε μοίρες. ΜΙΑ μετατροπή για βέλος κάτοψης και κύβο.
 * geo.vorras_deg = το αζιμούθιο του «πάνω» (+y) του σχεδίου· εδώ ο βορράς από το +y, δεξιόστροφα ⇒ αντίθετο πρόσημο
 * (όπως το NROT του meleti.html). Χωρίς αριθμό → null: κανένας βορράς, ποτέ «0».
 * Εδώ και όχι στο v3/: η σελίδα τη χρειάζεται πριν (και χωρίς) να φορτωθεί το 3D.
 */
export const gwniaVorra = geo => (Number.isFinite(geo?.vorras_deg) ? 0 - geo.vorras_deg : null);

/** ΚΕΛΥΦΟΣ (#117 / #172): όνομα και email για το μενού λογαριασμού, ΜΟΝΟ από τον χρήστη του auth που υπάρχει ήδη
 *  (displayName, email)· τίποτε άλλο (ούτε uid, ούτε φωτογραφία, ούτε τηλέφωνο). Χωρίς χρήστη: null. */
export function stoixeiaXristi(xristis) {
  if (!xristis) return null;
  const keimeno = v => (typeof v === 'string' ? v.trim() : '');
  return Object.freeze({ onoma: keimeno(xristis.displayName), email: keimeno(xristis.email) });
}
