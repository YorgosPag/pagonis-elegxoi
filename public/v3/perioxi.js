// ΘΕΜ-01 (#61), φάση 3β: ΠΕΡΙΟΧΗ / πολλαπλά στοιχεία για θέμα διόρθωσης.
// Καθαρή λογική (χωρίς DOM, three.js ή καθολικά): από ένα κουτί περιοχής (σε άξονες 3D, Y πάνω) βγαίνουν
//   · τα στοιχεία που μπαίνουν στο θέμα (IfcGuid, χωρίς διπλά)·
//   · τα 6 επίπεδα τομής της περιοχής, σε μορφή BCF ClippingPlane (Location + Direction προς το κομμένο μέρος),
//     σε άξονες IFC (Z πάνω), μέσα στο όριο των 8 επιπέδων του BCF.
// Ο καλών δίνει τα κουτιά των στοιχείων του μοντέλου: [{gid, min:[x,y,z], max:[x,y,z]}] (gid: GlobalId ή λίστα, όπως #46).
import { epipedaBcf, epipedaKoutiou, gidLista, ORIO_BCF } from './logiki.js';

const ORIO_EPIPEDON = 8;
const arithmoi3 = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** Κουτί περιοχής από δύο γωνίες (με όποια σειρά): {min, max} ή null αν δεν είναι έγκυρο ή έχει μηδενικό όγκο. */
export function kouti(a, b) {
  if (!arithmoi3(a) || !arithmoi3(b)) return null;
  const min = a.map((v, i) => Math.min(v, b[i])), max = a.map((v, i) => Math.max(v, b[i]));
  return min.every((v, i) => max[i] > v) ? { min, max } : null;
}

/**
 * Ποια στοιχεία «ανήκουν» στην περιοχή. tropos: 'mesa' (ολόκληρο το κουτί του στοιχείου μέσα, όπως το window του Revit)
 * ή 'temnei' (αρκεί να τέμνεται, όπως το crossing). Επιστρέφει IfcGuid χωρίς διπλά, με τη σειρά που βρέθηκαν.
 * @returns {{gid: string[], plithos: number, pano_apo_orio: boolean}} pano_apo_orio = πάνω από το όριο του BCF (ORIO_BCF), κόβεται
 */
export function stoixeiaPerioxis(stoixeia, perioxi, tropos = 'mesa') {
  const k = perioxi && kouti(perioxi.min, perioxi.max);
  const lista = [], eide = new Set();
  if (k && Array.isArray(stoixeia)) {
    for (const s of stoixeia) {
      if (!s || !arithmoi3(s.min) || !arithmoi3(s.max)) continue;
      const mesa = tropos === 'temnei'
        ? s.min.every((v, i) => v <= k.max[i] && s.max[i] >= k.min[i])
        : s.min.every((v, i) => v >= k.min[i] && s.max[i] <= k.max[i]);
      if (!mesa) continue;
      for (const g of gidLista(s.gid)) if (!eide.has(g)) { eide.add(g); lista.push(g); }
    }
  }
  return { gid: lista.slice(0, ORIO_BCF), plithos: lista.length, pano_apo_orio: lista.length > ORIO_BCF };
}

/** Τα 6 επίπεδα της περιοχής στη μορφή του viewer ({location, direction} σε άξονες 3D· direction = προς το κομμένο μέρος). */
export function epipedaPerioxis(perioxi) {
  const k = perioxi && kouti(perioxi.min, perioxi.max);
  if (!k) return [];
  const kentro = k.min.map((v, i) => (v + k.max[i]) / 2);
  return epipedaKoutiou(k.min, k.max).map(({ n, c }) => {
    const ax = n.findIndex(v => v !== 0), thesi = kentro.slice();
    thesi[ax] = n[ax] > 0 ? -c : c; // n·p + c = 0 πάνω στον άξονα του επιπέδου
    return { location: thesi.map(v => v + 0), direction: n.map(v => (v === 0 ? 0 : -v)) };
  });
}

/** Τα ίδια επίπεδα ως BCF clipping_planes (άξονες IFC), έτοιμα για το πεδίο `bcf` μιας όψης· [] αν η περιοχή δεν είναι έγκυρη. */
export function bcfEpipedaPerioxis(perioxi) {
  const pl = epipedaBcf(epipedaPerioxis(perioxi));
  return pl.length <= ORIO_EPIPEDON ? pl : [];
}

/** Η περιοχή ενός θέματος για τη λίστα: «Περιοχή: 12 στοιχεία» (ή προειδοποίηση πάνω από το όριο). */
export function perigrafiPerioxis(apotelesma) {
  if (!apotelesma || !apotelesma.plithos) return 'Περιοχή: κανένα στοιχείο';
  const base = `Περιοχή: ${apotelesma.plithos} ${apotelesma.plithos === 1 ? 'στοιχείο' : 'στοιχεία'}`;
  return apotelesma.pano_apo_orio ? `${base} (στο θέμα μπαίνουν τα πρώτα ${ORIO_BCF})` : base;
}
