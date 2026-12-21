// ΘΕΜ-01 (#61) σημείο 21: σύνδεσμος που ανοίγει ένα θέμα. Μόνο το guid του θέματος μπαίνει στο «#» (δεν φεύγει στον server)·
// το ίδιο το θέμα το διαβάζει η σελίδα από τη βάση, άρα το βλέπουν μόνο όσοι έχουν σύνδεση. Καθαρή λογική, χωρίς DOM.
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ONOMA = 'thema';

/** Ο σύνδεσμος της σελίδας `href` που δείχνει το θέμα `guid`. Άκυρο guid ή href = null. */
export function ftiaxeSyndesmo(href, guid) {
  if (typeof guid !== 'string' || !GUID_RE.test(guid)) return null;
  let u; try { u = new URL(href); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.hash = `${ONOMA}=${guid.toLowerCase()}`;
  return u.toString();
}

/** Το guid θέματος από το `hash` (π.χ. location.hash), αλλιώς null. Αγνοεί ό,τι άλλο υπάρχει στο hash. */
export function diavaseSyndesmo(hash) {
  if (typeof hash !== 'string') return null;
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const g = p.get(ONOMA);
  return g && GUID_RE.test(g) ? g.toLowerCase() : null;
}
