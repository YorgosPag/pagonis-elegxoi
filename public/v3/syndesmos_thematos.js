// ΘΕΜ-01 (#61) σημείο 21: σύνδεσμος που ανοίγει ένα θέμα. Μόνο το guid του θέματος μπαίνει στο «#» (δεν φεύγει στον server)·
// το ίδιο το θέμα το διαβάζει η σελίδα από τη βάση, άρα το βλέπουν μόνο όσοι έχουν σύνδεση. Καθαρή λογική, χωρίς DOM.
import { GUID_RE } from './themata.js';   // ένας κανόνας για το guid θέματος (πεζά, όπως στο BCF)

const ONOMA = 'thema';

/** Ο σύνδεσμος της σελίδας `href` που δείχνει το θέμα `guid` (όπως είναι αποθηκευμένο, πεζά). Άκυρο guid ή href = null. */
export function ftiaxeSyndesmo(href, guid) {
  if (typeof guid !== 'string' || !GUID_RE.test(guid)) return null;
  let u; try { u = new URL(href); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.hash = `${ONOMA}=${guid}`;
  return u.toString();
}

/** Το guid θέματος από το `hash` (π.χ. location.hash), αλλιώς null. Αγνοεί ό,τι άλλο υπάρχει στο hash. */
export function diavaseSyndesmo(hash) {
  if (typeof hash !== 'string') return null;
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const g = p.get(ONOMA);
  const k = g?.toLowerCase();   // ανοχή σε σύνδεσμο που ξαναγράφτηκε με κεφαλαία
  return k && GUID_RE.test(k) ? k : null;
}
