// ADR-0005: κάθε κανόνας της σελίδας που επικαλείται νόμο ή πρότυπο δείχνει σε επίσημη πηγή του μητρώου πηγών.
// Καθαρή λογική (μόνο η valeSyndesmous αγγίζει το πλαίσιο που της δίνεται): το μητρώο περνά ως παράμετρος ([{kodikos, syntomografies}]), ώστε η ίδια συνάρτηση να ελέγχει
// συνθετικά δεδομένα στο τεστ και τα πραγματικά δεδομένα του έργου. Κείμενο χωρίς παραπομπή σε νόμο (π.χ. οι εσωτερικές
// εντολές «Εντολή μοντέλου: …» ή μια απόφαση γραφείου) δεν χρειάζεται πηγή.
import { esc } from './morfopoiisi.js';
import { PIGES_KANONON } from './piges_kanonon.js';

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

/**
 * Οι σύνδεσμοι ενός κανόνα προς τα επίσημα κείμενα: ένας ανά πηγή του μητρώου που αναφέρει. Αν ο κανόνας γράφει
 * «σελίδα N του PDF» και έχει μία μόνο πηγή, ο σύνδεσμος ανοίγει σε εκείνη τη σελίδα.
 * @param {string} keimeno
 * @param {{kodikos: string, url: string|null, fek: string|null, titlos: string, syntomografies: string[]}[]} piges
 * @returns {{etiketa: string, url: string}[]}
 */
export function syndesmoiKanona(keimeno, piges) {
  const kodikoi = pigesKeimenou(keimeno, piges);
  const vrethikan = piges.filter(p => kodikoi.includes(p.kodikos) && String(p.url ?? '').startsWith('https://'));
  const selida = vrethikan.length === 1 && String(keimeno ?? '').match(/σελίδα (\d+) του PDF/u)?.[1];
  return vrethikan.map(p => ({
    etiketa: (p.fek || p.titlos) + (selida ? `, σελίδα ${selida} του PDF` : ''),
    url: p.url + (selida ? `#page=${selida}` : ''),
  }));
}

const ANTIGRAFO = /\s*αντίγραφο:\s*(https:\/\/[^\s<>"]+)\s+\(sha256 ([0-9a-f]{64})\)/giu;

/**
 * Τα αντίγραφα που δηλώνει ο ίδιος ο κανόνας ως «αντίγραφο: https://… (sha256 …)», όταν ο εκδότης δεν έχει δημόσιο κείμενο.
 * Χωρίς πλήρες sha256 ή χωρίς https δεν γίνεται σύνδεσμος. Δεν μετρούν ως επίσημη πηγή (η xorisPigi δεν τα βλέπει).
 * @param {string} keimeno
 * @returns {{url: string, sha256: string}[]}
 */
export function antigrafaKanona(keimeno) {
  return [...String(keimeno ?? '').matchAll(ANTIGRAFO)]
    .map(m => ({ url: m[1], sha256: m[2].toLowerCase() }));
}

/** Οι σύνδεσμοι ως HTML, για να μπουν μετά το κείμενο του κανόνα: πρώτα τα επίσημα κείμενα, μετά τα αντίγραφα. */
export function syndesmoiHtml(keimeno, piges) {
  const a = (url, etiketa, titlos = '') => ` <a href="${esc(url)}"${titlos ? ` title="${esc(titlos)}"` : ''} target="_blank" rel="noopener">${esc(etiketa)}</a>`;
  return syndesmoiKanona(keimeno, piges).map(s => a(s.url, `Επίσημο κείμενο: ${s.etiketa}`)).join('')
    + antigrafaKanona(keimeno).map(s => a(s.url, `Αντίγραφο, όχι από τον εκδότη: ${new URL(s.url).hostname}, sha256 ${s.sha256.slice(0, 12)}…`, `sha256 ${s.sha256}`)).join('');
}

/** Βάζει τους συνδέσμους σε κάθε κανόνα (`.law li`) του πλαισίου, μία φορά στον καθένα. Η ωμή διεύθυνση αντιγράφου φεύγει από το κείμενο: τη δείχνει ο σύνδεσμος. */
export function valeSyndesmous(plaisio, piges = PIGES_KANONON) {
  for (const li of plaisio.querySelectorAll('.law li')) {
    if (li.querySelector('a')) continue;
    const keimeno = li.textContent;
    if (antigrafaKanona(keimeno).length) li.textContent = keimeno.replace(ANTIGRAFO, '');
    li.insertAdjacentHTML('beforeend', syndesmoiHtml(keimeno, piges));
  }
}
