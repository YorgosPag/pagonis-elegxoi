// BOT-ΦΟΡΤΟΣ-01 (εισιτήριο 923): το bot ζει, αλλά κάθε κλήση gh λήγει (υπολογιστής στο 99%). Ως τώρα αυτό φαινόταν μόνο στο log.
// Συνεχόμενες λήξεις για πάνω από 5′ ⇒ ΜΙΑ ειδοποίηση στο Telegram· η πρώτη κλήση που περνά ⇒ μία ότι συνήλθε.
export const ORIO_LIXEON_MS = 5 * 60_000;
/** Ελάχιστο πλήθος συνεχόμενων λήξεων πριν από την ειδοποίηση, μαζί με το ORIO_LIXEON_MS. */
export const ELAXISTES_LIXEIS = 2;
/** Κενό ανάμεσα σε δύο λήξεις που δεν εξηγείται από τον γύρο του bot (κλήσεις κάθε λίγα λεπτά, ως 2′ η καθεμία): ο υπολογιστής
 *  κοιμόταν. Ο χρόνος της αναστολής δεν είναι χρόνος λήξεων, άρα η μέτρηση αρχίζει από την αρχή. */
export const KENO_ANASTOLIS_MS = 10 * 60_000;

/** Λήξη χρόνου του δικού μας ορίου (spawnSync και trexeAsync δίνουν το ίδιο code)· το «timeout» μέσα στο κείμενο του gh είναι δίκτυο, όχι φόρτος. */
export const einaiLixi = r => r?.error?.code === 'ETIMEDOUT';

/** Όπως το trexe (σύγχρονο ή Promise), και μετά από κάθε κλήση λέει στο `pes` true = έληξε, false = το πρόγραμμα έτρεξε και τελείωσε.
 *  Πρόγραμμα που δεν ξεκίνησε καν (π.χ. λείπει) δεν λέει τίποτα για τον φόρτο. */
export const metraLixeis = (trexe, pes) => (...args) => {
  const des = r => {
    if (einaiLixi(r)) pes(true); else if (typeof r?.status === 'number') pes(false);
    return r;
  };
  const r = trexe(...args);
  return typeof r?.then === 'function' ? r.then(des) : des(r);
};

/** Ένας φύλακας για όλα τα νήματα του bot. pes(lixi) δεν πετά ποτέ και δεν περιμένει το Telegram· επιστρέφει Promise μόνο για τα τεστ.
 *  Ειδοποίηση που δεν έφυγε ξαναδοκιμάζεται στην επόμενη κλήση. */
export function fylakasLixeon({ steile, log = () => {}, tora = Date.now, orio = ORIO_LIXEON_MS, elaxistes = ELAXISTES_LIXEIS, keno = KENO_ANASTOLIS_MS }) {
  let proti = null, teleytaia = null, plithos = 0, eipothike = false, stelnei = false;
  const mia = async (text, meta) => {
    if (stelnei) return;
    stelnei = true;
    try { await steile(text); meta(); } catch (e) { log(`✗ ειδοποίηση λήξεων: ${e.message}`); } finally { stelnei = false; }
  };
  return {
    async pes(lixi) {
      if (!lixi) {
        proti = teleytaia = null; plithos = 0;
        if (eipothike) await mia('✅ Το bot των εγκρίσεων συνήλθε: οι κλήσεις στο GitHub περνούν ξανά.', () => { eipothike = false; });
        return;
      }
      const t = tora();
      if (teleytaia != null && t - teleytaia > keno) { proti = null; plithos = 0; }
      proti ??= t; teleytaia = t;
      plithos++;
      const lepta = Math.floor((t - proti) / 60_000);
      if (eipothike || plithos < elaxistes || t - proti <= orio) return;
      log(`✗ ${plithos} συνεχόμενες κλήσεις gh έληξαν εδώ και ${lepta}′`);
      await mia(`🐌 Το bot των εγκρίσεων ζει, αλλά οι κλήσεις του στο GitHub λήγουν εδώ και ${lepta}′ (${plithos} στη σειρά). `
        + 'Πιθανώς ο υπολογιστής είναι φορτωμένος. Κουμπιά, έλεγχοι και συγχρονισμός του φακέλου καθυστερούν. Θα σου πω όταν συνέλθει.',
      () => { eipothike = true; });
    },
  };
}
