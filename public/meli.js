// meli.js — μητρώο μελών ομάδας ανά έργο (ΟΜΑΔΑ-01, #536· απόφαση Γιώργου 23/12/2026).
// Όπως τα Members του ACC / BIM 360 και ο ρόλος ανά μέλος του ISO 19650: ταυτότητα = email του λογαριασμού (κλειδί,
// ίδια μετατροπή με το epitrepomenoi), εμφάνιση = πλήρες όνομα + πατρώνυμο + ιδιότητα. ΔΕΝ βασιζόμαστε στο όνομα του
// λογαριασμού Google: δύο «Νέστορας Παγώνης» φαίνονται παντού διαφορετικά:
//   «Νέστορας Παγώνης (του Γρηγορίου) · Οικονομολόγος» / «Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός».
// Βάση: meli/<έργο>/<κλειδί email> = { onoma, patronymo?, idiotita?, eikona? }· το γράφει ΜΟΝΟ ο Γιώργος με
// `node scripts/meli.mjs` (κανόνες: database.rules.json, meli/$ergo). Κανένα τηλέφωνο, κανένα email ως τιμή.
// Καθαρές συναρτήσεις, χωρίς DOM και χωρίς δίκτυο: τις χρησιμοποιούν ο fortotis.js (σελίδα) και το scripts/meli.mjs.

export const RIZA = 'meli';
/** Ανώτατο μήκος ανά πεδίο (ίδιο με τους κανόνες της βάσης). */
export const ORIA = Object.freeze({ onoma: 60, patronymo: 40, idiotita: 60 });
/** Ανώτατο μήκος του συγγραφέα θέματος / σχολίου (themata.js, κανόνες sxolia/syggrafeas). */
export const MEGISTO_SYGGRAFEA = 80;
const PEDIA = Object.keys(ORIA);
/**
 * Εικόνα μέλους (avatar): μικρογραφία ~128×128 jpeg/webp/png ως data URL, κάτω από ~20 KB (όπως οι φωτογραφίες προφίλ
 * του ACC / Google Workspace). Ζει ΜΟΝΟ στη βάση (τη διαβάζουν οι επιτρεπόμενοι του έργου), ποτέ στο git / public/.
 */
export const MEGISTI_EIKONA = 28000;
const EIKONA = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/;

/** Έγκυρη εικόνα μέλους ή null. */
export function egkyriEikona(v) {
  return typeof v === 'string' && v.length <= MEGISTI_EIKONA && EIKONA.test(v) ? v : null;
}

const keimeno = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** Ίδια μετατροπή με το database.rules.json και το scripts/koina.mjs: μικρά γράμματα, τελείες σε κόμματα· άκυρο → null. */
export function kleidiMelous(email) {
  const e = String(email ?? '').trim().toLowerCase();
  return /^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e) ? e.replaceAll('.', ',') : null;
}

/**
 * Έγκυρη εγγραφή μέλους ή null. onoma υποχρεωτικό· patronymo / idiotita προαιρετικά. Τίποτα που μοιάζει με email ή
 * τηλέφωνο (το μητρώο κρατά μόνο ό,τι φαίνεται). Το πατρώνυμο γράφεται σε γενική, με ή χωρίς «του»/«της».
 */
export function egkyroMelos(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  if (Object.keys(m).some(k => !PEDIA.includes(k) && k !== 'eikona')) return null;
  const o = {};
  for (const k of PEDIA) {
    if (m[k] != null && typeof m[k] !== 'string') return null;
    const v = keimeno(m[k]);
    if (v.length > ORIA[k] || /@|\d{5,}|[<>]/.test(v)) return null;
    if (v) o[k] = v;
  }
  if (o.patronymo) o.patronymo = o.patronymo.replace(/^(του|της)\s+/i, '');
  const eikona = egkyriEikona(m.eikona);   // άκυρη εικόνα: παραλείπεται, το μέλος μένει (φαίνονται τα αρχικά)
  if (eikona) o.eikona = eikona;
  return o.onoma ? Object.freeze(o) : null;
}

/** «Νέστορας Παγώνης (του Γεωργίου)»· χωρίς πατρώνυμο: σκέτο όνομα. */
export function onomaMelous(m) {
  const e = egkyroMelos(m);
  if (!e) return '';
  return e.patronymo ? `${e.onoma} (του ${e.patronymo})` : e.onoma;
}

/** «Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός» — η εμφάνιση παντού (Ομάδα, συζήτηση, θέματα, Telegram). */
export function emfanisiMelous(m) {
  const e = egkyroMelos(m);
  if (!e) return '';
  return [onomaMelous(e), e.idiotita].filter(Boolean).join(' · ');
}

/** Ο κόμβος meli/<έργο> → Map<κλειδί email, εγγραφή>. Άκυρες εγγραφές / κλειδιά παραλείπονται σιωπηλά. */
export function mitrooApo(timi) {
  const map = new Map();
  if (!timi || typeof timi !== 'object') return map;
  for (const [k, v] of Object.entries(timi)) {
    if (!/^[a-z0-9,_+-]+@[a-z0-9-]+(,[a-z0-9-]+)+$/.test(k)) continue;
    const e = egkyroMelos(v);
    if (e) map.set(k, e);
  }
  return map;
}

/**
 * Ποιο ΑΛΛΟ μέλος του μητρώου θα φαινόταν ακριβώς ίδιο με το `melos` (ίδια emfanisiMelous, χωρίς διάκριση πεζών)· κανένα → null.
 * Το scripts/meli.mjs αρνείται τέτοια εγγραφή: ο σκοπός του μητρώου είναι να μη μπερδεύονται δύο μέλη.
 */
export function idioMe(mitroo, kleidi, melos) {
  const s = emfanisiMelous(melos).toLocaleLowerCase('el');
  if (!s) return null;
  for (const [k, e] of mitroo ?? []) if (k !== kleidi && emfanisiMelous(e).toLocaleLowerCase('el') === s) return k;
  return null;
}

/**
 * Ο συνδεδεμένος χρήστης όπως φαίνεται: { onoma, email }. Με εγγραφή στο μητρώο: onoma = emfanisiMelous (κομμένο στους
 * 80 χαρακτήρες του συγγραφέα)· χωρίς: ό,τι έδωσε το stoixeiaXristi (όνομα Google). Χωρίς χρήστη: null.
 */
export function xristisMeMitroo(xristis, mitroo) {
  if (!xristis) return null;
  const e = mitroo?.get?.(kleidiMelous(xristis.email));
  const onoma = e ? emfanisiMelous(e).slice(0, MEGISTO_SYGGRAFEA).trim() : xristis.onoma;
  return Object.freeze({ onoma: onoma || '', email: xristis.email || '' });
}

/**
 * Η «Ομάδα» του ergo.js (onoma, idiotita, foto, tel, email) με το μητρώο: για κάθε μέλος με εγγραφή, onoma = όνομα +
 * πατρώνυμο, idiotita = ιδιότητα και foto = εικόνα του μητρώου (αυτά υπερισχύουν· χωρίς εικόνα μένει το foto του
 * ergo.js, αλλιώς τα αρχικά). Τα υπόλοιπα πεδία μένουν ως έχουν. Μέλη του μητρώου που λείπουν από το ergo.js
 * προστίθενται (όνομα, ιδιότητα, εικόνα). Επιστρέφει νέο πίνακα· δεν αλλάζει τον αρχικό.
 */
export function omadaMeMitroo(omada, mitroo) {
  const lista = Array.isArray(omada) ? omada : [];
  if (!mitroo?.size) return lista;
  const eida = new Set();
  const out = lista.map(m => {
    const k = kleidiMelous(m?.email);
    const e = k && mitroo.get(k);
    if (!e) return m;
    eida.add(k);
    return { ...m, onoma: onomaMelous(e), idiotita: e.idiotita || m.idiotita || '', foto: e.eikona || m.foto || '' };
  });
  for (const [k, e] of mitroo) {
    if (!eida.has(k)) out.push({ onoma: onomaMelous(e), idiotita: e.idiotita || '', ...(e.eikona ? { foto: e.eikona } : {}) });
  }
  return out;
}
