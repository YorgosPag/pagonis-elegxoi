// Όψεις (ΤΟΜ-01 σημ. 5): αποθηκευμένη τομή / όψη με όνομα = τομή + κάμερα + ορατότητα + όροφος, σε ΜΙΑ μορφή που μεταφέρεται
// (logiki.egkyriOpsi: viewpoint του BCF 3.0 σε άξονες IFC + ό,τι χρειάζεται ο viewer και το ΤΟΜ-02). Δεν κρατά δική του
// κατάσταση: διαβάζει και γράφει στα tomes.js / ploigisi.js / oratotita.js και (προαιρετικά, εισιτήριο 513) στο ctx.arthroseis
// = {katastasi(): [{ifc_guid, timi}], orise(λίστα)} με την τιμή 0..1 κάθε κινητού μέρους (φύλλο, ρολό, έπιπλο, ανελκυστήρας). ΠΟΥ αποθηκεύεται το αποφασίζει η σελίδα.
import { EKDOSI_OPSIS, egkyriOpsi, kathariArthroseis, kameraApoBcf, logosAkyrisOpsis } from './logiki.js';

export function opseis(ctx) {
  let zitimeni = 0;   // ποιο άνοιγμα ζητήθηκε τελευταίο
  /** Η τωρινή όψη με όνομα (και γράμμα τομής «Α», «Β»…, αν είναι κατακόρυφη)· null αν το όνομα δεν στέκει. */
  function pare(onoma, gramma = null) { return pareMeLogo(onoma, gramma).opsi; }
  /** Όπως το pare, με τον λόγο αποτυχίας για τη σελίδα: {opsi, logos} (logos = null όταν πέτυχε). */
  function pareMeLogo(onoma, gramma = null) {
    const t = ctx.tomes.api.katastasi(), k = ctx.ploigisi.katastasi(), o = ctx.oratotita.api.katastasi(), b = ctx.oria();
    const apostasi = Math.hypot(k.thesi[0] - k.stoxos[0], k.thesi[1] - k.stoxos[1], k.thesi[2] - k.stoxos[2]);
    const akatergi = {
      v: EKDOSI_OPSIS, onoma: String(onoma ?? ''), gramma, orofos: ctx.orofos, leitourgia: ctx.leitourgia,
      tomi: {
        // ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721): στο arxiki η οριζόντια δεν κόβει ⇒ η όψη τη γράφει σβηστή (ξανανοίγει χωρίς επίπεδο, όχι στο ανώτατο)
        orizontia: t.orizontia && !t.ypsos?.arxiki, ypsos: t.ypsos && !t.ypsos.arxiki ? t.ypsos.sxetiko : null, anapodiOrizontias: t.anapodiOrizontias,
        katheti: t.katheti, metra: t.metra ? t.metra.timi : null, anapodi: t.anapodi, kouti: t.kouti,
      },
      oria: b.isEmpty() ? null : { min: b.min.toArray(), max: b.max.toArray() },
      apostasi_stoxou: apostasi > 0 ? apostasi : 1,
      // άμυνα σε βάθος: εδώ καθαρίζουμε ΠΡΩΤΟΙ, για να μη μπει χαλασμένη κατάσταση στο αντικείμενο· η egkyriOpsi ακολουθεί
      // και καθαρίζει δεύτερη, στην αποθήκευση
      ...(ctx.arthroseis ? { arthroseis: kathariArthroseis(ctx.arthroseis.katastasi()) } : {}),
      bcf: { ...k.bcf, clipping_planes: t.bcf.clipping_planes, components: { visibility: o.visibility } },
    };
    const opsi = egkyriOpsi(akatergi);
    return { opsi, logos: opsi ? null : logosAkyrisOpsis(akatergi) };
  }

  /**
   * Ανοίγει μια όψη: όροφος και λειτουργία (φορτώνει ό,τι λείπει), μετά τομή, ορατότητα, κάμερα. Ό,τι δεν είναι έγκυρη όψη
   * (σύνδεσμος κομμένος, άλλη έκδοση, όροφος που δεν υπάρχει) δεν αλλάζει τίποτα.
   * Αν όσο φόρτωνε ζητήθηκε άλλη όψη ή άλλος όροφος, ισχύει το τελευταίο: αυτή δεν εφαρμόζεται (akyri: true).
   * @returns {Promise<{ok: boolean, minima?: string, akyri?: boolean}>}
   */
  async function anoixe(opsi, omala = true) {
    const o = egkyriOpsi(opsi);
    if (!o) return { ok: false, minima: `Η όψη δεν διαβάζεται: ${logosAkyrisOpsis(opsi)}.` };
    if (!ctx.SEIRA.includes(o.orofos)) return { ok: false, minima: `Η όψη είναι για όροφο που δεν υπάρχει (${o.orofos}).` };
    const my = ++zitimeni;
    await ctx.valeOrofo(o.orofos, o.leitourgia);
    if (my !== zitimeni || ctx.orofos !== o.orofos) return { ok: true, akyri: true };
    ctx.tomes.api.orise(o.tomi);
    ctx.oratotita.api.orise(o.bcf.components.visibility);
    // άμυνα σε βάθος: η egkyriOpsi καθάρισε ΠΡΩΤΗ (στην αρχή της anoixe)· εδώ δεύτερη φορά, ακριβώς πριν εφαρμοστεί η όψη.
    // Όψη χωρίς το πεδίο (παλιά) ⇒ όλα κλειστά, όπως πριν.
    ctx.arthroseis?.orise(kathariArthroseis(o.arthroseis));
    const k = kameraApoBcf(o.bcf, o.apostasi_stoxou);
    if (k) ctx.ploigisi.orise(k, omala);
    ctx.ev.emit('opsi', { onoma: o.onoma, gramma: o.gramma });
    return { ok: true };
  }

  return { api: { pare, pareMeLogo, anoixe } };
}
