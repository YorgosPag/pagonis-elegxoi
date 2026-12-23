// ΚΟΥΦ-3D-01 (#467): γενικός διακόπτης «Ρολά» στα επίπεδα του v3. Κρύβει / δείχνει ΟΛΑ τα στοιχεία κλάσης IfcShadingDevice
// (ρολά, κουτιά, οδηγοί, φυλλαράκια) σε κάθε όροφο, ανεξάρτητα από το επίπεδο (ly) τους. Όπως το Revit (Visibility/Graphics:
// η κατηγορία και το επίπεδο πρέπει ΚΑΙ τα δύο να επιτρέπουν το στοιχείο): επίπεδο ορατό ΚΑΙ ρολά ορατά ⇒ φαίνεται.
// Καμία ευρετική: μόνο η κλάση IFC του στοιχείου (πεδίο `ifc` ή τμήμα «Ifc…» της διαδρομής `p`, akinito.js · Κ-099).
// Προεπιλογή: ορατά. Η κατάσταση θυμάται στην αποθήκη της σελίδας (όπως οι κλειστές ομάδες)· χωρίς αποθήκη, μόνο για τη συνεδρία.
// Καθαρή λογική, χωρίς DOM· το κουμπί το φτιάχνει το epipeda_ui.js.
import { einaiKlasi } from './akinito.js';

export const KLASI_ROLON = 'IfcShadingDevice';
export const KLEIDI_ROLON = 'v3.epipeda.rola';
export const TITLOS_ROLON = 'Ρολά';

/** Αληθές για στοιχείο κλάσης IfcShadingDevice (και υποτύπου «IfcShadingDevice.<…>»). */
export const einaiRolo = f => einaiKlasi(f, KLASI_ROLON);

/** Τα ρολά των ορόφων: stoixeiaOrofon = [[orofos, feats[]]…] → [{orofos, id}] (id = θέση στον πίνακα, όπως στο oratotita.js). */
export function stoixeiaRolon(stoixeiaOrofon) {
  const ap = [];
  for (const [orofos, feats] of stoixeiaOrofon || []) {
    if (!Array.isArray(feats)) continue;
    feats.forEach((f, id) => { if (einaiRolo(f)) ap.push({ orofos, id }); });
  }
  return ap;
}

/** Η αποθηκευμένη κατάσταση: true (ορατά, προεπιλογή) ή false. Άγνωστη τιμή, σφάλμα ή χωρίς αποθήκη → true. */
export function diavaseRola(apothiki) {
  try { return apothiki?.getItem?.(KLEIDI_ROLON) !== '0'; } catch { return true; }
}

export function grapseRola(apothiki, orato) {
  try { apothiki?.setItem?.(KLEIDI_ROLON, orato ? '1' : '0'); } catch { /* μόνο για τη συνεδρία */ }
}

/**
 * Ό,τι πρέπει να κρυφτεί ώστε να ισχύει «ρολά κρυφά»: τα ρολά που φαίνονται ακόμη (π.χ. μετά από «Όλα» ή σε όροφο που μόλις
 * φορτώθηκε). komvos = v3.oratotita.komvos. orato = true ⇒ τίποτα: ο διακόπτης ανοιχτός δεν επιβάλλει ορατότητα, αποφασίζουν
 * τα επίπεδα.
 */
export function rolaGiaApokrypsi(rola, orato, komvos) {
  if (orato || !rola?.length) return [];
  return rola.filter(x => komvos([x]) !== 'false');
}
