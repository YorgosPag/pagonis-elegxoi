// ΟΜΑΔ-03 (ADR-0028): επίπεδα που η ομάδα, η υποομάδα και το όνομά τους βγαίνουν από τη ΜΟΡΦΗ του ονόματος:
//   <ΠΡΟΘΕΜΑ><ΕΙΔΟΣ>[_<ΠΕΡΙΟΧΗ>], π.χ. ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α, ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ.
// Νέο είδος με γνωστό πρόθεμα μπαίνει μόνο του στην ομάδα του· εδώ γράφεται για να πάρει όνομα με τόνους και σειρά (ΟΜΑΔ-05):
// το κεφαλαίο όνομα του επιπέδου δεν έχει τόνους, άρα χωρίς γραμμή εδώ φαίνεται άτονο.
// Πρότυπο: Revit «System Browser» και Solibri «Systems» (ανά ειδικότητα και IfcDistributionSystem), Civil 3D (στρώσεις ανά περιοχή).
// Δεδομένα και καθαρή λογική, χωρίς DOM. Τα ονόματα έρχονται ήδη κανονικοποιημένα (kanoniko του taxinomisi_epipedon.js).

const EKSKAFI = 'arrow-bar-to-down', DIKTYO = 'pipeline', REVMA = 'bolt';
/** Ίδια είδη στα ισχυρά και στα ασθενή. */
const ODEFSEIS = { ΚΑΛΩΔΙΑ: 'Καλώδια', ΣΧΑΡΕΣ_ΚΑΝΑΛΙΑ: 'Σχάρες και κανάλια', ΚΟΥΤΙΑ: 'Κουτιά διακλάδωσης' };

/**
 * omada = id στο OMADES· genika = όνομα για επίπεδο χωρίς είδος (ΗΜ_ΟΜΒΡΙΑ)· ypo = σταθερή υποομάδα αντί για περιοχή·
 * eidi = είδος → όνομα, με τη σειρά που φαίνονται. Το πιο μακρύ πρόθεμα νικά.
 */
export const PROTHEMATA = Object.freeze([
  { prothema: 'ΕΚΣΚΑΦΗ_', omada: 'E', genika: 'Εκσκαφή', eikonidio: EKSKAFI, eidi: {
    ΥΠΟΓΕΙΟ: 'Γενική εκσκαφή', ΛΑΚΚΟΣ_ΑΝΕΛΚΥΣΤΗΡΑ: 'Εκσκαφή λάκκου ανελκυστήρα', ΧΩΡΟΣ_ΕΡΓΑΣΙΑΣ: 'Εκσκαφή χώρου εργασίας',
    ΠΡΑΝΗ: 'Εκσκαφή πρανών', ΔΙΑΜΟΡΦΩΣΗ: 'Εκσκαφή διαμόρφωσης', ΥΠΟΒΑΣΗ_ΔΙΑΤΡΗΤΟΥ_ΔΑΠΕΔΟΥ: 'Εκσκαφή υπόβασης διάτρητου δαπέδου' } },
  { prothema: 'ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_', omada: 'E', genika: 'Χαντάκια', ypo: 'Χαντάκια δικτύων', eikonidio: EKSKAFI, eidi: {
    ΥΔΡΕΥΣΗ: 'Ύδρευση', ΑΠΟΧΕΤΕΥΣΗ: 'Αποχέτευση', ΑΠΟΧΕΤΕΥΣΗ_ΔΡΟΜΟΣ_ΠΑΡΑΔΟΧΗ: 'Αποχέτευση στον δρόμο (παραδοχή)', ΟΜΒΡΙΑ: 'Όμβρια', ΙΣΧΥΡΑ: 'Ισχυρά ρεύματα', ΑΣΘΕΝΗ: 'Ασθενή ρεύματα' } },
  { prothema: 'ΣΤΡΩΣΗ_', omada: 'E', genika: 'Στρώση', eikonidio: 'stack-2', eidi: {   // από κάτω προς τα πάνω
    ΓΕΩΥΦΑΣΜΑ: 'Γεωύφασμα', ΣΚΥΡΑ: 'Σκύρα (κόκαλα)', ΚΑΘΑΡΙΟΤΗΤΑ: 'Μπετό καθαριότητας', ΥΓΡΟΜΟΝΩΣΗ: 'Υγρομόνωση',
    ΣΤΕΓΑΝΩΣΗ: 'Στεγάνωση', ΘΕΡΜΟΜΟΝΩΣΗ: 'Θερμομόνωση', ΚΟΙΤΟΣΤΡΩΣΗ: 'Πλάκα (κοιτόστρωση)', ΠΡΟΣΤΑΣΙΑ_ΜΕΜΒΡΑΝΗΣ: 'Προστασία μεμβράνης',
    ΑΠΟΣΤΡΑΓΓΙΣΗ: 'Αποστράγγιση', ΣΩΛΗΝΑΣ_ΑΠΟΣΤΡΑΓΓΙΣΗΣ: 'Σωλήνας αποστράγγισης', ΥΠΟΒΑΣΗ_ΔΙΑΤΡΗΤΟΥ_ΔΑΠΕΔΟΥ: 'Υπόβαση διάτρητου δαπέδου' } },
  { prothema: 'ΕΠΙΧΩΣΗ_', omada: 'E', genika: 'Επίχωση', eikonidio: 'stack-3', eidi: { ΠΕΡΙΜΕΤΡΙΚΑ: 'Επίχωση περιμετρικά', ΔΙΑΜΟΡΦΩΣΗ: 'Επίχωση διαμόρφωσης' } },
  { prothema: 'ΗΜ_ΥΔΡΕΥΣΗ_', omada: 'D', ypo: 'Ύδρευση', genika: 'Ύδρευση', eikonidio: DIKTYO, eidi: {
    ΚΡΥΟ: 'Κρύο νερό', ΖΕΣΤΟ: 'Ζεστό νερό', ΑΝΑΚΥΚΛΟΦΟΡΙΑ: 'Ανακυκλοφορία ζεστού νερού', ΣΥΛΛΕΚΤΕΣ: 'Συλλέκτες ύδρευσης', ΒΑΝΕΣ: 'Βάνες',
    ΠΥΡΟΣΒΕΣΗ: 'Πυρόσβεση' } },
  { prothema: 'ΗΜ_ΑΠΟΧΕΤΕΥΣΗ_', omada: 'D', ypo: 'Αποχέτευση (προμελέτη)', genika: 'Αποχέτευση', eikonidio: DIKTYO, eidi: {
    ΑΚΑΘΑΡΤΑ: 'Ακάθαρτα', ΑΕΡΙΣΜΟΣ: 'Αερισμός αποχέτευσης', ΦΡΕΑΤΙΑ: 'Φρεάτια', ΕΙΔΗ: 'Είδη υγιεινής', ΚΟΥΤΙΑ: 'Κουτιά στηλών',
    ΠΡΟΣΤΑΣΙΑ: 'Προστασία στηλών', ΠΡΟΤΟΙΧΙΑ: 'Προτοίχια', ΔΗΜΟΣΙΟΣ_ΠΑΡΑΔΟΧΗ: 'Δημόσιος αγωγός (παραδοχή)' } },
  { prothema: 'ΗΜ_ΟΜΒΡΙΑ_', omada: 'D', ypo: 'Όμβρια', genika: 'Όμβρια', eikonidio: 'droplet', eidi: {
    ΣΩΛΗΝΕΣ: 'Σωλήνες ομβρίων', ΦΡΕΑΤΙΑ: 'Φρεάτια ομβρίων', ΚΑΝΑΛΙΑ: 'Κανάλια ομβρίων', ΣΧΑΡΕΣ: 'Σχάρες ομβρίων', ΣΤΡΑΓΓΙΣΗ: 'Στράγγιση',
    ΑΝΤΛΙΑ: 'Αντλία ομβρίων' } },
  { prothema: 'ΗΜ_ΘΕΡΜΑΝΣΗ_', omada: 'D', ypo: 'Θέρμανση', genika: 'Θέρμανση', eikonidio: DIKTYO, eidi: {
    ΣΩΛΗΝΕΣ: 'Σωλήνες θέρμανσης', ΠΡΟΣΑΓΩΓΗ: 'Προσαγωγή', ΕΠΙΣΤΡΟΦΗ: 'Επιστροφή', ΣΥΛΛΕΚΤΕΣ: 'Συλλέκτες θέρμανσης', ΕΝΔΟΔΑΠΕΔΙΑ: 'Ενδοδαπέδια',
    ΑΝΤΛΙΕΣ_ΘΕΡΜΟΤΗΤΑΣ: 'Αντλίες θερμότητας', ΣΥΣΚΕΥΕΣ: 'Συσκευές' } },
  { prothema: 'ΗΜ_ΑΕΡΙΣΜΟΣ_', omada: 'D', ypo: 'Αερισμός', genika: 'Αερισμός', eikonidio: DIKTYO, eidi: { ΚΟΥΖΙΝΑ: 'Απαγωγή κουζίνας', ΛΟΥΤΡΑ: 'Εξαερισμός λουτρών', ΣΤΟΜΙΑ: 'Στόμια αερισμού' } },
  { prothema: 'ΗΜ_ΙΣΧΥΡΑ_', omada: 'D', ypo: 'Ισχυρά ρεύματα', genika: 'Ισχυρά ρεύματα', eikonidio: REVMA, eidi: {
    ΦΩΤΙΣΤΙΚΑ: 'Φωτιστικά σημεία', ΠΡΙΖΕΣ: 'Πρίζες', ΔΙΑΚΟΠΤΕΣ: 'Διακόπτες', ΠΙΝΑΚΕΣ: 'Πίνακες', ΜΕΤΡΗΤΕΣ: 'Μετρητές', ...ODEFSEIS,
    ΠΥΡΟΦΡΑΓΜΟΙ: 'Πυροφραγμοί', ΦΡΕΑΤΙΑ: 'Φρεάτια έλξης', ΓΕΙΩΣΗ: 'Γείωση', ΜΟΤΕΡ_ΠΥΛΩΝ: 'Μοτέρ πυλών', ΦΟΡΤΙΣΗ_ΟΧΗΜΑΤΩΝ: 'Φόρτιση οχημάτων' } },
  { prothema: 'ΗΜ_ΑΣΘΕΝΗ_', omada: 'D', ypo: 'Ασθενή ρεύματα', genika: 'Ασθενή ρεύματα', eikonidio: REVMA, eidi: {
    ΠΡΙΖΕΣ_ΔΕΔΟΜΕΝΩΝ: 'Πρίζες δεδομένων', ΘΥΡΟΤΗΛΕΟΡΑΣΗ: 'Θυροτηλεόραση', ΣΥΝΑΓΕΡΜΟΣ: 'Συναγερμός', ΠΥΡΑΝΙΧΝΕΥΣΗ: 'Πυρανίχνευση',
    ΘΕΡΜΟΣΤΑΤΕΣ: 'Θερμοστάτες', ΑΙΣΘΗΤΗΡΕΣ_ΦΩΤΙΣΜΟΥ: 'Αισθητήρες φωτισμού', ΑΙΣΘΗΤΗΡΕΣ_ΠΥΛΩΝ: 'Αισθητήρες πυλών',
    ΚΑΤΑΝΕΜΗΤΕΣ: 'Κατανεμητές', ...ODEFSEIS } },
  { prothema: 'ΗΜ_', omada: 'D', genika: 'Η/Μ', eikonidio: DIKTYO, eidi: {} },   // νέα ειδικότητα: στην ομάδα, χωρίς υποομάδα
  { prothema: 'ΣΤΑΘΜΕΥΣΗ_', omada: 'P', genika: 'Στάθμευση', eikonidio: 'marquee', eidi: { ΘΕΣΕΙΣ: 'Θέσεις', ΔΙΑΓΡΑΜΜΙΣΗ: 'Διαγράμμιση', ΚΥΚΛΟΦΟΡΙΑ: 'Κυκλοφορία' } },
  { prothema: 'ΠΕΡΙΦΡΑΞΗ_', omada: 'F', genika: 'Περίφραξη', eikonidio: 'fence', eidi: { ΤΟΙΧΙΑ: 'Τοιχία περίφραξης', ΚΑΓΚΕΛΑ: 'Κάγκελα περίφραξης', ΠΥΛΕΣ: 'Πύλες' } },
].map(Object.freeze));

/** Περιοχές με δικό τους όνομα· ένα σκέτο γράμμα στο τέλος (…_Α) είναι κτίριο. */
export const PERIOXES = Object.freeze({ ΑΓΓΛΙΚΗ_ΑΥΛΗ: 'Αγγλική αυλή', ΑΡΜΟΣ_ΑΒ: 'Αρμός κτιρίων' });
const KTIRIO = /^(?:(.*)_)?([Α-ΩA-Z])$/u;

const ANA_MIKOS = [...PROTHEMATA].sort((a, b) => b.prothema.length - a.prothema.length);
const anagnosimo = k => { const t = k.replaceAll('_', ' ').toLocaleLowerCase('el'); return t.charAt(0).toLocaleUpperCase('el') + t.slice(1); };

/** «ΣΚΥΡΑ_Α» → ['ΣΚΥΡΑ', {onoma, seira}]· χωρίς περιοχή → [όλο, null]. */
function xorisePerioxi(rest) {
  for (const [k, onoma] of Object.entries(PERIOXES)) {
    if (rest === k) return ['', { onoma, seira: `2${k}` }];
    if (rest.endsWith(`_${k}`)) return [rest.slice(0, -k.length - 1), { onoma, seira: `2${k}` }];
  }
  const m = KTIRIO.exec(rest);
  return m ? [m[1] ?? '', { onoma: `Κτίριο ${m[2]}`, seira: `1${m[2]}` }] : [rest, null];
}

/**
 * Κανονικό όνομα → { omada, kleidi (πρόθεμα + είδος, χωρίς περιοχή: το ζητά το xromata_diktyon.js), eidos (όνομα κάτω από την
 * υποομάδα), onoma (πλήρες), ypo (υποομάδα ή null), eikonidio, seira }
 * ή null αν κανένα πρόθεμα δεν ταιριάζει. seira = κείμενο που ταξινομεί μέσα στην ομάδα: υποομάδα, πρόθεμα, είδος.
 */
export function apoProthema(k) {
  const p = ANA_MIKOS.find(x => (k.startsWith(x.prothema) && k.length > x.prothema.length) || `${k}_` === x.prothema);
  if (!p) return null;
  const [kleidi, perioxi] = xorisePerioxi(k.slice(p.prothema.length)), i = Object.keys(p.eidi).indexOf(kleidi);
  const vasi = i >= 0 ? p.eidi[kleidi] : kleidi ? anagnosimo(kleidi) : p.genika, me = perioxi ? `${vasi} · ${perioxi.onoma}` : vasi;
  return {
    omada: p.omada, kleidi: p.prothema + kleidi, ypo: p.ypo ?? perioxi?.onoma ?? null, eikonidio: p.eikonidio,
    eidos: p.ypo ? me : vasi, onoma: p.ypo && vasi !== p.genika ? `${p.ypo}: ${me}` : me,
    seira: [p.ypo ? '3' : perioxi?.seira ?? '0', String(PROTHEMATA.indexOf(p)).padStart(2, '0'), !kleidi ? '00' : i < 0 ? `99${kleidi}` : String(i + 1).padStart(2, '0'), perioxi?.seira ?? ''].join('|'),
  };
}

/** Μετρήσεις επιπέδου από το ευρετήριο ({ogkos_m3, emvadon_m2, vathos_m}, στα δίκτυα {mikos_m, plithos}) → «12,50 μ³ · 30,00 μ² ·
 *  βάθος 0,10 μ.» ή «12,50 μ. · 8 τεμ.»· '' χωρίς έγκυρη τιμή. Πλήθος που δεν είναι ακέραιο είναι λάθος, δεν στρογγυλεύεται. */
export function keimenoMetriseon(m) {
  const t = (x, f) => (typeof x === 'number' && Number.isFinite(x) ? f(x.toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : null);
  return [t(m?.ogkos_m3, x => `${x} μ³`), t(m?.emvadon_m2, x => `${x} μ²`), t(m?.vathos_m, x => `βάθος ${x} μ.`), t(m?.mikos_m, x => `${x} μ.`),
    Number.isInteger(m?.plithos) ? `${m.plithos.toLocaleString('el-GR')} τεμ.` : null].filter(Boolean).join(' · ');
}
