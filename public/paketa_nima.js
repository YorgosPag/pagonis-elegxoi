// Η σελίδα και ο worker των κομματιών του μοντέλου 3D (paketa_ergatis.js, ADR-0042). Κάθε κλήση δίνει null όταν ο worker λείπει ή δεν ξεκινά: τότε
// η αποκωδικοποίηση γίνεται όπως πριν, στο νήμα της σελίδας.

let ergatis, epomeno = 0;
const ekkremoun = new Map();
const tora = () => performance.timeOrigin + performance.now();
// για το ?xronoi=1: αναμονή ώσπου να πιάσει ο worker την εργασία, δουλειά του, και αναμονή ώσπου να διαβάσει η σελίδα την απάντηση
function xronosErgasias({ xronoi: x }) {
  if (x) performance.mark(`anoigma:worker: αναμονή ${Math.round(x.arxi - x.t)} ms, δουλειά ${Math.round(x.telos - x.arxi)} ms, επιστροφή ${Math.round(tora() - x.telos)} ms`);
}
function nekros() { ergatis = null; for (const f of ekkremoun.values()) f({ ap: null }); ekkremoun.clear(); }
/** Ξεκινά τον worker πριν τον χρειαστεί κομμάτι: το ξεκίνημά του είναι δύο αρχεία και ένα νέο νήμα. */
export function etoimase() {
  if (ergatis === undefined) {
    try {
      ergatis = new Worker(new URL('./paketa_ergatis.js', import.meta.url), { type: 'module' });
      ergatis.onmessage = ({ data }) => { const f = ekkremoun.get(data.id); ekkremoun.delete(data.id); xronosErgasias(data); f?.(data); };
      ergatis.onerror = nekros;
    } catch { ergatis = null; }
  }
}
/** Μία εργασία στον worker. `orio` (ms): μετά από αυτό απαντά null. */
export function klisi(eidos, x, orio = 0) {
  etoimase();
  if (!ergatis) return Promise.resolve(null);
  return new Promise((ok, oxi) => {
    const id = ++epomeno;
    ekkremoun.set(id, d => (d.sfalma ? oxi(new Error(d.sfalma)) : ok(d.ap)));
    if (orio) setTimeout(() => { if (ekkremoun.delete(id)) ok(null); }, orio);
    ergatis.postMessage({ id, eidos, x, t: tora() });
  });
}

/** Κείμενο της βάσης → {sha, u} | {sha, json} | null. */
export const apokodikopoiise = keimeno => klisi('apokodikopoiise', { keimeno });
