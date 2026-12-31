// TG-ΤΑΧ-01: η γέφυρα θεμάτων σε δικό της worker thread του egkriseis_telegram.mjs, όπως η πύλη (pyli_g_ergatis.mjs).
// Οι κλήσεις του Firebase CLI της γέφυρας (spawnSync, ≈7'' η καθεμία) μπλοκάρουν μόνο αυτό το νήμα· εγκρίσεις, merge και
// συγχρονισμός του φακέλου στο κύριο νήμα δεν τις περιμένουν. Το κλειδί έρχεται μόνο από τη μνήμη (workerData), ποτέ από
// αρχείο ή γραμμή εντολών. Ξεκινά μόνο από το egkriseis_telegram.mjs (κλείδωμα μίας διεργασίας εκεί)· σφάλμα εδώ δεν
// ρίχνει το bot: ο βρόχος του ξανατρέχει τη γέφυρα μόνος του όσο ο worker δεν ζει.
import { spawnSync } from 'node:child_process';
import { parentPort, workerData } from 'node:worker_threads';
import { telegram } from './egkriseis_koina.mjs';
import { diavaseGrammiEkdosis } from './eidopoiiseis_anevasmatos.mjs';
import { metraLixeis } from './fylakas_lixeon.mjs';
import { ergaApoConfig, fylakasSfalmatonGefyras, ghThemata, mnimiSeArxeio, vasiFirebase, vroxosGefyras } from './gefyra_thematon.mjs';

if (parentPort && workerData) {
  const { kleidi, chatId, dosi, sfalmata } = workerData;
  const log = m => parentPort.postMessage({ log: m });
  const trexe = metraLixeis(spawnSync, lixi => parentPort.postMessage({ lixi }));
  const tg = telegram(kleidi, undefined, { grammi: diavaseGrammiEkdosis });
  const steile = text => tg('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true });
  await vroxosGefyras({
    gefyra: { vasi: vasiFirebase(undefined, { log }), gh: ghThemata(undefined, trexe), steile, mnimi: mnimiSeArxeio(), log, dosi },
    erga: () => ergaApoConfig(),
    fylakas: fylakasSfalmatonGefyras({ N: sfalmata, steile, log }),
    log,
  });
}
