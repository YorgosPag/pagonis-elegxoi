// 3D-ΕΛΑΦ-03: ο worker των βαριών υπολογισμών του ανοίγματος. Τον ξεκινά το akmes_fonto.js· οι δουλειές ζουν στο akmes_ergasies.js.
import { buffers, ergasies } from './akmes_ergasies.js';

const E = ergasies();
self.onmessage = ({ data: { id, eidos, x } }) => {
  try {
    const g = E[eidos](x);
    let v; do v = g.next(); while (!v.done);
    // οι ακμές που κρατά ο worker (kratise) δεν είναι μέσα στο αποτέλεσμα: το enoseAkmes φτιάχνει νέους πίνακες
    self.postMessage({ id, ap: v.value }, [...buffers(v.value)]);
  } catch (e) { self.postMessage({ id, sfalma: String(e?.message || e) }); }
};
