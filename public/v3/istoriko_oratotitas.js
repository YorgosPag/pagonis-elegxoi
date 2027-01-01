// Επιστροφή σε προηγούμενη ορατότητα (ADR-0027). Δύο κινήσεις, όπως στο AutoCAD:
//   · «Πίσω» μετά από «Μόνο» = LAYUNISO: ό,τι φαινόταν πριν από το «Μόνο», μαζί με όσα άλλαξε ο χρήστης μετά από αυτό.
//   · «Προηγούμενη προβολή» = LAYERP: ένα βήμα πίσω, ακριβώς όπως ήταν.
// Η κατάσταση μένει μία, του oratotita.js· εδώ μόνο οι φωτογραφίες της. Καθαρή λογική, χωρίς DOM και χωρίς three.js.

/** Πόσα βήματα κρατά η «Προηγούμενη προβολή». Σχεδιαστική τιμή χωρίς πηγή· κάθε βήμα είναι ένα byte ανά στοιχείο. */
export const VIMATA = 20;
/** Τιμή φωτογραφίας «ό,τι λένε οι κανόνες»: όροφος που φόρτωσε μετά τη φωτογραφία. */
export const KATA_KANONA = 2;

/** Ταυτότητα ενός «Μόνο»: ίδια για τον ίδιο κόμβο ή τα ίδια στοιχεία, από όποιο κουμπί κι αν πατηθεί. */
export const kleidiMono = k => (Array.isArray(k) ? k : [k]).map(x => JSON.stringify([x?.orofos ?? null, x?.ly ?? null, x?.id ?? null])).sort().join();

const idiaPinakes = (a, b) => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]));
const idiaSynola = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const idioiXartes = (a, b, idio = Object.is) => a.size === b.size && [...a].every(([k, x]) => b.has(k) && idio(x, b.get(k)));

/** Ίδια ορατότητα και ίδιοι κανόνες; */
export const idies = (a, b) => a.neoiKryfoi === b.neoiKryfoi && a.kanonasOpsis === b.kanonasOpsis && idiaSynola(a.kleista, b.kleista) && idiaSynola(a.xoroi, b.xoroi)
  && idioiXartes(a.epiloges, b.epiloges) && idioiXartes(a.alla, b.alla) && idioiXartes(a.kat, b.kat, idiaPinakes);

/**
 * LAYUNISO: η φωτογραφία πριν από το «Μόνο», με όσα άλλαξε ο χρήστης από τότε.
 * @param prin πριν · @param meta αμέσως μετά το «Μόνο» · @param tora τώρα · @param epipeda όσα άνοιξε ή έκλεισε σε όλους τους ορόφους
 * μετά το «Μόνο» (επίπεδο → ορατό): μένουν όπως τα άφησε, και στους ορόφους που θα φορτώσουν · @param exeiArxiki επίπεδο με αρχική κατάσταση; ·
 * @param epipedoTou (όροφος, θέση) → επίπεδο του στοιχείου
 */
export function xorisMono(prin, meta, tora, epipeda, exeiArxiki, epipedoTou) {
  const kat = new Map();
  for (const [r, t] of tora.kat) {
    const p = prin.kat.get(r), m = meta.kat.get(r);
    kat.set(r, t.map((x, i) => ((m && x !== m[i]) || (epipeda.size && epipeda.has(epipedoTou(r, i))) ? x : p?.[i] ?? KATA_KANONA)));
  }
  const kleista = new Set(prin.kleista), epiloges = new Map(prin.epiloges), xoroi = new Set(prin.xoroi), alla = new Map(prin.alla);
  for (const [ly, orato] of epipeda) { if (orato) kleista.delete(ly); else kleista.add(ly); if (exeiArxiki(ly)) epiloges.set(ly, orato); }
  for (const [ly, e] of tora.epiloges) if (e === null && meta.epiloges.get(ly) !== null) epiloges.set(ly, null);
  for (const ly of new Set([...tora.xoroi, ...meta.xoroi])) if (tora.xoroi.has(ly) !== meta.xoroi.has(ly)) { if (tora.xoroi.has(ly)) xoroi.add(ly); else xoroi.delete(ly); }
  for (const [k, x] of tora.alla) if (x !== meta.alla.get(k)) alla.set(k, x);
  return { ...prin, kat, kleista, epiloges, xoroi, alla };
}
