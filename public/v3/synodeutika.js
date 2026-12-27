// ΕΔΑΦ-01 (ADR-0027): πακέτα του ευρετηρίου που δεν είναι όροφος (π.χ. το έδαφος) και συνοδεύουν ορόφους, και επίπεδα που
// ξεκινούν κλειστά. Και τα δύο είναι δεδομένα με προεπιλογή (ADR-0003): τα αλλάζει το ευρετήριο ή όποιος φτιάχνει τον viewer.
// Πρότυπο: το «Toposolid» του Revit και το «Site» του ArchiCAD φαίνονται στην κάτοψη ισογείου χωρίς να είναι όροφος.
// Καθαρή λογική, χωρίς DOM και χωρίς three.js.
import { kanoniko } from './taxinomisi_epipedon.js';

/** Πακέτο → οι όροφοι που συνοδεύει: φορτώνει και φαίνεται μαζί με όποιον από αυτούς φαίνεται. */
export const SYNODA = Object.freeze([Object.freeze({ paketo: 'ed', me: Object.freeze(['-1', '0']) })]);

/**
 * Επίπεδα με αρχική κατάσταση: ανοιχτά μόνο όταν φαίνεται κάποιος από τους ορόφους της λίστας· [] = κλειστά παντού.
 * Επίπεδο που δεν είναι εδώ ξεκινά ανοιχτό. Ισχύει ώσπου να το αλλάξει ο χρήστης.
 * Το φυσικό έδαφος σκεπάζει θέσεις στάθμευσης όπου είναι ψηλότερα από το διαμορφωμένο. Το διαμορφωμένο σκεπάζει το υπόγειο.
 */
export const ARXIKA_EPIPEDA = Object.freeze({
  ΕΔΑΦΟΣ_ΦΥΣΙΚΟ: Object.freeze([]), ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ: Object.freeze([]),
  ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ: Object.freeze(['0']), ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ: Object.freeze(['0']),
});

/** Τα συνοδά που ισχύουν: μόνο πακέτα και όροφοι που υπάρχουν στο ευρετήριο. → [{paketo, me: [id…]}] */
export function egkyraSynoda(synoda, seira) {
  return (Array.isArray(synoda) ? synoda : []).map(s => ({
    paketo: String(s?.paketo ?? ''), me: (Array.isArray(s?.me) ? s.me : []).map(String).filter(id => seira.includes(id)),
  })).filter(s => seira.includes(s.paketo) && s.me.length);
}

/** Οι όροφοι που φαίνονται μαζί με τα πακέτα που τους συνοδεύουν, με τη σειρά του ευρετηρίου. */
export function meSynoda(oratoi, synoda, seira) {
  const extra = (synoda || []).filter(s => !oratoi.includes(s.paketo) && s.me.some(id => oratoi.includes(id))).map(s => s.paketo);
  return extra.length ? seira.filter(id => oratoi.includes(id) || extra.includes(id)) : oratoi;
}

/** Οι πραγματικοί όροφοι του ευρετηρίου, χωρίς τα συνοδά πακέτα (για το «ο όροφος ακριβώς από πάνω / κάτω»). */
export const xorisSynoda = (seira, synoda) => (synoda?.length ? seira.filter(id => !synoda.some(s => s.paketo === id)) : seira);

/** → { exei(ly), kleisto(ly, oratoi) }: έχει το επίπεδο αρχική κατάσταση, και είναι κλειστό με αυτούς τους ορόφους; */
export function arxikaEpipeda(pinakas = ARXIKA_EPIPEDA) {
  const m = new Map(Object.entries(pinakas || {}).map(([ly, me]) => [kanoniko(ly), (Array.isArray(me) ? me : []).map(String)]));
  const mnimi = new Map();   // όνομα του μοντέλου → λίστα ή null (η kanoniko σε κάθε στοιχείο θα ήταν ακριβή)
  const lista = ly => { if (!mnimi.has(ly)) mnimi.set(ly, m.get(kanoniko(ly)) ?? null); return mnimi.get(ly); };
  return { exei: ly => !!lista(ly), kleisto: (ly, oratoi) => { const me = lista(ly); return !!me && !me.some(id => oratoi.includes(id)); } };
}
