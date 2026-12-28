// Worker των κομματιών του μοντέλου 3D: base64 και αποσυμπίεση έξω από το νήμα της σελίδας. Τον ξεκινά το paketa_nima.js.
import { apokodikopoiise } from './paketa_ergasies.js';

const E = { apokodikopoiise: x => apokodikopoiise(x.keimeno) };
self.onmessage = async ({ data: { id, eidos, x, t } }) => {
  const tora = () => performance.timeOrigin + performance.now(), arxi = tora();
  try {
    const ap = await E[eidos](x);
    self.postMessage({ id, ap, xronoi: { t, arxi, telos: tora() } }, ap?.u ? [ap.u.buffer] : []);
  } catch (e) { self.postMessage({ id, sfalma: String(e?.message || e) }); }
};
