// Πακέτο που αντικαθιστά στοιχεία του κτιρίου (ADR-0028, πεδίο `antikathista` του synoda): όσο φαίνεται, τα απλά στοιχεία που δείχνει ήδη
// με λεπτομέρεια κρύβονται, αλλιώς πέφτουν διπλά. Πρότυπο: τα «parts» του Revit, που φαίνονται στη θέση του αρχικού τους.
// Η απόκρυψη είναι ξεχωριστή από την επιλογή του χρήστη (ylika.js: KatastasiStoixeion.antikatastasi). Έτσι κλικ, τομή, μέτρηση και ακμές
// τη βλέπουν ως κρυφό, και όταν κλείσει το πακέτο κάθε στοιχείο γυρίζει όπως το είχε ο χρήστης. Χωρίς DOM και χωρίς three.js.
import { epipedoStoixeiou, gidLista } from './logiki.js';

/** ctx: {FL, synoda, proxeiro} του πυρήνα → { ananeosi, epipedaPano }. */
export function antikatastasi(ctx) {
  const energa = (ctx.synoda ?? []).filter(s => s.antikathista?.length).map(s => ({ ...s, gids: new Set(s.antikathista) }));
  const paketa = new Set((ctx.synoda ?? []).map(s => s.paketo)), theseis = new WeakMap();   // εγγραφή ορόφου → πακέτο → θέσεις στοιχείων

  /** Ενωμένο στοιχείο (πολλά GlobalId) μόνο όταν το πακέτο τα αντικαθιστά όλα: αλλιώς θα έλειπε κομμάτι που κανείς δεν δείχνει. */
  function theseisTou(r, s) {
    let m = theseis.get(r);
    if (m?.feats !== r.feats) theseis.set(r, m = { feats: r.feats, ana: new Map() });
    if (!m.ana.has(s)) m.ana.set(s, r.feats.flatMap((f, i) => { const g = gidLista(f?.gid); return g.length && g.every(x => s.gids.has(x)) ? [i] : []; }));
    return m.ana.get(s);
  }
  /** Στην οθόνη τώρα, όχι «θα φαίνεται»: όσο κατεβαίνει, ή αν αποτύχει, το κτίριο μένει ολόκληρο. */
  const fainetai = r => !!r?.kat && r.group?.visible !== false && r.kat.exeiOrato(r.feats.length);

  return {
    /** Κρύβει και ξαναδείχνει ό,τι πρέπει με τα πακέτα που φαίνονται τώρα. → άλλαξε κάτι; */
    ananeosi() {
      const { proxeiro } = ctx;   // και όσα κρύβει το πρόχειρο (proxeiro_3d.js), που μπορεί να μην έχει πακέτο στον όροφο
      if (!energa.length && !proxeiro?.api) return false;
      const tora = energa.filter(s => fainetai(ctx.FL.get(s.paketo)));
      let allaxe = false;
      for (const r of ctx.FL.values()) {
        if (r.kat && !paketa.has(r.id) && !proxeiro?.einai(r.id) && r.kat.antikatastasi([...tora.flatMap(s => theseisTou(r, s)), ...(proxeiro?.kryfa(r) ?? [])])) allaxe = true;
      }
      return allaxe;
    },
    /** Τα επίπεδα που πρέπει να κλείσουν για να φανεί το στοιχείο· [] όταν δεν το κρύβει πακέτο. */
    epipedaPano({ orofos, id }) {
      const r = ctx.FL.get(String(orofos));
      if (!r?.kat?.antikathistatai(id)) return [];
      const l = energa.filter(s => fainetai(ctx.FL.get(s.paketo)) && theseisTou(r, s).includes(id));
      return [...new Set(l.flatMap(s => ctx.FL.get(s.paketo).feats.map(epipedoStoixeiou)))];
    },
  };
}
