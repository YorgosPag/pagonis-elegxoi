// Ρυθμίσεις του υπολογιστή (ADR-0012, Twelve-Factor III «Config»): οι διαδρομές των έργων ΔΕΝ ζουν στο repo.
// Σειρά αναζήτησης:
//   1. PAGONIS_CONFIG (μεταβλητή περιβάλλοντος) = πλήρης διαδρομή αρχείου· ισχύει μόνο για τη ρίζα του κώδικα,
//      ώστε ένα τεστ με δική του ρίζα να μη διαβάσει ποτέ τις αληθινές ρυθμίσεις.
//   2. <ρίζα>/config.local.json (τοπικό, στο .gitignore).
//   3. <ρίζα>/config.json (παλιό όνομα, επίσης στο .gitignore).
// Πρότυπο με την ίδια δομή και ψεύτικες διαδρομές: config.example.json.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RIZA_KODIKA = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const TOPIKO = 'config.local.json';
export const PALIO = 'config.json';
export const PROTYPO = 'config.example.json';

/** Η διαδρομή του αρχείου ρυθμίσεων για τη ρίζα `riza` (υπάρχει ή όχι). */
export function diadromiConfig(riza = RIZA_KODIKA, env = process.env) {
  if (env.PAGONIS_CONFIG && resolve(riza) === RIZA_KODIKA) return resolve(env.PAGONIS_CONFIG);
  const topiko = join(riza, TOPIKO);
  return existsSync(topiko) || !existsSync(join(riza, PALIO)) ? topiko : join(riza, PALIO);
}

/** Οι ρυθμίσεις (αντικείμενο). Λείπει το αρχείο → καθαρό μήνυμα που παραπέμπει στο πρότυπο. Χαλασμένο JSON → το σφάλμα του JSON. */
export function diavaseConfig(riza = RIZA_KODIKA, env = process.env) {
  const p = diadromiConfig(riza, env);
  let keimeno;
  try { keimeno = readFileSync(p, 'utf8'); } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    throw new Error(`λείπει το αρχείο ρυθμίσεων ${p}: αντίγραψε το ${PROTYPO} σε ${TOPIKO} και βάλε τις διαδρομές του υπολογιστή σου, ή όρισε το PAGONIS_CONFIG (ADR-0012)`);
  }
  return JSON.parse(keimeno);
}
