// parousia.js — «Συνδεδεμένος τώρα» (ΠΑΡΟΥΣΙΑ-01, #549): ποιο μέλος της ομάδας είναι μέσα στη σελίδα ΤΩΡΑ, με πράσινη
// τελεία στο «Ομάδα», όπως το presence του Google Docs, του Teams, του Figma και του Autodesk Construction Cloud.
// Ο επίσημος τρόπος του Firebase Realtime Database (δωρεάν πλάνο Spark, χωρίς Functions / Storage):
// https://firebase.google.com/docs/database/web/offline-capabilities#section-presence
//  · Καταγραφή: ακρόαση του `.info/connected`· σε κάθε σύνδεση νέο υποκλειδί σύνδεσης (push) κάτω από
//      parousia/<έργο>/<uid>/<σύνδεση> = { m, t }, πρώτα onDisconnect().remove() και μετά set. Ένα υποκλειδί ανά καρτέλα /
//      συσκευή, όπως στο παράδειγμα της Firebase: όταν κλείνει η μία καρτέλα, το μέλος μένει «μέσα» όσο είναι ανοιχτή άλλη.
//      m = SHA-256 του email (το ίδιο ψευδώνυμο με το episkepseis.js, GDPR άρθ. 4(5))· t = ώρα του διακομιστή.
//      Ούτε email ούτε όνομα στη βάση. Ανώνυμος επισκέπτης: τίποτα.
//  · Ανάγνωση: ακρόαση (onValue) του parousia/<έργο> ΜΟΝΟ όσο είναι ανοιχτό το «Ομάδα» (kelyfos.js) και σταματά όταν
//    κλείνει: ελάχιστη κίνηση.
// Τι επιτρέπεται το λένε οι κανόνες (database.rules.json, parousia/$ergo). Καμία καθολική μεταβλητή.

import { kanonikoEmail, psevdonymo } from './episkepseis.js';

export const RIZA = 'parousia';
const HASH_RE = /^[a-f0-9]{64}$/;

/**
 * Δηλώνει την παρουσία του χρήστη όσο είναι ανοιχτή η σελίδα.
 * @param {{ fb: { ref: (p: string) => any, onValue: (r: any, cb: (s: { val: () => any }) => void) => () => void,
 *                 push: (r: any) => any, onDisconnect: (r: any) => { remove: () => Promise<void> },
 *                 set: (r: any, v: any) => Promise<void>, serverTimestamp: () => any },
 *           ergo: string, xristis: { uid?: string, email?: string }|null, subtle?: SubtleCrypto,
 *           sfalma?: (e: any) => void }} o
 * @returns {Promise<(() => void)|null>} συνάρτηση που σταματά την ακρόαση του `.info/connected`· null = τίποτα δεν έγινε
 *   (ανώνυμος / χωρίς email / χωρίς έργο). Αποτυχία εγγραφής (π.χ. κανόνες που δεν ανέβηκαν ακόμη) → sfalma, σιωπηλά.
 */
export async function dilose({ fb, ergo, xristis, subtle, sfalma = () => {} } = {}) {
  const uid = xristis?.uid;
  if (!fb || !ergo || typeof uid !== 'string' || !uid) return null;
  const m = await psevdonymo(xristis.email, subtle);
  if (!m) return null;
  const riza = fb.ref(`${RIZA}/${ergo}/${uid}`);
  return fb.onValue(fb.ref('.info/connected'), s => {
    if (s?.val?.() !== true) return;
    const syndesi = fb.push(riza);
    Promise.resolve()
      .then(() => fb.onDisconnect(syndesi).remove())
      .then(() => fb.set(syndesi, { m, t: fb.serverTimestamp() }))
      .catch(sfalma);
  });
}

/** Τα ψευδώνυμα (m) που είναι μέσα τώρα, από την τιμή του parousia/<έργο> ({ uid: { σύνδεση: { m, t } } }). */
export function mesaTora(timi) {
  const mesa = new Set();
  for (const syndeseis of Object.values(timi ?? {})) {
    if (!syndeseis || typeof syndeseis !== 'object') continue;
    for (const e of Object.values(syndeseis)) if (e && HASH_RE.test(e.m ?? '')) mesa.add(e.m);
  }
  return mesa;
}

/**
 * Πάροχος για το «Ομάδα»: (emails, otanAllazei) → stamata. Ακούει το parousia/<έργο> και σε κάθε αλλαγή καλεί
 * otanAllazei(Map<κανονικό email, boolean>)· stamata() σταματά την ακρόαση (στο κλείσιμο του αναδυομένου).
 * @param {{ fb: { ref: (p: string) => any, onValue: (r: any, cb: (s: any) => void, err?: (e: any) => void) => () => void },
 *           ergo: string, subtle?: SubtleCrypto }} o
 */
export function paroxos({ fb, ergo, subtle } = {}) {
  if (!fb || !ergo) return null;
  return (emails, otanAllazei, sfalma = () => {}) => {
    let stamatise = false, akroasi = null;
    const lista = [...new Set((emails ?? []).map(kanonikoEmail).filter(Boolean))];
    Promise.all(lista.map(async e => [e, await psevdonymo(e, subtle)])).then(zevgi => {
      if (stamatise) return;
      akroasi = fb.onValue(fb.ref(`${RIZA}/${ergo}`), s => {
        const mesa = mesaTora(s?.val?.());
        otanAllazei?.(new Map(zevgi.filter(([, m]) => m).map(([e, m]) => [e, mesa.has(m)])));
      }, sfalma);
    }).catch(sfalma);
    return () => {
      stamatise = true;
      if (typeof akroasi === 'function') akroasi();
      akroasi = null;
    };
  };
}
