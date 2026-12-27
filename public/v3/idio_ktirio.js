// ADR-0026: ίδιο κτίριο με ελληνικό ή λατινικό γράμμα. ΜΙΑ υλοποίηση, χωρίς καμία εξάρτηση, ώστε να τη διαβάζουν και οι
// σελίδες (lista_akiniton.js) και το ανέβασμα (fos_aeras.js μέσα από το scripts/montela_etoimasia.mjs).

// Αναζήτηση χωρίς τόνους και πεζά/κεφαλαία, και με τα ελληνικά γράμματα που μοιάζουν με λατινικά ίσα με αυτά: ο κωδικός
// IFC είναι λατινικός («K-QQ-1.01»), η περιγραφή συχνά ελληνική («Διαμέρισμα Κ1.1»)· ο χρήστης γράφει με όποιο πληκτρολόγιο έχει.
const OMOIA = { α: 'a', β: 'b', ε: 'e', ζ: 'z', η: 'h', ι: 'i', κ: 'k', μ: 'm', ν: 'n', ο: 'o', ρ: 'p', τ: 't', υ: 'y', χ: 'x', ς: 's', σ: 's' };
export const kanonikopoiisi = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[αβεζηικμνορτυχςσ]/g, c => OMOIA[c]).replace(/\s+/g, ' ').trim();

/** Ίδιο κτίριο, με ανοχή στα ελληνικά/λατινικά γράμματα («Α» του σκαριφήματος = «A» του κωδικού IFC). */
export const idioKtirio = (x, y) => kanonikopoiisi(x) === kanonikopoiisi(y);

/** Κάθε κτίριο μία φορά, με την πρώτη γραφή του. */
export const monadikaKtiria = ktiria => ktiria.filter((x, i) => ktiria.findIndex(y => idioKtirio(x, y)) === i);
