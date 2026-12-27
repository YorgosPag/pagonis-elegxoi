// ΟΜΑΔ-09 (ADR-0028): τα δίκτυα (ομάδα «Η/Μ») φορούν παντού το χρώμα του συστήματός τους, όπως τα «Piping / Duct Systems» του
// Revit: στις όψεις («Επίπεδα» ΚΑΙ «Υλικά», σκιασμένη και ρεαλιστική), στις ακμές και στο γέμισμα της τομής. Μια πρίζα είναι λίγα
// pixel: γκρι ακμές ή μαύρο καπάκι τομής θα έκρυβαν το χρώμα της. Εξαίρεση: το στυλ «Σχηματικό» (ctx.styl).
// Το ποιο χρώμα το λέει το xromaEpipedou (κατάλογος xromata_diktyon.js)· εδώ μόνο το ΠΟΥ ισχύει. Καθαρή λογική, χωρίς three.js.
import { analysiEpipedou, xromaEpipedou } from './taxinomisi_epipedon.js';

/** Ακμή και περίγραμμα τομής = το χρώμα του δικτύου × τόσο (γραμμικό φως)· 0,55 = περίπου κατά ένα τέταρτο πιο σκούρο στην οθόνη. */
export const SKIA_GRAMMIS = 0.55;

/** e = userData του υλικού στο GLB ({layer, layer_rgb}) → το χρώμα του δικτύου, ή null για ό,τι δεν είναι δίκτυο. */
export const xromaSystimatos = e => (analysiEpipedou(e?.layer)?.omada === 'D' ? xromaEpipedou(e.layer, { [e.layer]: e.layer_rgb }) : null);

/** Πλέγματα ορόφου → Map(στοιχείο → χρώμα δικτύου)· κενό σε όροφο χωρίς δίκτυα. */
export function systimataPlegmaton(meshes) {
  const ana = new Map();
  for (const o of meshes) {
    const x = xromaSystimatos(o.userData.vasiko?.userData);
    if (x) for (const id of o.userData.ids ?? []) ana.set(id, x);
  }
  return ana;
}
