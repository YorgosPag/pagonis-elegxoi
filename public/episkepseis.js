// episkepseis.js — «Είδε την έκδοση» (ΕΙΔΕ-01, απόφαση Γιώργου 21/12/2026): ποιο μέλος της ομάδας άνοιξε κάθε έκδοση
// της σελίδας, όπως το «Viewed by» του Autodesk Construction Cloud και του BIMcollab.
//  · Καταγραφή: ΜΙΑ εγγραφή ανά συνδεδεμένο χρήστη ανά έκδοση, στο episkepseis/<έργο>/<έκδοση>/<uid> = { t, ekdosi, m }.
//      t = ώρα του διακομιστή (serverTimestamp), ekdosi = π.χ. '45.22.0', m = SHA-256 του email σε μικρά γράμματα
//      (ψευδώνυμο, GDPR άρθ. 4(5)): ούτε email ούτε όνομα στη βάση. Με το m η σελίδα βρίσκει ποιο μέλος του `omada`
//      (ergo.js) είναι, γιατί η ομάδα του έργου είναι γραμμένη με email και όχι με uid.
//      Μία φορά: φύλακας στο localStorage + κανόνας της βάσης (!data.exists()). Ανώνυμος επισκέπτης: τίποτα.
//  · Ανάγνωση: ΜΟΝΟ όταν ανοίγει το αναδυόμενο «Ομάδα» (kelyfos.js), μόνο ο κόμβος της τρέχουσας έκδοσης,
//    το πολύ μία φορά ανά ΑΝΑΝΕΩΣΗ_MS: ελάχιστη κίνηση στη Realtime Database (δωρεάν πλάνο Spark).
// Τι επιτρέπεται το λένε οι κανόνες (database.rules.json, episkepseis/$ergo). Καμία καθολική μεταβλητή.

import { oraKeimeno } from './ekdosi.js';

export const RIZA = 'episkepseis';
export const ANANEOSI_MS = 60_000;
export const EKDOSI_RE = /^[0-9]{1,4}(\.[0-9]{1,4}){1,2}$/;
const HASH_RE = /^[a-f0-9]{64}$/;

/** '45.22.0' → '45-22-0' (οι τελείες δεν επιτρέπονται σε κλειδί της βάσης)· άκυρη έκδοση → null. */
export function kleidiEkdosis(ekdosi) {
  const v = String(ekdosi ?? '').trim();
  return EKDOSI_RE.test(v) ? v.replaceAll('.', '-') : null;
}

/** Το email όπως συγκρίνεται: χωρίς κενά, μικρά γράμματα· κενό → ''. */
export const kanonikoEmail = email => String(email ?? '').trim().toLowerCase();

/** SHA-256 (δεκαεξαδικό, 64 χαρακτήρες) του κανονικού email· χωρίς email ή χωρίς crypto.subtle → null. */
export async function psevdonymo(email, subtle = globalThis.crypto?.subtle) {
  const e = kanonikoEmail(email);
  if (!e || !subtle) return null;
  const h = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode(e)));
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('');
}

/** Κλειδί του φύλακα στο localStorage. */
export const kleidiFylaka = (ergo, kleidi, uid) => `episkepsi:${ergo}:${kleidi}:${uid}`;

/** Η προεπιλεγμένη αποθήκη του φύλακα: το localStorage του φυλλομετρητή, αν επιτρέπεται (αλλιώς null). */
function topiki() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

const fylakas = apothiki => ({
  exei: k => { try { return apothiki?.getItem(k) != null; } catch { return false; } },
  vale: k => { try { apothiki?.setItem(k, '1'); } catch { /* γεμάτη / ιδιωτική περιήγηση: μένει ο κανόνας της βάσης */ } },
});

/**
 * Γράφει την επίσκεψη του χρήστη στην έκδοση, μία φορά.
 * @param {{ fb: { ref: (p: string) => any, set: (r: any, v: any) => Promise<void>, serverTimestamp: () => any },
 *           ergo: string, ekdosi: string, xristis: { uid?: string, email?: string }|null, apothiki?: Storage, subtle?: SubtleCrypto }} o
 *   apothiki: ο φύλακας (προεπιλογή το localStorage)· κρατά ΜΟΝΟ το κλειδί episkepsi:<έργο>:<έκδοση>:<uid>, όχι email ή όνομα.
 * @returns {Promise<'grafike'|'idi'|'tipota'|'arnithike'>}
 *   tipota = ανώνυμος / χωρίς έκδοση / χωρίς email· idi = ο φύλακας λέει ότι έχει γραφτεί· arnithike = η βάση αρνήθηκε
 *   (είτε υπάρχει ήδη από άλλη συσκευή, είτε δεν έχουν ανέβει ακόμη οι κανόνες) — σιωπηλά, χωρίς φύλακα, ώστε να
 *   ξαναδοκιμάσει: μια άρνηση δεν κατεβάζει δεδομένα.
 */
export async function katagrapse({ fb, ergo, ekdosi, xristis, apothiki = topiki(), subtle } = {}) {
  const kleidi = kleidiEkdosis(ekdosi), uid = xristis?.uid;
  if (!fb || !ergo || !kleidi || typeof uid !== 'string' || !uid) return 'tipota';
  const f = fylakas(apothiki), kf = kleidiFylaka(ergo, kleidi, uid);
  if (f.exei(kf)) return 'idi';
  const m = await psevdonymo(xristis.email, subtle);
  if (!m) return 'tipota';
  try {
    await fb.set(fb.ref(`${RIZA}/${ergo}/${kleidi}/${uid}`), { t: fb.serverTimestamp(), ekdosi: String(ekdosi).trim(), m });
  } catch {
    return 'arnithike';
  }
  f.vale(kf);
  return 'grafike';
}

/**
 * Πάροχος για το αναδυόμενο «Ομάδα»: async (emails) → Map<κανονικό email, keimeno>. Διαβάζει (get, όχι ακρόαση) ΜΟΝΟ τον
 * κόμβο της τρέχουσας έκδοσης και κρατά το αποτέλεσμα ANANEOSI_MS. Αποτυχία ανάγνωσης → απόρριψη (η σελίδα δεν δείχνει τίποτα).
 * @param {{ fb: { ref: (p: string) => any, get: (r: any) => Promise<{ val: () => any }> }, ergo: string, ekdosi: string,
 *           tora?: () => number, subtle?: SubtleCrypto }} o
 */
export function paroxos({ fb, ergo, ekdosi, tora = Date.now, subtle } = {}) {
  const kleidi = kleidiEkdosis(ekdosi);
  if (!fb || !ergo || !kleidi) return null;
  let mnimi = null;   // { pote, ana: Map<m, t> }
  const diavase = async () => {
    if (mnimi && tora() - mnimi.pote < ANANEOSI_MS) return mnimi.ana;
    const s = await fb.get(fb.ref(`${RIZA}/${ergo}/${kleidi}`));
    const ana = new Map();
    for (const e of Object.values(s?.val?.() ?? {})) {
      if (e && HASH_RE.test(e.m ?? '') && Number.isFinite(e.t) && (!ana.has(e.m) || e.t < ana.get(e.m))) ana.set(e.m, e.t);
    }
    mnimi = { pote: tora(), ana };
    return ana;
  };
  return async emails => {
    const ana = await diavase(), apotelesma = new Map();
    for (const email of emails ?? []) {
      const e = kanonikoEmail(email);
      if (!e || apotelesma.has(e)) continue;
      const m = await psevdonymo(e, subtle);
      if (m) apotelesma.set(e, keimenoEpiskepsis(ekdosi, ana.get(m)));
    }
    return apotelesma;
  };
}

/** «✓ είδε την 45.22.0 · 21/12 15:10» ή «δεν την έχει δει ακόμα». */
export function keimenoEpiskepsis(ekdosi, t) {
  return Number.isFinite(t) ? `✓ είδε την ${String(ekdosi).trim()} · ${oraKeimeno(t)}` : 'δεν την έχει δει ακόμα';
}
