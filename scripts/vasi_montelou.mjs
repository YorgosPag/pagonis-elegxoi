// Η βάση /montela/<έργο> μέσα από το Firebase CLI, για το ανέβασμα του μοντέλου (montela.mjs) και του πρόχειρου (proxeiro.mjs).
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { firebase } from './koina.mjs';

/** Αρχεία ανταλλαγής στον προσωρινό φάκελο f. Οι διαδρομές είναι κάτω από το έργο. */
export function vasiErgou(ergo, f) {
  const riza = `/montela/${ergo}`, pano = join(f, 'pano.json'), kato = join(f, 'kato.json');
  const fere = (d, ...epiloges) => { firebase(['database:get', `${riza}/${d}`, ...epiloges, '--output', kato]); return JSON.parse(readFileSync(kato, 'utf8')); };
  /** Όπως η diavase, σε δικό της νήμα: κάθε ανάγνωση είναι ξεχωριστή εκτέλεση του CLI, άρα οι ανεξάρτητες τρέχουν μαζί. */
  const diavaseMazi = d => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { anagnosi: d, ergo, f: mkdtempSync(join(f, 'nima-')) } });
    w.once('message', ok); w.once('error', no);
    w.once('exit', k => no(new Error(`η ανάγνωση του ${d} σταμάτησε (κωδικός ${k})`)));   // μετά το μήνυμα δεν κάνει τίποτα
  });
  const grapse = (entoli, d, timi) => { writeFileSync(pano, JSON.stringify(timi), 'utf8'); firebase([entoli, d, pano, '--force']); };
  return {
    diavase: d => fere(d), diavaseMazi, kleidia: d => Object.keys(fere(d, '--shallow') ?? {}),
    orise: (d, timi) => grapse('database:set', `${riza}/${d}`, timi), enimerose: allages => grapse('database:update', riza, allages),
  };
}

if (!isMainThread && workerData?.anagnosi) parentPort.postMessage(vasiErgou(workerData.ergo, workerData.f).diavase(workerData.anagnosi));
