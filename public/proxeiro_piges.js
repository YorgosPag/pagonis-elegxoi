// Οι πηγές του μοντέλου 3D μαζί με το πρόχειρο (ADR-0044). Τυλίγει το montela_piges.js: το ευρετήριο αποκτά τη συνάρτηση `proxeiro()`, που
// διαβάζει το πρόχειρο της βάσης. Την καλεί ο προβολέας (v3/proxeiro_3d.js) όταν ανοίξει το 3D: ως τότε δεν διαβάζεται τίποτα.
// Παλιό, μισό ή άγνωστο πρόχειρο: η σελίδα δείχνει μόνο την εγκεκριμένη έκδοση, χωρίς μήνυμα.
import { KLEIDI_PAKETOU, KLEIDI_PROXEIROU, proxeiroPouIsxyei } from './proxeiro_sxima.js';

const PROTHEMA = 'prox_';

/** @returns {{index: () => Promise<object|null>, pigi: (id: string) => Promise<object>}} όπως του pigesMontelou */
export function meProxeiro(piges, { db, ref, get, ergo }) {
  const riza = `montela/${ergo}/${KLEIDI_PROXEIROU}`;
  const keimeno = async d => { const s = await get(ref(db, `${riza}/${d}`)); return s.exists() ? s.val() : null; };
  const kommati = async k => {
    const [t, { aposympiese }] = await Promise.all([keimeno(`k/k_${k}`), import('./gz_vasis.js')]);
    if (t === null) throw new Error(`το πρόχειρο δεν έχει το κομμάτι ${k}`);
    return aposympiese(JSON.parse(t));
  };
  /** Ό,τι προσθέτει το πρόχειρο στο ευρετήριο, ή null όταν δεν υπάρχει πρόχειρο που ισχύει. Ποτέ σφάλμα. */
  async function proxeiro(idx) {
    try {
      const t = await keimeno('info'), info = t === null ? null : proxeiroPouIsxyei(t, idx.pigi);
      return info && await (await import('./v3/proxeiro_euretirio.js')).prosthikiProxeirou(idx, info, kommati, PROTHEMA, KLEIDI_PAKETOU);
    } catch (e) {
      console.warn('Το πρόχειρο 3D δεν φορτώθηκε:', e?.message || e);
      return null;
    }
  }
  return {
    async index() {
      const idx = await piges.index();
      return idx && { ...idx, proxeiro: () => proxeiro(idx) };
    },
    pigi: async id => (String(id).startsWith(PROTHEMA) ? kommati(String(id).slice(PROTHEMA.length)) : piges.pigi(id)),
  };
}
