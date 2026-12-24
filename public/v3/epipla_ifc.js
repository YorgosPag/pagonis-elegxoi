// ΚΙΝ-02 βήμα 4 (#528, ADR-0014): ντουλάπια και συρτάρια επίπλων ανοιγοκλείνουν στο 3D, 0 / 50 / 100 % ή με ρυθμιστικό.
// Μία πηγή αλήθειας (Κ-099): η άρθρωση έρχεται ΜΟΝΟ από το πεδίο `arth` των features (Pset `PAGONIS_Arthrosi`, εντολή
// `glb-arthroseis` του pagonis-bim): REVOLUTE = πόρτα ντουλαπιού, PRISMATIC = συρτάρι. Χωρίς άρθρωση τίποτα δεν κινείται·
// το έπιπλο μπαίνει στη λίστα `choris` με τον λόγο (τίποτα δεν μαντεύεται).
//
// Κινείται μόνο το μέρος που έχει την άρθρωση (πόρτα / συρτάρι, χωριστό feature με ParentGlobalId = GlobalId του επίπλου,
// ή κουτί μέσα στο κουτί του), ποτέ ολόκληρο το έπιπλο: άρθρωση πάνω στο ίδιο το σώμα θα κινούσε και το κουφάρι.
// Η λογική είναι κοινή με τα σκίαστρα (skiastra_ifc.js: vresKinita, kinitaIfc, kinitaOrofon, μετάβαση ease-in-out).

import { kinitaIfc, kinitaOrofon, orfaniSkiastrou, vresKinita } from './skiastra_ifc.js';
import { einaiFyllo } from './fylla_ifc.js';

export { DIARKEIA_MS, THESEIS, metavasi } from './skiastra_ifc.js';

// IFC 4.3: IfcFurniture (και τα παλιά IfcFurnishingElement / IfcSystemFurnitureElement του IFC2X3 / IFC4).
const KLASEIS_EPIPLON = new Set(['IfcFurniture', 'IfcFurnishingElement', 'IfcSystemFurnitureElement']);
// Αρθρώσεις που έχουν νόημα σε έπιπλο: πόρτα ντουλαπιού (περιστροφή) και συρτάρι (ολίσθηση).
const TYPOI_EPIPLON = new Set(['peristrofi', 'olisthisi']);

const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');

/** Έπιπλο (γονέας κινητών μερών): IfcFurniture / IfcFurnishingElement / IfcSystemFurnitureElement. */
export const einaiEpiplo = f => KLASEIS_EPIPLON.has(klasiToy(f));

/**
 * Από τα features ενός ορόφου: τα κινητά μέρη επίπλων (πόρτες, συρτάρια) και όσα έπιπλα / μέρη δεν κινούνται (με λόγο).
 * @returns {{kinita: {index, gid, onoma, arthrosi, skiastro}[], choris: {index, gid, onoma, logos}[]}}  (skiastro = GlobalId επίπλου)
 */
export function vresEpipla(feats) {
  return vresKinita(feats, {
    einai: einaiEpiplo,
    elegxos: (arthrosi, idio, pateras) => {
      if (idio && !pateras) return 'άρθρωση σε ολόκληρο το έπιπλο (θα κινούνταν και το κουφάρι)· χρειάζεται χωριστή πόρτα / συρτάρι';
      if (!TYPOI_EPIPLON.has(arthrosi.typos)) return `άρθρωση ${arthrosi.typos} δεν ισχύει για έπιπλο (μόνο REVOLUTE / PRISMATIC)`;
      return null;
    },
    xorisArthrosi: 'χωρίς άρθρωση στο IFC (Pset PAGONIS_Arthrosi στην πόρτα ή στο συρτάρι)',
    // άγνωστος γονέας: ό,τι δεν αναφέρουν τα σκίαστρα (μία φορά, #680)· ΟΧΙ φύλλο κουφώματος (#696): αυτό το αναφέρει το
    // fylla_ifc.js (vresFylla: κινείται από τους μεντεσέδες ή μπαίνει στα choris του με λόγο), όχι η λίστα «Έπιπλα»
    orfani: (f, ola) => !einaiFyllo(f) && !orfaniSkiastrou(f, ola),
  });
}

/** Ο ελεγκτής των επίπλων ενός ορόφου: thesi(t), proepilogi(), timi() — όπως το skiastraIfc. */
export function epiplaIfc({ THREE, feats, meshes }) {
  return kinitaIfc({ THREE, meshes, ...vresEpipla(feats) });
}

/** Όλοι οι φορτωμένοι όροφοι (κουμπιά / ρυθμιστικό «Έπιπλα»): ίδια διεπαφή με το skiastraOrofon. */
export function epiplaOrofon(o) {
  return kinitaOrofon({ ...o, ftiaxe: epiplaIfc });
}
