// 3D-ΚΑΤ-01 (ADR-0038): ποια ομάδα επιπέδων φαίνεται σε ποια σελίδα με 3D. ΕΝΑΣ πίνακας, ίδιος για όλα τα έργα: νέα ομάδα (π.χ. οι
// φάσεις κατασκευής) θέλει μία γραμμή εδώ. Τα δεδομένα στη βάση είναι κοινά· ο προβολέας κάθε σελίδας κρατά από το ευρετήριο μόνο
// ό,τι δείχνει (dimiourgia, r.selida), άρα ούτε κατεβάζει τα άλλα. Καθαρή λογική, χωρίς DOM και χωρίς three.js.
import { SYNODA } from './synodeutika.js';
import { omadaEpipedou } from './taxinomisi_epipedon.js';

/** Το τελειωμένο κτίριο: σελίδα ελέγχων και μελέτη. */
export const TELEIOMENO = 'teleiomeno';
/** Η σελίδα «3D Κατασκευής». */
export const KATASKEVI = 'kataskevi';

const MONO_TELEIOMENO = Object.freeze([TELEIOMENO]);
/** Ομάδα (taxinomisi_epipedon.js) → σελίδες. */
export const SELIDES_OMADON = Object.freeze({
  A: Object.freeze([TELEIOMENO, KATASKEVI]),   // Φέρων
  K: Object.freeze([KATASKEVI]),               // Καλούπια
  M: Object.freeze([TELEIOMENO, KATASKEVI]),   // Διακοσμητικά όψεων
  B: MONO_TELEIOMENO, C: MONO_TELEIOMENO, D: MONO_TELEIOMENO, G: MONO_TELEIOMENO, E: MONO_TELEIOMENO, P: MONO_TELEIOMENO,
  F: MONO_TELEIOMENO, X: MONO_TELEIOMENO, L: MONO_TELEIOMENO,
});
/** Πεδία του ευρετηρίου που δείχνουν σε δικό τους αρχείο, και η ομάδα τους: χωρίς το πεδίο ο viewer δεν το ζητά. */
const PEDIA = Object.freeze({ xoroi: 'X', domatia: 'X', fos_aeras: 'X', koufomata: 'B', xromata_opseon: 'B' });

export const omadaStiSelida = (omada, selida) => (SELIDES_OMADON[omada] ?? MONO_TELEIOMENO).includes(selida);
export const epipedoStiSelida = (ly, selida) => omadaStiSelida(omadaEpipedou(ly), selida);

/**
 * Το ευρετήριο όπως το βλέπει μια σελίδα: χωρίς τα πακέτα των άλλων ομάδων και τα επίπεδά τους. Το αρχικό δεν αλλάζει.
 * Πακέτο που δεν δηλώνει τα επίπεδά του (π.χ. το έδαφος) ανήκει στο τελειωμένο κτίριο.
 * Τα χρώματα των επιπέδων (layers) του τελειωμένου κτιρίου μένουν το ίδιο αντικείμενο: τα διορθώνει ο προβολέας και τα διαβάζει η σελίδα.
 * Ένα ξένο επίπεδο φεύγει μόνο αν ήρθε με πακέτο: μέσα στο αρχείο ορόφου μπορεί να έχει στοιχείο που η σελίδα δείχνει (η πλάκα του
 * έρκερ στην κατασκευή), και θα έμενε χωρίς χρώμα και χωρίς κουμπί.
 */
export function euretirioSelidas(idx, selida) {
  if (!Array.isArray(idx?.orofoi)) return idx;
  const synoda = Array.isArray(idx.synoda) ? idx.synoda : SYNODA;
  const menei = s => (s?.epipeda?.length ? s.epipeda.some(ly => epipedoStiSelida(ly, selida)) : selida === TELEIOMENO);
  const menoun = synoda.filter(menei), krata = new Set(menoun.map(s => String(s.paketo)));
  const ektos = synoda.filter(s => !menei(s));
  if (selida === TELEIOMENO && !ektos.length) return idx;
  const fevgoun = new Set(ektos.map(s => String(s.paketo)).filter(id => !krata.has(id)));
  const apoPaketa = new Set(ektos.flatMap(s => s.epipeda ?? []));
  const xeno = ly => apoPaketa.has(ly) && !epipedoStiSelida(ly, selida);
  const xorisXena = o => (o ? Object.fromEntries(Object.entries(o).filter(([ly]) => !xeno(ly))) : o);
  const neo = { ...idx, synoda: menoun, orofoi: idx.orofoi.filter(o => !fevgoun.has(String(o.id))), layers: selida === TELEIOMENO ? idx.layers : xorisXena(idx.layers) };
  if (Array.isArray(idx.materials)) neo.materials = idx.materials.filter(m => !xeno(m.layer));
  if (idx.metriseis_epipedon) neo.metriseis_epipedon = xorisXena(idx.metriseis_epipedon);
  for (const [k, o] of Object.entries(PEDIA)) if (!omadaStiSelida(o, selida)) delete neo[k];
  return neo;
}
