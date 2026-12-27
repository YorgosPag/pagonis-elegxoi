// DWG των φύλλων για τα συνεργεία (ADR-0033). Ζουν χωριστά από τα σχέδια, ώστε να κατεβαίνουν μόνο όταν τα ζητήσει κάποιος:
//   /sxedia_dwg/<έργο>/stoixeia/<id> = { svg_sha: το φύλλο από το οποίο βγήκε, anatheorisi, sha: το sha256 του DWG, bytes }
//   /sxedia_dwg/<έργο>/arxeia/<id>   = { sha, dwg: το αρχείο σε base64 }
// Δίνεται μόνο DWG που βγήκε από αυτό ακριβώς το φύλλο που βλέπει ο χρήστης. Ίδιοι έλεγχοι σε σελίδα και ανέβασμα
// (scripts/sxedia_dwg.mjs). Χωρίς DOM και χωρίς δίκτυο: ό,τι έρχεται από τη βάση το φέρνει η `diavase` που δίνει η σελίδα.
import { onomaPdf } from './leptomereies.js';
import { seBytes, sha256hex } from './v3/bytes_glb.js';

export const KOMVOS_DWG = 'sxedia_dwg';
export const TYPOS_DWG = 'image/vnd.dwg';   // IANA
export const ORIO_DWG = 7_000_000;          // bytes: σε base64 μένει κάτω από τα 10 MB ανά τιμή της Realtime Database

/** Γιατί ένα αρχείο δεν γίνεται δεκτό ως DWG, ή null. Κάθε DWG αρχίζει με την έκδοσή του, π.χ. «AC1032» (2018 και μετά). */
export function aitiaArnisisDwg(bytes) {
  if (!/^AC10\d\d$/.test(String.fromCharCode(...bytes.subarray(0, 6)))) return 'δεν είναι DWG';
  return bytes.length > ORIO_DWG ? `${bytes.length} bytes, πάνω από το όριο ${ORIO_DWG}` : null;
}

/** Γιατί δεν δίνεται DWG για το φύλλο s, ή null. t: ό,τι λέει η βάση για το DWG του. */
export function aitiaXorisDwg(s, t) {
  if (!t) return 'δεν υπάρχει ακόμη αρχείο DWG για αυτό το φύλλο';
  if (t.svg_sha === s.sha256) return null;
  return t.anatheorisi === s.anatheorisi ? 'το αρχείο DWG βγήκε από παλιότερο φύλλο, πριν από αυτό που βλέπεις. Δεν δίνεται ώσπου να βγει το νέο'
    : `το αρχείο DWG είναι της αναθεώρησης ${t.anatheorisi} και το φύλλο ${s.anatheorisi}. Δεν δίνεται ώσπου να βγει το νέο`;
}

/** Ίδιο όνομα με το PDF: κωδικός, αναθεώρηση, κατάσταση. Το DWG δεν έχει τη σήμανση της σελίδας πάνω του, άρα το λέει το όνομα. */
export const onomaDwg = (s, montelo) => onomaPdf(s, montelo).replace(/pdf$/, 'dwg');

/** Τα bytes του DWG για το φύλλο s· diavase(διαδρομή κάτω από το έργο) → τιμή της βάσης ή null. Σφάλμα με την αιτία όταν δεν δίνεται. */
export async function fereDwg(s, diavase) {
  const t = await diavase(`stoixeia/${s.id}`), aitia = aitiaXorisDwg(s, t);
  if (aitia) throw new Error(aitia);
  const a = await diavase(`arxeia/${s.id}`);
  let u = null;
  try { ({ u } = await seBytes({ b64: a?.dwg })); } catch { /* κομμένο ή κενό: το λέει ο έλεγχος πιο κάτω */ }
  if (!u || aitiaArnisisDwg(u) || await sha256hex(u) !== t.sha) throw new Error('το αρχείο DWG δεν ήρθε ακέραιο (sha256)· ξαναπάτησε');
  return u;
}
