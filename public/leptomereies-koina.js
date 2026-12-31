// Λεπτομέρειες κατασκευής: ό,τι έχει παραπάνω ένα σχέδιο που δίνεται σε συνεργείο. Ζει στο ίδιο ευρετήριο με τα σχέδια της
// άδειας (sxedia-koina.js), στο προαιρετικό πεδίο `kataskevi`, και το ελέγχουν με τον ίδιο κώδικα η σελίδα και το ανέβασμα.
// Μόνο καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
//
// kataskevi: { synergeia: [κλειδιά], katigoria, ktiria: ['Α', …], orofoi: ['-1', '0', '1', …, 'st'] (κενό = όλοι), thesi,
//              katoikia: null | 'Α-1.01' (φύλλο που αφορά μία κατοικία),
//              meli: [] | [id μέλους του statika.json] (φύλλο οπλισμού: ποια μέλη δείχνει, για τον σύνδεσμο από τα «Στατικά»),
//              mazi: [] | ['Κοινή σκάλα Α'] (ονόματα συνόλων: όσα φύλλα γράφουν το ίδιο ανοίγουν μαζί),
//              montela: [{ ktirio, arxeio, sha256 }] (από ποιο IFC βγήκε, ίδιο σχήμα με το pigi.ktiria του 3D, ADR-0026),
//              kokkina: null = δεν ξέρουμε | [{ poios: ποιος απαντά ή null, plithos }] (οι κόκκινες σημειώσεις του φύλλου),
//              sto3d: [] = χωρίς σύνδεσμο | [{ ktirio, orofos: '1' ή null, stoixeia: [GlobalId του IFC] }] (πού δείχνει το φύλλο στο 3D),
//              egkrisi: null | { onoma, imerominia, sha256, kodikos, anatheorisi, ktiria, orofoi, thesi, klimaka } }

import { ORIO_STOIXEION, einaiGlobalId } from './v3/syndesmos_stoixeiou.js';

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

/** Κατηγορίες στοιχείου: μία ανά σειρά κωδικών (51xx, 52xx, …)· ο οπλισμός και τα καλούπια είναι χωριστές ομάδες μέσα στα 56xx, η ενδοδαπέδια μέσα στα 57xx. Η σειρά εδώ είναι η σειρά στη σελίδα. */
export const KATIGORIES = Object.freeze({
  koufomata: 'Κουφώματα και ρολά',
  stegi: 'Στέγη, δώμα, στεγάνωση',
  toixoi: 'Τοιχοποιία και θερμοπρόσοψη',
  dapeda: 'Δάπεδα, πλακάκια, μάρμαρα',
  skales: 'Σκάλες και κάγκελα',
  mpeta: 'Σκυρόδεμα και ξυλότυποι',
  oplismos: 'Οπλισμός',
  kaloupia: 'Καλούπια με ξύλο',
  ydraylika: 'Ύδρευση, αποχέτευση, υδρορροές',
  endodapedia: 'Ενδοδαπέδια θέρμανση',
  ilektrologika: 'Ηλεκτρολογικά',
  perivallon: 'Περιβάλλων χώρος και εκσκαφές',
});

/**
 * Τι λέει το ευρετήριο για κάθε σχέδιο: ετικέτα και κλάση σήματος (.k-sima, κείμενο και σύμβολο, ποτέ μόνο χρώμα). Τι φαίνεται στον
 * χρήστη και στο χαρτί το λέει το katastasiFyllou (leptomereies-simansi.js), που ξέρει και αν το μοντέλο είναι το τρέχον.
 */
export const KATASTASEIS_KATASKEVIS = Object.freeze({
  egkrithike: Object.freeze({ etiketa: 'ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', sima: 'ok' }),
  pros_egkrisi: Object.freeze({ etiketa: 'ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή', sima: 'prosoxi' }),
  proxeiro: Object.freeze({ etiketa: 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', sima: 'prosoxi' }),
  leipei: Object.freeze({ etiketa: 'Λείπει', sima: 'sfalma' }),
});

const SHA = /^[0-9a-f]{64}$/;
const MELOS = /^\S{1,80}$/;   // ίδιο με το id μέλους του statika-koina.js
const EKDOSI = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,19}$/u;   // μία λέξη: γράφεται σε πεδίο που δεν μετρά στο αποτύπωμα, άρα δεν χωρά σημείωση ή διάσταση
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

/** «Α 5x (0123abcd)»: έκδοση και αρχή του sha256 ενός IFC, όπως γράφονται στο φύλλο και στη σημείωση. */
const onomaMontelou = ({ ktirio, ekdosi, sha256 }) => `${ktirio} ${ekdosi ? `${ekdosi} ` : ''}(${sha256.slice(0, 8)})`;
export const onomataMontelon = montela => montela.map(onomaMontelou).join(' · ');
export const imerominiaKeimeno = s => (s ? s.split('-').reverse().join('/') : '');

/**
 * ΟΛΑ όσα δεν μετρούν στο αποτύπωμα ενός σχεδίου, γιατί αλλάζουν αναγκαστικά όταν βγαίνει από νέο μοντέλο: η έκδοση και το sha των IFC,
 * και η ημερομηνία εξαγωγής. Στο φύλλο: <text data-metavlito="montela">…</text>, με ακριβώς αυτό που λέει το ευρετήριο.
 */
export const METAVLITA = Object.freeze({
  montela: s => onomataMontelon(s.kataskevi.montela),
  exagogi: s => imerominiaKeimeno(s.imerominia),
});
const METAVLITO = /(<text\b[^<>]*\sdata-metavlito="([^"<>]*)"[^<>]*>)([^<>]*)(?=<\/text>)/g;

/**
 * Το SVG χωρίς το περιεχόμενο των μεταβλητών πεδίων: το sha256 του είναι το αποτύπωμα του σχεδίου (ADR-0032). Όλα τα άλλα μένουν byte
 * προς byte, και η θέση του κάθε πεδίου. Πεδίο που δεν είναι στα METAVLITA, ή γράφει κάτι άλλο από το ευρετήριο = σφάλμα, ώστε να
 * μην κρύβεται εκεί μια διάσταση ή ένα κομμάτι σχεδίου.
 */
export function sxedioGiaApotypoma(svg, s) {
  let pedia = 0;
  const xoris = svg.replace(METAVLITO, (_, arxi, onoma, grafei) => {
    pedia++;
    const prepei = Object.hasOwn(METAVLITA, onoma) ? METAVLITA[onoma](s) : null;
    if (prepei === null) throw new Error(`άγνωστο μεταβλητό πεδίο «${onoma}» (γνωστά: ${Object.keys(METAVLITA).join(', ')})`);
    if (grafei !== prepei) throw new Error(`το μεταβλητό πεδίο «${onoma}» γράφει «${grafei}», το ευρετήριο λέει «${prepei}»`);
    return arxi;
  });
  if (pedia !== (svg.match(/data-metavlito/gi) ?? []).length) throw new Error('data-metavlito μόνο σε <text> με σκέτο κείμενο');
  return xoris;
}

/** Με τι δένεται μια έγκριση, και τι σημαίνει κάθε διαφορά. Ίδιο σχέδιο που το ευρετήριο το λέει τώρα κάτι άλλο θέλει νέα έγκριση. */
const DEMENA = Object.freeze({ apotypoma: 'άλλο σχέδιο', kodikos: 'άλλον κωδικό', anatheorisi: 'άλλη αναθεώρηση', ktiria: 'άλλο κτίριο',
  orofoi: 'άλλον όροφο', thesi: 'άλλη θέση', klimaka: 'άλλη κλίμακα' });
const PEDIA_EGKRISIS = ['onoma', 'imerominia', 'montela', ...Object.keys(DEMENA)];
const kleidiTimis = v => JSON.stringify(Array.isArray(v) ? [...v].sort() : v);
/** Τι λέει τώρα το ευρετήριο για το φύλλο. Κλίμακα null = χωρίς κλίμακα, όροφοι [] = όλοι. */
const timiFyllou = (s, p) => (p === 'orofoi' ? s.kataskevi.orofoi ?? [] : (['ktiria', 'thesi', 'apotypoma'].includes(p) ? s.kataskevi : s)[p] ?? null);
const egkyraMontela = l => Array.isArray(l) && l.length > 0 && l.every(m => keimeno(m?.ktirio, 20) && keimeno(m?.arxeio, 200) && SHA.test(m?.sha256) && (m.ekdosi == null || EKDOSI.test(m.ekdosi)))
  && new Set(l.map(m => m.ktirio)).size === l.length;
/** Κόκκινες σημειώσεις ανά άτομο που τις απαντά: κάθε ένας μία φορά, και μία εγγραφή για όσες δεν έχει οριστεί ποιος (null). */
const egkyraKokkina = l => lista(l.map(k => k?.poios), v => v === null || keimeno(v, 60)) && l.every(k => Number.isInteger(k.plithos) && k.plithos > 0);
/** Τα μέρη που δείχνει το φύλλο στο 3D: κάθε κτίριο και όροφος μία φορά, με στοιχεία που διαλέγει ένας σύνδεσμος μαζί. */
const egkyraSto3d = (l, ktiria) => lista(l.map(m => `${m?.ktirio}/${m?.orofos ?? ''}`), () => true) && l.every(m => Array.isArray(ktiria) && ktiria.includes(m?.ktirio)
  && (m.orofos == null || (typeof m.orofos === 'string' && OROFOS.test(m.orofos))) && lista(m.stoixeia, einaiGlobalId) && m.stoixeia.length > 0 && m.stoixeia.length <= ORIO_STOIXEION);
const montelo = ({ ktirio, arxeio, sha256, ekdosi }) => ({ ktirio, arxeio, sha256, ...(ekdosi && { ekdosi }) });
const idiaKtiria = (a, b) => egkyraMontela(a) && egkyraMontela(b) && kleidiTimis(a.map(m => m.ktirio)) === kleidiTimis(b.map(m => m.ktirio));

/** Γιατί δεν ισχύει η έγκριση που έχει ένα σχέδιο: λίστα κειμένων, κενή όταν ισχύει. Πεδίο που δεν γράφει η έγκριση δεν το συμπληρώνουμε εμείς. */
function giatiDenIsxyei(s) {
  const e = s.kataskevi.egkrisi, demena = Object.keys(DEMENA), leipoun = ['montela', ...demena].filter(p => e[p] === undefined);
  const allo = demena.filter(p => e[p] !== undefined && kleidiTimis(e[p]) !== kleidiTimis(timiFyllou(s, p)));
  return [
    (!keimeno(e.onoma, 80) || !egkyriImerominia(e.imerominia)) && `kataskevi.egkrisi: θέλει { ${PEDIA_EGKRISIS.join(', ')} }, με imerominia ΕΕΕΕ-ΜΜ-ΗΗ`,
    leipoun.length && `kataskevi.egkrisi: δεν γράφει ${leipoun.join(', ')} (ρητά και το «χωρίς κλίμακα»: klimaka null, και το «όλοι οι όροφοι»: orofoi [])`,
    !leipoun.includes('apotypoma') && !SHA.test(e.apotypoma) && 'kataskevi.egkrisi.apotypoma: θέλει το sha256 του σχεδίου που εγκρίθηκε',
    !leipoun.includes('montela') && !allo.includes('ktiria') && !idiaKtiria(e.montela, s.kataskevi.montela) && 'kataskevi.egkrisi.montela: θέλει { ktirio, arxeio, sha256 } κάθε IFC του σχεδίου, όπως ήταν όταν δόθηκε η έγκριση',
    allo.length && `kataskevi.egkrisi (${allo.join(', ')}): η έγκριση δόθηκε για ${allo.map(p => DEMENA[p]).join(' και ')}`,
    !SYMVATIKI.test(s.anatheorisi ?? '') && 'anatheorisi: εγκεκριμένο για κατασκευή θέλει C01, C02, …',
    // μισή ανάκληση: η μία τιμή λέει όχι, η άλλη έμεινε. Σε αντίφαση ισχύει το όχι. Στα κοινά με την άδεια η katastasi λέει για την άδεια
    s.eidos === EIDOS_KATASKEVIS && s.katastasi !== 'etoimo' && 'katastasi: με έγκριση για κατασκευή το σχέδιο είναι «etoimo»',
  ].filter(Boolean);
}

/**
 * Η κατάσταση ενός σχεδίου για το συνεργείο. «Εγκρίθηκε» ΜΟΝΟ με έγκριση αυτού ακριβώς του φύλλου (giatiDenIsxyei). Αναθεώρηση C..
 * χωρίς έγκριση = το τελικό φύλλο που περιμένει τον ιδιοκτήτη: το βλέπει στη σελίδα όπως θα δοθεί, και η έγκριση δεν αλλάζει το αρχείο.
 */
export function katastasiKataskevis(s) {
  if (!s.arxeio) return 'leipei';
  if (s.kataskevi?.egkrisi && !giatiDenIsxyei(s).length) return 'egkrithike';
  return SYMVATIKI.test(s.anatheorisi ?? '') ? 'pros_egkrisi' : 'proxeiro';
}

/**
 * Όσα IFC άλλαξαν από την έγκριση ενός σχεδίου που έμεινε ίδιο, με αυτά από τα οποία βγήκε τώρα. Κενό: κανένα, ή δεν ισχύει έγκριση.
 */
export const neaMontela = s => (katastasiKataskevis(s) !== 'egkrithike' ? []
  : s.kataskevi.montela.filter(m => s.kataskevi.egkrisi.montela.find(x => x.ktirio === m.ktirio).sha256 !== m.sha256));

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
 * Ελέγχει το `kataskevi` μιας εγγραφής του ευρετηρίου· κάθε λάθος πάει στο lathos(κείμενο), και όσα αφορούν μόνο την έγκριση ή τις
 * κόκκινες σημειώσεις στο lathosEgkrisis: αυτά κάνουν το φύλλο μη εγκεκριμένο ή σβήνουν το πεδίο, όχι το ευρετήριο άκυρο. → το πεδίο
 * με όλα τα κλειδιά, ή null. Έγκριση που δεν ισχύει (giatiDenIsxyei) δεν περνά στο αποτέλεσμα.
 */
export function elegxosKataskevis(s, lathos, lathosEgkrisis = lathos) {
  const k = s.kataskevi ?? null;
  if (k === null) {
    if (s.eidos === EIDOS_KATASKEVIS) lathos(`eidos «${EIDOS_KATASKEVIS}» θέλει το πεδίο kataskevi`);
    return null;
  }
  if (typeof k !== 'object' || Array.isArray(k)) { lathos('kataskevi: δεν είναι αντικείμενο'); return null; }
  const leipei = s.katastasi === 'leipei', e = { synergeia: k.synergeia, katigoria: k.katigoria, ktiria: k.ktiria,
    orofoi: k.orofoi ?? [], thesi: k.thesi ?? null, montela: k.montela ?? [], apotypoma: k.apotypoma ?? null, egkrisi: null,
    kokkina: k.kokkina ?? null, sto3d: k.sto3d ?? [], katoikia: k.katoikia ?? null, meli: k.meli ?? [], mazi: k.mazi ?? [] };
  const gnosto = pinakas => v => typeof v === 'string' && Object.hasOwn(pinakas, v);
  if (!lista(e.synergeia, gnosto(SYNERGEIA)) || !e.synergeia.length) lathos(`kataskevi.synergeia: θέλει λίστα από τα ${Object.keys(SYNERGEIA).join(', ')}`);
  if (!gnosto(KATIGORIES)(e.katigoria)) lathos(`kataskevi.katigoria: θέλει ένα από τα ${Object.keys(KATIGORIES).join(', ')}`);
  if (!lista(e.ktiria, v => keimeno(v, 20)) || !e.ktiria.length) lathos('kataskevi.ktiria: θέλει λίστα με ένα ή περισσότερα κτίρια');
  if (!lista(e.orofoi, v => typeof v === 'string' && OROFOS.test(v))) lathos('kataskevi.orofoi: θέλει λίστα από -1, 0, 1, …, st (κενή = όλοι οι όροφοι)');
  if (e.thesi === null ? !leipei : !keimeno(e.thesi, 300)) lathos('kataskevi.thesi: θέλει κείμενο έως 300 χαρακτήρες (πού βρίσκεται η λεπτομέρεια)');
  if (e.katoikia !== null && !keimeno(e.katoikia, 20)) {   // πληροφορία, όπως το kokkina: το φύλλο μένει, χωρίς κατοικία
    lathosEgkrisis('kataskevi.katoikia: θέλει κείμενο έως 20 χαρακτήρες, ή null');
    e.katoikia = null;
  }
  if (!lista(e.meli, v => typeof v === 'string' && MELOS.test(v)) || (leipei && e.meli.length)) {   // πληροφορία: το φύλλο μένει, χωρίς σύνδεσμο από τα «Στατικά»
    lathosEgkrisis('kataskevi.meli: θέλει λίστα από id μελών των στατικών, το καθένα μία φορά (κενή σε σχέδιο που λείπει)');
    e.meli = [];
  } else e.meli = [...e.meli];
  if (!lista(e.mazi, v => keimeno(v, 80))) {   // πληροφορία: το φύλλο μένει, χωρίς τα διπλανά του
    lathosEgkrisis('kataskevi.mazi: θέλει λίστα από ονόματα συνόλων έως 80 χαρακτήρες, το καθένα μία φορά');
    e.mazi = [];
  } else e.mazi = [...e.mazi];
  const montela = Array.isArray(e.montela) ? e.montela : null;
  if (!montela || (leipei ? montela.length : !montela.length)) {
    lathos(leipei ? 'kataskevi.montela: σχέδιο που λείπει δεν έχει μοντέλο' : 'kataskevi.montela: θέλει το IFC από το οποίο βγήκε το σχέδιο');
  } else if (montela.length && !egkyraMontela(montela)) {
    lathos('kataskevi.montela: κάθε εγγραφή θέλει { ktirio, arxeio, sha256 } και προαιρετικά ekdosi (μία λέξη), μία ανά κτίριο');
  } else {
    e.montela = montela.map(montelo);
    const xoris = Array.isArray(e.ktiria) && !leipei ? e.ktiria.filter(x => !montela.some(m => m.ktirio === x)) : [];
    if (xoris.length) lathos(`kataskevi.montela: λείπει το IFC για ${xoris.join(', ')} (κάθε κτίριο του ktiria θέλει το δικό του)`);
  }
  if (e.apotypoma !== null && (leipei || !SHA.test(e.apotypoma))) {   // αφορά μόνο την έγκριση: χωρίς αποτύπωμα δεν ισχύει καμία
    lathosEgkrisis(`kataskevi.apotypoma: ${leipei ? 'σχέδιο που λείπει δεν έχει αποτύπωμα' : 'θέλει το sha256 του σχεδίου'}`);
    e.apotypoma = null;
  }
  if (e.kokkina !== null && (leipei || !Array.isArray(e.kokkina) || !egkyraKokkina(e.kokkina))) {   // πληροφορία: σταματά το ανέβασμα, δεν κλείνει τη σελίδα
    lathosEgkrisis(`kataskevi.kokkina: ${leipei ? 'σχέδιο που λείπει δεν έχει κόκκινες σημειώσεις' : 'θέλει null ή λίστα από { poios: κείμενο έως 60 ή null, plithos: ακέραιος από 1 }, κάθε poios μία φορά'}`);
    e.kokkina = null;
  } else if (e.kokkina) e.kokkina = e.kokkina.map(({ poios, plithos }) => ({ poios, plithos }));
  if (!Array.isArray(e.sto3d) || (leipei && e.sto3d.length) || !egkyraSto3d(e.sto3d, e.ktiria)) {   // πληροφορία, όπως το kokkina: το φύλλο μένει χωρίς σύνδεσμο
    lathosEgkrisis(`kataskevi.sto3d: ${leipei ? 'σχέδιο που λείπει δεν δείχνει στο 3D' : `θέλει λίστα από { ktirio: ένα από τα ktiria, orofos: -1, 0, 1, …, st ή null, stoixeia: 1 έως ${ORIO_STOIXEION} GlobalId }, κάθε κτίριο και όροφο μία φορά`}`);
    e.sto3d = [];
  } else e.sto3d = e.sto3d.map(({ ktirio, orofos = null, stoixeia }) => ({ ktirio, orofos, stoixeia: [...stoixeia] }));
  const egkrisi = k.egkrisi ?? null;
  if (leipei) {
    if (egkrisi !== null) lathosEgkrisis('kataskevi.egkrisi: σχέδιο που λείπει δεν εγκρίνεται');
  } else if (egkrisi === null) {
    if (!PROXEIRI.test(s.anatheorisi ?? '') && !SYMVATIKI.test(s.anatheorisi ?? '')) lathos('anatheorisi: θέλει P01, P02, … (πρόχειρο) ή C01, C02, … (προς έγκριση)');
    if (s.eidos === EIDOS_KATASKEVIS && s.katastasi !== 'proxeiro') lathosEgkrisis('katastasi: χωρίς έγκριση για κατασκευή το σχέδιο είναι «proxeiro»');
  } else {
    const aities = giatiDenIsxyei(s);
    aities.forEach(a => lathosEgkrisis(a));
    if (!aities.length) e.egkrisi = { ...Object.fromEntries(PEDIA_EGKRISIS.map(p => [p, egkrisi[p]])), montela: egkrisi.montela.map(montelo) };
  }
  return e;
}
