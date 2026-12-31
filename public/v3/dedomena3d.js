// Κοινός φορτωτής των δεδομένων 3D (ΣΥΓ-Δ, εξαγωγή του pagonis-bim): index + δεδομένα ανά όροφο, από τη βάση
// (/dedomena3d/<έργο>/index, /dedomena3d/<έργο>/orofoi/<όροφος> και /dedomena3d/<έργο>/ids, βλ. scripts/dedomena3d.mjs
// και database.rules.json).
// Κ-099: μόνο ό,τι παράγεται από το IFC· εδώ δεν φτιάχνεται τίποτα με το χέρι. Χωρίς DOM, χωρίς καθολικά της σελίδας.
//   fortosi  async diadromi => {sha, json} | null     ('index' ή 'orofoi/<όροφος>'· από πού έρχεται το αποφασίζει η σελίδα)
//   kanavos  το v3.kanavos (προαιρετικό): μόλις έρθει το index καλείται kanavos.vale(index)
//   sfalma   (diadromi, minyma) => void (προαιρετικό): ειδοποίηση για ό,τι δεν φορτώθηκε
// Ό,τι λείπει ή δεν περνά τον έλεγχο sha256 → null (και ειδοποίηση)· η σελίδα δεν σπάει και δείχνει ό,τι είχε.
// Cache: κάθε διαδρομή ζητείται το πολύ μία φορά ανά φορτωτή (ακόμα και ένα null μένει, μέχρι το katharise()).
import { elegxosOrofou } from './idiotites_ifc.js';

const SHA = /^[0-9a-f]{64}$/;
const OROFOS = /^[A-Za-z0-9_-]{1,20}$/;

/** sha256 κειμένου (UTF-8) ως hex· null όταν δεν υπάρχει ασφαλές πλαίσιο (τότε ο έλεγχος δεν γίνεται). */
export async function sha256Keimenou(keimeno) {
  if (!(globalThis.crypto && crypto.subtle)) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(keimeno));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function dedomena3d({ fortosi, kanavos = null, sfalma = () => {} } = {}) {
  if (typeof fortosi !== 'function') throw new Error('dedomena3d: λείπει η fortosi');
  const akroates = new Set();   // όσοι περιμένουν το στοιχείο της κάρτας
  const cache = new Map();   // diadromi → Promise<{d, sha} | null>
  const apotyxia = (diadromi, minyma) => { try { sfalma(diadromi, minyma); } catch { /* η ειδοποίηση δεν σπάει τη φόρτωση */ } return null; };

  /** Μία εγγραφή {sha, json}: έλεγχος σχήματος και sha256 του κειμένου → {d, sha} ή null. */
  async function diavase(diadromi) {
    let e;
    try { e = await fortosi(diadromi); } catch (x) { return apotyxia(diadromi, `δεν φορτώθηκε (${x?.message ?? x})`); }
    if (e == null) return apotyxia(diadromi, 'δεν υπάρχει στη βάση');
    if (typeof e.json !== 'string' || !SHA.test(String(e.sha))) return apotyxia(diadromi, 'άγνωστη μορφή εγγραφής (θέλει {sha, json})');
    const sha = await sha256Keimenou(e.json);
    if (sha != null && sha !== e.sha) return apotyxia(diadromi, 'το κείμενο δεν ταιριάζει με το αποτύπωμά του (sha256)');
    let d;
    try { d = JSON.parse(e.json); } catch (x) { return apotyxia(diadromi, `μη έγκυρο JSON (${x.message})`); }
    if (!d || typeof d !== 'object') return apotyxia(diadromi, 'όχι αντικείμενο');
    return { d, sha: e.sha };
  }
  const apo = diadromi => { if (!cache.has(diadromi)) cache.set(diadromi, diavase(diadromi)); return cache.get(diadromi); };

  const api = {
    /** Το index ή null. Όταν υπάρχει, το δίνει και στον κάναβο. */
    async index() {
      const r = await apo('index');
      if (r && !r.dosthike) { r.dosthike = true; kanavos?.vale?.(r.d); }
      return r?.d ?? null;
    },
    /** Τα δεδομένα ενός ορόφου ή null. Χρειάζεται το index (το sha256 του ορόφου είναι εκεί). */
    async orofos(id) {
      id = String(id);
      if (!OROFOS.test(id)) return apotyxia(`orofoi/${id}`, 'μη έγκυρος όροφος');
      const ix = await api.index();
      if (!ix) return apotyxia(`orofoi/${id}`, 'λείπει το index');
      const diadromi = `orofoi/${id}`;
      const r = await apo(diadromi);
      if (!r) return null;
      const o = elegxosOrofou(r.d, ix, r.sha);
      if (!o.ok) { cache.set(diadromi, Promise.resolve(null)); return apotyxia(diadromi, o.sfalma); }
      return r.d;
    },
    /** ΣΥΓ-09: το ανεβασμένο ids_apotelesma.json (έλεγχος sha256 όπως παραπάνω), αναλυμένο, ή null.
     *  Το σχήμα το ελέγχει ο καλών με egkyroApotelesmaIds (ids_plirotita.js). */
    async ids() { return (await apo('ids'))?.d ?? null; },
    /** Το στοιχείο που διαβάστηκε για την κάρτα «Ιδιότητες» ({gid, stoixeio}), για όποιον δείχνει κάτι ακόμη γι' αυτό. → παύση */
    otanStoixeio(fn) { akroates.add(fn); return () => akroates.delete(fn); },
    anakoinoseStoixeio(x) { for (const f of [...akroates]) { try { f(x); } catch (e) { apotyxia('στοιχείο', String(e?.message ?? e)); } } },
    /** Ξεχνά ό,τι φορτώθηκε (π.χ. μετά από νέο ανέβασμα). */
    katharise() { cache.clear(); },
  };
  return api;
}
