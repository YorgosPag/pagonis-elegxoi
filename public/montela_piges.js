// Πηγές του μοντέλου 3D από τη βάση (/montela/<έργο>): ΕΝΑΣ κώδικας για τη σελίδα ελέγχων (fortotis.js) και τη σελίδα
// μελέτης (meleti-fortotis.js), ΜΕΛ-3D (μία πηγή αλήθειας). Τα μοντέλα ζουν ΜΟΝΟ στη βάση, πίσω από τη σύνδεση· ο
// έλεγχος sha256 γίνεται στον v3 (pyrinas.js) πριν από την εμφάνιση. Οι συναρτήσεις της βάσης εγχέονται (δοκιμή χωρίς Firebase).

import * as gz from './gz_vasis.js';

/** Επιτρεπτά κλειδιά ορόφου / GLB (π.χ. «2», «st», «xoroi»): ποτέ διαδρομή με «/» ή «..». */
export const OROFOS_3D = /^[A-Za-z0-9_-]{1,20}$/;
/** Κλειδί του /montela/<έργο> με το `pigi` του ευρετηρίου χωριστά, ώστε να μη διαβάζεται ολόκληρο (το γράφει το montela_etoimasia.mjs). */
export const KLEIDI_PIGIS = 'pigi';

/**
 * @param {{db, ref: Function, get: Function, ergo: string}} r
 * @returns {{index: () => Promise<object|null>, ktiria: () => Promise<{ktiria: object[]|null, plires: boolean}>, pigi: (id: string) => Promise<{sha: string, b64?: string, u?: Uint8Array, json?: string}>}}
 */
export function pigesMontelou({ db, ref, get, ergo } = {}) {
  if (typeof ref !== 'function' || typeof get !== 'function') throw new Error('λείπουν οι συναρτήσεις της βάσης');
  if (typeof ergo !== 'string' || !ergo || /[/.#$[\]]/.test(ergo)) throw new Error(`μη έγκυρο έργο: ${ergo}`);
  const vasi = { db, ref, get, ergo };
  /** Ένα κλειδί που είναι κείμενο JSON (ευρετήριο, pigi) → το αντικείμενο, ή null. */
  const json = async (kleidi, o) => { const x = await gz.diavaseKleidi(vasi, kleidi, o); return x && JSON.parse(x.palio ?? x.json); };
  return {
    /** Το ευρετήριο του μοντέλου, ή null όταν το έργο δεν έχει μοντέλο στη βάση. */
    index: () => json('index'),
    /**
     * Από ποιο IFC βγήκε κάθε κτίριο του τρέχοντος 3D (pigi.ktiria, ADR-0026). Λίγα bytes από το /montela/<έργο>/pigi· βάση που δεν το
     * έχει ακόμη, ή το έχει άδειο: από ολόκληρο το ευρετήριο, και τότε plires = true. Χωρίς μοντέλο ή χωρίς πηγές: ktiria null.
     */
    async ktiria() {
      const ktiria = (await json(KLEIDI_PIGIS, { freskos: true }))?.ktiria;
      if (Array.isArray(ktiria) && ktiria.length) return { ktiria, plires: false };
      return { ktiria: (await json('index', { freskos: true }))?.pigi?.ktiria ?? null, plires: true };
    },
    /** Ένας όροφος, το GLB των χώρων ή ένα κείμενο του μοντέλου → {sha, b64}, {sha, u, b64} από συμπιεσμένο, ή {sha, json}. */
    async pigi(id) {
      if (!OROFOS_3D.test(String(id))) throw new Error(`μη έγκυρος όροφος 3D: ${id}`);
      const x = await gz.diavaseKleidi(vasi, String(id));
      if (!x) throw new Error(`λείπει από τη βάση ο όροφος ${id} του μοντέλου 3D`);
      return x.palio === undefined ? x : gz.diavasePalio?.(x.palio) ?? JSON.parse(x.palio);
    },
    /**
     * ΣΥΓ-Δ: δεδομένα 3D από το IFC, /dedomena3d/<έργο>/{index, ids, orofoi/<όροφος>} → {sha, json} ή null όταν
     * λείπουν. Τον έλεγχο sha256 τον κάνει ο κοινός φορτωτής v3/dedomena3d.js. ΗΛΙΟΣ-ΜΕΛ-01: ΚΑΙ η σελίδα μελέτης το
     * διαβάζει (θέση έργου IfcSite για τον Ήλιο), ίδιος κώδικας με τη σελίδα ελέγχων.
     */
    async dedomena3d(diadromi) {
      const d = String(diadromi);
      if (d !== 'index' && d !== 'ids' && !(d.startsWith('orofoi/') && OROFOS_3D.test(d.slice(7)))) throw new Error(`μη έγκυρη διαδρομή δεδομένων 3D: ${d}`);
      const s = await get(ref(db, `dedomena3d/${ergo}/${d}`));
      if (!s.exists()) return null;
      const v = s.val();
      return typeof v === 'string' ? JSON.parse(v) : v;
    },
  };
}
