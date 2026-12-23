// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466, διόρθωση 23/12): στυλ προβολής (Visual Style) πάνω στη ΓΕΩΜΕΤΡΙΑ ΤΟΥ IFC.
//
// Όπως το Revit («Consistent Colors» / «Hidden Line») και το ArchiCAD («3D Styles»): το ίδιο μοντέλο, άλλη εμφάνιση.
//   «sxhmatiko»  = η ανοιχτή παλέτα ανά κατηγορία του παλιού «Σχηματικού 3D» της μελέτης, με ακμές και ρηχές σκιές.
//   «realistiko» = τα χρώματα του υλικού του IFC (yliko_rgb), με την ρεαλιστική προβολή (realistiki.js).
// Κάθε τιμή (χρώματα, ακμές, διαφάνειες, φώτα) είναι παράμετρος: `v3.styl('sxhmatiko', { kanones: [...], akmes: {...}, fota: [...] })`.
// Καθαρό module, χωρίς three.js: το εφαρμόζει ο πυρήνας (pyrinas.js) και το τεστάρει το node.

export const STYL = Object.freeze(['sxhmatiko', 'realistiko']);

/**
 * Προεπιλογές του «Σχηματικού»: οι τιμές του παλιού σχηματικού της σελίδας μελέτης (κέλυφος meleti.html, build3):
 * ΣΚΥΡΟΔΕΜΑ #5a5a5a, δοκάρια #7d7d7d, ΟΡΘΟBLOCK #e6c9a8, ΤΟΥΒΛΟ #f1e2d2, πρέκια #d9c6b0, εξώστης #cfd8cc,
 * στηθαία / κάγκελα #b0bec5, κουφώματα #d7ccc8, ακμές 0x333333 με αδιαφάνεια .35–.45, φώτα hemi .95 / κατεύθυνσης .55.
 * Οι κανόνες ελέγχονται με τη σειρά· κερδίζει ο πρώτος. `pedio`: 'layer' (επίπεδο του IFC) ή 'yliko' (υλικό του IFC).
 */
export const SXHMATIKO_PROEPILOGI = Object.freeze({
  kanones: Object.freeze([
    Object.freeze({ pedio: 'yliko', re: '^ΦΕΡ_.*(ΔΟΚ|BEAM)', xroma: '#7d7d7d' }),
    Object.freeze({ pedio: 'layer', re: '^ΦΕΡΩΝ', xroma: '#5a5a5a' }),
    Object.freeze({ pedio: 'yliko', re: '^ΦΕΡ_|ΣΚΥΡ', xroma: '#5a5a5a' }),
    Object.freeze({ pedio: 'layer', re: 'ΣΕΝΑΖ|ΠΡΕΚΙ', xroma: '#d9c6b0' }),
    Object.freeze({ pedio: 'yliko', re: 'BLOCK|ΜΠΛΟΚ', xroma: '#e6c9a8' }),
    Object.freeze({ pedio: 'layer', re: 'ΤΟΙΧ', xroma: '#f1e2d2' }),
    Object.freeze({ pedio: 'layer', re: 'ΚΟΥΦ', xroma: '#d7ccc8' }),
    Object.freeze({ pedio: 'layer', re: 'ΚΑΓΚΕΛ|ΣΤΗΘΑΙ', xroma: '#b0bec5' }),
    Object.freeze({ pedio: 'layer', re: 'ΣΚΑΛ|ΕΞΩΣΤ', xroma: '#cfd8cc' }),
    Object.freeze({ pedio: 'layer', re: 'ΔΑΠΕΔ|ΜΑΡΜΑΡ', xroma: '#e8e2d6' }),
    Object.freeze({ pedio: 'layer', re: 'ΣΤΕΓ', xroma: '#d3e0f1' }),
  ]),
  allo: '#eceff1',                                             // ό,τι δεν πιάνει κανένας κανόνας
  tzami: Object.freeze({ xroma: '#e1f5fe', adiafaneia: 0.35 }),
  akmes: Object.freeze({ xroma: '#333333', adiafaneia: 0.4 }),
  // πολλαπλασιαστές των φώτων του πυρήνα [ουρανός, ήλιος, δεύτερος ήλιος]: λιγότερο κατευθυντικό φως = ρηχές σκιές
  fota: Object.freeze([1.15, 0.45, 0.45]),
});

// Χωρίς τόνους (NFD, χωρίς διακριτικά)· τα πεζά / κεφαλαία τα χειρίζεται η σημαία 'iu' της RegExp, ώστε `\d`, `\w` κ.λπ.
// του κανόνα να μένουν ως έχουν (όχι `\D`).
const xorisTonous = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Ο κανόνας με τη RegExp του μεταγλωττισμένη μία φορά· άκυρη RegExp → null (ο κανόνας αγνοείται). */
function metaglottise(k) {
  if (!k || typeof k.re !== 'string' || typeof k.xroma !== 'string') return null;
  try { return { pedio: k.pedio === 'yliko' ? 'yliko' : 'layer', re: k.re, xroma: k.xroma, rx: new RegExp(xorisTonous(k.re), 'iu') }; }
  catch { return null; }
}

/** Μικρότερος πολλαπλασιαστής φωτός: όχι 0, ώστε η αλλαγή στυλ να αντιστρέφεται (allaxeFota, λόγος νέος / παλιός). */
export const ELAXISTO_FOS = 0.01;

/**
 * Οι παράμετροι του στυλ: προεπιλογές + ό,τι δόθηκε (ρηχή συγχώνευση ανά ομάδα). Άκυρες τιμές και κανόνες με λάθος
 * RegExp αγνοούνται (μένουν στο `akyroi`). Οι RegExp μεταγλωττίζονται εδώ, μία φορά (όχι σε κάθε χρωματισμό).
 */
export function parametroiSxhmatikou(p = {}) {
  const d = SXHMATIKO_PROEPILOGI, ar = (x, o) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : o);
  const pigi = Array.isArray(p.kanones) ? p.kanones : d.kanones;
  const kanones = pigi.map(metaglottise);
  return {
    kanones: kanones.filter(Boolean),
    akyroi: pigi.filter((_, i) => !kanones[i]),
    allo: typeof p.allo === 'string' ? p.allo : d.allo,
    tzami: { xroma: p.tzami?.xroma ?? d.tzami.xroma, adiafaneia: ar(p.tzami?.adiafaneia, d.tzami.adiafaneia) },
    akmes: { xroma: p.akmes?.xroma ?? d.akmes.xroma, adiafaneia: ar(p.akmes?.adiafaneia, d.akmes.adiafaneia) },
    fota: (Array.isArray(p.fota) && p.fota.every(Number.isFinite) ? p.fota : d.fota).map(x => Math.max(ELAXISTO_FOS, x)),
  };
}

let proepilogi = null;   // οι μεταγλωττισμένες προεπιλογές, μία φορά

/** Το χρώμα ενός υλικού του IFC (`e` = userData του υλικού: layer, yliko) στο «Σχηματικό». */
export function xromaSxhmatikou(e, tzami, par = (proepilogi ??= parametroiSxhmatikou())) {
  if (tzami) return par.tzami.xroma;
  for (const k of par.kanones) {
    const timi = xorisTonous(k.pedio === 'yliko' ? e?.yliko : e?.layer);
    if (timi && (k.rx ?? metaglottise(k)?.rx)?.test(timi)) return k.xroma;
  }
  return par.allo;
}

/**
 * Η προβολή του v3 για ένα στυλ, με τον φωτισμό (ilios_ui.js) να έχει προτεραιότητα: ο Ήλιος θέλει τη ρεαλιστική, η Νύχτα
 * τη σκιασμένη. Έτσι η αλλαγή στυλ ΔΕΝ σβήνει τον Ήλιο ή τη Νύχτα· αλλάζει μόνο χρώματα, ακμές και φώτα πάνω τους.
 */
export function emfanisiStyl(onoma, fotismos = 'kanoniko') {
  if (fotismos === 'ilios') return 'realistiki';
  if (fotismos === 'nyxta') return 'skiasi';
  return onoma === 'sxhmatiko' ? 'skiasi' : 'realistiki';
}

/**
 * Πολλαπλασιαστές φώτων του στυλ πάνω στην ΤΩΡΙΝΗ κατάσταση (κανονικό, Ήλιος ή Νύχτα), όχι πάνω σε σταθερή βάση:
 * κάθε φως × (νέος / παλιός πολλαπλασιαστής). Η Νύχτα μένει σκοτεινή και η επαναφορά της (ilios_ui) παίρνει τους `logoi`.
 * @param {{intensity: number}[]} fota  @param {number[]|null} palioi  @param {number[]|null} neoi  (null = χωρίς στυλ, 1)
 * @returns {number[]} οι λόγοι που εφαρμόστηκαν
 */
export function allaxeFota(fota, palioi, neoi) {
  const logoi = (fota || []).map((_, i) => (neoi?.[i] ?? 1) / Math.max(ELAXISTO_FOS, palioi?.[i] ?? 1));
  (fota || []).forEach((f, i) => { f.intensity *= logoi[i]; });
  return logoi;
}
