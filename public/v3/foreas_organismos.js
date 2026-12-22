// 3D-ΟΜΑΔΕΣ-02 (#386): ο «Φέρων οργανισμός» των «Επιπέδων 3D» ως ένας γονέας με παιδιά ΚΑΤΑ ΚΛΑΣΗ IFC (όπως το δέντρο
// Revit «Structural Framing / Columns / Foundations» και το Solibri «Structural Elements»), και οι σκάλες χωριστή κατηγορία.
// Καθαρή λογική, χωρίς DOM. Η ταξινόμηση βγαίνει ΑΠΟ ΤΑ ΔΕΔΟΜΕΝΑ (κλάση IFC του στοιχείου, Pset LoadBearing → `fero`,
// και το επίπεδο της μελέτης που ήδη ανήκει στην ομάδα Α), ποτέ από όνομα στοιχείου.
//
// ΚΑΝΟΝΕΣ (το στοιχείο μετρά ΜΟΝΟ αν το επίπεδό του ανήκει στην ομάδα Α του taxinomisi_epipedon.js):
//   IfcFooting, IfcPile                        → Θεμελιώσεις
//   IfcColumn                                  → Υποστυλώματα
//   IfcBeam / IfcMember σε επίπεδο ΣΕΝΑΖ_ΠΡΕΚΙΑ → Σενάζ και πρέκια (τοιχοποιίας)
//   IfcBeam (άλλο επίπεδο)                     → Δοκοί
//   IfcSlab (FLOOR/ROOF/BASESLAB/LANDING)      → Πλάκες  [στο GLB δεν υπάρχει PredefinedType: μετρά η κλάση, μέσα στην Α]
//   IfcWall / IfcWallStandardCase              → Τοιχώματα όταν LoadBearing = true ΚΑΙ όταν η πληροφορία λείπει (`fero`
//                                                 απούσα) μέσα στην Α· ρητό LoadBearing = false → δεν είναι φέρον (μένει έξω)
//   IfcStair / IfcStairFlight / IfcRamp / IfcRampFlight → Σκάλες (ΧΩΡΙΣΤΗ κατηγορία, όχι παιδί του φέροντος)
//   οποιαδήποτε άλλη κλάση μέσα στην Α          → «Λοιπός φέρων» (φαίνεται, για να μη χάνεται στοιχείο)
// Η αποθηκευμένη κατάσταση παλιών χρηστών (κλειστές ομάδες) μεταφέρεται με `metanastefsiKleistes`.

export const PAIDIA = Object.freeze([
  { id: 'themelia', titlos: 'Θεμελιώσεις' },
  { id: 'ypostylomata', titlos: 'Υποστυλώματα' },
  { id: 'dokoi', titlos: 'Δοκοί' },
  { id: 'plakes', titlos: 'Πλάκες' },
  { id: 'toixomata', titlos: 'Τοιχώματα' },
  { id: 'senaz', titlos: 'Σενάζ και πρέκια' },
  { id: 'loipos', titlos: 'Λοιπός φέρων' },
]);
export const SKALES = Object.freeze({ id: 'skales', titlos: 'Σκάλες' });
export const OMADA_FEROUSA = 'A';
export const OMADA_SKALES = 'S';
export const ONOMA_SKALON = 'Σκάλες';
export const LEPTOMERIA_PAIDION = Object.freeze({ themelia: 'IfcFooting, IfcPile', ypostylomata: 'IfcColumn', dokoi: 'IfcBeam', plakes: 'IfcSlab', toixomata: 'IfcWall (LoadBearing)', senaz: 'IfcBeam / IfcMember (σενάζ, πρέκια)', loipos: 'λοιπές κλάσεις της Α', skales: 'IfcStair, IfcRamp' });

const KL = s => String(s || '').toUpperCase();
const THEMELIA = new Set(['IFCFOOTING', 'IFCPILE']);
const SKALES_KL = new Set(['IFCSTAIR', 'IFCSTAIRFLIGHT', 'IFCRAMP', 'IFCRAMPFLIGHT']);
const TOIXOI = new Set(['IFCWALL', 'IFCWALLSTANDARDCASE']);
const LY_SENAZ = 'ΣΕΝΑΖ_ΠΡΕΚΙΑ';

/**
 * Σε ποιο παιδί ανήκει ένα στοιχείο (feature { ifc, fero?, ly }) που το επίπεδό του είναι ΜΕΣΑ στην ομάδα Α:
 * 'themelia' | 'ypostylomata' | 'dokoi' | 'plakes' | 'toixomata' | 'senaz' | 'loipos' | 'skales' | null (δεν είναι φέρον).
 * `ly` = το επίπεδο του στοιχείου (προαιρετικό: αλλιώς f.ly).
 */
export function paidiStoixeiou(f, ly = f?.ly) {
  const k = KL(f?.ifc);
  if (!k) return 'loipos';
  if (SKALES_KL.has(k)) return 'skales';
  if (THEMELIA.has(k)) return 'themelia';
  if (k === 'IFCCOLUMN') return 'ypostylomata';
  if (k === 'IFCBEAM' || k === 'IFCMEMBER') return ly === LY_SENAZ ? 'senaz' : (k === 'IFCBEAM' ? 'dokoi' : 'loipos');
  if (k === 'IFCSLAB') return 'plakes';
  if (TOIXOI.has(k)) return f.fero === false ? null : 'toixomata';
  return 'loipos';
}

/**
 * Τα στοιχεία των ορατών ορόφων ανά παιδί. stoixeiaOrofon = [[orofos, feats[]]…], eiNaiA = ly → true αν το επίπεδο είναι στην
 * ομάδα Α. → { paidia: Map(id → [{orofos, id}]), skales: [{orofos, id}], exeiIfc }  (exeiIfc = έστω ένα στοιχείο της Α με κλάση IFC·
 * αλλιώς η σελίδα μένει στο παλιό μενού ανά επίπεδο, γιατί δεν υπάρχει πληροφορία για κατά κλάση ταξινόμηση).
 */
export function stoixeiaAnaPaidi(stoixeiaOrofon, eiNaiA, epipedo = f => (f && f.ly) || '—') {
  const paidia = new Map(PAIDIA.map(p => [p.id, []])), skales = [];
  let exeiIfc = false;
  for (const [orofos, feats] of stoixeiaOrofon || []) {
    (feats || []).forEach((f, id) => {
      const ly = epipedo(f);
      if (!eiNaiA(ly)) return;
      if (f?.ifc) exeiIfc = true;
      const p = paidiStoixeiou(f, ly);
      if (p === 'skales') skales.push({ orofos, id });
      else if (p) paidia.get(p).push({ orofos, id });
    });
  }
  return { paidia, skales, exeiIfc };
}

/** Τα παιδιά που έχουν στοιχεία, με τη σειρά PAIDIA → [{ id, titlos, stoixeia }]. */
export const paidiaMeStoixeia = (ana) => PAIDIA.map(p => ({ ...p, stoixeia: ana.paidia.get(p.id) || [] })).filter(p => p.stoixeia.length);

/** Τρι-κατάσταση γονέα από τις καταστάσεις των παιδιών ('true'|'false'|'mixed'). Κανένα παιδί → null. */
export function katastasiGoneas(katastaseis) {
  const k = [...katastaseis].filter(x => x != null);
  if (!k.length) return null;
  if (k.every(x => x === 'true')) return 'true';
  if (k.every(x => x === 'false')) return 'false';
  return 'mixed';
}

export const KLEIDI_ENIMEROSIS = 'v3.epipeda.foreas';
/**
 * Μετανάστευση της αποθηκευμένης κατάστασης (σύνολο κλειστών ομάδων): πριν, οι σκάλες ήταν μέσα στην Α. Αν η Α ήταν κλειστή,
 * κλείνει και η νέα ομάδα Σκάλες (ό,τι έβλεπε ο χρήστης μένει όπως ήταν)· γίνεται μία φορά (σημαία στην αποθήκη).
 * → { kleistes: Set, allakse: boolean }
 */
export function metanastefsiKleistes(kleistes, apothiki) {
  const s = new Set(kleistes);
  let ok = false;
  try { ok = apothiki?.getItem(KLEIDI_ENIMEROSIS) === '1'; } catch { /* χωρίς αποθήκη */ }
  if (ok) return { kleistes: s, allakse: false };
  if (s.has(OMADA_FEROUSA)) s.add(OMADA_SKALES);
  try { apothiki?.setItem(KLEIDI_ENIMEROSIS, '1'); } catch { /* μόνο για τη συνεδρία */ }
  return { kleistes: s, allakse: true };
}
