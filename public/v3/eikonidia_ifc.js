// ΕΙΚ-02: ΕΝΑ εικονίδιο για κάθε κλάση IFC, επίπεδο, ομάδα και παιδί του «Φέροντος οργανισμού», σε ένα σημείο (δίπλα στο
// onomata_ifc.js, που δίνει το όνομα). Το διαβάζουν τα «Επίπεδα» (epipeda_ui.js) και κάθε σελίδα που δείχνει κλάσεις IFC
// (σελίδα ελέγχων και σελίδα μελέτης), ώστε η ίδια κλάση να έχει παντού το ίδιο εικονίδιο.
// Πρότυπο: Revit (Visibility/Graphics), Navisworks (Selection Tree), Solibri (Model Tree): εικονίδιο κατηγορίας + μάτι.
// Εικονίδια: Tabler outline (MIT), από το ίδιο sprite με τα κουμπιά (public/v3/eikonidia/). Καθαρή λογική, χωρίς DOM.
import { analysiEpipedou, gnostoEpipedo } from './taxinomisi_epipedon.js';

/** Το εικονίδιο όταν δεν ξέρουμε τίποτα καλύτερο (κλάση ή επίπεδο χωρίς αντιστοίχιση): ουδέτερο κουτί, ποτέ κενό. */
export const EIKONIDIO_AGNOSTO = 'box';

/** Κλάση IFC (IFC 4.3 + τα IFC2x3 των εργαλείων, ίδια λίστα με το ONOMATA_KLASEON) → εικονίδιο Tabler. */
export const EIKONIDIA_KLASEON = Object.freeze({
  IfcWall: 'wall', IfcWallStandardCase: 'wall', IfcCurtainWall: 'building-skyscraper',
  IfcSlab: 'rectangle', IfcRoof: 'home', IfcCovering: 'texture', IfcPlate: 'square',
  IfcBeam: 'separator-horizontal', IfcColumn: 'separator-vertical', IfcMember: 'line', IfcFooting: 'arrow-bar-to-down', IfcPile: 'arrow-bar-to-down',
  IfcDoor: 'door', IfcWindow: 'window', IfcStair: 'stairs', IfcStairFlight: 'stairs',
  IfcRamp: 'trending-up', IfcRampFlight: 'trending-up', IfcRailing: 'fence', IfcShadingDevice: 'align-justified',
  IfcSpace: 'square-dashed', IfcZone: 'border-outer', IfcSite: 'map-pin', IfcGeographicElement: 'map', IfcBuilding: 'building', IfcBuildingStorey: 'stack-2',
  IfcBuildingElementProxy: 'box', IfcBuildingElementPart: 'box', IfcFurniture: 'armchair', IfcFurnishingElement: 'armchair',
  IfcSanitaryTerminal: 'bath', IfcLightFixture: 'bulb', IfcLamp: 'bulb', IfcSensor: 'bolt', IfcElectricAppliance: 'bolt',
  IfcPipeSegment: 'pipeline', IfcDuctSegment: 'pipeline', IfcCableSegment: 'pipeline', IfcFlowSegment: 'pipeline', IfcFlowFitting: 'pipeline',
  IfcFlowTerminal: 'pipeline', IfcDistributionElement: 'pipeline', IfcPump: 'droplet',
  IfcTransportElement: 'elevator', IfcReinforcingBar: 'line-dashed', IfcGrid: 'grid-3x3',
  // δίκτυα, έδαφος και εκσκαφές: ίδια εικονίδια με τα επίπεδά τους (prothemata_epipedon.js)
  IfcPipeFitting: 'pipeline', IfcDuctFitting: 'pipeline', IfcValve: 'pipeline', IfcWasteTerminal: 'droplet', IfcStackTerminal: 'pipeline',
  IfcDistributionChamberElement: 'square', IfcTank: 'droplet', IfcSpaceHeater: 'pipeline', IfcBoiler: 'pipeline', IfcFan: 'pipeline', IfcAirTerminal: 'pipeline',
  IfcCableFitting: 'pipeline', IfcCableCarrierSegment: 'pipeline', IfcCableCarrierFitting: 'pipeline', IfcJunctionBox: 'bolt', IfcOutlet: 'bolt', IfcSwitchingDevice: 'bolt',
  IfcElectricDistributionBoard: 'bolt', IfcProtectiveDevice: 'bolt', IfcFlowMeter: 'ruler-measure', IfcCommunicationsAppliance: 'bolt', IfcAudioVisualAppliance: 'bolt',
  IfcAlarm: 'bolt', IfcActuator: 'bolt', IfcController: 'adjustments', IfcUnitaryControlElement: 'adjustments', IfcDiscreteAccessory: 'box',
  IfcEarthworksCut: 'arrow-bar-to-down', IfcEarthworksFill: 'stack-3', IfcCourse: 'stack-2',
});

/** Επίπεδο της μελέτης (κανονικό όνομα του taxinomisi_epipedon.js) → εικονίδιο. */
export const EIKONIDIA_EPIPEDON = Object.freeze({
  ΘΕΜΕΛΙΩΣΗ: 'arrow-bar-to-down', ΥΠΟΣΤΥΛΩΜΑΤΑ: 'separator-vertical', ΤΟΙΧΙΑ: 'wall', ΔΟΚΟΙ: 'separator-horizontal', ΠΛΑΚΕΣ: 'rectangle',
  ΦΕΡΩΝ: 'building-monument', ΣΕΝΑΖ_ΠΡΕΚΙΑ: 'line', ΣΚΑΛΕΣ: 'stairs',
  ΤΟΙΧΟΠΟΙΙΕΣ: 'wall', ΘΕΡΜΟΠΡΟΣΟΨΗ: 'texture', ΚΟΥΦΩΜΑΤΑ: 'window', ΕΞΩΣΤΕΣ: 'layout-rows', ΕΡΚΕΡ: 'building-cottage',
  ΚΑΓΚΕΛΑ: 'fence', ΣΤΕΓΗ: 'home', ΥΔΡΟΡΡΟΕΣ: 'droplet',
  ΔΑΠΕΔΑ: 'square', ΕΙΔΗ_ΥΓΙΕΙΝΗΣ: 'bath', ΣΥΣΚΕΥΕΣ: 'bolt', ΕΠΙΠΛΑ: 'armchair', ΔΙΑΚΟΣΜΗΤΙΚΑ: 'armchair',
  ΦΩΤΙΣΤΙΚΑ: 'bulb',
  ΕΔΑΦΟΣ_ΦΥΣΙΚΟ: 'map', ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ: 'line-dashed', ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ: 'map', ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ: 'line-dashed',
  ΠΕΖΟΔΡΟΜΟΙ: 'walk', ΠΕΡΙΦΡΑΞΗ: 'fence',
  ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: 'square-dashed', ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ: 'square-dashed', ΧΩΡΟΙ_ΕΞΩΣΤΩΝ: 'square-dashed', ΧΩΡΟΙ_ΚΟΙΝΟΧΡΗΣΤΑ: 'square-dashed', ΧΩΡΟΙ_ΣΚΑΛΩΝ: 'square-dashed',
});

/** Ομάδα των «Επιπέδων» (OMADES του taxinomisi_epipedon.js, + S = Σκάλες του foreas_organismos.js) → εικονίδιο. */
export const EIKONIDIA_OMADON = Object.freeze({
  A: 'building-monument', B: 'building', C: 'armchair', D: 'bolt', G: 'map', E: 'arrow-bar-to-down', P: 'marquee', F: 'fence', K: 'stack-2', M: 'texture', X: 'square-dashed', L: 'box', S: 'stairs',
});

/** Παιδί του «Φέροντος οργανισμού» (PAIDIA + SKALES του foreas_organismos.js) → εικονίδιο (ίδιο με την κλάση του). */
export const EIKONIDIA_PAIDION = Object.freeze({
  themelia: 'arrow-bar-to-down', ypostylomata: 'separator-vertical', dokoi: 'separator-horizontal', plakes: 'rectangle',
  toixomata: 'wall', senaz: 'line', loipos: 'building-monument', skales: 'stairs',
});

/** Επίπεδο της Κάτοψης (σελίδα ελέγχων) → εικονίδιο· κάθε άλλο κοινό: χάρτης, κάθε άλλο του ελέγχου: περιοχή. */
export const EIKONIDIA_KATOPSIS = Object.freeze({ base: 'map', montelo: 'cube', model: 'cube', txt: 'tag' });

/** Ειδικότητα της μελέτης (πρώτο γράμμα της ομάδας, ISO 13567-2 / NCS) → εικονίδιο. */
export const EIKONIDIA_EIDIKOTITON = Object.freeze({
  S: 'building-monument', A: 'building', I: 'armchair', Q: 'bath', F: 'flame', P: 'droplet', M: 'wind', E: 'bolt', T: 'wifi',
  metriseis: 'ruler-measure', syntonismos: 'message-report',
});

/** Στρώση της μελέτης (LAYERS της meleti.html) → εικονίδιο. */
export const EIKONIDIA_STROSEON = Object.freeze({
  fer_os: 'separator-vertical', dokaria: 'separator-horizontal',
  toixoi: 'wall', exwsths: 'layout-rows', kataskeves: 'wall', portes: 'door', mpalk: 'window', koufwmata: 'tag',
  z_hm: 'square-dashed', z_nx: 'square-dashed', z_ex: 'square-dashed',
  epipla_e: 'armchair', fylla_ntoul: 'door', fylla_ntoulapes: 'door', fylla_sysk: 'door', syrtaria: 'layout-rows', zwnes: 'square-dashed', diadromh: 'walk',
  exopl_k: 'tools-kitchen-2', exopl_y: 'bath', exopl_s: 'plug',
  kapnos: 'flame',
  nero_k: 'droplet', nero_z: 'droplet', apoxeteysh: 'pipeline', stiles: 'pipeline', syllektes: 'pipeline', zwni_synt: 'square-dashed', kliseis: 'trending-up',
  thermostates: 'temperature', exaerismos: 'wind', klima: 'wind',
  fwtistika: 'bulb', diakoptes: 'adjustments', prizes: 'plug', pinakas_il: 'bolt',
  rj45: 'wifi', tv: 'device-tv', katanem: 'wifi', thyrotil: 'device-tv',
  diastaseis: 'ruler-measure', krisimes: 'ruler-measure', stathmes_d: 'ruler-measure', kath_ypsi: 'ruler-measure', ypsi3d: 'ruler-measure', anaptygmata: 'wall', zwnes_din: 'square-dashed',
  themata_d: 'separator-horizontal', themata_t: 'wall',
});

/** Μάτι ορατότητας κατά την κατάσταση aria ('true' | 'false' | 'mixed'). */
export const EIKONIDIA_MATIOU = Object.freeze({ true: 'eye', false: 'eye-off', mixed: 'eye-minus' });

/** Το εικονίδιο μιας κλάσης IFC: «IfcWall», «IFCWALL», «IfcWall.STANDARD» (Κλάση.PredefinedType)· άγνωστη → EIKONIDIO_AGNOSTO. */
export function eikonidioKlasis(klasi) {
  const k = String(klasi ?? '').trim().split('.')[0];
  if (!k) return EIKONIDIO_AGNOSTO;
  if (EIKONIDIA_KLASEON[k]) return EIKONIDIA_KLASEON[k];
  const kef = k.toUpperCase();
  for (const [n, e] of Object.entries(EIKONIDIA_KLASEON)) if (n.toUpperCase() === kef) return e;
  return EIKONIDIO_AGNOSTO;
}

/**
 * Το εικονίδιο ενός επιπέδου: πρώτα το γνωστό επίπεδο της μελέτης (με συνώνυμα, όπως η ταξινόμηση)· αλλιώς, αν όλα τα στοιχεία
 * του έχουν την ίδια κλάση IFC (ifc = Set/Array κλάσεων), το εικονίδιο της κλάσης· αλλιώς EIKONIDIO_AGNOSTO (δεν μαντεύουμε).
 */
export function eikonidioEpipedou(ly, ifc = null) {
  const g = gnostoEpipedo(ly);
  if (g && EIKONIDIA_EPIPEDON[g]) return EIKONIDIA_EPIPEDON[g];
  const p = analysiEpipedou(ly);
  if (p) return p.eikonidio;
  const kl = new Set([...(ifc || [])].map(eikonidioKlasis));
  return kl.size === 1 ? [...kl][0] : EIKONIDIO_AGNOSTO;
}

export const eikonidioOmadas = id => EIKONIDIA_OMADON[id] ?? EIKONIDIO_AGNOSTO;
export const eikonidioPaidiou = id => EIKONIDIA_PAIDION[id] ?? EIKONIDIO_AGNOSTO;
export const eikonidioKatopsis = l => EIKONIDIA_KATOPSIS[l.id] ?? (l.sh ? 'map' : 'square-dashed');
export const eikonidioEidikotitas = id => EIKONIDIA_EIDIKOTITON[id] ?? EIKONIDIO_AGNOSTO;
export const eikonidioStrosis = id => EIKONIDIA_STROSEON[id] ?? EIKONIDIO_AGNOSTO;
export const eikonidioMatiou = k => EIKONIDIA_MATIOU[String(k)] ?? EIKONIDIA_MATIOU.true;

/** Όλα τα ονόματα εικονιδίων που χρησιμοποιεί αυτό το αρχείο (για το τεστ: όλα υπάρχουν στο sprite). */
export const OLA_TA_EIKONIDIA = Object.freeze([...new Set([
  EIKONIDIO_AGNOSTO, ...Object.values(EIKONIDIA_KLASEON), ...Object.values(EIKONIDIA_EPIPEDON), ...Object.values(EIKONIDIA_OMADON),
  ...Object.values(EIKONIDIA_PAIDION), ...Object.values(EIKONIDIA_MATIOU),
  ...Object.values(EIKONIDIA_KATOPSIS), ...Object.values(EIKONIDIA_EIDIKOTITON), ...Object.values(EIKONIDIA_STROSEON),
])].sort());
