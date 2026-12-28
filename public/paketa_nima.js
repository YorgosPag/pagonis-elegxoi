// Η σελίδα και ο worker των κομματιών του μοντέλου 3D (paketa_ergatis.js, ADR-0042). Κάθε κλήση δίνει null όταν ο worker λείπει ή δεν ξεκινά: τότε
// η αποκωδικοποίηση γίνεται όπως πριν, στο νήμα της σελίδας.

let ergatis, epomeno = 0;
const ekkremoun = new Map();
function nekros() { ergatis = null; for (const f of ekkremoun.values()) f({ ap: null }); ekkremoun.clear(); }
/** Μία εργασία στον worker. `orio` (ms): μετά από αυτό απαντά null. */
export function klisi(eidos, x, orio = 0) {
  if (ergatis === undefined) {
    try {
      ergatis = new Worker(new URL('./paketa_ergatis.js', import.meta.url), { type: 'module' });
      ergatis.onmessage = ({ data }) => { const f = ekkremoun.get(data.id); ekkremoun.delete(data.id); f?.(data); };
      ergatis.onerror = nekros;
    } catch { ergatis = null; }
  }
  if (!ergatis) return Promise.resolve(null);
  return new Promise((ok, oxi) => {
    const id = ++epomeno;
    ekkremoun.set(id, d => (d.sfalma ? oxi(new Error(d.sfalma)) : ok(d.ap)));
    if (orio) setTimeout(() => { if (ekkremoun.delete(id)) ok(null); }, orio);
    ergatis.postMessage({ id, eidos, x });
  });
}

/** Κείμενο της βάσης → {sha, u} | {sha, json} | null. */
export const apokodikopoiise = keimeno => klisi('apokodikopoiise', { keimeno });
