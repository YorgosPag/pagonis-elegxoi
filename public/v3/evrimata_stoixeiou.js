// ΕΠΙΛ-ΘΕΜ-02 (#578 σημείο 2): ευρήματα ανά επιλεγμένο στοιχείο — ελλείψεις IDS (ids_plirotita.js) + συγκρούσεις/επικαλύψεις
// του pagonis-bim (epikalypseis.json: σύγκρουση στοιχείων ή κούφωμα/στοιχεία ανοίγματος), κλειδωμένα στο GlobalId (Κ-099).
// Καθαρή λογική, χωρίς DOM και χωρίς three (ελέγχεται με `node --test`)· η εμφάνιση (πλαίσιο «Θέματα επιλογής») είναι άλλο module.
// Η μεταφορά των επικαλύψεων στη βάση δεν έχει γίνει ακόμη· εδώ δουλεύει και με evrimataEpikalypseon = null (καθαρό μήνυμα, όχι σφάλμα).
// Τα έπιπλα μένουν εκτός γι' αυτόν τον γύρο (pagonis-bim#75 δεν έχει δώσει ακόμη GlobalId επίπλων)· δεν τα χειρίζεται αυτό το module.
import { einaiIfcGuid } from './themata.js';
import { elleipseisStoixeiou } from './ids_plirotita.js';
import { gidLista } from './logiki.js';

const EKDOSI_SXHMATOS = 1;
const sha256 = x => (typeof x === 'string' && /^[0-9a-f]{64}$/i.test(x.trim()) ? x.trim().toLowerCase() : null);
const keimeno = (s, max) => (typeof s === 'string' && s.trim().length > 0 && s.length <= max ? s.trim() : null);
const gid = g => (typeof g === 'string' && einaiIfcGuid(g) ? g : null);

/**
 * Επικυρώνει και κανονικοποιεί ένα parsed epikalypseis.json (pagonis-bim, clash detection): σύνολο ευρημάτων με bcf_guid
 * σταθερό ανά εύρημα (για αποφυγή διπλών όταν γίνει ήδη θέμα BCF) και sha256_ifc της έκδοσης IFC που παρήγαγε το εύρημα.
 * Δύο μορφές ευρήματος: σύγκρουση στοιχείων (`a.global_id`, `b.global_id`) ή κούφωμα/άνοιγμα (`koufoma.global_id` +
 * `stoixeia[].global_id`). Εύρημα χωρίς έγκυρο IFC GlobalId (π.χ. κλειδί εισιτηρίου `#123`) αγνοείται.
 * @returns {{pigiIfc: {arxeio, sha256}, evrimata: {bcfGuid: string|null, sha256Ifc: string|null, titlos: string|null, gids: string[]}[]}|null}
 */
export function egkyraEvrimataEpikalypseon(d) {
  if (!d || typeof d !== 'object' || d.ekdosi_sxhmatos !== EKDOSI_SXHMATOS) return null;
  const lista = Array.isArray(d.evrimata) ? d.evrimata : [];
  const evrimata = [];
  for (const e of lista) {
    if (!e || typeof e !== 'object') continue;
    let gids;
    if (e.a || e.b) gids = [gid(e.a?.global_id), gid(e.b?.global_id)].filter(Boolean);
    else gids = [gid(e.koufoma?.global_id), ...(Array.isArray(e.stoixeia) ? e.stoixeia.map(s => gid(s?.global_id)) : [])].filter(Boolean);
    if (!gids.length) continue;
    evrimata.push({
      bcfGuid: typeof e.bcf_guid === 'string' && e.bcf_guid.trim() ? e.bcf_guid.trim() : null,
      sha256Ifc: sha256(e.sha256_ifc), titlos: keimeno(e.titlos, 300), gids: [...new Set(gids)],
    });
  }
  return { pigiIfc: { arxeio: keimeno(d.pigi_ifc?.arxeio, 300), sha256: sha256(d.pigi_ifc?.sha256) }, evrimata };
}

/**
 * Τα ευρήματα ενός συνόλου επιλεγμένων στοιχείων: ελλείψεις IDS + συγκρούσεις/επικαλύψεις, ανά GlobalId.
 * - Εύρημα με bcf_guid που αντιστοιχεί ΗΔΗ σε παρακολουθούμενο θέμα BCF δεν εμφανίζεται ξανά (bcfGuidsThematon)· το θέμα
 *   φαίνεται από το themataStoixeion (themata_stoixeiou.js), όχι από εδώ — τα δύο δεν αλληλεπικαλύπτονται.
 * - Εύρημα από διαφορετική έκδοση του IFC από το τρέχον εμφανιζόμενο μοντέλο παίρνει palaiotita: 'alli' (προειδοποίηση),
 *   με το ίδιο σκεπτικό του elegxosEkdosis (stroseis_meletis.js): σύγκριση sha256, όχι ημερομηνίας ή ονόματος αρχείου.
 * @param apotelesmaIds          egkyroApotelesmaIds(...) (ids_plirotita.js) ή null
 * @param evrimataEpikalypseon   egkyraEvrimataEpikalypseon(...) ή null (δεν έχει ακόμη μεταφερθεί στη βάση: #578 σημείο 2, (6))
 * @param gids                   GlobalId της επιλογής
 * @param o {bcfGuidsThematon: Iterable<string>, sha256Montelou: string|null}
 * @returns {{pigi: 'ids'|'epikalypsi', gid: string, titlos: string, keimeno: string, bcfGuid: string|null, palaiotita: 'idia'|'alli'|'agnosti'|null}[]}
 */
export function evrimataStoixeiou(apotelesmaIds, evrimataEpikalypseon, gids, { bcfGuidsThematon = [], sha256Montelou = null } = {}) {
  const epilegmenaSet = new Set(gidLista(gids).filter(einaiIfcGuid));
  const epilegmena = [...epilegmenaSet];
  if (!epilegmena.length) return [];
  const idiaThemata = new Set([...bcfGuidsThematon].filter(Boolean));
  const m = sha256(sha256Montelou);
  const apo = [];
  for (const g of epilegmena) {
    for (const e of elleipseisStoixeiou(apotelesmaIds, g)) {
      apo.push({
        pigi: 'ids', gid: g, titlos: e.onomaProdiagrafis ?? 'Έλλειψη IDS',
        keimeno: [e.apaitisi && (e.perigrafiApaitisis || e.apaitisi), e.aitia].filter(Boolean).join(' — '),
        bcfGuid: null, palaiotita: null,
      });
    }
  }
  for (const e of evrimataEpikalypseon?.evrimata ?? []) {
    if (e.bcfGuid && idiaThemata.has(e.bcfGuid)) continue;
    const koina = e.gids.filter(g => epilegmenaSet.has(g));
    if (!koina.length) continue;
    const palaiotita = !e.sha256Ifc ? 'agnosti' : e.sha256Ifc === m ? 'idia' : 'alli';
    for (const g of koina) {
      apo.push({
        pigi: 'epikalypsi', gid: g, titlos: e.titlos ?? 'Σύγκρουση / επικάλυψη',
        keimeno: palaiotita === 'alli' ? 'Προσοχή: το εύρημα προέρχεται από διαφορετική έκδοση του μοντέλου.' : '',
        bcfGuid: e.bcfGuid, palaiotita,
      });
    }
  }
  return apo;
}
