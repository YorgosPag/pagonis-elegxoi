// ΘΕΜ-ΕΙΔ (Γιώργος 22/12/2026, «Ναι, να μπουν έτσι»): ΠΡΟΤΑΣΗ ειδικότητας (υπεύθυνου) για νέο θέμα από την κλάση IFC των
// επιλεγμένων στοιχείων, όπως ACC Issues / BIMcollab (ανάθεση ανά discipline από τον τύπο του στοιχείου). Μόνο πρόταση: ο
// χρήστης την αλλάζει στη φόρμα. Καθαρή λογική, χωρίς three και χωρίς καθολικά της σελίδας.
//   Στατικό (S): IfcColumn, IfcBeam (και σενάζ), IfcSlab, IfcFooting, IfcPile, οπλισμοί, IfcMember με φέροντα ρόλο
//     (PredefinedType BRACE, CHORD, COLLAR, PURLIN, RAFTER, STRINGER, STRUT, STUD ή όνομα / υλικό ΦΕΡ_), φέρων τοίχος
//     (Pset LoadBearing = true → `fero === true`, ή όνομα / υλικό ΦΕΡ_, Κ-028 / Κ-077).
//   Η/Μ: όλο το δέντρο IfcDistributionElement του IFC4 (IfcFlowTerminal, IfcFlowSegment, IfcFlowFitting, IfcLightFixture,
//     IfcSanitaryTerminal, IfcPipeSegment, IfcDuctSegment …).
//   Αρχιτεκτονικό (Α): ό,τι άλλο, και άγνωστη / κενή κλάση.
// Πολλά στοιχεία = η ειδικότητα με τα περισσότερα· ισοπαλία → η πρώτη στη σειρά EIDIKOTITES (Α, S, Η/Μ). mikto = true όταν
// η επιλογή έχει πάνω από μία ειδικότητα (η σελίδα γράφει «(πρόταση)» δίπλα στη λίστα).
import { EIDIKOTITES } from './themata.js';

const S = 'S', HM = 'Η/Μ', A = 'Α';

const KLASEIS_S = new Set(['IFCCOLUMN', 'IFCBEAM', 'IFCSLAB', 'IFCFOOTING', 'IFCPILE', 'IFCREINFORCINGBAR', 'IFCREINFORCINGMESH',
  'IFCREINFORCINGELEMENT', 'IFCTENDON', 'IFCTENDONANCHOR']);
const KLASEIS_TOIXOU = new Set(['IFCWALL', 'IFCWALLSTANDARDCASE', 'IFCWALLELEMENTEDCASE']);
/** IfcMemberTypeEnum με φέροντα ρόλο (όχι MULLION / PLATE = κούφωμα / επένδυση). */
const MELI_S = new Set(['BRACE', 'CHORD', 'COLLAR', 'PURLIN', 'RAFTER', 'STRINGER', 'STRUT', 'STUD']);
/** Το δέντρο IfcDistributionElement του IFC4 (υποκλάσεις του IfcDistributionFlowElement και του IfcDistributionControlElement). */
const KLASEIS_HM = new Set([
  'IFCDISTRIBUTIONELEMENT', 'IFCDISTRIBUTIONFLOWELEMENT', 'IFCDISTRIBUTIONCONTROLELEMENT', 'IFCDISTRIBUTIONCHAMBERELEMENT',
  'IFCFLOWTERMINAL', 'IFCFLOWSEGMENT', 'IFCFLOWFITTING', 'IFCFLOWCONTROLLER', 'IFCFLOWMOVINGDEVICE', 'IFCFLOWSTORAGEDEVICE',
  'IFCFLOWTREATMENTDEVICE', 'IFCENERGYCONVERSIONDEVICE',
  'IFCAIRTERMINAL', 'IFCAUDIOVISUALAPPLIANCE', 'IFCCOMMUNICATIONSAPPLIANCE', 'IFCELECTRICAPPLIANCE', 'IFCFIRESUPPRESSIONTERMINAL',
  'IFCLAMP', 'IFCLIGHTFIXTURE', 'IFCMEDICALDEVICE', 'IFCOUTLET', 'IFCSANITARYTERMINAL', 'IFCSPACEHEATER', 'IFCSTACKTERMINAL',
  'IFCWASTETERMINAL',
  'IFCCABLECARRIERSEGMENT', 'IFCCABLESEGMENT', 'IFCDUCTSEGMENT', 'IFCPIPESEGMENT',
  'IFCCABLECARRIERFITTING', 'IFCCABLEFITTING', 'IFCDUCTFITTING', 'IFCJUNCTIONBOX', 'IFCPIPEFITTING',
  'IFCAIRTERMINALBOX', 'IFCDAMPER', 'IFCELECTRICDISTRIBUTIONBOARD', 'IFCELECTRICTIMECONTROL', 'IFCFLOWMETER',
  'IFCPROTECTIVEDEVICE', 'IFCSWITCHINGDEVICE', 'IFCVALVE',
  'IFCCOMPRESSOR', 'IFCFAN', 'IFCPUMP', 'IFCELECTRICFLOWSTORAGEDEVICE', 'IFCTANK', 'IFCDUCTSILENCER', 'IFCFILTER', 'IFCINTERCEPTOR',
  'IFCAIRTOAIRHEATRECOVERY', 'IFCBOILER', 'IFCBURNER', 'IFCCHILLER', 'IFCCOIL', 'IFCCONDENSER', 'IFCCOOLEDBEAM', 'IFCCOOLINGTOWER',
  'IFCELECTRICGENERATOR', 'IFCELECTRICMOTOR', 'IFCENGINE', 'IFCEVAPORATIVECOOLER', 'IFCEVAPORATOR', 'IFCHEATEXCHANGER',
  'IFCHUMIDIFIER', 'IFCMOTORCONNECTION', 'IFCSOLARDEVICE', 'IFCTRANSFORMER', 'IFCTUBEBUNDLE', 'IFCUNITARYEQUIPMENT',
  'IFCACTUATOR', 'IFCALARM', 'IFCCONTROLLER', 'IFCFLOWINSTRUMENT', 'IFCPROTECTIVEDEVICETRIPPINGUNIT', 'IFCSENSOR',
  'IFCUNITARYCONTROLELEMENT',
]);

/** Πρόθεμα φέροντος της κοινής βιβλιοθήκης υλικών (Κ-028 / Κ-077), χωρίς τόνους και σε κεφαλαία. */
const einaiFer = s => /^ΦΕΡ_/.test(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim());

/** Πρώτη κλάση IFC ενός στοιχείου: `ifc` του GLB (κείμενο ή πίνακας) ή `klasi` του πλαισίου θέματος. */
function klasiTou(x) {
  const k = Array.isArray(x?.ifc) ? x.ifc.find(v => typeof v === 'string' && v) : x?.ifc ?? x?.klasi;
  return typeof k === 'string' && k.trim() ? k.trim() : null;
}

/**
 * Ειδικότητα ενός στοιχείου: 'S' | 'Η/Μ' | 'Α'.
 * @param x feature του GLB { ifc, fero?, yliko?, n?, kod?, typos? } ή στοιχείο πλαισίου { klasi, onoma } (klasi «IfcMember.STRUT»)
 */
export function eidikotitaStoixeiou(x) {
  const k = klasiTou(x);
  if (!k) return A;
  const [kl, typos = ''] = k.toUpperCase().split('.');
  const fer = [x?.yliko, x?.onoma, x?.n, x?.kod, x?.typos].flat().some(einaiFer);
  if (KLASEIS_S.has(kl)) return S;
  if (KLASEIS_HM.has(kl)) return HM;
  if (kl === 'IFCMEMBER') return MELI_S.has(typos) || fer ? S : A;
  if (KLASEIS_TOIXOU.has(kl)) return x?.fero === true || fer ? S : A;
  return A;
}

/**
 * Πρόταση για τη φόρμα νέου θέματος.
 * @param stoixeia τα επιλεγμένα στοιχεία (features ή στοιχεία πλαισίου)
 * @returns { eidikotita, mikto, plithos: {Α, S, Η/Μ} } ή null όταν δεν υπάρχει κανένα στοιχείο (η φόρμα κρατά την προεπιλογή)
 */
export function protasiEidikotitas(stoixeia) {
  const l = (Array.isArray(stoixeia) ? stoixeia : []).filter(x => x && typeof x === 'object');
  if (!l.length) return null;
  const plithos = Object.fromEntries(EIDIKOTITES.map(e => [e, 0]));
  for (const x of l) plithos[eidikotitaStoixeiou(x)]++;
  const eidikotita = EIDIKOTITES.reduce((a, e) => (plithos[e] > plithos[a] ? e : a));
  return { eidikotita, mikto: EIDIKOTITES.filter(e => plithos[e] > 0).length > 1, plithos };
}
