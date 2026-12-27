// 3D-ΕΛΑΦ-03: η ομαλή σκίαση των καμπυλών (3D-ΑΚΜ-02) με τον υπολογισμό στην ουρά του φόντου (akmes_fonto.js). Ίδιο αποτέλεσμα με το
// ylika.ouraOmalis· στο νήμα της σελίδας μένει μόνο η αντιγραφή των κορυφών.
import { stoKleisto } from './arthroseis.js';
import { efarmoseOmali, eisodosOmalis } from './omali_efarmogi.js';
import { cacheKampylon } from './ylika.js';

/** iremia(): περιμένει όσο ο χρήστης κουνά την κάμερα (τα νέα buffers και ο shader θα έριχναν τα καρέ).
 *  @returns {{telos: Promise<boolean>, akyrosi(): void, allages: number}}  όπως το ylika.ouraOmalis */
export function ouraOmalisFonto(plegmata, { fonto, energo = () => {}, iremia = async () => {} }) {
  let akyro = false, allages = 0, teleiose;
  const telos = new Promise(r => { teleiose = r; });
  const ena = async o => {
    const g = o.geometry, cache = cacheKampylon(g);
    let p = null, ix = null;
    const r = await fonto.vale('omali', () => {
      if (akyro || cache.maska === null) return null;
      p = g.getAttribute('position'); ix = g.index;
      const x = stoKleisto(o, () => eisodosOmalis(g));   // κουρτίνα που ξεκίνησε τυλιγμένη: από την κλειστή της μορφή
      return { ...x, deiktes: x.deiktes.slice(), maska: cache.maska?.slice() };
    });
    if (akyro || !r) return;
    cache.maska ??= r.maska;
    if (!r.ap) return;
    await iremia();
    if (akyro) return;
    if (g.getAttribute('position') !== p || g.index !== ix) return;   // άλλαξε η ίδια η γεωμετρία στο μεταξύ: μένει η επίπεδη σκίαση
    stoKleisto(o, () => efarmoseOmali(g, r.ap));
    o.userData.omalo = true;
    for (const m of [o.userData.vasiko, o.userData.realistiko]) if (m) { m.flatShading = false; m.needsUpdate = true; }
    allages++; energo(o);
  };
  Promise.all(plegmata.map(o => ena(o).catch(e => console.warn('[v3] ομαλή σκίαση:', e?.message || e)))).then(() => teleiose(!akyro));
  return { telos, akyrosi() { akyro = true; teleiose(false); }, get allages() { return allages; } };
}
