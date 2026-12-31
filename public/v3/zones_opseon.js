// ΟΨ-ΧΡΩΜ-01: χρώμα σε ένα μέρος μιας όψης, χωρίς νέα γεωμετρία. Παράδειγμα: λευκή ζώνη στο μέτωπο εξώστη, σκούρο από κάτω.
// Δεδομένα, δίπλα στα χρώματα ανά στοιχείο: zones: {όροφος: {GlobalId: [{xroma, min, max, n}]}}.
//   xroma = θέση στη λίστα xromata · min, max = κουτί σε μ. στο σύστημα του IFC (z προς τα πάνω)
//   n = κάθετος της όψης, προαιρετική: μόνο όσες επιφάνειες κοιτούν προς ±n
// Το χρώμα διαλέγεται ανά pixel (ylika.js, valeZones). GlobalId, επιλογή, εμβαδά και ακμές μένουν ίδια.
import { gidLista } from './logiki.js';

const deiktis = ([x, y, z]) => [x, z, -y];   // IFC (z πάνω) → σκηνή (y πάνω)

/** Οι ζώνες ενός GlobalId σε όποιον όροφο κι αν είναι, ή null. */
export function zonesTou(zones, gid) {
  for (const o of Object.values(zones ?? {})) if (o && Object.hasOwn(o, gid)) return o[gid];
  return null;
}

/**
 * Οι ζώνες των στοιχείων ενός ορόφου, έτοιμες για τη GPU: [{id, thesi, min, max, n}] στο σύστημα της σκηνής.
 * @param feats τα στοιχεία του ορόφου · @param zones του αρχείου · @param isxyei (θέση στοιχείου, GlobalId) → μπαίνουν οι ζώνες του;
 */
export function zonesOrofou(feats, zones, isxyei = () => true) {
  if (!zones) return [];
  return (feats ?? []).flatMap((f, id) => {
    const gid = gidLista(f?.gid).find(g => zonesTou(zones, g));
    if (gid === undefined || !isxyei(id, gid)) return [];
    return zonesTou(zones, gid).map(z => {
      const a = deiktis(z.min), b = deiktis(z.max);
      return { id, thesi: z.xroma + 1, min: a.map((v, k) => Math.min(v, b[k])), max: a.map((v, k) => Math.max(v, b[k])), n: z.n ? deiktis(z.n) : [0, 0, 0] };
    });
  });
}
