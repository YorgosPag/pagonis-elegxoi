// ΜΕΛ-3D (#65), φάση 2: το 3D της σελίδας μελέτης = ο viewer v3 με τα ίδια GLB της σελίδας ελέγχων (Κ-099: καμία δεύτερη
// γεωμετρία). Ανοίγει ΜΟΝΟ τον όροφο του ακινήτου και τον απομονώνει με κουτί τομής (akinito.js). Η σελίδα-κέλυφος
// δίνει ευρετήριο, φόρτωση GLB (με έλεγχο sha256 από τον v3) και το κριτήριο «ποιος χώρος είναι του ακινήτου».
// Η εξάρτηση dimiourgia εγχέεται (προεπιλογή: του pyrinas.js) ώστε να δοκιμάζεται χωρίς WebGL.
import { apomonoseAkinito, PERITHORIO } from './akinito.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{euretirio, fortosi, orofos, einaiTouAkinitou, xoroiFeats?, perithorio?, orofi?, dimiourgia?, xromata?}} r
 *   xoroiFeats: οι χώροι (feats του GLB χώρων) του ορόφου, όταν το GLB του ορόφου δεν τους έχει (πραγματικό μοντέλο).
 * @returns {Promise<{ok: true, v3, kouti, xoroi, diakoptis: (orofi:boolean)=>Promise<object>} | {ok: false, minima: string}>}
 */
export async function anoixeMeleti3d(canvas, r = {}) {
  const { euretirio, fortosi, orofos, einaiTouAkinitou, xoroiFeats = null, perithorio = PERITHORIO, xromata } = r;
  if (typeof einaiTouAkinitou !== 'function') return { ok: false, minima: 'Λείπει το κριτήριο του ακινήτου.' };
  if (orofos == null || !(euretirio?.orofoi || []).some(o => String(o.id) === String(orofos))) {
    return { ok: false, minima: `Δεν υπάρχει όροφος ${orofos} στο ευρετήριο.` };
  }
  const dimiourgia = r.dimiourgia || (await import('./pyrinas.js')).dimiourgia;
  let v3;
  try {
    v3 = dimiourgia(canvas, { euretirio, fortosi, xromata, orofos: String(orofos), leitourgia: 'one', tomiArxiki: 'orofos' });
  } catch (e) {
    return { ok: false, minima: `Το 3D δεν ξεκίνησε: ${e.message}` };
  }
  const apomonose = orofi => apomonoseAkinito(v3, { orofos, einaiTouAkinitou, xoroiFeats, perithorio, orofi });
  let a;
  try { a = await apomonose(!!r.orofi); } catch (e) { a = { ok: false, minima: `Η φόρτωση του ορόφου απέτυχε: ${e.message}` }; }
  if (!a.ok) { v3.katastrofi?.(); return { ok: false, minima: a.minima }; }
  return { ok: true, v3, kouti: a.kouti, xoroi: a.xoroi, diakoptis: apomonose };
}
