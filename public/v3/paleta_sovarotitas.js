// ΣΥΓΚΡ-01 (#557): ΚΟΙΝΗ παλέτα σοβαρότητας ευρημάτων του v3. Μία πηγή για τη λίστα «Έλεγχος επίπλωσης» της μελέτης,
// την επισήμανση στο 3D και ό,τι άλλο δείχνει ευρήματα (καμία σκληροκωδικευμένη τιμή στις σελίδες).
// Σοβαρότητα όπως στο themata.js (BCF Priority): Σύγκρουση = Κρίσιμο (κόκκινο), Προσοχή = Σημαντικό (πορτοκαλί),
// Θέμα μοντέλου = Μικρό (κίτρινο-ώχρα), όπως οι βαθμίδες χρώματος ανά σοβαρότητα του Solibri / BIMcollab.
// Κάθε χρώμα κειμένου έχει ζεύγος για ανοιχτό και σκοτεινό θέμα (CSS light-dark()), με αντίθεση ≥ 4.5:1 (WCAG 2.2, 1.4.3).
// Τα δύο στοιχεία μιας σύγκρουσης παίρνουν κόκκινο / μπλε (Navisworks Clash Detective: «Item 1 / Item 2» με διαφορετικό
// χρώμα· μπλε αντί για πράσινο ώστε να ξεχωρίζουν και με δυσχρωματοψία κόκκινου-πράσινου).
import { SOVAROTITES, apoEidos } from './themata.js';

/** Σοβαρότητα → { fos: χρώμα σε ανοιχτό θέμα, skotadi: σε σκοτεινό, gemisma: χρώμα του 3D (hex αριθμός) }. */
export const PALETA_SOVAROTITAS = Object.freeze({
  'Κρίσιμο': Object.freeze({ fos: '#b71c1c', skotadi: '#ff8a80', gemisma: 0xe53935 }),
  'Σημαντικό': Object.freeze({ fos: '#a14600', skotadi: '#ffb74d', gemisma: 0xfb8c00 }),
  'Μικρό': Object.freeze({ fos: '#7a5c00', skotadi: '#ffe082', gemisma: 0xfdd835 }),
});

/** Χρώματα της επισήμανσης στο 3D: στοιχείο Α, στοιχείο Β, δείκτης του σημείου και το περίγραμμά του. */
export const XROMATA_SYGKROUSIS = Object.freeze({ a: 0xe53935, b: 0x1e88e5, deiktis: 0xffd600, perigramma: 0x212121 });

/** Το όνομα της μεταβλητής CSS μιας σοβαρότητας: --v3-sov-0 (Κρίσιμο), --v3-sov-1, --v3-sov-2. */
export const metavlitiCss = s => `--v3-sov-${SOVAROTITES.indexOf(s)}`;

/** Τιμή CSS για το χρώμα κειμένου μιας σοβαρότητας: light-dark(ανοιχτό, σκοτεινό). null αν είναι άγνωστη. */
export function cssSovarotitas(s) {
  const p = PALETA_SOVAROTITAS[s];
  return p ? `light-dark(${p.fos},${p.skotadi})` : null;
}

/** Όλες οι μεταβλητές CSS της παλέτας σε ένα κείμενο («--v3-sov-0:light-dark(…);…»), για στυλ της σελίδας. */
export const cssPaletas = () => SOVAROTITES.map(s => `${metavlitiCss(s)}:${cssSovarotitas(s)}`).join(';');

/** Είδος ευρήματος (ΣΥΓΚΡΟΥΣΗ / ΠΡΟΣΟΧΗ / ΘΕΜΑ, όπως στο themata.apoEidos) → { sovarotita, typos, css, gemisma } ή null. */
export function xromaEidous(eidos) {
  const a = apoEidos(eidos);
  if (!a) return null;
  return { ...a, css: cssSovarotitas(a.sovarotita), gemisma: PALETA_SOVAROTITAS[a.sovarotita].gemisma };
}

/** Χρώμα του στοιχείου με σειρά i σε μια σύγκρουση: 0 = Α (κόκκινο), 1 = Β (μπλε), μετά εναλλάξ. */
export const xromaStoixeiou = i => (i % 2 ? XROMATA_SYGKROUSIS.b : XROMATA_SYGKROUSIS.a);
