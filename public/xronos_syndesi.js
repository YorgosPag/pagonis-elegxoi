// Η σύνδεση του χρόνου μελών (xronos_melon.js) με τη Realtime Database, ίδια για κάθε σελίδα. Οι φορτωτές το ζητούν με import()
// μετά τη σύνδεση του χρήστη: αν λείπει ή αποτύχει, η σελίδα δουλεύει όπως χωρίς αυτό.
import * as vasi from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { metra, paroxos } from './xronos_melon.js';

const syndesi = db => ({ ...vasi, ref: p => vasi.ref(db, p) });
let metrietai = false;

/** Αρχίζει να μετρά, μία φορά ανά καρτέλα. Δεν πετά ποτέ σφάλμα. */
export async function metraXrono(db, ergo, xristis) {
  if (metrietai) return;
  metrietai = true;
  try {
    await metra({ fb: syndesi(db), ergo, xristis, doc: document, sfalma: e => console.info('Ο χρόνος μελών δεν γράφεται:', e?.message || e) });
  } catch (e) { console.info('Ο χρόνος μελών δεν μετριέται:', e?.message || e); }
}

export const paroxosXronou = (db, ergo) => paroxos({ fb: syndesi(db), ergo });
