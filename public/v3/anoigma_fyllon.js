// ΑΝΟΙΓ-ΣΥΓΧ-01: ΜΙΑ κατάσταση για το «Άνοιγμα / Κλείσιμο φύλλων» της σελίδας μελέτης, πάντα εφαρμοσμένη σε ό,τι χτίζεται.
// Πριν: η πρόοδος (OPC) ήταν καθολική, ενώ τα κινητά (OPN: φύλλα κουφωμάτων, ντουλάπια, συρτάρια) γεμίζουν όταν χτίζεται το 3D.
// Πάτημα πριν το χτίσιμο άλλαζε μόνο τον στόχο (OPT): τα νέα αντικείμενα ξεκινούσαν κλειστά ενώ το κουμπί έγραφε «Κλείσιμο»,
// και από εκεί και πέρα κάθε πάτημα έκανε το αντίθετο από την ετικέτα του.
// Πρότυπο: state → view (μία πηγή κατάστασης, η όψη την ακολουθεί πάντα· όπως React / three.js editor). Κάθε νέο κινητό παίρνει
// αμέσως την τρέχουσα θέση (metaXtisimo), χωρίς κίνηση. Η κίνηση είναι χρονική (frame-rate independent, όπως τα three.js
// AnimationMixer / GSAP): δύο βρόχοι στο ίδιο καρέ (παλιό 3D + v3) δεν τη διπλασιάζουν. Καθαρή λογική, χωρίς DOM και χωρίς THREE.
// ADR-0014: η ίδια η κίνηση γίνεται από το arthroseis.js· εδώ μόνο η μετατροπή του κινητού της σελίδας σε άρθρωση (arthrosiKinitou).

import { elegxosArthrosis, kinisiAntikeimenou } from './arthroseis.js';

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

/** Μοναδιαίοι άξονες των περιστροφών του OPN, στο πλαίσιο του γονέα του κινητού. */
const AXONES = Object.freeze({ rx: [1, 0, 0], ry: [0, 1, 0], rz: [0, 0, 1] });

/**
 * Κινητό της σελίδας μελέτης → άρθρωση (ADR-0014), στο πλαίσιο του γονέα και στη μονάδα της μελέτης. Μορφή του OPN της σελίδας:
 *   {o, k:'ry', c, v}   περιστροφή γύρω από Y από c σε v (φύλλα κουφωμάτων)· το c υπάρχει ήδη στο αντικείμενο, άρα διαδρομή v − c
 *   {o, k:'rz'|'rx', v} περιστροφή γύρω από Z / X κατά v (ανακλινόμενα ντουλάπια)
 *   {o, k:'pos', v}     μετατόπιση κατά v (συρτάρια, συρόμενα)· το πρόσημο μπαίνει στην κατεύθυνση, το όριο είναι το μήκος
 * Επιστρέφει {ok: true, arthrosi} ή {ok: false, logos}, όπως το elegxosArthrosis.
 */
export function arthrosiKinitou({ o, k, c = 0, v }) {
  const simeio = [o.position.x, o.position.y, o.position.z];
  if (AXONES[k]) {
    return elegxosArthrosis({ typos: 'peristrofi', axonas: { simeio, katefthynsi: AXONES[k] }, oria: { kato: 0, pano: k === 'ry' ? v - c : v } });
  }
  if (k !== 'pos') return { ok: false, logos: `άγνωστο είδος κινητού «${k}»` };
  const d = [v.x, v.y || 0, v.z], mikos = Math.hypot(...d);
  // μηδενική διαδρομή: έγκυρο κινητό που μένει ακίνητο (η κατεύθυνση είναι αδιάφορη)
  return elegxosArthrosis({ typos: 'olisthisi', axonas: { simeio, katefthynsi: mikos > 0 ? d : AXONES.rx }, oria: { kato: 0, pano: mikos } });
}

const kiniseis = new WeakMap();   // κινητό του OPN → η κίνησή του· φτιάχνεται την πρώτη φορά, όσο είναι ακόμη κλειστό όπως χτίστηκε

/** Θέση ενός κινητού για e ∈ 0..1 (0 = κλειστό, όπως χτίστηκε), μέσω του arthroseis.js. Χωρίς έγκυρη άρθρωση μένει ακίνητο. */
export function thesiKinitou(q, e) {
  let kinise = kiniseis.get(q);
  if (!kinise) {
    const r = arthrosiKinitou(q);
    if (!r.ok) console.warn('[άνοιγμα φύλλων] κινητό που δεν κινείται:', r.logos);
    kinise = r.ok ? kinisiAntikeimenou(q.o, r.arthrosi) : () => {};
    kiniseis.set(q, kinise);
  }
  kinise(e);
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
    /** Στόχος t (0..1), π.χ. 0 / 50 / 100 % της ομάδας «Έπιπλα»· η κίνηση γίνεται με vima(), όπως στην enallagi. */
    pros(t) { stoxos = Math.min(1, Math.max(0, Number(t) || 0)); teleftaio = null; return stoxos; },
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

/**
 * ΚΙΝ-02: ο ίδιος ελεγκτής ανοίγματος (`elegktis`, από το elegktisAnoigmatos) με τη διεπαφή των ομάδων του kiniseis_ui.js
 * ({pros, stoxos, evros, metaXtisimo, choris, plithos}), για τα έπιπλα των στρώσεων της μελέτης (ντουλάπια, συρτάρια,
 * πόρτες συσκευών) στο 3D του IFC, όπου το κουμπί «Άνοιγμα φύλλων» κρύβεται. Μία κατάσταση: ό,τι αλλάζει εδώ το βλέπει και
 * το κουμπί της κάτοψης. `kinita`: ο ίδιος πίνακας με τον ελεγκτή (κοινή αναφορά). Με μειωμένη κίνηση ή χωρίς `raf`: αμέσως.
 */
export function kinisiStroseon({ elegktis, kinita = [], raf = null, meiomeni = () => false, sxediase = () => {} }) {
  let trexei = false;
  const kare = tora => {
    const ki = elegktis.vima(tora);
    sxediase();
    if (ki) raf(kare); else trexei = false;
  };
  return {
    pros(t) {
      elegktis.pros(t);
      if (typeof raf !== 'function' || meiomeni()) { elegktis.metaXtisimo(); sxediase(); return; }
      if (!trexei) { trexei = true; raf(kare); }
    },
    stoxos: () => elegktis.stoxos,
    evros: () => ({ min: elegktis.stoxos, max: elegktis.stoxos, mesi: elegktis.stoxos }),
    /** Νέα κινητά (ή όροφος): η τρέχουσα θέση αμέσως· όχι στη μέση μιας κίνησης, που τη συνεχίζει ο βρόχος. */
    metaXtisimo() { if (!trexei) elegktis.metaXtisimo(); },
    choris: () => [],
    plithos: () => kinita.length,
  };
}
