// Worker των κομματιών του μοντέλου 3D: base64 και αποσυμπίεση έξω από το νήμα της σελίδας. Τον ξεκινά το paketa_nima.js.
import { apokodikopoiise } from './paketa_ergasies.js';

const E = { apokodikopoiise: x => apokodikopoiise(x.keimeno) };
// η τοπική μνήμη έρχεται με την πρώτη της εργασία: όσο είναι κλειστή δεν φορτώνεται τίποτα
let mnimi;
const ergasiaMnimis = async eidos => (await (mnimi ??= import('./paketa_mnimi.js').then(m => m.ergasiesMnimis(m.apothikiIndexedDB('pagonis-montelo-3d')))))[eidos];
self.onmessage = async ({ data: { id, eidos, x, t } }) => {
  const tora = () => performance.timeOrigin + performance.now(), arxi = tora();
  try {
    const ap = await (E[eidos] ?? await ergasiaMnimis(eidos))(x);
    self.postMessage({ id, ap, xronoi: { t, arxi, telos: tora() } }, ap?.u ? [ap.u.buffer] : []);
  } catch (e) { self.postMessage({ id, sfalma: String(e?.message || e) }); }
};
