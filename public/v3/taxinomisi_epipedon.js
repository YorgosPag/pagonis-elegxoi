// 3D-ΟΜΑΔΕΣ-01 (απόφαση Γιώργου 17/12 και 22/12/2026): ΜΙΑ πηγή για τη σειρά και τις ομάδες των επιπέδων του
// μοντέλου. Τη διαβάζουν το μενού «Επίπεδα 3D» (epipeda_ui.js), το δέντρο μοντέλου (dentro.js), η λίστα του πυρήνα
// (pyrinas.js: epipedaPouXrisimopoiountai) και, μέσω της σελίδας, το υπόμνημα της κάτοψης και τα «Χρώματα → Επίπεδα».
//
// Ομαδοποίηση ανά σύστημα του κτιρίου, με τη σειρά που χτίζεται, όπως οι μεγάλοι:
// - UniFormat II (ASTM E1557) / OmniClass πίνακας 21: A Substructure · B Shell · C Interiors · D Services · G Sitework.
// - Uniclass 2015, πίνακας Ss (Systems): Ss_20 Φέρων · Ss_25 Τοίχοι / κέλυφος · Ss_30 Στέγες, δάπεδα · Ss_35 Σκάλες ·
//   Ss_70 Ηλεκτρολογικά · Ss_15 Χωματουργικά.
// - Revit: ομάδες κατηγοριών (Structure / Architecture / MEP).
// Νέο επίπεδο χωρίς ομάδα ⇒ «Λοιπά» (τελευταία) και αναφορά (anaforaLoipon / elegxosTaxinomisis, τεστ). Αργότερα η
// αντιστοίχιση θα έρχεται από την εξαγωγή (Uniclass ανά στοιχείο, IfcClassificationReference· C-07-ΣΥΝ, pagonis-bim).
// Καθαρή λογική, χωρίς DOM.
import { apoProthema } from './prothemata_epipedon.js';
import { xromaDiktyou } from './xromata_diktyon.js';

/**
 * Οι ομάδες με τη σειρά τους· epipeda = τα ονόματα επιπέδων του μοντέλου (κανονικοποιημένα) με τη σειρά κατασκευής.
 * Το ΦΕΡΩΝ είναι το γενικό επίπεδο του φέροντα (σήμερα όλος ο φέρων σε ένα): μπαίνει μετά τα ειδικά του, πριν από τα σενάζ.
 */
export const OMADES = Object.freeze([
  Object.freeze({ id: 'A', gramma: 'Α', onoma: 'Φέρων οργανισμός', uniformat: 'A · B10', uniclass: 'Ss_20',
    epipeda: Object.freeze(['ΘΕΜΕΛΙΩΣΗ', 'ΥΠΟΣΤΥΛΩΜΑΤΑ', 'ΤΟΙΧΙΑ', 'ΔΟΚΟΙ', 'ΠΛΑΚΕΣ', 'ΦΕΡΩΝ', 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', 'ΣΚΑΛΕΣ']) }),
  Object.freeze({ id: 'B', gramma: 'Β', onoma: 'Κέλυφος', uniformat: 'B20 · B30', uniclass: 'Ss_25 · Ss_30',
    epipeda: Object.freeze(['ΤΟΙΧΟΠΟΙΙΕΣ', 'ΘΕΡΜΟΠΡΟΣΟΨΗ', 'ΚΟΥΦΩΜΑΤΑ', 'ΕΞΩΣΤΕΣ', 'ΕΡΚΕΡ', 'ΚΑΓΚΕΛΑ', 'ΣΤΕΓΗ', 'ΥΔΡΟΡΡΟΕΣ']) }),
  Object.freeze({ id: 'C', gramma: 'Γ', onoma: 'Εσωτερικά', uniformat: 'C', uniclass: 'Ss_30 · Ss_40',
    epipeda: Object.freeze(['ΔΑΠΕΔΑ', 'ΕΙΔΗ_ΥΓΙΕΙΝΗΣ', 'ΣΥΣΚΕΥΕΣ', 'ΕΠΙΠΛΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']) }),
  Object.freeze({ id: 'D', gramma: 'Δ', onoma: 'Η/Μ', uniformat: 'D', uniclass: 'Ss_50 · Ss_55 · Ss_60 · Ss_65 · Ss_70',
    epipeda: Object.freeze(['ΦΩΤΙΣΤΙΚΑ']) }),
  // ΕΔΑΦ-01: UniFormat II, G Building Sitework· Uniclass 2015, Ss_15 (Earthworks).
  Object.freeze({ id: 'G', gramma: 'Ε', onoma: 'Έδαφος', uniformat: 'G', uniclass: 'Ss_15',
    epipeda: Object.freeze(['ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ', 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ', 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ', 'ΠΕΖΟΔΡΟΜΟΙ']) }),
  // ΟΜΑΔ-03: τα επίπεδα αυτών των ομάδων (και των δικτύων του Η/Μ) βγαίνουν από το πρόθεμα του ονόματος (prothemata_epipedon.js).
  Object.freeze({ id: 'E', gramma: 'ΣΤ', onoma: 'Εκσκαφές', uniformat: 'G10 · A', uniclass: 'Ss_15', epipeda: Object.freeze([]) }),
  Object.freeze({ id: 'P', gramma: 'Ζ', onoma: 'Στάθμευση', uniformat: 'G20', uniclass: '', epipeda: Object.freeze([]) }),
  Object.freeze({ id: 'F', gramma: 'Η', onoma: 'Περίφραξη', uniformat: 'G20', uniclass: '', epipeda: Object.freeze(['ΠΕΡΙΦΡΑΞΗ']) }),
  // ΟΜΑΔ-08: προσωρινά έργα, στήνονται πριν από τον φέροντα και φεύγουν· Uniclass 2015, Ss_20.
  Object.freeze({ id: 'K', gramma: 'Θ', onoma: 'Καλούπια', uniformat: '', uniclass: 'Ss_20', epipeda: Object.freeze([]),
    // ergasies: οι ομάδες της σελίδας «3D Κατασκευής» με τα λόγια του μπετατζή, είδη του prothemata_epipedon.js (omades_kataskevis.js)
    ergasies: Object.freeze([
      { id: 'K-stirigmata', onoma: 'Στηρίγματα', eikonidio: 'separator-vertical', eidi: ['ΣΤΗΡΙΓΜΑΤΑ_ΠΛΑΚΑΣ', 'ΣΤΗΡΙΓΜΑΤΑ_ΔΟΚΑΡΙΟΥ', 'ΠΑΤΟΒΙΔΕΣ', 'ΔΟΚΑΡΙΑ_ΠΑΝΩ_ΑΠΟ_ΚΕΝΟ'] },
      { id: 'K-xyla', onoma: 'Ξύλα', eikonidio: 'line', eidi: ['ΚΥΡΙΑ_ΞΥΛΑ', 'ΔΕΥΤΕΡΑ_ΞΥΛΑ', 'ΕΓΚΑΡΣΙΑ_ΔΟΚΑΡΙΟΥ'] },
      { id: 'K-plakaz', onoma: 'Πλακάζ', eikonidio: 'rectangle', eidi: ['ΠΛΑΚΑΖ', 'ΠΛΑΙΝΑ_ΚΡΕΜΑΣΗ_ΑΚΡΗΣ'] },
      { id: 'K-dokaria', onoma: 'Καλούπι δοκαριών', eikonidio: 'separator-horizontal', eidi: ['ΠΑΤΟΣ_ΠΛΑΙΝΑ_ΔΟΚΑΡΙΟΥ', 'ΣΦΙΓΚΤΗΡΕΣ_ΔΟΚΑΡΙΟΥ'] },
      { id: 'K-kolones', onoma: 'Καλούπι κολονών και τοιχίων', eikonidio: 'wall', eidi: ['ΚΟΛΟΝΕΣ', 'ΤΟΙΧΙΑ'] },
      { id: 'K-antirides', onoma: 'Αντηρίδες και ντίζες', eikonidio: 'trending-up', eidi: ['ΑΝΤΗΡΙΔΕΣ', 'ΑΝΤΗΡΙΔΕΣ_ΕΛΞΗΣ_ΘΛΙΨΗΣ', 'ΚΛΕΙΔΙΑ_ΝΤΙΖΕΣ'] },
      { id: 'K-desimo', onoma: 'Δέσιμο και σφήνες', eikonidio: 'grid-3x3', eidi: ['ΔΕΣΙΜΟ', 'ΧΙΑΣΤΙ', 'ΜΑΔΕΡΙΑ_ΣΦΗΝΕΣ'] },
      { id: 'K-na-oristei', onoma: 'Να οριστεί', eikonidio: 'box', eidi: ['ΝΑ_ΟΡΙΣΤΕΙ'] },
    ].map(Object.freeze)) }),
  // Διακοσμητικά των όψεων με τις στρώσεις τους (ADR-0028)· τα διακοσμητικά των εσωτερικών μένουν στο Γ. UniFormat II, B20 Exterior Enclosure.
  Object.freeze({ id: 'M', gramma: 'Ι', onoma: 'Διακοσμητικά όψεων', uniformat: 'B20', uniclass: '', epipeda: Object.freeze([]),
    ergasies: Object.freeze([Object.freeze({ id: 'M', onoma: 'Διακοσμητικά όψεων', eikonidio: 'texture', eidi: ['ΣΚΕΛΕΤΟΣ', 'ΔΟΚΑΡΑΚΙΑ_ΠΡΟΤΑΣΗ', 'ΑΓΚΥΡΙΑ', 'ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ', 'ΣΟΒΑΣ'] })]) }),
  // 3D-ΜΕΣΑ-01: οι χώροι (IfcSpace) από το χωριστό GLB των χώρων (xoroi3d.js)· Uniclass 2015 πίνακας SL (Spaces / locations).
  Object.freeze({ id: 'X', gramma: 'Χ', onoma: 'Χώροι', uniformat: '', uniclass: 'SL',
    epipeda: Object.freeze(['ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', 'ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ', 'ΧΩΡΟΙ_ΕΞΩΣΤΩΝ', 'ΧΩΡΟΙ_ΚΟΙΝΟΧΡΗΣΤΑ', 'ΧΩΡΟΙ_ΣΚΑΛΩΝ']) }),
]);

/** Η ομάδα για ό,τι δεν αντιστοιχίζεται: πάντα τελευταία. */
export const LOIPA = Object.freeze({ id: 'L', gramma: '', onoma: 'Λοιπά', uniformat: '', uniclass: '', epipeda: Object.freeze([]) });

/** Ονόματα στη λίστα (το όνομα του μοντέλου μένει στο title και στο data-l3). */
export const ONOMATA = Object.freeze({
  ΘΕΜΕΛΙΩΣΗ: 'Θεμελίωση', ΥΠΟΣΤΥΛΩΜΑΤΑ: 'Υποστυλώματα', ΤΟΙΧΙΑ: 'Τοιχία', ΔΟΚΟΙ: 'Δοκοί', ΠΛΑΚΕΣ: 'Πλάκες',
  ΦΕΡΩΝ: 'Φέρων', ΣΕΝΑΖ_ΠΡΕΚΙΑ: 'Σενάζ / πρέκια', ΣΚΑΛΕΣ: 'Σκάλες',
  ΤΟΙΧΟΠΟΙΙΕΣ: 'Τοιχοποιίες', ΘΕΡΜΟΠΡΟΣΟΨΗ: 'Θερμοπρόσοψη', ΚΟΥΦΩΜΑΤΑ: 'Κουφώματα', ΕΞΩΣΤΕΣ: 'Εξώστες', ΕΡΚΕΡ: 'Έρκερ',
  ΚΑΓΚΕΛΑ: 'Κάγκελα', ΣΤΕΓΗ: 'Στέγη', ΥΔΡΟΡΡΟΕΣ: 'Υδρορροές',
  ΔΑΠΕΔΑ: 'Δάπεδα', ΕΙΔΗ_ΥΓΙΕΙΝΗΣ: 'Είδη υγιεινής', ΣΥΣΚΕΥΕΣ: 'Συσκευές', ΕΠΙΠΛΑ: 'Έπιπλα', ΔΙΑΚΟΣΜΗΤΙΚΑ: 'Διακοσμητικά',
  ΦΩΤΙΣΤΙΚΑ: 'Φωτιστικά',
  ΕΔΑΦΟΣ_ΦΥΣΙΚΟ: 'Φυσικό έδαφος', ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ: 'Ισοϋψείς φυσικού',
  ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ: 'Διαμορφωμένο έδαφος', ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ: 'Ισοϋψείς διαμορφωμένου',
  ΠΕΖΟΔΡΟΜΟΙ: 'Πεζόδρομοι', ΠΕΡΙΦΡΑΞΗ: 'Περίφραξη',
  ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: 'Ακίνητα', ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ: 'Ημιυπαίθριοι', ΧΩΡΟΙ_ΕΞΩΣΤΩΝ: 'Χώροι εξωστών', ΧΩΡΟΙ_ΚΟΙΝΟΧΡΗΣΤΑ: 'Κοινόχρηστα', ΧΩΡΟΙ_ΣΚΑΛΩΝ: 'Κλιμακοστάσια',
});

/** Άλλα ονόματα για το ίδιο επίπεδο (μόνο όσα έχουν δει τα σχέδια του γραφείου). */
export const SYNONYMA = Object.freeze({ ΚΟΛΩΝΕΣ: 'ΥΠΟΣΤΥΛΩΜΑΤΑ', ΘΕΜΕΛΙΑ: 'ΘΕΜΕΛΙΩΣΗ', ΣΕΝΑΖ: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', ΠΡΕΚΙΑ: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ' });

/**
 * Κλάση IFC → ομάδα, μόνο για επίπεδο με άγνωστο όνομα (το όνομα του επιπέδου πάντα νικά). Όλα τα στοιχεία του επιπέδου
 * πρέπει να δείχνουν την ίδια ομάδα· αλλιώς «Λοιπά» (δεν μαντεύουμε).
 */
export const IFC_SE_OMADA = Object.freeze({
  IfcGeographicElement: 'G',
  IfcFooting: 'A', IfcPile: 'A', IfcColumn: 'A', IfcBeam: 'A', IfcMember: 'A', IfcStair: 'A', IfcStairFlight: 'A',
  IfcRamp: 'A', IfcRampFlight: 'A',
  IfcWall: 'B', IfcWallStandardCase: 'B', IfcCurtainWall: 'B', IfcWindow: 'B', IfcDoor: 'B', IfcRailing: 'B', IfcRoof: 'B',
  IfcCovering: 'C', IfcFurnishingElement: 'C', IfcFurniture: 'C',
  IfcLightFixture: 'D', IfcLamp: 'D', IfcFlowSegment: 'D', IfcFlowTerminal: 'D', IfcFlowFitting: 'D', IfcPipeSegment: 'D',
  IfcDuctSegment: 'D', IfcCableSegment: 'D', IfcSanitaryTerminal: 'D', IfcElectricAppliance: 'D', IfcDistributionElement: 'D',
});

const OLES = [...OMADES, LOIPA];
const ANA_ID = new Map(OLES.map(o => [o.id, o]));
const THESI = new Map();   // κανονικό όνομα → {omada, seira}
OMADES.forEach((o, i) => o.epipeda.forEach((ly, j) => THESI.set(ly, { omada: o.id, seira: i * 100 + j })));

/** Κεφαλαία, χωρίς τόνους / διαλυτικά, κενά και παύλες → «_». ΣΕΝΑΖ-ΠΡΕΚΙΑ, «Σενάζ πρέκια» → ΣΕΝΑΖ_ΠΡΕΚΙΑ. */
export function kanoniko(ly) {
  return String(ly ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim().replace(/[\s\-]+/g, '_');
}

/** Το κανονικό όνομα της λίστας που αντιστοιχεί στο επίπεδο, ή null. «ΦΕΡΩΝ/ΚΟΛΩΝΕΣ»: πρώτα ολόκληρο, μετά το τελευταίο κομμάτι, μετά το πρώτο. */
export function gnostoEpipedo(ly) {
  const k = kanoniko(ly), dok = [k, ...k.split('/').reverse()];
  for (const x of dok) { const y = SYNONYMA[x] || x; if (THESI.has(y)) return y; }
  return null;
}

/** Ό,τι λέει το πρόθεμα για επίπεδο χωρίς δική του θέση στο OMADES (prothemata_epipedon.js), ή null. */
export const analysiEpipedou = ly => (gnostoEpipedo(ly) ? null : apoProthema(kanoniko(ly)));

/** Η ομάδα ('A' | 'B' | 'C' | 'D' | 'G' | 'E' | 'P' | 'F' | 'K' | 'M' | 'L') ενός επιπέδου· ifc = οι κλάσεις IFC των στοιχείων του (προαιρετικό). */
export function omadaEpipedou(ly, ifc) {
  const g = gnostoEpipedo(ly);
  if (g) return THESI.get(g).omada;
  const p = analysiEpipedou(ly);
  if (p) return p.omada;
  const omades = new Set([...(ifc || [])].filter(Boolean).map(k => IFC_SE_OMADA[k] || 'L'));
  return omades.size === 1 ? [...omades][0] : 'L';
}

/** Η ομάδα (αντικείμενο) με το id της. */
export const omada = id => ANA_ID.get(id) || LOIPA;

/** Όνομα για τη λίστα: το ελληνικό του γνωστού επιπέδου, αλλιώς όπως το γράφει το μοντέλο. */
export function onomaEpipedou(ly) {
  const g = gnostoEpipedo(ly);
  return g && kanoniko(ly) === g ? ONOMATA[g] : (analysiEpipedou(ly)?.onoma ?? String(ly ?? ''));
}

/**
 * Χρώμα επιπέδου: δίκτυα και εκσκαφές από τον κατάλογο (xromata_diktyon.js), τα άλλα του μοντέλου (idx.layers), αλλιώς ουδέτερο
 * γκρι. Ένα σημείο για το 3D, το μενού, το δέντρο και το υπόμνημα.
 */
export const xromaEpipedou = (ly, xromata) => {
  const montelou = (xromata && xromata[ly]) || '#999999';
  return xromaDiktyou(analysiEpipedou(ly), montelou) ?? montelou;
};

const sygkrisiOnomaton = (a, b) => String(a).localeCompare(String(b), 'el', { numeric: true });

/** Θέση στη σειρά: [ομάδα, θέση μέσα στην ομάδα, όνομα]. Λοιπά στο τέλος, αλφαβητικά. */
function kleidiSeiras(ly, ifc) {
  const g = gnostoEpipedo(ly);
  if (g) return [OLES.findIndex(o => o.id === THESI.get(g).omada), THESI.get(g).seira];
  const om = omadaEpipedou(ly, ifc);
  return [OLES.findIndex(o => o.id === om), Infinity, analysiEpipedou(ly)?.seira];
}

/** Συγκριτής για sort: σειρά κατασκευής (ομάδα → θέση), ισοπαλία αλφαβητικά. ifcAna = ly → κλάσεις IFC (προαιρετικό). */
export function sygkrisiEpipedon(ifcAna) {
  const ifc = ly => (ifcAna && (ifcAna.get ? ifcAna.get(ly) : ifcAna[ly])) || null;
  return (a, b) => {
    const [ga, sa, pa = ''] = kleidiSeiras(a, ifc(a)), [gb, sb, pb = ''] = kleidiSeiras(b, ifc(b));
    return ga - gb || (sa === sb ? 0 : sa < sb ? -1 : 1) || (pa === pb ? 0 : pa < pb ? -1 : 1) || sygkrisiOnomaton(a, b);
  };
}

/** Τα επίπεδα με τη σειρά κατασκευής (νέος πίνακας, χωρίς διπλά και κενά ονόματα). */
export const seiraEpipedon = (epipeda, ifcAna) => [...new Set([...(epipeda || [])].filter(x => x != null && x !== ''))].sort(sygkrisiEpipedon(ifcAna));

/**
 * Τα επίπεδα σε ομάδες, μόνο οι ομάδες που έχουν κάτι, με τη σειρά τους· «Λοιπά» τελευταία.
 * → [{id, gramma, onoma, titlos, epipeda: [ly…]}]
 */
export function taxinomise(epipeda, ifcAna) {
  const ifc = ly => (ifcAna && (ifcAna.get ? ifcAna.get(ly) : ifcAna[ly])) || null;
  const ana = new Map();
  for (const ly of seiraEpipedon(epipeda, ifcAna)) {
    const id = omadaEpipedou(ly, ifc(ly));
    if (!ana.has(id)) ana.set(id, []);
    ana.get(id).push(ly);
  }
  return OLES.filter(o => ana.has(o.id)).map(o => ({ id: o.id, gramma: o.gramma, onoma: o.onoma, titlos: titlosOmadas(o), epipeda: ana.get(o.id) }));
}

/** «Α. Φέρων οργανισμός» · «Λοιπά». */
export const titlosOmadas = o => (o.gramma ? `${o.gramma}. ${o.onoma}` : o.onoma);

/** Τα επίπεδα που πήγαν στα «Λοιπά» (θέλουν θέση στο OMADES ή σε SYNONYMA). */
export const anaforaLoipon = (epipeda, ifcAna) => taxinomise(epipeda, ifcAna).find(o => o.id === LOIPA.id)?.epipeda || [];

/** Ο έλεγχος της σελίδας: αναφέρει στην κονσόλα όσα δεν αντιστοιχίστηκαν. → η λίστα τους. */
export function elegxosTaxinomisis(epipeda, ifcAna, log = globalThis.console) {
  const l = anaforaLoipon(epipeda, ifcAna);
  if (l.length) log?.warn?.(`3D-ΟΜΑΔΕΣ-01: επίπεδα χωρίς ομάδα (πάνε στα «Λοιπά»): ${l.join(', ')} — προσθήκη στο taxinomisi_epipedon.js`);
  return l;
}

/**
 * Τρι-κατάσταση ομάδας από τις καταστάσεις των επιπέδων της ('true' | 'false' | 'mixed', όπως το aria-checked).
 * Μετρούν τα μη κενά· αν είναι όλα κενά, μετρούν όλα. Καμία κατάσταση → null.
 */
export function katastasiOmadas(katastaseis, kena) {
  const ola = [...katastaseis].filter(([, k]) => k != null);
  const metroun = ola.some(([ly]) => !kena?.has(ly)) ? ola.filter(([ly]) => !kena?.has(ly)) : ola;
  if (!metroun.length) return null;
  if (metroun.every(([, k]) => k === 'true')) return 'true';
  if (metroun.every(([, k]) => k === 'false')) return 'false';
  return 'mixed';
}

/**
 * Κενά επίπεδα: όσα δεν έχουν κανένα στοιχείο στους ορατούς, φορτωμένους ορόφους. Χωρίς φορτωμένο όροφο → κανένα κενό
 * (δεν ξέρουμε ακόμη). stoixeiaOrofon = [[feats…] ανά ορατό όροφο]· epipedo = f → όνομα επιπέδου.
 */
export function kenaEpipeda(epipeda, stoixeiaOrofon, epipedo = f => (f && f.ly) || '—') {
  const orofoi = [...(stoixeiaOrofon || [])].filter(fs => fs && fs.length);
  if (!orofoi.length) return new Set();
  const yparxoun = new Set();
  for (const fs of orofoi) for (const f of fs) yparxoun.add(epipedo(f));
  return new Set([...epipeda].filter(ly => !yparxoun.has(ly)));
}

/** Κλειστές ομάδες στο localStorage (ή σε ό,τι αποθήκη δώσει η σελίδα). */
export const KLEIDI_ANOIGMATOS = 'v3.epipeda.kleistes';

/** → Set με τα id των κλειστών ομάδων· χωρίς αποθήκη ή με χαλασμένη τιμή → κενό. */
export function diavaseKleistes(apothiki, kleidi = KLEIDI_ANOIGMATOS) {
  try {
    const v = JSON.parse(apothiki?.getItem(kleidi) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
  } catch { return new Set(); }
}

/** Γράφει τις κλειστές ομάδες· σιωπηλά αν η αποθήκη λείπει ή είναι γεμάτη / κλειστή (ιδιωτική περιήγηση). */
export function grapseKleistes(apothiki, kleistes, kleidi = KLEIDI_ANOIGMATOS) {
  try { apothiki?.setItem(kleidi, JSON.stringify([...kleistes].sort())); } catch { /* μόνο για τη συνεδρία */ }
}
