// 3D-ΚΟΥΦ-02: πλέγμα που ήρθε μετά τον όροφο (αναλυτικό κούφωμα) μπαίνει στις κινήσεις που υπάρχουν ήδη: φύλλο που είναι ανοιχτό
// ανοίγει και στο νέο πλέγμα, και από εκεί κινούνται μαζί. Οι ελεγκτές (arthroseis.elegktisKinisis) δηλώνονται μόνοι τους.
const ELEGKTES = new WeakMap();   // πλέγμα → οι ελεγκτές κίνησης που το κινούν

/** elegktis: {diavase(πλέγματα): διαβάζει τα νέα στην κλειστή θέση, efarmose(): τα φέρνει στην τρέχουσα}. */
export function diloseElegkti(plegmata, elegktis) {
  for (const o of plegmata) { if (!ELEGKTES.has(o)) ELEGKTES.set(o, new Set()); ELEGKTES.get(o).add(elegktis); }
}

/** nea: πλέγματα στην κλειστή θέση του μοντέλου. Πρώτα διαβάζουν όλοι οι ελεγκτές, μετά κινεί ο καθένας: δύο μπορεί να έχουν το ίδιο φύλλο. */
export function prostheseStisKiniseis(yparxonta, nea) {
  const ola = new Set(yparxonta.flatMap(o => [...ELEGKTES.get(o) ?? []]));
  for (const e of ola) e.diavase(nea);
  for (const e of ola) { diloseElegkti(nea, e); e.efarmose(); }
}
