// ΣΥΝ-01 (#56), φάση 4: σοβαρότητα και υπεύθυνος ΑΝΑ ΕΥΡΗΜΑ της σελίδας ελέγχων (ΝΟΚ, δόμηση, IDS …) → θέμα BCF 3.0.
// Καθαρή λογική, χωρίς DOM: ελέγχεται με `node --test`. Χτίζει πάνω στο themata.js (ίδιοι πίνακες, ίδιος έλεγχος
// εγκυρότητας), ώστε το patch του ΕΛΕΓΧΟΙ.html να μη χρειάζεται δική του αντιστοίχιση.
//
// Αποφάσεις (η πιο συντηρητική επιλογή όπου δεν υπήρχε ρητή απάντηση· γραμμένες και στο PR):
// 1. Κατάσταση ελέγχου → σοβαρότητα, ΣΤΑΘΕΡΑ: «Δεν περνά» (fail) = Κρίσιμο (μη συμμόρφωση με κανόνα, όπως το Critical
//    του Solibri), «Προσοχή» (warn) = Σημαντικό. Τα ok / info / na ΔΕΝ είναι ευρήματα. Άγνωστη κατάσταση = κανένα θέμα
//    (όχι μαντεψιά), και ο καλών το βλέπει από το null.
// 2. Υπεύθυνος (BCF AssignedTo ως ρόλος): η ειδικότητα που δηλώνει ο ίδιος ο έλεγχος, αν είναι έγκυρη· αλλιώς ο
//    αρχιτέκτονας (Α), ως επικεφαλής μελετητής που συντονίζει (ISO 19650-2: lead appointed party) και ξαναναθέτει.
// 3. Χωρίς κωδικό ελέγχου ή χωρίς άρθρο / πρότυπο ΔΕΝ βγαίνει θέμα (το egkyroThema το απορρίπτει): κανένα άρθρο δεν εφευρίσκεται.
import { EIDIKOTITES, EKDOSI_THEMATOS, egkyroThema, neoGuid } from './themata.js';

/** Κατάσταση της σελίδας ελέγχων (STN: ok / warn / fail / info / na) → BCF Priority. Μόνο όσα είναι ευρήματα. */
export const SOVAROTITA_KATASTASIS = Object.freeze({ fail: 'Κρίσιμο', warn: 'Σημαντικό' });
/** Υπεύθυνος όταν ο έλεγχος δεν δηλώνει έγκυρη ειδικότητα: ο επικεφαλής μελετητής (αρχιτέκτονας). */
export const YPEFTHYNOS_PROEPILOGI = 'Α';

/** Σοβαρότητα από την κατάσταση ελέγχου, ή null (δεν είναι εύρημα / άγνωστη κατάσταση). */
export function sovarotitaApoKatastasi(st) {
  return typeof st === 'string' && Object.hasOwn(SOVAROTITA_KATASTASIS, st) ? SOVAROTITA_KATASTASIS[st] : null;
}

/** Υπεύθυνος ειδικότητας του ελέγχου: `elegxos.eidikotita` αν είναι μία από τις EIDIKOTITES, αλλιώς «Α». */
export function ypefthynosElegxou(elegxos) {
  const e = elegxos?.eidikotita;
  return typeof e === 'string' && EIDIKOTITES.includes(e.trim()) ? e.trim() : YPEFTHYNOS_PROEPILOGI;
}

/**
 * Θέμα BCF από ένα εύρημα της σελίδας ελέγχων. Τύπος «Έλεγχος», νέο θέμα = «Ανοιχτό».
 * @param {object} p
 * @param {{id: string, arthro: string, eidikotita?: string, syndesmoi?: string[]}} p.elegxos  ο έλεγχος (κανόνας)
 * @param {string} p.katastasi  ok / warn / fail / info / na
 * @returns έγκυρο θέμα, ή null (όχι εύρημα, άγνωστη κατάσταση, χωρίς κανόνα / άρθρο, άκυρα πεδία)
 */
export function themaApoElegxo({ elegxos, katastasi, titlos, syggrafeas, perigrafi = null, stoixeia = [], guid = neoGuid(), dimiourgia = new Date().toISOString() }) {
  const sovarotita = sovarotitaApoKatastasi(katastasi);
  if (!sovarotita || !elegxos) return null;
  return egkyroThema({
    v: EKDOSI_THEMATOS, guid, typos: 'Έλεγχος', katastasi: 'Ανοιχτό', titlos, sovarotita,
    kanonas: { kodikos: elegxos.id, arthro: elegxos.arthro, syndesmoi: elegxos.syndesmoi ?? [] },
    ypefthynos: ypefthynosElegxou(elegxos), syggrafeas, dimiourgia, perigrafi, stoixeia,
  });
}
