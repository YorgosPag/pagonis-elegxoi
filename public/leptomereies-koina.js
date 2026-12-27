// Λεπτομέρειες κατασκευής: ό,τι έχει παραπάνω ένα σχέδιο που δίνεται σε συνεργείο. Ζει στο ίδιο ευρετήριο με τα σχέδια της
// άδειας (sxedia-koina.js), στο προαιρετικό πεδίο `kataskevi`, και το ελέγχουν με τον ίδιο κώδικα η σελίδα και το ανέβασμα.
// Μόνο καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
//
// kataskevi: { synergeia: [κλειδιά], katigoria, ktiria: ['Α', …], orofoi: ['-1', '0', '1', …, 'st'] (κενό = όλοι), thesi,
//              montela: [{ ktirio, arxeio, sha256 }] (από ποιο IFC βγήκε, ίδιο σχήμα με το pigi.ktiria του 3D, ADR-0026),
//              egkrisi: null | { onoma, imerominia, sha256, kodikos, anatheorisi, ktiria } }

/** Είδος σχεδίου που υπάρχει μόνο για τα συνεργεία: δεν είναι μέρος της άδειας και δεν φαίνεται στα «Σχέδια άδειας». */
export const EIDOS_KATASKEVIS = 'kataskevi';

/** Τα συνεργεία, με τη σειρά που φαίνονται. */
export const SYNERGEIA = Object.freeze({
  mpeta: 'Καλουπατζήδες και μπετά',
  ktistes: 'Κτίστες',
  sovades: 'Σοβατζήδες και θερμοπρόσοψη',
  monoseis: 'Μονώσεις',
  koufomata: 'Αλουμινάς και κουφώματα',
  sideras: 'Σιδεράς και κάγκελα',
  plakas: 'Πλακάς',
  ydraylikos: 'Υδραυλικός',
  ilektrologos: 'Ηλεκτρολόγος',
  stegi: 'Στέγη και υδρορροές',
  perifraxi: 'Περίφραξη',
  ekskafes: 'Εκσκαφές',
});

/** Κατηγορίες στοιχείου: μία ανά σειρά κωδικών (51xx, 52xx, …). */
export const KATIGORIES = Object.freeze({
  koufomata: 'Κουφώματα και ρολά',
  stegi: 'Στέγη, δώμα, στεγάνωση',
  toixoi: 'Τοιχοποιία και θερμοπρόσοψη',
  dapeda: 'Δάπεδα, πλακάκια, μάρμαρα',
  skales: 'Σκάλες και κάγκελα',
  mpeta: 'Σκυρόδεμα και ξυλότυποι',
  ydraylika: 'Ύδρευση, αποχέτευση, υδρορροές',
  ilektrologika: 'Ηλεκτρολογικά',
  perivallon: 'Περιβάλλων χώρος και εκσκαφές',
});

/** Τι γράφει πάνω του κάθε σχέδιο: ετικέτα και κλάση σήματος (.k-sima, κείμενο και σύμβολο, ποτέ μόνο χρώμα). */
export const KATASTASEIS_KATASKEVIS = Object.freeze({
  egkrithike: Object.freeze({ etiketa: 'ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', sima: 'ok' }),
  pros_egkrisi: Object.freeze({ etiketa: 'ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή', sima: 'prosoxi' }),
  proxeiro: Object.freeze({ etiketa: 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', sima: 'prosoxi' }),
  leipei: Object.freeze({ etiketa: 'Λείπει', sima: 'sfalma' }),
});

const SHA = /^[0-9a-f]{64}$/;
const OROFOS = /^(?:-?\d{1,2}|st)$/;
const PROXEIRI = /^P\d{2}(?:\.\d{1,2})?$/;   // ISO 19650-2: P = προκαταρκτική, C = συμβατική αναθεώρηση
const SYMVATIKI = /^C\d{2}$/;
const keimeno = (v, megisto) => typeof v === 'string' && v.trim() !== '' && v.length <= megisto;
const lista = (v, egkyro) => Array.isArray(v) && v.every(egkyro) && new Set(v).size === v.length;

/** «2026-01-31»: σωστή μορφή ΚΑΙ ημέρα που υπάρχει. */
export function egkyriImerominia(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Με τι δένεται μια έγκριση, και τι σημαίνει κάθε διαφορά. Ίδιο αρχείο με άλλον κωδικό, αναθεώρηση ή κτίριο θέλει νέα έγκριση. */
const DEMENA = Object.freeze({ sha256: 'άλλο φύλλο', kodikos: 'άλλον κωδικό', anatheorisi: 'άλλη αναθεώρηση', ktiria: 'άλλο κτίριο' });
const kleidiTimis = v => JSON.stringify(Array.isArray(v) ? [...v].sort() : v ?? null);
const diaforesEgkrisis = s => Object.keys(DEMENA).filter(p => kleidiTimis(s.kataskevi.egkrisi[p]) !== kleidiTimis(p === 'ktiria' ? s.kataskevi.ktiria : s[p]));

/**
 * Η κατάσταση ενός σχεδίου για το συνεργείο. «Εγκρίθηκε» ΜΟΝΟ με έγκριση αυτού ακριβώς του φύλλου (DEMENA). Αναθεώρηση C.. χωρίς
 * έγκριση = το τελικό φύλλο που περιμένει τον ιδιοκτήτη: το βλέπει στη σελίδα όπως θα δοθεί, και η έγκριση δεν αλλάζει το αρχείο.
 */
export function katastasiKataskevis(s) {
  if (!s.arxeio) return 'leipei';
  if (s.kataskevi?.egkrisi && !diaforesEgkrisis(s).length) return 'egkrithike';
  return SYMVATIKI.test(s.anatheorisi ?? '') ? 'pros_egkrisi' : 'proxeiro';
}

/**
 * Γιατί ένα SVG δεν γίνεται δεκτό ως φύλλο για συνεργείο (πέρα από το aitiaArnisisSvg), ή null. <style>: οι κανόνες του θα άλλαζαν
 * και τη σήμανση κατάστασης. «ΠΡΟΧΕΙΡΟ» σε αναθεώρηση C..: μετά την έγκριση το χαρτί θα έλεγε δύο αντίθετα πράγματα. Μετρά και
 * το aria-label: φύλλο με γράμματα ως σχήματα γράφει εκεί το κείμενό του.
 */
export function aitiaArnisisKataskevis(svg, s) {
  if (/<(?:[\w-]+:)?style[\s>/]|<\?xml-stylesheet/i.test(svg)) return 'σχέδιο για συνεργείο δεν έχει <style>: οι ιδιότητες γράφονται σε κάθε στοιχείο';
  if (SYMVATIKI.test(s.anatheorisi ?? '') && /ΠΡΟΧΕΙΡ/.test(svg.replace(/<!--[^]*?-->/g, ''))) return `γράφει «ΠΡΟΧΕΙΡΟ» μέσα στο φύλλο, ενώ η αναθεώρηση είναι ${s.anatheorisi}`;
  return null;
}

/**
 * Ελέγχει το `kataskevi` μιας εγγραφής του ευρετηρίου· κάθε λάθος πάει στο lathos(κείμενο). → το πεδίο με όλα τα κλειδιά, ή null.
 * Η έγκριση δένεται με το ίδιο το φύλλο (DEMENA): αν το σχέδιο ξαναβγεί, δεν ισχύει για το νέο. Έγκριση ⇒ αναθεώρηση C..
 */
export function elegxosKataskevis(s, lathos) {
  const k = s.kataskevi ?? null;
  if (k === null) {
    if (s.eidos === EIDOS_KATASKEVIS) lathos(`eidos «${EIDOS_KATASKEVIS}» θέλει το πεδίο kataskevi`);
    return null;
  }
  if (typeof k !== 'object' || Array.isArray(k)) { lathos('kataskevi: δεν είναι αντικείμενο'); return null; }
  const leipei = s.katastasi === 'leipei', e = { synergeia: k.synergeia, katigoria: k.katigoria, ktiria: k.ktiria,
    orofoi: k.orofoi ?? [], thesi: k.thesi ?? null, montela: k.montela ?? [], egkrisi: k.egkrisi ?? null };
  const gnosto = pinakas => v => typeof v === 'string' && Object.hasOwn(pinakas, v);
  if (!lista(e.synergeia, gnosto(SYNERGEIA)) || !e.synergeia.length) lathos(`kataskevi.synergeia: θέλει λίστα από τα ${Object.keys(SYNERGEIA).join(', ')}`);
  if (!gnosto(KATIGORIES)(e.katigoria)) lathos(`kataskevi.katigoria: θέλει ένα από τα ${Object.keys(KATIGORIES).join(', ')}`);
  if (!lista(e.ktiria, v => keimeno(v, 20)) || !e.ktiria.length) lathos('kataskevi.ktiria: θέλει λίστα με ένα ή περισσότερα κτίρια');
  if (!lista(e.orofoi, v => typeof v === 'string' && OROFOS.test(v))) lathos('kataskevi.orofoi: θέλει λίστα από -1, 0, 1, …, st (κενή = όλοι οι όροφοι)');
  if (e.thesi === null ? !leipei : !keimeno(e.thesi, 300)) lathos('kataskevi.thesi: θέλει κείμενο έως 300 χαρακτήρες (πού βρίσκεται η λεπτομέρεια)');
  const montela = Array.isArray(e.montela) ? e.montela : null;
  if (!montela || (leipei ? montela.length : !montela.length)) {
    lathos(leipei ? 'kataskevi.montela: σχέδιο που λείπει δεν έχει μοντέλο' : 'kataskevi.montela: θέλει το IFC από το οποίο βγήκε το σχέδιο');
  } else if (!montela.every(m => keimeno(m?.ktirio, 20) && keimeno(m?.arxeio, 200) && SHA.test(m?.sha256)) || new Set(montela.map(m => m.ktirio)).size !== montela.length) {
    lathos('kataskevi.montela: κάθε εγγραφή θέλει { ktirio, arxeio, sha256 }, μία ανά κτίριο');
  } else {
    e.montela = montela.map(({ ktirio, arxeio, sha256 }) => ({ ktirio, arxeio, sha256 }));
    const xoris = Array.isArray(e.ktiria) && !leipei ? e.ktiria.filter(x => !montela.some(m => m.ktirio === x)) : [];
    if (xoris.length) lathos(`kataskevi.montela: λείπει το IFC για ${xoris.join(', ')} (κάθε κτίριο του ktiria θέλει το δικό του)`);
  }
  if (leipei) {
    if (e.egkrisi !== null) lathos('kataskevi.egkrisi: σχέδιο που λείπει δεν εγκρίνεται');
  } else if (e.egkrisi === null) {
    if (!PROXEIRI.test(s.anatheorisi ?? '') && !SYMVATIKI.test(s.anatheorisi ?? '')) lathos('anatheorisi: θέλει P01, P02, … (πρόχειρο) ή C01, C02, … (προς έγκριση)');
  } else {
    const { onoma, imerominia, sha256, kodikos, anatheorisi, ktiria } = e.egkrisi, allo = diaforesEgkrisis(s);
    if (!keimeno(onoma, 80) || !egkyriImerominia(imerominia)) lathos('kataskevi.egkrisi: θέλει { onoma, imerominia (ΕΕΕΕ-ΜΜ-ΗΗ), sha256, kodikos, anatheorisi, ktiria }');
    if (allo.length) lathos(`kataskevi.egkrisi (${allo.join(', ')}): η έγκριση δόθηκε για ${allo.map(p => DEMENA[p]).join(' και ')}`);
    if (!SYMVATIKI.test(s.anatheorisi ?? '')) lathos('anatheorisi: εγκεκριμένο για κατασκευή θέλει C01, C02, …');
    e.egkrisi = { onoma, imerominia, sha256, kodikos, anatheorisi, ktiria };
  }
  const anamenomeni = e.egkrisi === null ? 'proxeiro' : 'etoimo';   // στα κοινά με την άδεια η katastasi λέει για την άδεια
  if (!leipei && s.eidos === EIDOS_KATASKEVIS && s.katastasi !== anamenomeni) lathos(`katastasi: ${e.egkrisi === null ? 'χωρίς' : 'με'} έγκριση για κατασκευή το σχέδιο είναι «${anamenomeni}»`);
  return e;
}
