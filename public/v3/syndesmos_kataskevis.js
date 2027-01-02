// 3D-ΚΑΤ-01 (ADR-0038): σύνδεσμος προς στοιχείο στη σελίδα «3D Κατασκευής». Ίδιο «#stoixeio=» με το syndesmos_stoixeiou.js· κτίριο και
// όροφος μπαίνουν στη διεύθυνση όταν τα ξέρει το φύλλο, ώστε να κατέβει μόνο ο όροφός του. Χωρίς αυτά η σελίδα το ψάχνει.
import { ftiaxeSyndesmoStoixeiou } from './syndesmos_stoixeiou.js';

/** Κατηγορίες λεπτομερειών (leptomereies-koina.js) που δείχνουν στη σελίδα κατασκευής. Οι άλλες δείχνουν στο τελειωμένο κτίριο. */
export const KATIGORIES_KATASKEVIS = Object.freeze(['kaloupia']);

export function ftiaxeSyndesmoKataskevis(ergo, gids, { ktirio = null, orofos = null } = {}) {
  const teleiomeno = ftiaxeSyndesmoStoixeiou(ergo, gids);
  if (!teleiomeno) return null;
  const p = new URLSearchParams({ ergo });
  if (ktirio != null) p.set('ktirio', ktirio);
  if (orofos != null) p.set('orofos', orofos);
  return `/kataskevi.html?${p}${teleiomeno.slice(teleiomeno.indexOf('#'))}`;
}

/** Ο σύνδεσμος ενός φύλλου λεπτομέρειας προς τα στοιχεία `gids`: στη σελίδα που τα δείχνει. thesi: { ktirio, orofos } όταν είναι γνωστά. */
export function syndesmosFyllou(ergo, kataskevi, gids, thesi = null) {
  if (!KATIGORIES_KATASKEVIS.includes(kataskevi?.katigoria)) return ftiaxeSyndesmoStoixeiou(ergo, gids);
  const pou = thesi ?? (kataskevi.sto3d ?? []).find(m => gids.every(g => m.stoixeia.includes(g))) ?? {};
  return ftiaxeSyndesmoKataskevis(ergo, gids, { ktirio: pou.ktirio ?? (kataskevi.ktiria?.length === 1 ? kataskevi.ktiria[0] : null), orofos: pou.orofos });
}
