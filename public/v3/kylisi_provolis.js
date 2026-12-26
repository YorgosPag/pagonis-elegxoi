// Μελέτη σε κινητό (ADR-0017, κινητό πρώτα): οι «Στρώσεις» είναι πάνω από το σχέδιο, οπότε το πάτημα «Κάτοψη», «3D» ή «Αναπτύγματα»
// άλλαζε κάτι έξω από την οθόνη. Μετά το πάτημα, αν το σχέδιο δεν φαίνεται, η σελίδα πηγαίνει σε αυτό· αν φαίνεται, δεν κουνιέται.
// Το ίδιο στους ελέγχους για τα πάνελ «Ιδιότητες» / «Θέματα», που στο κινητό ανοίγουν κάτω από το 3D. Κλειστό πάνελ: δεν κυλά.
// Αμέσως, όχι με κίνηση: η απόσταση είναι χιλιάδες px (WCAG 2.3.3). Τα στοιχεία τα δίνει η σελίδα.

/** Το σχέδιο θεωρείται ορατό όταν φαίνεται τουλάχιστον τόσο μέρος του (ή της οθόνης, αν αυτή είναι χαμηλότερη). */
export const ELAXISTO_ORATO = 0.5;

/** Καθαρή λογική: φαίνεται αρκετά ένα στοιχείο { top, bottom } σε οθόνη ύψους `ypsos`; */
export function fainetaiArketa({ top, bottom }, ypsos, elaxisto = ELAXISTO_ORATO) {
  const orato = Math.min(bottom, ypsos) - Math.max(top, 0);
  return orato > 0 && orato >= elaxisto * Math.min(bottom - top, ypsos);
}

/**
 * Φέρνει το στοιχείο στην οθόνη, αν είναι ανοιχτό και δεν φαίνεται αρκετά. Στο επόμενο καρέ: πρώτα αλλάζει η προβολή (και το ύψος
 * της σελίδας), μετά μετριέται. thesi: 'start' = στην κορυφή, 'nearest' = όση κύλιση χρειάζεται, ώστε να μένει και το 3D.
 * @param {Element|null} stoxos
 * @param {{elaxisto?: number, thesi?: 'start'|'nearest'}} [o]
 */
export function fereStinOthoni(stoxos, { elaxisto = ELAXISTO_ORATO, thesi = 'start' } = {}) {
  const win = stoxos?.ownerDocument?.defaultView;
  win?.requestAnimationFrame(() => {
    const r = stoxos.getBoundingClientRect();
    if (r.height && !fainetaiArketa(r, win.innerHeight, elaxisto)) stoxos.scrollIntoView({ block: thesi, behavior: 'instant' });
  });
}

/**
 * @param {{koumpia: Iterable<Element|null>, stoxos: Element|null}} o τα κουμπιά προβολής και το πλαίσιο του σχεδίου· τα υπόλοιπα όπως στη fereStinOthoni
 * @returns {() => void} αποσύνδεση
 */
export function kylisiStinProvoli({ koumpia, stoxos, ...o }) {
  const win = stoxos?.ownerDocument?.defaultView;
  if (!win) return () => {};
  const ac = new win.AbortController();
  for (const k of koumpia) k?.addEventListener('click', () => fereStinOthoni(stoxos, o), { signal: ac.signal });
  return () => ac.abort();
}
