// ΙΔΙΟΤ-ΟΝΟΜΑΤΑ-01: ελληνικά ονόματα για ό,τι δείχνει το 3D από το IFC: κλάσεις, ομάδες / ιδιότητες Pset-Qto, ορόφους.
// ΜΙΑ πηγή αλήθειας για την εύρεση κατά ιδιότητα, την κάρτα «Ιδιότητες IFC», το υπόμνημα του χρωματισμού και το δέντρο.
// Το τεχνικό όνομα του IFC δεν χάνεται ποτέ: μένει στο `titlos` (tooltip) και στη διαδρομή του κανόνα (η αναζήτηση και οι
// αποθηκευμένες επιλογές δεν αλλάζουν). Ό,τι δεν μεταφράζεται εμφανίζεται με το όνομα του IFC στην ομάδα «Λοιπά»· δεν κρύβεται.
// Καθαρές συναρτήσεις, χωρίς DOM. Οι ιδιότητες των δικτύων και των εκσκαφών είναι στο onomata_diktyon.js (ΙΔΙΟΤ-ΔΙΚΤ-01).
//
// ΠΗΓΕΣ: ονόματα κλάσεων και ιδιοτήτων = buildingSMART IFC 4.3 (Pset_*Common, Qto_*BaseQuantities, bSDD). Το bSDD δεν
// δίνει ελληνικά για αυτές τις εγγραφές (δεν βρέθηκε ελληνική μετάφραση)· η ελληνική απόδοση είναι σταθερή και δική μας, με τη
// γλώσσα που βλέπει ο χρήστης στα Revit / ACC («Τοίχος», «Πλάκα», «Καθαρός όγκος»). Τα PGH_* είναι ονόματα του έργου.
import { OMADES_DIKTYON, einaiTexnikiDiktyou, onomaDiktyou } from './onomata_diktyon.js';

/** Ελληνικό όνομα κλάσης IFC (IFC 4.3 + τα IFC2x3 που εξάγουν τα εργαλεία). */
export const ONOMATA_KLASEON = Object.freeze({
  IfcWall: 'Τοίχος', IfcWallStandardCase: 'Τοίχος', IfcCurtainWall: 'Πρόσοψη (curtain wall)',
  IfcSlab: 'Πλάκα', IfcRoof: 'Στέγη', IfcCovering: 'Επένδυση', IfcPlate: 'Πλάκα συναρμολόγησης',
  IfcBeam: 'Δοκός', IfcColumn: 'Υποστύλωμα', IfcMember: 'Μέλος', IfcFooting: 'Θεμέλιο', IfcPile: 'Πάσσαλος',
  IfcDoor: 'Πόρτα', IfcWindow: 'Παράθυρο', IfcStair: 'Σκάλα', IfcStairFlight: 'Σκάλα (βαθμίδες)',
  IfcRamp: 'Ράμπα', IfcRampFlight: 'Ράμπα (κλίση)', IfcRailing: 'Κιγκλίδωμα', IfcShadingDevice: 'Σκίαστρο',
  IfcSpace: 'Χώρος', IfcZone: 'Ζώνη', IfcSite: 'Οικόπεδο', IfcBuilding: 'Κτίριο', IfcBuildingStorey: 'Όροφος',
  IfcBuildingElementProxy: 'Βοηθητικό στοιχείο', IfcFurniture: 'Έπιπλο', IfcFurnishingElement: 'Εξοπλισμός',
  IfcSanitaryTerminal: 'Είδος υγιεινής', IfcLightFixture: 'Φωτιστικό', IfcLamp: 'Λαμπτήρας', IfcSensor: 'Αισθητήρας',
  IfcPipeSegment: 'Σωλήνας', IfcDuctSegment: 'Αεραγωγός', IfcFlowSegment: 'Τμήμα δικτύου', IfcFlowFitting: 'Εξάρτημα δικτύου',
  IfcFlowTerminal: 'Απόληξη δικτύου', IfcDistributionElement: 'Στοιχείο δικτύου', IfcPump: 'Αντλία',
  IfcTransportElement: 'Στοιχείο μεταφοράς', IfcReinforcingBar: 'Ράβδος οπλισμού', IfcGrid: 'Κάναβος',
  IfcBuildingElementPart: 'Τμήμα δομικού στοιχείου',
  // δίκτυα (ΙΔΙΟΤ-ΔΙΚΤ-01)
  IfcPipeFitting: 'Εξάρτημα σωλήνα', IfcDuctFitting: 'Εξάρτημα αεραγωγού', IfcValve: 'Βαλβίδα', IfcWasteTerminal: 'Σιφόνι', IfcStackTerminal: 'Απόληξη στήλης',
  IfcDistributionChamberElement: 'Φρεάτιο', IfcTank: 'Δεξαμενή', IfcSpaceHeater: 'Θερμαντικό σώμα', IfcBoiler: 'Λέβητας', IfcFan: 'Ανεμιστήρας', IfcAirTerminal: 'Στόμιο αέρα',
  IfcCableSegment: 'Καλώδιο', IfcCableFitting: 'Σύνδεσμος καλωδίου', IfcCableCarrierSegment: 'Όδευση καλωδίων', IfcCableCarrierFitting: 'Εξάρτημα όδευσης', IfcJunctionBox: 'Κουτί διακλάδωσης',
  IfcOutlet: 'Πρίζα', IfcSwitchingDevice: 'Διακόπτης', IfcElectricDistributionBoard: 'Ηλεκτρικός πίνακας', IfcProtectiveDevice: 'Διάταξη προστασίας', IfcFlowMeter: 'Μετρητής',
  IfcElectricAppliance: 'Ηλεκτρική συσκευή', IfcCommunicationsAppliance: 'Συσκευή δικτύου δεδομένων', IfcAudioVisualAppliance: 'Συσκευή εικόνας και ήχου', IfcAlarm: 'Συναγερμός',
  IfcActuator: 'Ενεργοποιητής', IfcController: 'Ελεγκτής', IfcUnitaryControlElement: 'Πίνακας ελέγχου', IfcDiscreteAccessory: 'Παρελκόμενο',
  // έδαφος και εκσκαφές
  IfcEarthworksCut: 'Εκσκαφή', IfcEarthworksFill: 'Επίχωση', IfcCourse: 'Στρώση', IfcGeographicElement: 'Έδαφος',
});

/** Ελληνικό όνομα τιμής PredefinedType (μόνο όσες χρησιμεύουν στο έργο)· ό,τι άλλο δεν προστίθεται. */
export const ONOMATA_PREDEFINED = Object.freeze({
  FLOOR: 'Δάπεδο', BASESLAB: 'Πλάκα θεμελίωσης', ROOF: 'Δώμα', LANDING: 'Πλατύσκαλο', CEILING: 'Ψευδοροφή', CLADDING: 'Επένδυση όψης',
  FLOORING: 'Δάπεδο (επίστρωση)', INSULATION: 'Μόνωση', MEMBRANE: 'Μεμβράνη', SLEEVING: 'Περίβλημα', WRAPPING: 'Περιτύλιγμα',
  STANDARD: 'Κανονικός', PARTITIONING: 'Διαχωριστικός', SHEAR: 'Διατμητικός', RETAININGWALL: 'Τοίχος αντιστήριξης', PARAPET: 'Στηθαίο',
  CONDUITSEGMENT: 'Σωλήνας', CABLETRAYSEGMENT: 'Σχάρα', CABLELADDERSEGMENT: 'Σκάλα καλωδίων', CONDUCTORSEGMENT: 'Αγωγός', GUTTER: 'Κανάλι',
  BEND: 'Γωνία', JUNCTION: 'Διακλάδωση', CONNECTOR: 'Σύνδεσμος', INSPECTIONCHAMBER: 'Επίσκεψης', SUMP: 'Αντλιοστάσιο', FLOORTRAP: 'Δαπέδου',
  CHECK: 'Αντεπιστροφής', TRENCH: 'Χαντάκι', BASE_EXCAVATION: 'Γενική', OVEREXCAVATION: 'Πρόσθετη', BACKFILL: 'Επανεπίχωση',
  MOLDING: 'Κορνίζα', SHUTTER: 'Παντζούρι', BEAM: 'Δοκός', COLUMN: 'Υποστύλωμα', POINTSOURCE: 'Σημειακή πηγή',
  // USERDEFINED / NOTDEFINED δεν έχουν όνομα επίτηδες: βγαίνει μόνο το όνομα της κλάσης
});

const klasiKleidi = k => String(k ?? '').trim();

/** «Πλάκα», ή «Πλάκα · Δάπεδο» όταν δοθεί PredefinedType (ή «IfcSlab.FLOOR») που έχει ελληνικό όνομα. Άγνωστη κλάση → το όνομα του IFC. */
export function onomaKlasis(klasi, predefined = null) {
  let k = klasiKleidi(klasi);
  if (!k) return '';
  // Στα πραγματικά δεδομένα η κλάση έρχεται ως ένα κείμενο «IfcWall.STANDARD» (Κλάση.PredefinedType)
  const i = k.indexOf('.');
  if (i > 0 && ONOMATA_KLASEON[k.slice(0, i)]) {
    if (predefined == null) predefined = k.slice(i + 1);
    k = k.slice(0, i);
  }
  const on = ONOMATA_KLASEON[k];
  if (!on) return k;
  const p = predefined == null ? '' : ONOMATA_PREDEFINED[String(predefined).toUpperCase()];
  return p && p !== on ? `${on} · ${p}` : on;
}

// ─── Ομάδες (Pset / Qto) και ιδιότητες ───────────────────────────────────────────────────────────────

/** Κατηγορία στοιχείου από το κεντρικό μέρος του Pset_<Κ>Common / Qto_<Κ>BaseQuantities. */
const KATIGORIES = Object.freeze({
  Wall: 'Τοίχοι', Slab: 'Πλάκες', Column: 'Υποστυλώματα', Beam: 'Δοκοί', Door: 'Πόρτες', Window: 'Παράθυρα', Covering: 'Επενδύσεις',
  Space: 'Χώροι', Stair: 'Σκάλες', StairFlight: 'Σκάλες', Railing: 'Κιγκλιδώματα', Roof: 'Στέγες', Member: 'Μέλη', Footing: 'Θεμέλια',
  Pile: 'Πάσσαλοι', Plate: 'Πλάκες συναρμολόγησης', Ramp: 'Ράμπες', RampFlight: 'Ράμπες', CurtainWall: 'Προσόψεις',
  BuildingElementProxy: 'Βοηθητικά στοιχεία', Site: 'Οικόπεδο', Building: 'Κτίριο', BuildingStorey: 'Όροφοι', Zone: 'Ζώνες',
  Furniture: 'Έπιπλα', SanitaryTerminal: 'Είδη υγιεινής', LightFixture: 'Φωτιστικά', ShadingDevice: 'Σκίαστρα',
  PipeSegment: 'Σωλήνες', PipeFitting: 'Εξαρτήματα σωλήνων', DuctSegment: 'Αεραγωγοί', CableSegment: 'Καλώδια', CableCarrierSegment: 'Οδεύσεις καλωδίων',
  DistributionChamberElement: 'Φρεάτια', EarthworksCut: 'Εκσκαφές', EarthworksFill: 'Επιχώσεις',
});
const PSET_QTO = /^(?:Pset|Qto)_([A-Za-z]+?)(?:Common|BaseQuantities)$/;

/** Ομάδες του έργου (όχι του IFC): όνομα ομάδας → κατηγορία. */
const OMADES_ERGOU = Object.freeze({ 'PGH_Χώρος_ακινήτου': 'Ακίνητο', 'Μοντέλο': 'Μοντέλο', PGE_Statika: 'Στατικά', ...OMADES_DIKTYON });
/** Ονόματα ιδιοτήτων του έργου ανά ομάδα: «Κωδικός_ακινήτου» → «Κωδικός». */
const IDIOTITES_ERGOU = Object.freeze({
  PGE_Statika: Object.freeze({
    Melos: 'Μέλος', Eidos: 'Είδος μέλους', Diatomi_cm: 'Διατομή (εκ.)', Oplismos: 'Οπλισμός', Katastasi: 'Κατάσταση ελέγχου', Vathmos: 'Βαθμός προς το όριο', Elegxos: 'Δυσμενέστερος έλεγχος',
    Logos: 'Γιατί δεν ελέγχθηκε', Anoixto_simeio: 'Ανοιχτό σημείο', Mesa_se_stoixeio: 'Λωρίδα μέσα στο στοιχείο', Skyrodema: 'Σκυρόδεμα', Xalyvas: 'Χάλυβας', Lysi: 'Λύση', Lysi_ora: 'Ώρα λύσης', Simansi: 'Σήμανση',
  }),
  'PGH_Χώρος_ακινήτου': Object.freeze({ 'Κωδικός_ακινήτου': 'Κωδικός', 'Κατάσταση_πώλησης': 'Κατάσταση πώλησης' }),
});

export const KATIGORIA_LOIPA = 'Λοιπά';

/** Ιδιότητες του IFC με ελληνικό όνομα και μονάδα ('' = χωρίς). Ίδιο όνομα σε πολλά Pset/Qto → ίδια μετάφραση. */
export const ONOMATA_IDIOTITON = Object.freeze({
  // Pset_*Common
  IsExternal: ['Εξωτερικό', ''], LoadBearing: ['Φέρων', ''], FireRating: ['Πυραντίσταση', ''], AcousticRating: ['Ηχομόνωση', ''],
  ThermalTransmittance: ['Θερμοπερατότητα U', 'W/m²K'], Reference: ['Αναφορά', ''], Status: ['Κατάσταση', ''], Combustible: ['Καύσιμο', ''],
  SurfaceSpreadOfFlame: ['Εξάπλωση φλόγας', ''], ExtendToStructure: ['Φτάνει ως τον φέροντα', ''], Compartmentation: ['Πυροδιαμέρισμα', ''],
  PitchAngle: ['Κλίση', '°'], FireExit: ['Έξοδος διαφυγής', ''], SecurityRating: ['Ασφάλεια', ''], SmokeStop: ['Στεγανότητα καπνού', ''],
  HandicapAccessible: ['Προσβάσιμο σε ΑμεΑ', ''], GlazingAreaFraction: ['Ποσοστό υάλωσης', ''], Infiltration: ['Διείσδυση αέρα', ''],
  Category: ['Κατηγορία', ''], FloorCovering: ['Επίστρωση δαπέδου', ''], WallCovering: ['Επένδυση τοίχων', ''], CeilingCovering: ['Επένδυση οροφής', ''],
  OccupancyType: ['Χρήση', ''], PubliclyAccessible: ['Ελεύθερα προσβάσιμο', ''], GrossPlannedArea: ['Μικτό εμβαδό σχεδιασμού', 'm²'],
  NetPlannedArea: ['Καθαρό εμβαδό σχεδιασμού', 'm²'], ConcealedFlooring: ['Κρυφό δάπεδο', ''], ConcealedCeiling: ['Κρυφή οροφή', ''],
WaterTight: ['Στεγανό', ''], Roof: ['Δώμα', ''], NumberOfRiser: ['Αριθμός ρίχτι', ''], NumberOfTreads: ['Αριθμός πατημάτων', ''],
  // Qto_*BaseQuantities
  Length: ['Μήκος', 'm'], Width: ['Πλάτος', 'm'], Height: ['Ύψος', 'm'], Depth: ['Βάθος', 'm'], Perimeter: ['Περίμετρος', 'm'], OuterSurfaceArea: ['Εξωτερική επιφάνεια', 'm²'],
  GrossArea: ['Μικτό εμβαδό', 'm²'], NetArea: ['Καθαρό εμβαδό', 'm²'], Area: ['Εμβαδό', 'm²'], CrossSectionArea: ['Εμβαδό διατομής', 'm²'],
  GrossFootprintArea: ['Μικτό αποτύπωμα', 'm²'], NetFootprintArea: ['Καθαρό αποτύπωμα', 'm²'], GrossSideArea: ['Μικτή πλευρική επιφάνεια', 'm²'],
  NetSideArea: ['Καθαρή πλευρική επιφάνεια', 'm²'], GrossSurfaceArea: ['Μικτή επιφάνεια', 'm²'], NetSurfaceArea: ['Καθαρή επιφάνεια', 'm²'],
  GrossCeilingArea: ['Μικτό εμβαδό οροφής', 'm²'], NetCeilingArea: ['Καθαρό εμβαδό οροφής', 'm²'], GrossFloorArea: ['Μικτό εμβαδό δαπέδου', 'm²'],
  NetFloorArea: ['Καθαρό εμβαδό δαπέδου', 'm²'], GrossWallArea: ['Μικτό εμβαδό τοίχων', 'm²'], NetWallArea: ['Καθαρό εμβαδό τοίχων', 'm²'],
  GrossVolume: ['Μικτός όγκος', 'm³'], NetVolume: ['Καθαρός όγκος', 'm³'], Volume: ['Όγκος', 'm³'], GrossWeight: ['Μικτό βάρος', 'kg'], NetWeight: ['Καθαρό βάρος', 'kg'],
  GrossCrossSectionArea: ['Μικτό εμβαδό διατομής', 'm²'], NetCrossSectionArea: ['Καθαρό εμβαδό διατομής', 'm²'], UndisturbedVolume: ['Όγκος φυσικού εδάφους', 'm³'], LooseVolume: ['Όγκος χαλαρός', 'm³'], CompactedVolume: ['Όγκος συμπυκνωμένος', 'm³'],
  Count: ['Πλήθος', 'τεμ.'], ClearHeight: ['Καθαρό ύψος', 'm'], ClearWidth: ['Καθαρό πλάτος', 'm'], FinishCeilingHeight: ['Ύψος τελικής οροφής', 'm'], FinishFloorHeight: ['Ύψος τελικού δαπέδου', 'm'],
});

/** Εσωτερικά πεδία των εργαλείων του έργου: κρύβονται πίσω από «Τεχνικά πεδία» (όπως το «Show hidden properties»). */
const TEXNIKES_OMADES = /^PGH_C4D/;
const TEXNIKES_IDIOTITES = new Set(['PGH_Στοιχείο', 'Αύξων_εξαγωγής']);

/** Σπάει τη διαδρομή «<ομάδα>.<ιδιότητα>» στην ΠΡΩΤΗ τελεία (όπως το timiDiadromis). Βασικά: «klasi» / «onoma» / «typos». */
function spase(diadromi) {
  const d = String(diadromi ?? ''), i = d.indexOf('.');
  return i < 0 ? { omada: '', onoma: d } : { omada: d.slice(0, i), onoma: d.slice(i + 1) };
}

const VASIKA = Object.freeze({ klasi: 'Κλάση IFC', onoma: 'Όνομα', typos: 'Τύπος' });
export const KATIGORIA_VASIKA = 'Βασικά';

/** Η ομάδα (Pset/Qto/έργου) είναι εσωτερική; Η ιδιότητα είναι εσωτερική; */
export const einaiTexniki = (omada, onoma = '') => TEXNIKES_OMADES.test(String(omada)) || TEXNIKES_IDIOTITES.has(String(onoma)) || einaiTexnikiDiktyou(String(omada), String(onoma));

/**
 * Το εμφανιζόμενο όνομα μιας ιδιότητας από τη διαδρομή της.
 * → {diadromi, kategoria, onoma, monada, etiketa, titlos, metafrasmeno, texniko}
 *   etiketa = «Τοίχοι → Καθαρός όγκος (m³)» · titlos = τεχνικό όνομα του IFC («Qto_WallBaseQuantities · NetVolume») για tooltip.
 *   Χωρίς μετάφραση: kategoria «Λοιπά», onoma = όνομα IFC, metafrasmeno false.
 */
export function onomaIdiotitas(diadromi) {
  const { omada: synolo, onoma } = spase(diadromi), omada = synolo.replace(/^(PGE_Statika)_\d+$/, '$1');   // δεύτερο μέλος του ίδιου στοιχείου: ίδια ονόματα
  if (!omada) {
    const on = VASIKA[onoma];
    return { diadromi: String(diadromi), kategoria: KATIGORIA_VASIKA, onoma: on || onoma, monada: '', etiketa: on ? `${KATIGORIA_VASIKA} → ${on}` : onoma, titlos: String(diadromi), metafrasmeno: !!on, texniko: false };
  }
  const titlos = `${synolo} · ${onoma}`;
  const texniko = einaiTexniki(omada, onoma);
  const m = PSET_QTO.exec(omada);
  const kat = OMADES_ERGOU[omada] ?? (m ? KATIGORIES[m[1]] : undefined);
  const idi = IDIOTITES_ERGOU[omada]?.[onoma] ?? onomaDiktyou(omada, onoma) ?? (m || omada === 'Μοντέλο' ? ONOMATA_IDIOTITON[onoma]?.[0] : undefined);
  const monada = m && ONOMATA_IDIOTITON[onoma] ? ONOMATA_IDIOTITON[onoma][1] : '';
  // μετάφραση = γνωστή κατηγορία ΚΑΙ γνωστή ιδιότητα· αλλιώς όλο το όνομα του IFC στα «Λοιπά»
  if (kat && (idi || omada === 'Μοντέλο' || OMADES_ERGOU[omada])) {
    const on = idi || onoma;
    return { diadromi: String(diadromi), kategoria: kat, onoma: on, monada, etiketa: `${kat} → ${on}${monada ? ` (${monada})` : ''}`, titlos, metafrasmeno: !!idi, texniko };
  }
  return { diadromi: String(diadromi), kategoria: KATIGORIA_LOIPA, onoma: titlos, monada: '', etiketa: titlos, titlos, metafrasmeno: false, texniko };
}

/**
 * Η λίστα «ιδιότητα» της αναζήτησης ομαδοποιημένη για <optgroup>: από τα αποτελέσματα του diathesimesIdiotites.
 * Βασικά πρώτα, μετά οι κατηγορίες αλφαβητικά, «Λοιπά» τελευταία. Εσωτερικά πεδία μόνο με `texnika: true`.
 * → [{kategoria, idiotites: [{...diathesimi, onoma, etiketa, titlos, monada}]}]
 */
export function omadopoiisiIdiotiton(diathesimes, { texnika = false } = {}) {
  const m = new Map();
  for (const x of Array.isArray(diathesimes) ? diathesimes : []) {
    const n = onomaIdiotitas(x.diadromi);
    if (n.texniko && !texnika) continue;
    if (!m.has(n.kategoria)) m.set(n.kategoria, []);
    m.get(n.kategoria).push({ ...x, onoma: n.onoma, etiketa: n.etiketa, titlos: n.titlos, monada: n.monada, texniko: n.texniko, metafrasmeno: n.metafrasmeno });
  }
  const seira = k => (k === KATIGORIA_VASIKA ? 0 : k === KATIGORIA_LOIPA ? 2 : 1);
  return [...m].sort(([a], [b]) => seira(a) - seira(b) || a.localeCompare(b, 'el')).map(([kategoria, idiotites]) => ({
    kategoria,
    idiotites: idiotites.sort((a, b) => (a.onoma || '').localeCompare(b.onoma || '', 'el', { numeric: true })),
  }));
}

/** Για τον πίνακα «Ιδιότητες IFC» ενός στοιχείου (pinakasIdiotiton): ελληνικά ονόματα ομάδων / γραμμών, τα τεχνικά κρυμμένα. */
export function onomataPinaka(omades, { texnika = false } = {}) {
  return (Array.isArray(omades) ? omades : []).map(o => {
    const grammes = (o.grammes || []).map(g => {
      const n = o.eidos === 'vasika' ? { onoma: g.onoma, titlos: g.kleidi, texniko: false, metafrasmeno: true, kategoria: KATIGORIA_VASIKA } : onomaIdiotitas(g.kleidi);
      return { ...g, onoma: n.onoma + (n.monada && o.eidos !== 'posotites' ? ` (${n.monada})` : ''), titlos: n.titlos, texniko: n.texniko, kategoria: n.kategoria };
    }).filter(g => texnika || !g.texniko);
    const k = o.eidos === 'vasika' ? KATIGORIA_VASIKA : (grammes[0]?.kategoria ?? KATIGORIA_LOIPA);
    return { ...o, onoma: o.eidos === 'vasika' ? o.onoma : (k === KATIGORIA_LOIPA ? o.onoma : `${k} · ${o.onoma}`), titlosOmadas: o.onoma, grammes };
  }).filter(o => o.grammes.length);
}

// ─── Όροφοι ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * Οι όροφοι κατά στάθμη, όχι αλφαβητικά → [{id, onoma, stathmi}]. Η στάθμη διαβάζεται από τη ΘΕΣΗ 2 του bbox.
 * Προσοχή στη σύμβαση: το bbox του index του μοντέλου 3D (pagonis-bim) είναι [minx, miny, minz, maxx, maxy, maxz]
 * σε συντεταγμένες σελίδας με Y προς τα πάνω, άρα εκεί η στάθμη είναι το bbox[1] (το bbox[2] είναι βάθος κάτοψης).
 * Γι' αυτό η σελίδα ΔΕΝ δίνει το index όπως είναι: φτιάχνει bbox [0, 0, στάθμη] με στάθμη = stathmes.L, αλλιώς bbox[1].
 */
export function orofoiKataStathmi(index) {
  const l = Array.isArray(index?.orofoi) ? index.orofoi : [];
  return l.filter(o => o && o.id != null).map((o, i) => ({ id: String(o.id), onoma: String(o.onoma ?? o.id), stathmi: Array.isArray(o.bbox) && Number.isFinite(o.bbox[2]) ? o.bbox[2] : null, i }))
    .sort((a, b) => (a.stathmi == null || b.stathmi == null ? a.i - b.i : a.stathmi - b.stathmi || a.i - b.i)).map(({ i, ...x }) => x);
}

/** Το όνομα ορόφου όπως φαίνεται στα κουμπιά της σελίδας: από το index (id → όνομα)· αλλιώς το id. */
export function onomaOrofou(id, index) {
  const o = orofoiKataStathmi(index).find(x => x.id === String(id));
  return o ? o.onoma : String(id ?? '');
}

/** Σύγκριση για ταξινόμηση ονομάτων / ids ορόφων κατά στάθμη (άγνωστοι στο τέλος, αλφαβητικά). */
export function sygkrisiOrofon(index) {
  const seira = new Map(); orofoiKataStathmi(index).forEach((o, i) => { seira.set(o.id, i); seira.set(o.onoma, i); });
  return (a, b) => {
    const x = seira.has(String(a)) ? seira.get(String(a)) : Infinity, y = seira.has(String(b)) ? seira.get(String(b)) : Infinity;
    return x === y ? String(a).localeCompare(String(b), 'el', { numeric: true }) : x - y;
  };
}
