// ΘΕΜ-01 (#61) σημ. 2: ΦΩΝΗ → ΚΕΙΜΕΝΟ για το παράθυρο διόρθωσης, με το Web Speech API του φυλλομετρητή (SpeechRecognition,
// MDN). Κρατιέται ΜΟΝΟ το κείμενο, ποτέ ήχος. Καμία πληρωμένη υπηρεσία. Όπου δεν υπάρχει υποστήριξη (Firefox, παλιά Safari)
// η ypostirixiFonis() δίνει null και η σελίδα ΚΡΥΒΕΙ το κουμπί, χωρίς σφάλμα. Με processLocally (Chrome, όπου υπάρχει) η
// αναγνώριση γίνεται στη συσκευή· αλλιώς ο ήχος πάει στον πάροχο του φυλλομετρητή και η ένδειξη το λέει.

export const ENDEIXI_TOPIKA = 'Η αναγνώριση φωνής γίνεται στη συσκευή· κρατιέται μόνο το κείμενο.';
export const ENDEIXI_PAROXOS = 'Ο ήχος πάει για αναγνώριση στον πάροχο του φυλλομετρητή (Google / Apple)· κρατιέται μόνο το κείμενο.';
/** Σφάλματα που σημαίνουν «δεν γίνεται τοπικά»: ξαναδοκιμάζει μία φορά μέσω του παρόχου. */
const OXI_TOPIKA = new Set(['language-not-supported', 'service-not-allowed']);
const MINIMATA = {
  'not-allowed': 'Δεν δόθηκε άδεια για το μικρόφωνο.',
  'audio-capture': 'Δεν βρέθηκε μικρόφωνο.',
  'network': 'Η αναγνώριση φωνής θέλει σύνδεση στο διαδίκτυο.',
  'no-speech': 'Δεν ακούστηκε ομιλία.',
};

/** Ο κατασκευαστής SpeechRecognition του φυλλομετρητή ή null (τότε το κουμπί κρύβεται). */
export const ypostirixiFonis = (parathyro = globalThis) => parathyro?.SpeechRecognition || parathyro?.webkitSpeechRecognition || null;

/** Νέο κείμενο στο τέλος του υπάρχοντος, με ένα κενό ανάμεσα. */
export function enoseKeimeno(yparxon, neo) {
  const a = String(yparxon ?? '').trimEnd(), b = String(neo ?? '').trim();
  return !b ? a : !a ? b : `${a} ${b}`;
}

/**
 * ΚΑΤ-ΕΡΓ-01: η υπαγόρευση μπαίνει ΣΤΟΝ ΔΡΟΜΕΑ, όχι μόνο στο τέλος: pro = το κείμενο πριν από τον δρομέα, meta = μετά.
 * Κενό ανάμεσα όπου χρειάζεται, όριο μήκους (maxlength του πεδίου). → {keimeno, thesi} (thesi = ο δρομέας μετά το νέο κείμενο).
 */
export function valeStoDromea(pro, neo, meta = '', orio = Infinity) {
  const a = String(pro ?? ''), b = String(neo ?? '').trim(), c = String(meta ?? '');
  if (!b) return { keimeno: (a + c).slice(0, orio), thesi: Math.min(a.length, orio) };
  const mesa = (a && !/\s$/.test(a) ? ' ' : '') + b + (c && !/^\s/.test(c) ? ' ' : '');
  const keimeno = (a + mesa + c).slice(0, orio);
  return { keimeno, thesi: Math.min(a.length + mesa.length - (c && !/^\s/.test(c) ? 1 : 0), keimeno.length) };
}

/**
 * Μία αναγνώριση (πάτημα μικροφώνου → παύση ομιλίας). Επιστρέφει null αν δεν υπάρχει υποστήριξη.
 * oteKeimeno({ telika, endiamesa }) σε κάθε αποτέλεσμα · oteTelos() στο τέλος · oteSfalma(minima).
 * @returns {{ arxise(), stamata(), get topika(): boolean, get endeixi(): string }}
 */
export function anagnorisiFonis({ parathyro = globalThis, glossa = 'el-GR', oteKeimeno, oteTelos, oteSfalma } = {}) {
  const SR = ypostirixiFonis(parathyro);
  if (!SR) return null;
  let topika = false, xanadokimi = false, r = null;

  function nea(dokimaseTopika) {
    const x = new SR();
    x.lang = glossa; x.interimResults = true; x.continuous = false; x.maxAlternatives = 1;
    topika = false;
    if (dokimaseTopika && 'processLocally' in x) { try { x.processLocally = true; topika = x.processLocally === true; } catch { topika = false; } }
    x.onresult = e => {
      let telika = '', endiamesa = '';
      for (let i = e.resultIndex ?? 0; i < e.results.length; i++) {
        const a = e.results[i], t = a[0]?.transcript ?? '';
        if (a.isFinal) telika = enoseKeimeno(telika, t); else endiamesa = enoseKeimeno(endiamesa, t);
      }
      oteKeimeno?.({ telika, endiamesa });
    };
    x.onerror = e => {
      if (topika && !xanadokimi && OXI_TOPIKA.has(e.error)) { xanadokimi = true; r = nea(false); r.start(); return; }
      oteSfalma?.(MINIMATA[e.error] ?? 'Η αναγνώριση φωνής σταμάτησε.');
    };
    x.onend = () => { if (r === x) oteTelos?.(); };
    return x;
  }

  return {
    arxise() { xanadokimi = false; r = nea(true); r.start(); },
    stamata() { r?.stop(); },
    get topika() { return topika; },
    get endeixi() { return topika ? ENDEIXI_TOPIKA : ENDEIXI_PAROXOS; },
  };
}
