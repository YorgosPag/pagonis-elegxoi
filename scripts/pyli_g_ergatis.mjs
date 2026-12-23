// ΠΥΛΗ-Γ (#436, #446): η πύλη σε δικό της worker thread του egkriseis_telegram.mjs. Το κύριο νήμα μπλοκάρει για λεπτά
// σε spawnSync (firebase της γέφυρας θεμάτων, git / ανέβασμα του συγχρονισμού)· εδώ η πύλη έχει δικό της event loop
// και τρέχει κάθε 60'' ό,τι κι αν κάνει ο υπόλοιπος βρόχος. Το κλειδί έρχεται μόνο από τη μνήμη (workerData),
// ποτέ από αρχείο ή γραμμή εντολών. Ξεκινά μόνο από το egkriseis_telegram.mjs (κλείδωμα μίας διεργασίας εκεί).
import { join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { telegram } from './egkriseis_koina.mjs';
import { diavaseGrammiEkdosis } from './eidopoiiseis_anevasmatos.mjs';
import { ghPylis, mnimiPylisSeArxeio, vroxosPylis } from './pyli_g.mjs';

if (parentPort && workerData) {
  const { kleidi, chatId, fakelos } = workerData;
  const pelates = new Map();
  await vroxosPylis({
    gh: repo => pelates.get(repo) || pelates.set(repo, ghPylis(repo)).get(repo),
    tg: telegram(kleidi, undefined, { grammi: diavaseGrammiEkdosis }),
    chatId,
    mnimi: mnimiPylisSeArxeio(join(fakelos, 'pyli_g.json')),
    log: m => parentPort.postMessage({ log: m }),
  });
}
