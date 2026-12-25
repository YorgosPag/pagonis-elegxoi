// Καμία χειροποίητη μελέτη (ADR-0002, απόφαση Γιώργου 25/12/2026): ανεβαίνει μόνο μελέτη που δηλώνει από ποιο IFC βγήκε.
// Η δήλωση είναι το paragogi.sha256_ifc (64 δεκαεξαδικά ψηφία). Τη μορφή την ελέγχει η ίδια συνάρτηση με τη σελίδα μελέτης.
import { sha256Egkyro } from '../public/v3/stroseis_meletis.js';

/** Γιατί η μελέτη δεν γίνεται δεκτή (κείμενο), ή null όταν δηλώνει έγκυρη πηγή IFC. */
export function aitiaArnisis(meleti) {
  const dilomeno = meleti?.paragogi?.sha256_ifc;
  if (dilomeno == null || (typeof dilomeno === 'string' && !dilomeno.trim())) return 'χειροποίητη, δεν δηλώνει πηγή IFC';
  return sha256Egkyro(dilomeno) ? null : 'το paragogi.sha256_ifc δεν είναι έγκυρο sha256';
}

/** Πετά ένα σφάλμα με όλες τις μελέτες χωρίς έγκυρη πηγή IFC. meletes: [{arxeio, meleti}]. Σε μία γραμμή, γιατί το
 *  αυτόματο ανέβασμα κρατά μόνο τις τελευταίες γραμμές του σφάλματος για την ειδοποίηση. */
export function apaitisePigiIfc(meletes) {
  const L = meletes.map(({ arxeio, meleti }) => [arxeio, aitiaArnisis(meleti)]).filter(([, a]) => a);
  if (!L.length) return;
  throw new Error(`Δεν ανέβηκε καμία μελέτη, η βάση μένει όπως είναι. Χωρίς έγκυρη πηγή IFC: ${
    L.map(([arxeio, a]) => `${arxeio} (${a})`).join(', ')}. Η μελέτη πρέπει να βγει από το IFC με την παραγωγή των μελετών.`);
}
