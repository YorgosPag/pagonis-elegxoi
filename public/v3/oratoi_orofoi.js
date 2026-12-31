// Ποιοι όροφοι και ποια πακέτα φαίνονται τώρα. Το ρωτούν κάθε καρέ, κάθε κίνηση του ποντικιού και κάθε γραμμή του μενού «Επίπεδα 3D»: οι όροφοι
// της λειτουργίας βγαίνουν μία φορά ανά ερώτηση, όχι μία για κάθε οκνό πακέτο (με 66 πακέτα έβγαιναν 423 φορές).
import { orofoiOratoi } from './logiki.js';
import { meSynoda, xorisOkna } from './synodeutika.js';

/** ctx: {orofos, leitourgia, mazi, synoda, FL, oratotita} → { oratoiOrofoi, oratoi, meOsaAnoiksan } για τον πυρήνα. */
export function oratoiTora(ctx, SEIRA) {
  const anoixta = ids => (ctx.kleistaPaketa ? ids.filter(id => !ctx.kleistaPaketa.has(id)) : ids);   // το πρόχειρο στο «Πριν» (proxeiro_3d.js)
  const oratoiOrofoi = () => anoixta(xorisOkna(orofoiOratoi(SEIRA, ctx.orofos, ctx.leitourgia, ctx.mazi), ctx.synoda));   // μόνο κατά τη λειτουργία
  const mazi = (ids, tora) => anoixta(meSynoda(ids, ctx.synoda, SEIRA, s => ctx.FL.has(s.paketo) || s.epipeda.some(ly => ctx.oratotita.anoixto(ly, tora))));
  return {
    oratoiOrofoi,
    oratoi: () => { const tora = oratoiOrofoi(); return mazi(tora, tora); },
    /** Οι όροφοι ids με όσα πακέτα τους συνοδεύουν και είναι ανοιχτά. */
    meOsaAnoiksan: ids => mazi(ids, oratoiOrofoi()),
  };
}
