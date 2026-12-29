// Η βάση /montela/<έργο> μέσα από το Firebase CLI, για το ανέβασμα του μοντέλου (montela.mjs) και του πρόχειρου (proxeiro.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { firebaseAsygxrona } from './ektelesi_asygxrona.mjs';
import { firebase } from './koina.mjs';

/** Αρχεία ανταλλαγής στον προσωρινό φάκελο f. Οι διαδρομές είναι κάτω από το έργο. */
export function vasiErgou(ergo, f) {
  const riza = `/montela/${ergo}`, pano = join(f, 'pano.json'), kato = join(f, 'kato.json');
  const fere = (d, ...epiloges) => { firebase(['database:get', `${riza}/${d}`, ...epiloges, '--output', kato]); return JSON.parse(readFileSync(kato, 'utf8')); };
  let n = 0;
  /** Όπως η diavase, χωρίς να περιμένει: κάθε ανάγνωση είναι ξεχωριστή εκκίνηση του CLI, άρα οι ανεξάρτητες τρέχουν μαζί. Δικό της αρχείο. */
  const diavaseMazi = async d => {
    const p = join(f, `kato_${++n}.json`);
    await firebaseAsygxrona(['database:get', `${riza}/${d}`, '--output', p]);
    return JSON.parse(readFileSync(p, 'utf8'));
  };
  const grapse = (entoli, d, timi) => { writeFileSync(pano, JSON.stringify(timi), 'utf8'); firebase([entoli, d, pano, '--force']); };
  return {
    diavase: d => fere(d), diavaseMazi, kleidia: d => Object.keys(fere(d, '--shallow') ?? {}),
    orise: (d, timi) => grapse('database:set', `${riza}/${d}`, timi), enimerose: allages => grapse('database:update', riza, allages),
  };
}
