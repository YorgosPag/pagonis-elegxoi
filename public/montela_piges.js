// Πηγές του μοντέλου 3D από τη βάση (/montela/<έργο>): ΕΝΑΣ κώδικας για τη σελίδα ελέγχων (fortotis.js) και τη σελίδα
// μελέτης (meleti-fortotis.js), ΜΕΛ-3D #65 (μία πηγή αλήθειας). Τα μοντέλα ζουν ΜΟΝΟ στη βάση, πίσω από τη σύνδεση· ο
// έλεγχος sha256 γίνεται στον v3 (pyrinas.js) πριν από την εμφάνιση. Οι συναρτήσεις της βάσης εγχέονται (δοκιμή χωρίς Firebase).

/** Επιτρεπτά κλειδιά ορόφου / GLB (π.χ. «2», «st», «xoroi»): ποτέ διαδρομή με «/» ή «..». */
export const OROFOS_3D = /^[A-Za-z0-9_-]{1,20}$/;

/**
 * @param {{db, ref: Function, get: Function, ergo: string}} r
 * @returns {{index: () => Promise<object|null>, pigi: (id: string) => Promise<{sha: string, b64: string}>}}
 */
export function pigesMontelou({ db, ref, get, ergo } = {}) {
  if (typeof ref !== 'function' || typeof get !== 'function') throw new Error('λείπουν οι συναρτήσεις της βάσης');
  if (typeof ergo !== 'string' || !ergo || /[/.#$[\]]/.test(ergo)) throw new Error(`μη έγκυρο έργο: ${ergo}`);
  return {
    /** Το ευρετήριο του μοντέλου, ή null όταν το έργο δεν έχει μοντέλο στη βάση. */
    async index() {
      const s = await get(ref(db, `montela/${ergo}/index`));
      return s.exists() ? JSON.parse(s.val()) : null;
    },
    /** Ένας όροφος (ή το GLB των χώρων) → {sha, b64}. */
    async pigi(id) {
      if (!OROFOS_3D.test(String(id))) throw new Error(`μη έγκυρος όροφος 3D: ${id}`);
      const s = await get(ref(db, `montela/${ergo}/${id}`));
      if (!s.exists()) throw new Error(`λείπει από τη βάση ο όροφος ${id} του μοντέλου 3D`);
      return JSON.parse(s.val());
    },
    /**
     * ΣΥΓ-Δ (#377): δεδομένα 3D από το IFC, /dedomena3d/<έργο>/{index, ids, orofoi/<όροφος>} → {sha, json} ή null όταν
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
