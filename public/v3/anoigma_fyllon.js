// ΑΝΟΙΓ-ΣΥΓΧ-01 (#534): ΜΙΑ κατάσταση για το «Άνοιγμα / Κλείσιμο φύλλων» της σελίδας μελέτης, πάντα εφαρμοσμένη σε ό,τι χτίζεται.
// Πριν: η πρόοδος (OPC) ήταν καθολική, ενώ τα κινητά (OPN: φύλλα κουφωμάτων, ντουλάπια, συρτάρια) γεμίζουν όταν χτίζεται το 3D.
// Πάτημα πριν το χτίσιμο άλλαζε μόνο τον στόχο (OPT): τα νέα αντικείμενα ξεκινούσαν κλειστά ενώ το κουμπί έγραφε «Κλείσιμο»,
// και από εκεί και πέρα κάθε πάτημα έκανε το αντίθετο από την ετικέτα του.
// Πρότυπο: state → view (μία πηγή κατάστασης, η όψη την ακολουθεί πάντα· όπως React / three.js editor). Κάθε νέο κινητό παίρνει
// αμέσως την τρέχουσα θέση (metaXtisimo), χωρίς κίνηση. Η κίνηση είναι χρονική (frame-rate independent, όπως τα three.js
// AnimationMixer / GSAP): δύο βρόχοι στο ίδιο καρέ (παλιό 3D + v3) δεν τη διπλασιάζουν. Καθαρή λογική, χωρίς DOM και χωρίς THREE.

/** Προεπιλογές χρόνου της κίνησης· αλλάζουν ανά κλήση με τις επιλογές του elegktisAnoigmatos (ίδια ονόματα). */
export const PROEPILOGES_ANOIGMATOS = Object.freeze({
  diarkeia: 480,           // ms· ≈ 0.035 ανά καρέ των 60 fps, όπως πριν
  kareMs: 1000 / 60,       // πρώτο βήμα μιας κίνησης (δεν υπάρχει προηγούμενος χρόνος)
  megistoBimaMs: 100,      // καρτέλα στο παρασκήνιο: όχι άλμα στο τέλος
});
export const DIARKEIA_MS = PROEPILOGES_ANOIGMATOS.diarkeia;
const KARE_MS = PROEPILOGES_ANOIGMATOS.kareMs;
const MEGISTO_BIMA_MS = PROEPILOGES_ANOIGMATOS.megistoBimaMs;

export const ETIKETES = Object.freeze({ anoigma: 'Άνοιγμα φύλλων', kleisimo: 'Κλείσιμο φύλλων' });

/** Ομαλή καμπύλη 0..1 (smoothstep), η ίδια με πριν. */
export const omalo = c => c * c * (3 - 2 * c);

/**
 * Θέση ενός κινητού για e ∈ 0..1 (0 = κλειστό, όπως χτίστηκε). Μορφή του OPN της σελίδας:
 *   {o, k:'ry', c, v}  περιστροφή γύρω από Y από c σε v (φύλλα κουφωμάτων)
 *   {o, k:'rz'|'rx', v} περιστροφή γύρω από Z / X από 0 σε v (ανακλινόμενα ντουλάπια)
 *   {o, k:'pos', v}     μετατόπιση από 0 σε v (συρτάρια, συρόμενα)
 */
export function thesiKinitou(q, e) {
  if (q.k === 'ry') q.o.rotation.y = q.c + (q.v - q.c) * e;
  else if (q.k === 'rz') q.o.rotation.z = q.v * e;
  else if (q.k === 'rx') q.o.rotation.x = q.v * e;
  else q.o.position.set(q.v.x * e, 0, q.v.z * e);
}

/**
 * Ελεγκτής ανοίγματος.
 * @param {object} o
 * @param {object[]} o.kinita   ο πίνακας των κινητών (κοινή αναφορά: ό,τι προστεθεί αργότερα το βλέπει ο ελεγκτής)
 * @param {(e:number)=>void} [o.otanThesi] καλείται σε κάθε εφαρμογή με την ομαλή τιμή e (π.χ. φύλλα του IFC: FYL.thesi(90·e))
 */
export function elegktisAnoigmatos({ kinita = [], otanThesi = null, diarkeia = DIARKEIA_MS, kareMs = KARE_MS, megistoBimaMs = MEGISTO_BIMA_MS } = {}) {
  let stoxos = 0, proodos = 0, teleftaio = null;
  const efarmose = () => {
    const e = omalo(proodos);
    kinita.forEach(q => thesiKinitou(q, e));
    if (typeof otanThesi === 'function') otanThesi(e);
    return e;
  };
  return {
    get stoxos() { return stoxos; },
    get proodos() { return proodos; },
    get e() { return omalo(proodos); },
    get kineitai() { return proodos !== stoxos; },
    etiketa: () => (stoxos ? ETIKETES.kleisimo : ETIKETES.anoigma),
    /** Το πάτημα του κουμπιού: αλλάζει τον στόχο· η κίνηση γίνεται με vima(). Επιστρέφει τον νέο στόχο (0/1). */
    enallagi() { stoxos = stoxos ? 0 : 1; teleftaio = null; return stoxos; },
    /** Ένα καρέ κίνησης στον χρόνο `tora` (ms). true αν κάτι κινήθηκε (ο βρόχος συνεχίζει), false όταν έφτασε. */
    vima(tora) {
      if (proodos === stoxos) { teleftaio = null; return false; }
      const dt = teleftaio == null ? kareMs : Math.min(megistoBimaMs, Math.max(0, tora - teleftaio));
      teleftaio = tora;
      const d = stoxos - proodos;
      proodos += Math.sign(d) * Math.min(Math.abs(d), dt / diarkeia);
      efarmose();
      return true;
    },
    /** Μόλις χτίστηκαν (ή φορτώθηκαν) κινητά: παίρνουν ΑΜΕΣΑ την τρέχουσα κατάσταση του κουμπιού, χωρίς κίνηση. */
    metaXtisimo() { proodos = stoxos; teleftaio = null; return efarmose(); },
    efarmose,
  };
}
