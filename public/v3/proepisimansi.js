// ΣΕΛ-ΔΙΑΤ (#679): η ΚΟΙΝΗ λογική της προ-επισήμανσης (pre-highlight): περνάς πάνω από κάτι (γραμμή πίνακα, κόμβο του
// δέντρου, στοιχείο της κάτοψης) → ελαφρύς φωτισμός στο 3D, φεύγεις → σβήνει. Πρότυπο: η προ-επισήμανση του Revit /
// Navisworks. ΕΝΑ στιγμιότυπο ανά μηχανή (pyrinas.js → v3.perasma), κοινό για δέντρο, πίνακες και κάτοψη: μία κατάσταση
// `trexon`. Καμία νέα προ-επισήμανση όσο κινείται η κάμερα (kineitai). Καθαρή λογική, χωρίς εισαγωγές: φορτώνεται και
// χωρίς το 3D. Η σύνδεση με τη σελίδα (πίνακες, διάταξη) είναι στο sel_diat.js και φορτώνεται μόνο μαζί με το 3D.

/** Ένταση της προ-επισήμανσης όταν φωτίζονται πολλά στοιχεία μαζί (όροφος, διαμέρισμα): ελαφριά, όχι βαριά (perasma.js). */
export const ENTASI_POLLON = 0.5;

/** Κλειδί στόχου, για να μη στέλνουμε το ίδιο δύο φορές: «όροφος#id» ή «όροφος#id1,id2,…»· '' χωρίς στόχο. */
export function kleidiStoxou(s) {
  if (!s || s.orofos == null) return '';
  const ids = (s.ids ?? (s.id != null ? [s.id] : [])).map(Number).filter(Number.isInteger);
  return ids.length ? `${s.orofos}#${[...new Set(ids)].sort((a, b) => a - b).join(',')}` : '';
}

/**
 * fotise(stoxos | null) → false αν δεν έγινε (π.χ. ο δείκτης είναι πάνω στο 3D). kineitai() → true όσο κινείται η
 * κάμερα. ev: τα γεγονότα της μηχανής (on(όνομα, f) → συνάρτηση αποσύνδεσης)· κάθε «perasma» του 3D καλεί akyrose (#690).
 * → { perase(stoxos), fyge(), akyrose(), trexon(), lyse() }.
 */
export function proepisimansi({ fotise, kineitai = () => false, ev = null } = {}) {
  let trexon = '';
  function fyge() {
    if (!trexon) return false;
    trexon = '';
    fotise?.(null);
    return true;
  }
  function perase(stoxos) {
    const k = kleidiStoxou(stoxos);
    if (!k) return fyge();
    if (k === trexon) return false;
    if (kineitai()) return false;                 // καμία νέα προ-επισήμανση όσο κινείται η κάμερα
    if (fotise?.(stoxos) === false) { fyge(); return false; }
    trexon = k;
    return true;
  }
  /** #690: το 3D (πέρασμα του δείκτη) άλλαξε τον φωτισμό· ξεχνά το trexon χωρίς να σβήσει τίποτα, ώστε το επόμενο
   *  πέρασμα στην ίδια γραμμή να φωτίσει ξανά. */
  function akyrose() { trexon = ''; }
  const xe = ev?.on?.('perasma', () => akyrose());   // #690/#696: το 3D πήρε τον φωτισμό → καμία παλιά κατάσταση
  return { perase, fyge, akyrose, trexon: () => trexon, lyse: () => { if (typeof xe === 'function') xe(); } };
}
