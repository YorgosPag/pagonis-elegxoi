// Ό,τι θέλει το 3D και δεν περιμένει τα δεδομένα των ελέγχων (ADR-0036, 3D-ΕΛΑΦ-07): ξεκινά μόλις συνδεθεί ο χρήστης, όσο κατεβαίνουν.
// Το ευρετήριο του μοντέλου το ζητά η ίδια η σελίδα (fortotis.js).

/** Οι τιμές του ?provoli= που ανοίγουν το 3D μόνες τους (index.html). Χωρίς αυτές ο κώδικας του 3D έρχεται με το κουμπί, όπως πριν. */
export const PROVOLES_3D = Object.freeze(['3d', 'dipla']);
export const thelei3d = search => PROVOLES_3D.includes(new URLSearchParams(search).get('provoli'));

/**
 * Ο διακόπτης της σελίδας για το παλιό 3D (`NEO` στο index.html) ισχύει και εδώ. Τη στιγμή αυτή η σελίδα δεν έχει τρέξει ακόμη, άρα διαβάζεται από
 * το κείμενό της. Αν η γραμμή αλλάξει μορφή, ο κώδικας του 3D απλώς έρχεται αργότερα, όπως πριν· το πιάνει το proetoimasia_3d.test.mjs.
 */
export const SIMAIA_NEO = 'const NEO = true;';
export const neo3d = d => [...d.scripts].some(s => s.textContent.includes(SIMAIA_NEO));

/** Ξεκινά τον worker των κομματιών και, όταν ο σύνδεσμος ανοίγει 3D, φέρνει τον κώδικά του. Αποτυχία εδώ δεν λέγεται: τον ξαναζητά η σελίδα. */
export function proetoimase(search, { neo = () => neo3d(document), nima = () => import('./paketa_nima.js'), kodikas = () => import('./v3/index.js') } = {}) {
  const l = [nima().then(m => m.etoimase())];
  if (thelei3d(search) && neo()) l.push(kodikas().then(() => { performance.mark('anoigma:ήρθε ο κώδικας του 3D'); }));
  return Promise.allSettled(l);
}
