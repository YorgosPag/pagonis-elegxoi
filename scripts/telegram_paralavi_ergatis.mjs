// TG-ΚΟΥΜΠΙΑ-01 (#545): ο δέκτης των πατημάτων (telegram_paralavi.mjs) σε δικό του worker thread του egkriseis_telegram.mjs,
// ώστε κάθε πάτημα να παίρνει απάντηση σε δευτερόλεπτα, όσο κι αν μπλοκάρει το κύριο νήμα σε spawnSync.
// Το κλειδί έρχεται μόνο από τη μνήμη (workerData), ποτέ από αρχείο ή γραμμή εντολών. Ξεκινά μόνο από το
// egkriseis_telegram.mjs (κλείδωμα μίας διεργασίας εκεί: ένας μόνο getUpdates κάθε φορά). Δεν εισάγει ποτέ το
// egkriseis_telegram.mjs (το process.argv του worker είναι της διεργασίας: θα ξεκινούσε δεύτερο bot).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { telegram } from './egkriseis_koina.mjs';
import { diavaseGrammiEkdosis } from './eidopoiiseis_anevasmatos.mjs';
import { meKatagrafi, mitrooSeArxeio } from './telegram_minymata.mjs';
import { ekkremiSeArxeio, ghGrigoro, vroxosParalavis } from './telegram_paralavi.mjs';

if (parentPort && workerData) {
  const { kleidi, chatId, fakelos } = workerData;
  const log = m => parentPort.postMessage({ log: m });
  const fOffset = join(fakelos, 'egkriseis_offset.json');
  const diavaseOffset = () => { try { return JSON.parse(readFileSync(fOffset, 'utf8')).offset || 0; } catch { return 0; } };
  const pelates = new Map();
  const mitroo = mitrooSeArxeio(join(fakelos, 'telegram_minymata.json'));
  await vroxosParalavis({
    chatId,
    tg: meKatagrafi(telegram(kleidi, undefined, { grammi: diavaseGrammiEkdosis }), mitroo, log),
    // γρήγορη ανάγνωση, χωρίς επανάληψη: η απάντηση πρέπει να φύγει πριν από τα ~15'' του Telegram
    gh: repo => pelates.get(repo) || pelates.set(repo, ghGrigoro(repo)).get(repo),
    mitroo,
    log,
    offset: diavaseOffset(),
    ekkremi: ekkremiSeArxeio(join(fakelos, 'telegram_ekkremi.json'), diavaseOffset),
    proothise: update => parentPort.postMessage({ update }),
  });
}
