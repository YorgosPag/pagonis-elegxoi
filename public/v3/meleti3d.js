// ΜΕΛ-3D, φάση 2: το 3D της σελίδας μελέτης = ο viewer v3 με τα ίδια GLB της σελίδας ελέγχων (Κ-099: καμία δεύτερη
// γεωμετρία). Ανοίγει ΜΟΝΟ τους ορόφους του ακινήτου (μεζονέτα: όλα τα επίπεδά της, ADR-0023) και τον απομονώνει με κουτί τομής (akinito.js). Η σελίδα-κέλυφος
// δίνει ευρετήριο, φόρτωση GLB (με έλεγχο sha256 από τον v3) και το κριτήριο «ποιος χώρος είναι του ακινήτου».
// Η εξάρτηση dimiourgia εγχέεται (προεπιλογή: του pyrinas.js) ώστε να δοκιμάζεται χωρίς WebGL.
import { apomonoseAkinito, PERITHORIO } from './akinito.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{euretirio, fortosi, orofos, einaiTouAkinitou, xoroiFeats?, epipeda?, perithorio?, orofi?, dimiourgia?, xromata?, akinito?}} r
 *   xoroiFeats: οι χώροι (feats του GLB χώρων) του ορόφου, όταν το GLB του ορόφου δεν τους έχει (πραγματικό μοντέλο).
 *   epipeda: [{orofos, xoroiFeats}] όλων των ορόφων του ακινήτου, από κάτω προς τα πάνω· χωρίς αυτό, μόνο ο `orofos`.
 *   akinito: {kwd, domatia: () => feats} το ακίνητο της σελίδας, για το κλικ στο «Μπες μέσα» (anthropaki_ui.js).
 * deixeEpipeda(orofos | null): μόνο ένα επίπεδο, ή όλα (null). Οι φορτωμένοι όροφοι δεν ξαναφορτώνονται.
 * @returns {Promise<{ok: true, v3, kouti, xoroi, diakoptis: (orofi:boolean)=>Promise<object>, deixeEpipeda: (orofos)=>Promise<object>} | {ok: false, minima: string}>}
 */
export async function anoixeMeleti3d(canvas, r = {}) {
  const { euretirio, fortosi, orofos, einaiTouAkinitou, xoroiFeats = null, epipeda = null, perithorio = PERITHORIO, xromata, akinito = null } = r;
  if (typeof einaiTouAkinitou !== 'function') return { ok: false, minima: 'Λείπει το κριτήριο του ακινήτου.' };
  if (orofos == null || !(euretirio?.orofoi || []).some(o => String(o.id) === String(orofos))) {
    return { ok: false, minima: `Δεν υπάρχει όροφος ${orofos} στο ευρετήριο.` };
  }
  const dimiourgia = r.dimiourgia || (await import('./pyrinas.js')).dimiourgia;
  let v3;
  try {
    v3 = dimiourgia(canvas, { euretirio, fortosi, xromata, akinito, orofos: String(orofos), leitourgia: 'one', tomiArxiki: 'orofos', synoda: [] /* μόνο το διαμέρισμα, χωρίς έδαφος (ΕΔΑΦ-01) */ });
  } catch (e) {
    return { ok: false, minima: `Το 3D δεν ξεκίνησε: ${e.message}` };
  }
  let mono = null, meOrofi = !!r.orofi;   // mono: το επίπεδο που φαίνεται μόνο του· null = όλα
  const apomonose = orofi => {
    meOrofi = orofi;
    const e = mono && epipeda?.find(x => String(x.orofos) === mono);
    return apomonoseAkinito(v3, { orofos: e ? e.orofos : orofos, einaiTouAkinitou, xoroiFeats, epipeda: e ? [e] : epipeda, perithorio, orofi });
  };
  const deixeEpipeda = id => { mono = id == null ? null : String(id); return apomonose(meOrofi); };
  let a;
  try { a = await apomonose(!!r.orofi); } catch (e) { a = { ok: false, minima: `Η φόρτωση του ορόφου απέτυχε: ${e.message}` }; }
  if (!a.ok) { v3.katastrofi?.(); return { ok: false, minima: a.minima }; }
  return { ok: true, v3, kouti: a.kouti, xoroi: a.xoroi, diakoptis: apomonose, deixeEpipeda };
}
