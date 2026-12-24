// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΔΙΑΤΑΞΗ ΕΦΑΡΜΟΓΗΣ στις προβολές «3D» και «Κάτοψη + 3D», όπως Autodesk Docs / ACC, BIMcollab,
// Dalux: η όψη χωρά στην οθόνη και οι ιδιότητες είναι σε πάνελ δεξιά μέσα στο 3D, με καρτέλες «Ιδιότητες | Δέντρο | Θέματα».
// Εδώ μόνο η καθαρή λογική: κατάσταση πάνελ / καρτελών, ομάδες και φίλτρο ιδιοτήτων, λιτό κείμενο περάσματος (hover) της
// κάτοψης. Χωρίς DOM. Η καλωδίωση είναι στη σελίδα (wiring5).

export const KARTELES = Object.freeze([
  Object.freeze({ id: 'idiotites', etiketa: 'Ιδιότητες' }),
  Object.freeze({ id: 'dentro', etiketa: 'Δέντρο' }),
  Object.freeze({ id: 'themata', etiketa: 'Θέματα' }),
]);
const IDS = KARTELES.map(k => k.id);
export const ARXIKI = Object.freeze({ anoixto: false, kartela: 'idiotites' });

/**
 * Η κατάσταση του πάνελ {anoixto, kartela} μετά από ένα γεγονός:
 *  - {tipos: 'epilogi', pigi}: νέα επιλογή → ανοίγει· στις «Ιδιότητες», εκτός αν ο χρήστης γράφει θέμα (μένει στα «Θέματα»)
 *    ή αν διάλεξε μέσα από το ανοιχτό «Δέντρο» (pigi 'dentro': μένει στο δέντρο, όπως το Selection Tree του Navisworks / ACC)
 *  - {tipos: 'kartela', id}: ανοίγει σε αυτή την καρτέλα (άγνωστη → καμία αλλαγή)
 *  - {tipos: 'kleise'} / {tipos: 'enallagi'}: κλείνει / ανοίγει-κλείνει
 *  - {tipos: 'themataKleisan'}: έκλεισε το πάνελ «Θέματα» → η καρτέλα γυρίζει στις «Ιδιότητες» (το πάνελ μένει όπως είναι)
 */
export function katastasiPanel(k = ARXIKI, g = {}) {
  const s = { anoixto: !!k?.anoixto, kartela: IDS.includes(k?.kartela) ? k.kartela : 'idiotites' };
  switch (g?.tipos) {
    case 'epilogi': return { anoixto: true, kartela: s.kartela === 'themata' || (s.kartela === 'dentro' && s.anoixto && g.pigi === 'dentro') ? s.kartela : 'idiotites' };
    case 'kartela': return IDS.includes(g.id) ? { anoixto: true, kartela: g.id } : s;
    case 'kleise': return { ...s, anoixto: false };
    case 'enallagi': return { ...s, anoixto: !s.anoixto };
    case 'themataKleisan': return s.kartela === 'themata' ? { ...s, kartela: 'idiotites' } : s;
    default: return s;
  }
}

/** Πλοήγηση καρτελών (WAI-ARIA tabs): ←/→ κυκλικά, Home / End. Επιστρέφει τον νέο δείκτη ή null για άλλο πλήκτρο. */
/**
 * Από πού ήρθε η επιλογή: 'dentro' όταν η τελευταία ενέργεια του χρήστη (πάτημα ή πλήκτρο) έγινε μέσα στο δέντρο, αλλιώς ''
 * (3D, κάτοψη, σύνδεσμος). `stoxos` / `dentro`: κόμβοι με contains() (ή null).
 */
export function pigiEpilogis(stoxos, dentro) {
  return stoxos && dentro && typeof dentro.contains === 'function' && dentro.contains(stoxos) ? 'dentro' : '';
}

export function pliktroKartelas(i, key, n = KARTELES.length) {
  if (!(n > 0)) return null;
  if (key === 'ArrowRight') return (i + 1) % n;
  if (key === 'ArrowLeft') return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}

/** Οι βασικές ιδιότητες της κάρτας του 3D: πρώτη ομάδα, ανοιχτή. */
export const BASIKA = Object.freeze(['Κλάση', 'Επίπεδο', 'Υλικό', 'Όροφος', 'Απόδοση', 'Κατηγορία', 'Τύπος', 'Όνομα']);   // «Κλάση»: ελληνικό όνομα κλάσης IFC (#400)
const DIAXORISTIS = /^(.+?)\s*(?:[.:]|\s\/\s|\s·\s)\s*(.+)$/;

/**
 * Ομάδες ιδιοτήτων από τα ονόματά τους (με τη σειρά που ήρθαν): «Βασικά» (BASIKA) ανοιχτή, μετά μία ομάδα ανά πρόθεμα
 * («Pset_WallCommon.IsExternal» → «Pset_WallCommon»), μετά «Άλλες». Μόνο η πρώτη ομάδα ανοιχτή.
 * → [{onoma, anoixti, deiktes: [θέσεις στα kleidia]}]
 */
export function omadesIdiotiton(kleidia) {
  const m = new Map(), vale = (o, i) => { if (!m.has(o)) m.set(o, []); m.get(o).push(i); };
  (kleidia || []).forEach((k, i) => {
    const s = String(k ?? '').trim();
    if (BASIKA.includes(s)) return vale('Βασικά', i);
    const x = DIAXORISTIS.exec(s);
    vale(x ? x[1] : 'Άλλες', i);
  });
  const seira = [...m.keys()].sort((a, b) => (a === 'Βασικά' ? -1 : b === 'Βασικά' ? 1 : a === 'Άλλες' ? 1 : b === 'Άλλες' ? -1 : 0));
  return seira.map((onoma, j) => ({ onoma, anoixti: j === 0, deiktes: m.get(onoma) }));
}

/** Για αναζήτηση: πεζά, χωρίς τόνους / διαλυτικά, τελικό σίγμα = σ, κενά ενωμένα. */
export const kanonikopoiisi = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ').trim();

/** Η ιδιότητα (όνομα ή τιμή) περιέχει όλες τις λέξεις του φίλτρου q (κενό φίλτρο = όλες). */
export function tairiazei(onoma, timi, q) {
  const l = kanonikopoiisi(q).split(' ').filter(Boolean);
  if (!l.length) return true;
  const t = kanonikopoiisi(onoma) + ' ' + kanonikopoiisi(timi);
  return l.every(w => t.includes(w));
}

const OROFOS = /^(\d+\s*(ος|ΟΣ|oς|η|Η)(\s*όροφος)?|όροφος\s*\S+|ισόγειο|υπόγειο|πυλωτή|δώμα|απόληξη|ημιώροφος)$/i;
const KTIRIO = /^(κτίριο|κτ\.)\s*\S+$/i;
/**
 * Λιτό πέρασμα (hover) της κάτοψης, όπως το Revit (μόνο κατηγορία / τύπος): κωδικός και είδος από τον τίτλο, και εμβαδόν.
 * Όροφος και κτίριο φεύγουν (φαίνονται ήδη). Το πολύ 3 μέρη. «K-QQ-3.01 · Διαμέρισμα Κ3.1 · 3ΟΣ · κτίριο Κ», «62,36 τ.μ.»
 * → «K-QQ-3.01 · Διαμέρισμα Κ3.1 · 62,36 τ.μ.».
 */
export function keimenoPerasmatosKatopsis(titlos, embado = '') {
  const m = String(titlos ?? '').split(' · ').map(x => x.trim()).filter(Boolean);
  const kratise = m.filter((x, i) => i === 0 || !(OROFOS.test(x) || KTIRIO.test(x)));
  const e = String(embado ?? '').trim();
  return [...kratise.slice(0, e ? 2 : 3), ...(e ? [e] : [])].join(' · ');
}
