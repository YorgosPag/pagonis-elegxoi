// ΙΔΙΟΤ-ΔΙΚΤ-01 (ADR-0031): ποια στοιχεία ήρθαν με συνοδό πακέτο (δίκτυα, εκσκαφές, έδαφος), ανά GlobalId.
// Το pyrinas.js δηλώνει κάθε συνοδό πακέτο που φορτώνει, το idiotites_paketou.js το διαβάζει. Χωριστό αρχείο, ώστε η σελίδα
// μελέτης, που έχει μόνο το pyrinas.js, να μη φορτώνει τα ονόματα ιδιοτήτων. Χωρίς DOM.
import { gidLista } from './logiki.js';

const paketa = new Map();   // id πακέτου → {feats, kata: Map gid → feature, ή null ώσπου να ζητηθεί}

/** Δηλώνει τα στοιχεία ενός συνοδού πακέτου. Νέα φόρτωση του ίδιου πακέτου αντικαθιστά την παλιά. */
export function dilosePaketo(id, feats) { paketa.set(String(id), { feats: Array.isArray(feats) ? feats : [], kata: null }); }

/** Το στοιχείο ενός φορτωμένου συνοδού πακέτου → {paketo, stoixeio} ή null. */
export function stoixeioPaketou(gid) {
  for (const [paketo, p] of paketa) {
    p.kata ??= new Map(p.feats.flatMap(f => gidLista(f?.gid).map(g => [g, f])));
    if (p.kata.has(gid)) return { paketo, stoixeio: p.kata.get(gid) };
  }
  return null;
}
