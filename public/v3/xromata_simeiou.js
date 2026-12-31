// Χρώματα στο σημείο της αλλαγής (ADR-0044), μαζί με τα XROMATA_ALLAGON του xromata_allagon.js. Σχεδιαστική επιλογή: ο απαλός και ο
// έντονος τόνος διαφέρουν στη φωτεινότητα, όχι μόνο στην απόχρωση, και το σημείο έχει και περίγραμμα.
import { PERIGRAMMA_ALLAGIS, XROMATA_ALLAGON } from './xromata_allagon.js';

const [, EFYGE, ENTONO, APALO = ENTONO] = XROMATA_ALLAGON;
/** Το στοιχείο που άλλαξε, και το σημείο του. */
export const XROMATA_SIMEIOU = Object.freeze({ stoixeio: APALO, neo: ENTONO, efyge: EFYGE, perigramma: PERIGRAMMA_ALLAGIS });
export const ADIAFANEIA_EFYGE = 0.45;
/** Θέση του απαλού τόνου στο χρώμα αλλαγής του shader. */
export const THESI_APALO = 4;
