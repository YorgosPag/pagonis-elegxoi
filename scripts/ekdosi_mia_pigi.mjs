// Έκδοση σελίδας: μία πηγή αλήθειας (#110). Η έκδοση και το ιστορικό που βλέπει η σελίδα (ergo.js: ekdosi, ekdoseis)
// βγαίνουν κατά το ανέβασμα από το ΕΚΔΟΣΕΙΣ.json, το ίδιο που διαβάζουν το Telegram και το sygxronismos.mjs.
// Το ergo.js του φακέλου _CLAUDE ΔΕΝ αλλάζει· διορθώνεται μόνο η εικόνα που ανεβαίνει στη βάση.
export const ORIO_ISTORIKOU = 30;   // όσες εγγραφές κρατά η σελίδα στο ιστορικό (όπως το nok_fylla.py)
export const SIMA_ASYMFONIAS = 'ΑΣΥΜΦΩΝΙΑ ΕΚΔΟΣΗΣ';

/** timi = περιεχόμενο του ergo.js, ekdoseis = η λίστα του ΕΚΔΟΣΕΙΣ.json (πρώτη = τρέχουσα).
 *  Επιστρέφει { timi (νέο αντικείμενο), asymfonia: null | κείμενο }. Χωρίς εγγραφές ⇒ τίποτα δεν αλλάζει· ergo.js χωρίς ekdosi ⇒ η σελίδα παίρνει την έκδοση χωρίς ασυμφωνία. */
export function miaPigiEkdosis(timi, ekdoseis) {
  if (!Array.isArray(ekdoseis) || !ekdoseis.length || ekdoseis[0]?.v == null) return { timi, asymfonia: null };
  const selida = timi?.ekdosi?.v ?? null, pigi = ekdoseis[0].v;
  const asymfonia = selida == null || String(selida) === String(pigi) ? null
    : `${SIMA_ASYMFONIAS}: το ergo.js λέει ${selida}, το ΕΚΔΟΣΕΙΣ.json λέει ${pigi}· η σελίδα θα δείξει ${pigi}`;
  return { timi: { ...timi, ekdosi: ekdoseis[0], ekdoseis: ekdoseis.slice(0, ORIO_ISTORIKOU) }, asymfonia };
}
