// Ύψος τομής ενός ορόφου, κοινό για την οριζόντια τομή (tomes.js) και για τις καρφίτσες σημείου κάτοψης (karfitses.js).
// Δικό του αρχείο και όχι στο logiki.js: εκείνο το φορτώνει η σελίδα στο ξεκίνημα, και μια σελίδα που ήταν ήδη ανοιχτή πριν από το
// ανέβασμα κρατά το παλιό. Νέο 3D που θα ζητούσε από αυτό κάτι καινούργιο δεν θα άνοιγε καθόλου (3D-ΟΡΟΦ-05).

/** Η στάθμη τομής της κάτοψης (stathmes.tomi, +1,00 από το δάπεδο), ή null όταν ο όροφος δεν έχει δική του (στέγη: κενές στάθμες). */
export function stathmiTomis(fo) {
  const t = fo?.stathmes?.tomi;
  return typeof t === 'number' && Number.isFinite(t) ? t : null;
}

/**
 * Ύψος τομής του ορόφου (y του 3D, μ.) από την εγγραφή του στο ευρετήριο: η στάθμη τομής του ή, χωρίς αυτήν, κάτω άκρο του ορόφου
 * + 1 μ. null όταν δεν το ξέρουμε.
 */
export function ypsosOrofouApoFlo(fo) {
  const t = stathmiTomis(fo);
  if (t !== null) return t;
  const z = Array.isArray(fo?.bbox) ? fo.bbox[1] : NaN;
  return typeof z === 'number' && Number.isFinite(z) ? z + 1 : null;
}
