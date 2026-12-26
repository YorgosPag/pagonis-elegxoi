// ΠΥΛΗ-Γ: η πύλη σε δικό της worker thread του egkriseis_telegram.mjs. Το κύριο νήμα μπλοκάρει για λεπτά
// σε spawnSync (firebase της γέφυρας θεμάτων, git / ανέβασμα του συγχρονισμού)· εδώ η πύλη έχει δικό της event loop
// και τρέχει κάθε 60'' ό,τι κι αν κάνει ο υπόλοιπος βρόχος. Το κλειδί έρχεται μόνο από τη μνήμη (workerData),
// ποτέ από αρχείο ή γραμμή εντολών. Ξεκινά μόνο από το egkriseis_telegram.mjs (κλείδωμα μίας διεργασίας εκεί).
import { join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { mnimiAnamononSeArxeio } from './egkriseis_anamoni.mjs';
import { telegram } from './egkriseis_koina.mjs';
import { diavaseGrammiEkdosis } from './eidopoiiseis_anevasmatos.mjs';
import { metraLixeis } from './fylakas_lixeon.mjs';
import { trexeAsync } from './gh_async.mjs';
import { ghPylis, mnimiPylisSeArxeio, vroxosPylis } from './pyli_g.mjs';
import { meKatagrafi, mitrooSeArxeio } from './telegram_minymata.mjs';

if (parentPort && workerData) {
  const { kleidi, chatId, fakelos } = workerData;
  const pelates = new Map();
  const log = m => parentPort.postMessage({ log: m });
  const trexe = metraLixeis(trexeAsync, lixi => parentPort.postMessage({ lixi }));
  // TG-ΚΟΥΜΠΙΑ-01: τα μηνύματα με κουμπιά καταγράφονται· όταν το PR μπει ή κλείσει, η πύλη τα ενημερώνει
  const minymata = mitrooSeArxeio(join(fakelos, 'telegram_minymata.json'));
  await vroxosPylis({
    gh: repo => pelates.get(repo) || pelates.set(repo, ghPylis(repo, trexe)).get(repo),
    tg: meKatagrafi(telegram(kleidi, undefined, { grammi: diavaseGrammiEkdosis }), minymata, log),
    chatId,
    mnimi: mnimiPylisSeArxeio(join(fakelos, 'pyli_g.json')),
    minymata,
    anamones: mnimiAnamononSeArxeio(join(fakelos, 'egkriseis_anamoni.json')),   // ΠΥΛΗ-08: μόνο ανάγνωση
    log,
  });
}
