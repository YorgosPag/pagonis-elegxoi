// Η «Κάτοψη μελέτης» χωρίς κωδικό στη διεύθυνση (π.χ. από την καρτέλα στο «3D Κατασκευής»): ανοίγει το τελευταίο ακίνητο που είδε ο ίδιος
// χρήστης σε αυτό το έργο, αλλιώς το πρώτο της λίστας του επιλογέα. Μένει μόνο ο κωδικός, στην τοπική αποθήκη του browser, ανά έργο και
// χρήστη. Ό,τι δεν έχει μελέτη στη βάση προσπερνιέται, ώστε να μην ανοίγει σελίδα με μήνυμα λάθους. Χωρίς DOM.
import { KODIKOS_AKINITOU } from './arxeia.js';

const kleidi = (ergo, uid) => `teleytaio-akinito:${ergo}:${uid}`;

/** Το τελευταίο ακίνητο, ή null. Κλειστή ή χαλασμένη αποθήκη = κανένα. */
export function diavaseTeleytaio(mnimi, ergo, uid) {
  try { const k = mnimi?.getItem(kleidi(ergo, uid)); return KODIKOS_AKINITOU.test(k ?? '') ? k : null; } catch { return null; }
}

export function grapseTeleytaio(mnimi, ergo, uid, kwd) {
  try { if (KODIKOS_AKINITOU.test(kwd ?? '')) mnimi?.setItem(kleidi(ergo, uid), kwd); } catch { /* ιδιωτική περιήγηση ή γεμάτη αποθήκη: απλώς δεν το θυμάται */ }
}

/**
 * Ποιο ακίνητο ανοίγει. exeiMeleti(κωδικός) και lista() → [{ kwd }] διαβάζουν από τη βάση· η λίστα ζητείται μόνο όταν δεν αρκεί το τελευταίο.
 * Αν κανένα δεν έχει μελέτη, το πρώτο της λίστας: η σελίδα του λέει τι λείπει, με τον επιλογέα διαθέσιμο. → κωδικός, ή null για άδεια λίστα
 */
export async function dialexeAkinito({ teleytaio, lista, exeiMeleti }) {
  if (teleytaio && await exeiMeleti(teleytaio)) return teleytaio;
  const l = (await lista()).map(a => a.kwd).filter(k => KODIKOS_AKINITOU.test(k));
  for (const k of l) if (k !== teleytaio && await exeiMeleti(k)) return k;
  return l[0] ?? null;
}

/** Η ίδια διεύθυνση με έργο και ακίνητο· ό,τι άλλο έγραφε (π.χ. όροφος) μένει. */
export function meAkinito(href, ergo, kwd) {
  const u = new URL(href);
  u.searchParams.set('ergo', ergo);
  u.searchParams.set('akinito', kwd);
  return u.href;
}
