// Οι εργασίες της τοπικής μνήμης του μοντέλου 3D μέσα στον worker (mnimi_paketon.js, ADR-0042). Η αποθήκη δίνεται ως παράμετρος, για δοκιμή χωρίς browser.
import { apokodikopoiise } from './paketa_ergasies.js';

export async function apotypoma(u) {
  const h = await crypto.subtle.digest('SHA-256', u);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const bytesTou = x => x.u ?? new TextEncoder().encode(x.json);

/**
 * `apothiki`: {diavase(κλειδί), grapse(κλειδί, τιμή, bytes), svise(κλειδιά), megethi(): Map(κλειδί → bytes)}. Σφάλμα της (γεμάτος δίσκος, ιδιωτικό
 * παράθυρο, άρνηση χώρου) δεν εμποδίζει τίποτα: το κομμάτι έρχεται από τη βάση.
 */
export function ergasiesMnimis(apothiki) {
  const kleidi = (ergo, sha) => `${ergo}/${sha}`, siopila = async f => { try { return await f(); } catch { return null; } };
  const tou = ergo => k => k.startsWith(`${ergo}/`);
  let seira = Promise.resolve();   // μία εγγραφή τη φορά: αλλιώς δύο μαζί θα μετρούσαν το ίδιο ελεύθερο μέρος
  async function vale(ergo, k, x, megisto) {
    const n = bytesTou(x).byteLength, m = await apothiki.megethi(), ola = () => [...m.values()].reduce((a, b) => a + b, 0);
    if (m.has(k) || n > megisto) return;
    if (ola() + n > megisto) {   // πρώτα φεύγουν τα άλλα έργα· αν πάλι δεν χωρά, δεν κρατιέται
      const ksena = [...m.keys()].filter(q => !tou(ergo)(q));
      if (ksena.length) { await apothiki.svise(ksena); ksena.forEach(q => m.delete(q)); }
      if (ola() + n > megisto) return;
    }
    await apothiki.grapse(k, x.u ? { u: x.u } : { json: x.json }, n);
  }
  return {
    /** Από τον δίσκο, ή null. Ελέγχεται κάθε φορά με το sha256· ένα χαλασμένο σβήνεται. */
    vres: ({ ergo, sha }) => siopila(async () => {
      const k = kleidi(ergo, sha), x = await apothiki.diavase(k);
      if (!x) return null;
      if (await apotypoma(bytesTou(x)) === sha) return { sha, ...x };
      await apothiki.svise([k]);
      return null;
    }),
    async kratise({ keimeno, ergo, sha, megisto }) {
      const x = await apokodikopoiise(keimeno);
      if (x.sha === sha) await (seira = seira.then(() => siopila(async () => { if (await apotypoma(bytesTou(x)) === sha) await vale(ergo, kleidi(ergo, sha), x, megisto); })));
      return x;
    },
    krata: ({ ergo, sha }) => siopila(async () => {
      const m = new Set(sha.map(s => kleidi(ergo, s))), palia = [...(await apothiki.megethi()).keys()].filter(k => tou(ergo)(k) && !m.has(k));
      if (palia.length) await apothiki.svise(palia);
      return palia.length;
    }),
    async svise({ ergo }) { const l = [...(await apothiki.megethi()).keys()].filter(k => !ergo || tou(ergo)(k)); await apothiki.svise(l); return l.length; },
  };
}

/** Η αποθήκη στην IndexedDB: τα κομμάτια, και χωριστά το μέγεθός τους ώστε το άθροισμα να μη διαβάζει το μοντέλο. */
export function apothikiIndexedDB(onoma, idb = indexedDB) {
  const ypo = r => new Promise((ok, oxi) => { r.onsuccess = () => ok(r.result); r.onerror = () => oxi(r.error); });
  let anoixti = null;
  const vasi = () => (anoixti ??= (() => {
    const r = idb.open(onoma, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kommatia'); r.result.createObjectStore('megethi'); };
    return ypo(r);
  })());
  const praksi = async tropos => { const t = (await vasi()).transaction(['kommatia', 'megethi'], tropos); return [t.objectStore('kommatia'), t.objectStore('megethi'), new Promise((ok, oxi) => { t.oncomplete = ok; t.onabort = t.onerror = () => oxi(t.error); })]; };
  return {
    diavase: async k => { const [a, , telos] = await praksi('readonly'); telos.catch(() => {}); return ypo(a.get(k)); },
    async megethi() { const [, m, telos] = await praksi('readonly'); telos.catch(() => {}); const [k, n] = await Promise.all([ypo(m.getAllKeys()), ypo(m.getAll())]); return new Map(k.map((x, i) => [x, n[i]])); },
    // το put αντιγράφει την τιμή αμέσως: η σελίδα δεν περιμένει τον δίσκο. Αποτυχία ακυρώνει και τις δύο εγγραφές μαζί
    async grapse(k, x, n) { const [a, m, telos] = await praksi('readwrite'); telos.catch(() => {}); a.put(x, k); m.put(n, k); },
    async svise(l) { const [a, m, telos] = await praksi('readwrite'); for (const k of l) { a.delete(k); m.delete(k); } await telos; },
  };
}
