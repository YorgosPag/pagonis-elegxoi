// ΟΨ-ΧΡΩΜ-01: η μορφή των χρωμάτων των όψεων, κοινή για τη σελίδα (xromata_opseon.js) και το ανέβασμα
// (scripts/xromata_opseon_etoimasia.mjs). Χωρίς three.js και χωρίς DOM.
/** Κλειδί στο /montela/<έργο>, πεδίο στο ευρετήριο και όνομα αρχείου (.json) στον φάκελο του μοντέλου. */
export const KLEIDI_XROMATON = 'xromata_opseon';
export const SXIMA_XROMATON = 'xromata_opseon/1';

/** Τα δεδομένα βγήκαν από τα ίδια IFC με το μοντέλο; Σύνολο αποτυπωμάτων, χωρίς σειρά· άγνωστη πηγή = όχι. */
export function idioMontelo(montelo, idx) {
  const a = [...new Set(Array.isArray(montelo) ? montelo : [])].sort(), b = [...new Set((idx?.pigi?.ktiria ?? []).map(k => k?.sha256))].sort();
  return a.length > 0 && a.length === b.length && a.every((x, i) => typeof x === 'string' && x === b[i]);
}
