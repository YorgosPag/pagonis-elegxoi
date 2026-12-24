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

// --- Επανέλεγχος (#56): ΣΤΑΘΕΡΟ GUID ανά εύρημα και συγχρονισμός με τα θέματα που υπάρχουν ήδη.
// Όπως το Solibri / BIMcollab BCF Manager («update issues»): ο ίδιος κανόνας στην ίδια θέση = το ίδιο θέμα σε κάθε έλεγχο,
// όχι νέο αντίγραφο σε κάθε φόρτωση της σελίδας· οι αλλαγές του χρήστη (κατάσταση, υπεύθυνος, περιγραφή) μένουν.

/** 128 bit από κείμενο (4 × FNV-1a 32 bit με διαφορετικούς σπόρους, ντετερμινιστικό, χωρίς crypto: σύγχρονο και σε node). */
function hash128(s) {
  const out = [];
  for (const sporos of [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b]) {
    let h = sporos >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
    out.push((h >>> 0).toString(16).padStart(8, '0'));
  }
  return out.join('');
}

/**
 * Σταθερό GUID ευρήματος από (έργο, κωδικός ελέγχου, θέση: όροφος / οικόπεδο / διαμέρισμα). UUID έκδοσης 8 (RFC 9562,
 * «custom»), πεζά, έγκυρο για το BCF (shared-types.xsd: Guid). → guid ή null αν λείπει κάποιο από τα τρία.
 * Κανονικοποίηση πριν το hash: Unicode NFC, εσωτερικά κενά → ένα, trim· αριθμός = το κείμενό του (1 ≡ '1').
 */
export function guidEvrimatos(ergo, kodikos, thesi) {
  const k = [ergo, kodikos, thesi].map(x => (typeof x === 'string' || typeof x === 'number' ? String(x).normalize('NFC').replace(/\s+/g, ' ').trim() : ''));
  if (k.some(x => !x)) return null;
  const h = hash128('ΣΥΝ-01\u0000' + k.join('\u0000'));
  const v = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);   // variant 10xx
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Κατάσταση για εύρημα που ΔΕΝ βρέθηκε ξανά: «Προς έλεγχο» (διορθώθηκε στο μοντέλο, το κλείνει άνθρωπος, όχι αυτόματα). */
export const KATASTASI_DIORTHOMENOU = 'Προς έλεγχο';

/**
 * Συγχρονισμός των θεμάτων «Έλεγχος» με τα ευρήματα του τρέχοντος ελέγχου (ταίριασμα κατά guid, βλ. guidEvrimatos):
 * - νέο εύρημα → νέο θέμα·
 * - εύρημα που υπάρχει → κρατά κατάσταση, υπεύθυνο, περιγραφή, δημιουργία, συγγραφέα· ανανεώνει σοβαρότητα, τίτλο, κανόνα,
 *   στοιχεία· αν ήταν «Κλειστό» ή «Προς έλεγχο» ξανανοίγει («Ανοιχτό»: το πρόβλημα ξαναφάνηκε)·
 * - ανοιχτό θέμα «Έλεγχος» που δεν βρέθηκε → «Προς έλεγχο»· όσα είναι ήδη «Προς έλεγχο» / «Κλειστό» μένουν ως έχουν·
 * - ό,τι ΔΕΝ είναι έγκυρο θέμα «Έλεγχος» (θέματα άλλων τύπων, θέματα 3D του themata_bcf, εντολές «Διαγραφή» /
 *   «Μετακίνηση», άγνωστες μορφές) περνά ΑΥΤΟΥΣΙΟ, ως το αρχικό αντικείμενο: ο συγχρονισμός δεν σβήνει ποτέ δεδομένα·
 * - διπλό guid (και στα ευρήματα και στα υπάρχοντα): μετρά το ΠΡΩΤΟ· τα επόμενα υπάρχοντα περνούν αυτούσια.
 * Δεν αλλάζει τους πίνακες εισόδου. → { themata, nea, enimerosi, epananoigma, prosElegxo } (λίστες guid).
 */
export function syngxronismosEvrimaton(yparxonta = [], evrimata = []) {
  const trexonta = new Map();
  for (const e of evrimata) { const t = egkyroThema(e); if (t && t.typos === 'Έλεγχος' && !trexonta.has(t.guid)) trexonta.set(t.guid, t); }
  const nea = [], enimerosi = [], epananoigma = [], prosElegxo = [], eidame = new Set(), themata = [];
  for (const y of yparxonta) {
    const t = egkyroThema(y);
    if (!t || t.typos !== 'Έλεγχος' || eidame.has(t.guid)) { themata.push(y); continue; }   // αυτούσιο, ποτέ σβήσιμο
    eidame.add(t.guid);
    const n = trexonta.get(t.guid);
    if (n) {
      const xanaAnoigei = t.katastasi === 'Κλειστό' || t.katastasi === KATASTASI_DIORTHOMENOU;
      themata.push({ ...y, ...t, sovarotita: n.sovarotita, titlos: n.titlos, kanonas: n.kanonas, stoixeia: n.stoixeia, katastasi: xanaAnoigei ? 'Ανοιχτό' : t.katastasi });
      (xanaAnoigei ? epananoigma : enimerosi).push(t.guid);
    } else if (t.katastasi === 'Ανοιχτό' || t.katastasi === 'Σε εξέλιξη') {
      themata.push({ ...y, ...t, katastasi: KATASTASI_DIORTHOMENOU }); prosElegxo.push(t.guid);
    } else themata.push(y);
  }
  for (const [g, n] of trexonta) if (!eidame.has(g)) { themata.push(n); nea.push(g); }
  return { themata, nea, enimerosi, epananoigma, prosElegxo };
}
