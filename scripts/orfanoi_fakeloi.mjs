// Οι προσωρινοί φάκελοι του mePrososrino (koina.mjs) σβήνονται από την ίδια τη διεργασία. Αν τη σκοτώσει το χρονικό όριο μένουν, και ενός μοντέλου πιάνει
// πάνω από 100 MB. Τους σβήνει ο επόμενος γύρος (sygxronismos.mjs). Η διεργασία τους είναι στο όνομα: elegxoi-<pid>-<τυχαίο>.
import { lstatSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const prothemaPrososrinou = (pid = process.pid) => `elegxoi-${pid}-`;
const ONOMA = /^elegxoi-(?:(\d+)-)?[A-Za-z0-9]{6}$/;   // χωρίς pid: από παλιότερο κώδικα, κρίνεται μόνο από την ηλικία

/** Υπάρχει η διεργασία; Κάθε απάντηση εκτός από «δεν υπάρχει» μετρά ως ναι: καλύτερα να μείνει ένας φάκελος παρά να σβηστεί ζωντανός. */
export function zeiDiergasia(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code !== 'ESRCH'; }
}

/** Σβήνει όσους δεν άλλαξαν για orioMs και δεν ανήκουν σε ζωντανή διεργασία. Δεν πετά ποτέ σφάλμα. → { svistikan: [ονόματα], emeinan: [«όνομα: αιτία»] } */
export function svisePalious(orioMs, { riza = tmpdir(), tora = Date.now(), zei = zeiDiergasia, svise = f => rmSync(f, { recursive: true, force: true }) } = {}) {
  const svistikan = [], emeinan = [];
  let onomata = [];
  try { onomata = readdirSync(riza); } catch (e) { emeinan.push(`${riza}: ${e.message}`); }
  for (const onoma of onomata) {
    const m = ONOMA.exec(onoma);
    if (!m) continue;
    try {
      const s = lstatSync(join(riza, onoma));
      if (!s.isDirectory() || tora - s.mtimeMs <= orioMs || (m[1] && zei(Number(m[1])))) continue;
      svise(join(riza, onoma));
      svistikan.push(onoma);
    } catch (e) { emeinan.push(`${onoma}: ${e.message}`); }
  }
  return { svistikan, emeinan };
}
