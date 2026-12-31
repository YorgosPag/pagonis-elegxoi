// Σχέδια άδειας: το ΕΝΑ σχήμα του ευρετηρίου και οι έλεγχοι των SVG. Τα χρησιμοποιούν και η σελίδα (sxedia-fortotis.js)
// και το ανέβασμα (scripts/sxedia.mjs), ώστε να μη διαφωνούν ποτέ. Μόνο καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
//
// Ευρετήριο: { v: 1, sxedia: [{ id, eidos, kodikos, onoma, klimaka, katastasi, anatheorisi, imerominia, pigi, nomos,
//                               arxeio | null, sha256 | null, bytes | null, kataskevi | null }] }
// Το `kataskevi` το έχουν μόνο όσα δίνονται σε συνεργεία (καρτέλα «Λεπτομέρειες»), βλ. leptomereies-koina.js.
import { EIDOS_KATASKEVIS, egkyriImerominia, elegxosKataskevis } from './leptomereies-koina.js';

/** Τα είδη σχεδίων της άδειας, με τη σειρά που φαίνονται στη λίστα. */
export const EIDI = Object.freeze({
  kalypsi: 'Διάγραμμα κάλυψης & δόμησης',
  topografiko: 'Τοπογραφικό',
  perivallon: 'Περιβάλλων χώρος (στάθμευση, φύτευση)',
  katopsi: 'Κατόψεις',
  opsi: 'Όψεις',
  tomi: 'Τομές',
  apeikonisi_3d: '3D απεικόνιση',
  leptomereia: 'Λεπτομέρειες',
});

/** Οι καταστάσεις: ετικέτα και κλάση σήματος (.k-sima του koino.css, κείμενο + σύμβολο, ποτέ μόνο χρώμα). */
export const KATASTASEIS = Object.freeze({
  etoimo: Object.freeze({ etiketa: 'Έτοιμο', sima: 'ok' }),
  proxeiro: Object.freeze({ etiketa: 'Πρόχειρο', sima: 'prosoxi' }),
  leipei: Object.freeze({ etiketa: 'Λείπει', sima: 'sfalma' }),
});

export const ORIO_SVG = 10_000_000;       // Realtime Database: λιγότερο από 10 MB ανά τιμή κειμένου (bytes UTF-8)
export const ORIO_INDEX = 1_000_000;      // ίδιο με το database.rules.json
export const KLEIDI_INDEX = 'index';      // κρατημένο κλειδί: κανένα σχέδιο δεν λέγεται έτσι

export const SXEDIO_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/;          // κλειδί της βάσης, ίδιο με το database.rules.json
export const ARXEIO_SVG = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.()-]{0,119}\.svg$/u;   // σκέτο όνομα: ποτέ φάκελος ή διαδρομή
const SHA = /^[0-9a-f]{64}$/;

export const egkyroId = id => typeof id === 'string' && SXEDIO_ID.test(id) && id !== KLEIDI_INDEX;

/** Κείμενα κάθε εγγραφής: μέγιστο μήκος και αν είναι υποχρεωτικά. */
const KEIMENA = Object.freeze({
  kodikos: [40, true], onoma: [200, true], klimaka: [20, false], anatheorisi: [20, false], pigi: [500, false], nomos: [500, false],
});

/**
 * Ελέγχει το ευρετήριο. → { sxedia: [εγγραφές με όλα τα πεδία· ό,τι λείπει γίνεται null], lathi: [κείμενα], sxima: [κείμενα] }.
 * lathi: όλα· με έστω ένα το ανέβασμα σταματά. sxima: όσα από αυτά κάνουν το ευρετήριο άχρηστο. Τα υπόλοιπα είναι εγκρίσεις που δεν
 * ισχύουν: στη σελίδα πέφτει μόνο εκείνο το φύλλο («ΠΡΟΣ ΕΓΚΡΙΣΗ»), τα άλλα ανοίγουν κανονικά. Και κόκκινες σημειώσεις που δεν διαβάζονται.
 * «Λείπει» ⇔ χωρίς αρχείο. Έτοιμο ή πρόχειρο θέλει αρχείο, sha256, μέγεθος και πηγή.
 */
export function elegxosIndex(ix) {
  if (!ix || typeof ix !== 'object' || ix.v !== 1 || !Array.isArray(ix.sxedia)) {
    const lathi = ['το ευρετήριο θέλει { v: 1, sxedia: […] }'];
    return { sxedia: [], lathi, sxima: lathi };
  }
  const lathi = [], sxima = [], ids = new Set();
  const sxedia = ix.sxedia.map((s, i) => {
    const onoma = `σχέδιο ${i + 1}${typeof s?.id === 'string' ? ` «${s.id.slice(0, 60)}»` : ''}`;
    const lathosEgkrisis = m => { lathi.push(`${onoma}: ${m}`); };
    const lathos = m => { lathosEgkrisis(m); sxima.push(`${onoma}: ${m}`); };
    if (!s || typeof s !== 'object' || Array.isArray(s)) { lathos('δεν είναι αντικείμενο'); return null; }
    if (!egkyroId(s.id)) lathos('μη έγκυρο id (λατινικά, αριθμοί, _ και -, έως 60, όχι «index»)');
    else if (ids.has(s.id)) lathos('διπλό id');
    else ids.add(s.id);
    if (typeof s.eidos !== 'string' || !(Object.hasOwn(EIDI, s.eidos) || s.eidos === EIDOS_KATASKEVIS)) lathos(`άγνωστο eidos (${[...Object.keys(EIDI), EIDOS_KATASKEVIS].join(', ')})`);
    if (typeof s.katastasi !== 'string' || !Object.hasOwn(KATASTASEIS, s.katastasi)) lathos(`άγνωστη katastasi (${Object.keys(KATASTASEIS).join(', ')})`);
    const e = { id: s.id, eidos: s.eidos, katastasi: s.katastasi };
    for (const [k, [megisto, ypoxreotiko]] of Object.entries(KEIMENA)) {
      const v = s[k] ?? null;
      if (v === null ? ypoxreotiko : typeof v !== 'string' || !v.trim() || v.length > megisto) {
        lathos(`${k}: θέλει κείμενο έως ${megisto} χαρακτήρες${ypoxreotiko ? '' : ' ή null'}`);
      }
      e[k] = v;
    }
    e.imerominia = s.imerominia ?? null;
    if (e.imerominia !== null && !egkyriImerominia(e.imerominia)) lathos('imerominia: θέλει ΕΕΕΕ-ΜΜ-ΗΗ ή null');
    e.arxeio = s.arxeio ?? null; e.sha256 = s.sha256 ?? null; e.bytes = s.bytes ?? null;
    if (s.katastasi === 'leipei') {
      if (e.arxeio !== null || e.sha256 !== null || e.bytes !== null) lathos('«leipei» σημαίνει arxeio, sha256 και bytes null');
    } else {
      if (typeof e.arxeio !== 'string' || !ARXEIO_SVG.test(e.arxeio)) lathos('arxeio: θέλει σκέτο όνομα αρχείου .svg, χωρίς φάκελο');
      if (typeof e.sha256 !== 'string' || !SHA.test(e.sha256)) lathos('sha256: θέλει 64 πεζά δεκαεξαδικά');
      if (!Number.isInteger(e.bytes) || e.bytes < 1 || e.bytes >= ORIO_SVG) lathos(`bytes: θέλει ακέραιο από 1 και κάτω από ${ORIO_SVG}`);
      if (e.pigi === null) lathos('pigi: έτοιμο ή πρόχειρο σχέδιο γράφει από πού βγήκε');
    }
    e.kataskevi = elegxosKataskevis(s, lathos, lathosEgkrisis);
    return e;
  });
  return { sxedia, lathi, sxima };
}

/** Όσα ανήκουν στην άδεια: όλα εκτός από τις λεπτομέρειες που υπάρχουν μόνο για τα συνεργεία. */
export const tisAdeias = sxedia => sxedia.filter(s => s.eidos !== EIDOS_KATASKEVIS);
/** Όσα δίνονται σε συνεργεία, και τα κοινά με την άδεια. */
export const tisKataskevis = sxedia => sxedia.filter(s => s.kataskevi);

/** Η λίστα ανά είδος, με τη σειρά του EIDI· και τα κενά είδη, ώστε να φαίνεται τι δεν έχει δηλωθεί καθόλου. */
export const omades = sxedia => Object.entries(EIDI).map(([eidos, etiketa]) => ({ eidos, etiketa, sxedia: sxedia.filter(s => s.eidos === eidos) }));

/** Πόσα είναι έτοιμα από όσα χρειάζονται, π.χ. «6 από 18 έτοιμα». */
export function metrisi(sxedia) {
  const m = { synolo: sxedia.length };
  for (const k of Object.keys(KATASTASEIS)) m[k] = sxedia.filter(s => s.katastasi === k).length;
  m.keimeno = `${m.etoimo} από ${m.synolo} έτοιμα`;
  return m;
}

/** Η ετικέτα <svg …> της ρίζας, αφού προσπεραστούν δήλωση XML, σχόλια και DOCTYPE. null αν το κείμενο δεν είναι SVG. */
export function rizaSvg(keimeno) {
  const prologos = /\s+|\uFEFF|<\?[^]*?\?>|<!--[^]*?-->|<!DOCTYPE[^>[]*>/iy;
  let i = 0;
  for (;;) {
    prologos.lastIndex = i;
    const m = prologos.exec(keimeno);
    if (!m) break;
    i = prologos.lastIndex;
  }
  const riza = /<svg(?=[\s>])[^>]*>/y;
  riza.lastIndex = i;
  return riza.exec(keimeno)?.[0] ?? null;
}

/** Το κλείσιμο της ρίζας, μόνο ως τελευταίο πράγμα του αρχείου: ό,τι μπει πριν από αυτό είναι σίγουρα μέσα στη ρίζα, ποτέ σε σχόλιο. */
export const TELOS_RIZAS = /<\/svg\s*>\s*$/;

/** Μια ιδιότητα της ετικέτας ρίζας, ή ''. */
function idiotitaRizas(riza, k) {
  const m = new RegExp(`\\s${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(riza);
  return m ? (m[1] ?? m[2]).trim() : '';
}
/** Το viewBox της ρίζας ως [x, y, πλάτος, ύψος], ή null. */
export function viewBoxSvg(riza) {
  const vb = idiotitaRizas(riza, 'viewBox').split(/[\s,]+/).map(Number);
  return vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0 ? vb : null;
}

const SE_MM = Object.freeze({ mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, '': 25.4 / 96 });

/**
 * Μέγεθος του φύλλου από width / height / viewBox: { w, h: μονάδες προβολής, mm: [πλάτος, ύψος] | null }. Το mm υπάρχει μόνο
 * όταν το SVG δηλώνει απόλυτο μέγεθος· τότε η εκτύπωση βγαίνει στην κλίμακα του σχεδίου. null = καμία διάσταση.
 */
export function diastaseisSvg(keimeno) {
  const riza = rizaSvg(keimeno);
  if (!riza) return null;
  const mm = k => {
    const m = /^([0-9]*\.?[0-9]+(?:e[+-]?\d+)?)\s*(mm|cm|in|pt|pc|px|)$/i.exec(idiotitaRizas(riza, k));
    const v = m ? Number(m[1]) * SE_MM[m[2].toLowerCase()] : NaN;
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  const w = mm('width'), h = mm('height');
  if (w && h) return { w, h, mm: [w, h] };
  const vb = viewBoxSvg(riza);
  return vb && { w: vb[2], h: vb[3], mm: null };
}

/**
 * Γιατί ένα κείμενο δεν γίνεται δεκτό ως σχέδιο, ή null αν είναι εντάξει. Η σελίδα το δείχνει πάντα ως <img> (ο browser δεν
 * εκτελεί τίποτα εκεί)· ο έλεγχος καλύπτει και το αρχείο που κατεβάζει και ανοίγει κάποιος μόνο του. Εξωτερικές αναφορές
 * απορρίπτονται και επειδή μέσα σε <img> δεν φορτώνουν: το σχέδιο θα έβγαινε λειψό χωρίς προειδοποίηση.
 */
export function aitiaArnisisSvg(keimeno) {
  const riza = rizaSvg(keimeno);
  if (!riza) return 'δεν είναι SVG (η ρίζα δεν είναι <svg>, ή έχει DOCTYPE με δικούς του ορισμούς)';
  if (!/\sxmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/.test(riza)) return 'λείπει το xmlns του SVG: δεν θα φαινόταν ως εικόνα';
  if (!diastaseisSvg(keimeno)) return 'λείπουν οι διαστάσεις (width και height, ή viewBox)';
  if (!(riza.endsWith('/>') ? keimeno.trimEnd().endsWith(riza) : TELOS_RIZAS.test(keimeno))) return 'έχει περιεχόμενο μετά το τέλος του <svg>';
  if (/<(?:[\w-]+:)?script[\s>/]/i.test(keimeno)) return 'περιέχει script';
  if (/<(?:[\w-]+:)?foreignObject[\s>/]/i.test(keimeno)) return 'περιέχει foreignObject';
  if (/<[^<>]*\son[a-z]+\s*=/i.test(keimeno) || /=\s*["']\s*javascript:/i.test(keimeno)) return 'περιέχει κώδικα σε ιδιότητα (on…= ή javascript:)';
  if (/\s(?:[\w-]+:)?href\s*=\s*["'](?!\s*(?:#|data:image\/))/i.test(keimeno)) return 'περιέχει εξωτερική αναφορά (href): όλα πρέπει να είναι μέσα στο αρχείο';
  return null;
}
