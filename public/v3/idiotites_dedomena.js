// ΣΥΓ-03 μέρος 2: σύνδεση του idiotites_ifc.js με τα δεδομένα ορόφου του dedomena3d.js (ΣΥΓ-Δ).
// Το πάνελ «Ιδιότητες» και η αναζήτηση ρωτούν ΕΔΩ· κάθε όροφος φορτώνεται όταν χρειαστεί (lazy) και μένει στη μνήμη με
// κλειδί «όροφος|sha256 του index» (νέο ανέβασμα = νέο sha = νέα φόρτωση). Κ-099: μόνο ό,τι παράγεται από το IFC.
// Όταν λείπουν τα δεδομένα (οι κανόνες δεν έχουν ανέβει, ή δεν υπάρχει εξαγωγή) τίποτα δεν σπάει:
//   katastasi() → 'den_yparxoun', pinakas() → {ok: false, minyma: MINYMA_XORIS_IDIOTITES}, anazitisi() → {ok: false, …}.
// Χωρίς DOM, χωρίς καθολικά της σελίδας. Οδηγίες σύνδεσης: βλ. το PR του ΣΥΓ-03 (μέρος 2).
import {
  anazitisi as anazitisiSeOrofous, apotelesmataEpilogis, diathesimesIdiotites, idiotitesEpipedes, pinakasIdiotiton, stoixeiaApoGid, vresStoixeio,
} from './idiotites_ifc.js';
import { kartaPaketou } from './idiotites_paketou.js';

export const MINYMA_XORIS_IDIOTITES = 'δεν υπάρχουν ιδιότητες IFC';
const XORIS_OROFO = 'xo';   // ο «όροφος» του index για στοιχεία που στο IFC δεν ανήκουν σε στάθμη

/**
 * @param dedomena3d το αντικείμενο του dedomena3d.js ({index(), orofos(id), katharise()})
 * → {katastasi, orofoi, fortose, fortoseOlous, pinakas, epipedes, idiotita, anazitisi, epilogi, diathesimes, stoixeia, katharise}
 */
export function idiotitesDedomena(dedomena3d) {
  if (!dedomena3d || typeof dedomena3d.index !== 'function' || typeof dedomena3d.orofos !== 'function') throw new Error('idiotitesDedomena: λείπει ο φορτωτής dedomena3d');
  const cache = new Map();   // «όροφος|sha» → Promise<d | null>

  /** Το index και η λίστα ορόφων του ([{id, sha256}]), ή null όταν λείπει. */
  async function pare() {
    let ix = null;
    try { ix = await dedomena3d.index(); } catch { ix = null; }
    const l = Array.isArray(ix?.orofoi) ? ix.orofoi.filter(o => o && o.id != null).map(o => ({ id: String(o.id), sha256: String(o.sha256 ?? '') })) : [];
    return l.length ? { ix, l } : null;
  }

  const api = {
    /** 'diathesima' όταν υπάρχει index με ορόφους, αλλιώς 'den_yparxoun' (το πάνελ δείχνει MINYMA_XORIS_IDIOTITES). */
    async katastasi() { return (await pare()) ? 'diathesima' : 'den_yparxoun'; },
    /** Οι όροφοι του index (με τη σειρά του) ή []. */
    async orofoi() { return ((await pare())?.l ?? []).map(o => o.id); },
    /** Τα δεδομένα ενός ορόφου (lazy, με cache) ή null. */
    async fortose(orofos) {
      const p = await pare(), id = String(orofos);
      const o = p?.l.find(x => x.id === id);
      if (!o) return null;
      const k = `${id}|${o.sha256}`;
      if (!cache.has(k)) cache.set(k, Promise.resolve(dedomena3d.orofos(id)).catch(() => null));
      return cache.get(k);
    },
    /** Όλοι οι όροφοι του index που φορτώνονται → {dedomena: {όροφος: d}, apotyxan: [όροφος]}. Παράλληλα· ένας που λείπει δεν σταματά τους άλλους. */
    async fortoseOlous(orofoi = null) {
      const ids = (await api.orofoi()).filter(id => !orofoi || orofoi.map(String).includes(id));
      const dedomena = {}, apotyxan = [];
      (await Promise.all(ids.map(async id => [id, await api.fortose(id)]))).forEach(([id, d]) => { if (d) dedomena[id] = d; else apotyxan.push(id); });
      return { dedomena, apotyxan };
    },
    /**
     * Ο πίνακας ιδιοτήτων (Pset / Qto) του GlobalId. Με γνωστό όροφο φορτώνεται ΜΟΝΟ εκείνος και, αν δεν το έχει, το «xo»· χωρίς όροφο ψάχνονται οι
     * ήδη φορτωμένοι και μετά οι υπόλοιποι ένας ένας. → {ok: true, orofos, gid, omades} ή {ok: false, minyma}.
     * Στοιχείο συνοδού πακέτου (δίκτυα, εκσκαφές) έχει τις ιδιότητές του μέσα στο πακέτο: κανένας όροφος δεν φορτώνεται.
     */
    async pinakas(gid, orofos = null) {
      if (orofos != null) {
        const d = await api.fortose(orofos);
        let s = d?.stoixeia?.[gid];
        // το 3D το δείχνει σε όροφο, το IFC δεν του δίνει στάθμη (π.χ. περίφραξη)
        if (!s && (s = (await api.fortose(XORIS_OROFO))?.stoixeia?.[gid])) orofos = XORIS_OROFO;
        if (s) dedomena3d.anakoinoseStoixeio?.({ gid, stoixeio: s });
        return s ? { ok: true, orofos: String(orofos), gid, omades: pinakasIdiotiton(s) } : { ok: false, minyma: d ? 'το στοιχείο δεν έχει ιδιότητες IFC' : MINYMA_XORIS_IDIOTITES };
      }
      const paketo = kartaPaketou(gid);
      if (paketo) return paketo;
      const ids = await api.orofoi();
      if (!ids.length) return { ok: false, minyma: MINYMA_XORIS_IDIOTITES };
      for (const id of ids) {
        const d = await api.fortose(id), s = vresStoixeio({ [id]: d }, gid);
        if (s) dedomena3d.anakoinoseStoixeio?.({ gid, stoixeio: s.stoixeio });
        if (s) return { ok: true, orofos: id, gid, omades: pinakasIdiotiton(s.stoixeio) };
      }
      return { ok: false, minyma: 'το στοιχείο δεν έχει ιδιότητες IFC' };
    },
    /** Ο πίνακας ως επίπεδες ιδιότητες [[όνομα, κείμενο]] για το φίλτρο / τις ομάδες του πάνελ «Ιδιότητες» (idiotitesEpipedes). */
    async epipedes(gid, orofos = null) {
      const p = await api.pinakas(gid, orofos);
      if (!p.ok) return p;
      if (p.paketo) return { ok: true, orofos: p.orofos, gid, idiotites: p.omades.flatMap(o => o.grammes.map(g => [o.eidos === 'vasika' ? g.onoma : g.kleidi, g.keimeno])) };
      const s = vresStoixeio({ [p.orofos]: await api.fortose(p.orofos) }, gid)?.stoixeio;
      return { ok: true, orofos: p.orofos, gid, idiotites: idiotitesEpipedes(s) };
    },
    /** Αναζήτηση κατά ιδιότητα (κανόνες {idiotita, telestis, timi}, syndesmos 'kai' | 'i') σε όλους ή σε μερικούς ορόφους. */
    async anazitisi({ kanones = [], syndesmos = 'kai', orofoi = null } = {}) {
      const { dedomena, apotyxan } = await api.fortoseOlous(orofoi);
      if (!Object.keys(dedomena).length) return { ok: false, minyma: MINYMA_XORIS_IDIOTITES, apotelesmata: [], apotyxan };
      return { ok: true, apotelesmata: anazitisiSeOrofous(dedomena, { kanones, syndesmos }), apotyxan };
    },
    /** Τα GlobalId μιας αποθηκευμένης επιλογής (αναζήτηση ή σταθερή) πάνω στα τρέχοντα δεδομένα. */
    async epilogi(epilogi) {
      const { dedomena, apotyxan } = await api.fortoseOlous();
      if (!Object.keys(dedomena).length) return { ok: false, minyma: MINYMA_XORIS_IDIOTITES, apotelesmata: [], apotyxan };
      return { ok: true, apotelesmata: apotelesmataEpilogis(epilogi, dedomena), apotyxan };
    },
    /** Οι ιδιότητες που υπάρχουν στα δεδομένα, για τη λίστα της αναζήτησης (diathesimesIdiotites). */
    async diathesimes() { return diathesimesIdiotites((await api.fortoseOlous()).dedomena); },
    /** Από τα αποτελέσματα στα στοιχεία του 3D ([{orofos, id}] για το v3.epilogi.polla και το δέντρο). featsOrofou: (όροφος) → features του GLB. */
    async stoixeia(featsOrofou, apotelesmata) { return stoixeiaApoGid(featsOrofou, apotelesmata, await api.orofoi()); },
    /** Ξεχνά ό,τι φορτώθηκε (και του dedomena3d), π.χ. μετά από νέο ανέβασμα. */
    katharise() { cache.clear(); dedomena3d.katharise?.(); },
  };
  return api;
}
