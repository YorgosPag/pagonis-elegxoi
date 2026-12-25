// ADR-0005: κάθε κανόνας της σελίδας που επικαλείται νόμο ή πρότυπο δείχνει σε επίσημη πηγή του μητρώου πηγών.
// Καθαρή λογική, χωρίς DOM: το μητρώο περνά ως παράμετρος ([{kodikos, syntomografies}]), ώστε η ίδια συνάρτηση να ελέγχει
// συνθετικά δεδομένα στο τεστ και τα πραγματικά δεδομένα του έργου. Κείμενο χωρίς παραπομπή σε νόμο (π.χ. οι εσωτερικές
// εντολές «Εντολή μοντέλου: …» ή μια απόφαση γραφείου) δεν χρειάζεται πηγή.

/** Τι μετρά ως παραπομπή σε νόμο ή πρότυπο: νόμος, ΦΕΚ, υπουργική απόφαση, εγκύκλιος, κωδικοποίηση, κανονισμός. */
export const PARAPOMPI_NOMOU = /(^|[^\p{L}])(ΝΟΚ|ν\.\s?\d{3,4}\/\d{4}|ΦΕΚ|Κ?ΥΑ\s|ΠΔ\s|Π\.Δ\.|Εγκ\.|[Εε]γκύκλιο|Κώδικας\s|Κτιριοδομικ|ΚΕΝΑΚ|ΤΟΤΕΕ|ΕΛΟΤ|EN\s?\d{3,})/u;

/** Κανονικοποίηση για σύγκριση: πεζά, χωρίς τόνους, χωρίς κενά (ώστε «ν. 1111/2001» = «ν.1111/2001»). */
export function kanoniko(s) {
  return String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '');
}

/** Επικαλείται το κείμενο νόμο ή πρότυπο; */
export function epikaleitaiNomo(keimeno) {
  return PARAPOMPI_NOMOU.test(String(keimeno ?? ''));
}

/** Οι κωδικοί των πηγών του μητρώου που αναφέρει το κείμενο (μέσω των συντομογραφιών τους). */
export function pigesKeimenou(keimeno, piges) {
  const k = kanoniko(keimeno);
  return piges.filter(p => (p.syntomografies || []).some(s => kanoniko(s) && k.includes(kanoniko(s)))).map(p => p.kodikos);
}

/** Οι συγκεκριμένοι νόμοι και ΦΕΚ που αναφέρει το κείμενο (π.χ. «ν. 1111/2001», «ΦΕΚ Β΄ 2222/2002»), όπως γράφονται. */
export function syngekrimenes(keimeno) {
  return String(keimeno ?? '').match(/ν\.\s?\d{3,4}\/\d{4}|ΦΕΚ\s?[Α-Δ]΄?\s?\d+\/\d{4}/gu) || [];
}

/** Οι κανόνες των ελέγχων της σελίδας ως επίπεδη λίστα: ένας ανά καταχώριση του `nomos` {κλειδί: κείμενο}. */
export function kanonesElegxon(elegxoi) {
  return (elegxoi || []).flatMap(c => Object.entries(c.nomos || {}).map(([kleidi, keimeno]) => ({ pou: `${c.id}.nomos.${kleidi}`, keimeno })));
}

/**
 * Οι κανόνες που επικαλούνται νόμο ή πρότυπο χωρίς να βρίσκεται η πηγή τους στο μητρώο. Κάθε συγκεκριμένος νόμος / ΦΕΚ
 * του κειμένου θέλει δική του πηγή (ένας κανόνας με δύο νόμους δεν περνά με τη μία μόνο)· γενική αναφορά (π.χ. «ΝΟΚ»)
 * θέλει τουλάχιστον μία.
 * @param {{pou: string, keimeno: string}[]} kanones
 * @param {{kodikos: string, syntomografies: string[]}[]} piges
 * @returns {{pou: string, keimeno: string}[]} κενό = κάθε κανόνας έχει πηγή
 */
export function xorisPigi(kanones, piges) {
  return kanones.filter(k => {
    if (!epikaleitaiNomo(k.keimeno)) return false;
    if (syngekrimenes(k.keimeno).some(a => pigesKeimenou(a, piges).length === 0)) return true;
    return pigesKeimenou(k.keimeno, piges).length === 0;
  });
}
