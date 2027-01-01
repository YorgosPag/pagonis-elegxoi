// Τοπική μνήμη του μοντέλου 3D (ADR-0042): τα κομμάτια μένουν στον browser (IndexedDB) και το επόμενο άνοιγμα δεν τα ξανακατεβάζει. Κλειδί είναι το
// sha256 του χάρτη, και ο χάρτης διαβάζεται πάντα από τη βάση: χωρίς πρόσβαση στο έργο δεν ανοίγει ούτε το τοπικό αντίγραφο.
// Το gz_vasis.js τη φορτώνει ΜΟΝΟ όταν είναι ανοιχτή. Η δουλειά γίνεται στον worker· null = λείπει, και το κομμάτι έρχεται από τη βάση.
import { klisi } from './paketa_nima.js';

/** Πόσο περιμένει τον δίσκο πριν ζητήσει το κομμάτι από τη βάση, και πόσα κρατά το πολύ (ADR-0003). */
export const PARAMETROI_MNIMIS = Object.freeze({ orioMs: 4000, megistoMB: 200 });
export const VASI = 'pagonis-montelo-3d';

/** Το κομμάτι με αυτό το sha256 → {sha, u} | {sha, json} | null. */
export const vres = (ergo, sha) => klisi('vres', { ergo, sha }, PARAMETROI_MNIMIS.orioMs);
/** Αποκωδικοποιεί το κείμενο της βάσης και το κρατά, αν ταιριάζει με το sha256 του χάρτη και χωρά. */
export const kratise = (keimeno, ergo, sha) => klisi('kratise', { keimeno, ergo, sha, megisto: PARAMETROI_MNIMIS.megistoMB * 1024 * 1024 });
/** Σβήνει ό,τι του έργου δεν είναι στον τρέχοντα χάρτη. */
export const krata = (ergo, sha) => klisi('krata', { ergo, sha });
/** Σβήνει ένα έργο (χάθηκε η πρόσβαση) ή τα πάντα (αποσύνδεση). Χωρίς τοπική βάση δεν ξεκινά ούτε ο worker. */
export async function svise(ergo = null) {
  try {
    if (indexedDB.databases && !(await indexedDB.databases()).some(b => b.name === VASI)) return;
    await klisi('svise', { ergo });
  } catch (e) { console.warn('τοπικό μοντέλο 3D:', e?.message || e); }
}
