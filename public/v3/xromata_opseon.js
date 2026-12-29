// ΟΨ-ΧΡΩΜ-01: τα χρώματα των όψεων του έργου πάνω στα εξωτερικά στοιχεία, χωρίς νέο μοντέλο.
// Δεδομένα: /montela/<έργο>/xromata_opseon = {sxima, montelo: [sha256 των IFC], xromata: [{id, onoma, xroma}], orofoi: {όροφος: {GlobalId: θέση}}}.
// Προαιρετικά zones: χρώμα σε μέρος μιας όψης (zones_opseon.js).
// Το ευρετήριο του μοντέλου δηλώνει το sha256 τους· χωρίς τη δήλωση δεν γίνεται τίποτα, ούτε λήψη.
// Το χρώμα είναι η ΒΑΣΗ του στοιχείου στη GPU (ylika.js, valeVasi): οι κανόνες του χρήστη, η επιλογή και τα κρυφά μένουν από πάνω.
// Φαίνεται στα χρώματα «Υλικό» και στη ρεαλιστική προβολή· όχι στα χρώματα ανά επίπεδο, στο «Σχηματικό» και στις «Γραμμές».
import { sha256hex } from './bytes_glb.js';
import { zonesOrofou } from './zones_opseon.js';
import { KLEIDI_XROMATON, SXIMA_XROMATON, idioMontelo } from './xromata_opseon_sxima.js';

export const MINYMATA_XROMATON = Object.freeze({
  alloMontelo: 'Τα χρώματα των όψεων είναι από άλλη έκδοση του μοντέλου και δεν μπήκαν.',
  lathos: 'Τα χρώματα των όψεων δεν διαβάστηκαν. Το 3D δείχνει τα χρώματα των υλικών.',
});

/** Τα δεδομένα, ελεγμένα με το αποτύπωμά τους και με το μοντέλο. Σφάλμα με .kodikos: 'alloMontelo' | 'lathos'. */
export async function diavaseXromata(pigi, idx, { sha256 = sha256hex } = {}) {
  const lathos = (kodikos, t) => { throw Object.assign(new Error(t), { kodikos }); };
  const t = await pigi(KLEIDI_XROMATON);
  if (typeof t?.json !== 'string') lathos('lathos', 'χρώματα όψεων: άγνωστη μορφή στη βάση');
  const h = await sha256(new TextEncoder().encode(t.json));
  if (h && h !== idx[KLEIDI_XROMATON]?.sha256) lathos('lathos', 'χρώματα όψεων: τα δεδομένα δεν ταιριάζουν με το αποτύπωμά τους (sha256)');
  const d = JSON.parse(t.json);
  if (d?.sxima !== SXIMA_XROMATON || !Array.isArray(d.xromata) || !d.orofoi) lathos('lathos', `χρώματα όψεων: άγνωστη μορφή «${d?.sxima}»`);
  if (!idioMontelo(d.montelo, idx)) lathos('alloMontelo', 'χρώματα όψεων: βγήκαν από άλλο IFC');
  return d;
}

export function xromataOpseon(ctx) {
  const energo = !!ctx.idx?.[KLEIDI_XROMATON]?.sha256 && typeof ctx.r?.fortosi === 'function';
  let d = null, sfalma = null, orata = true, telos = false;
  const stoixeia = new Map();   // όροφος → πόσα στοιχεία πήραν χρώμα

  /** Φαίνονται τώρα; Τα χρώματα ανά επίπεδο και το «Σχηματικό» τα διάλεξε ο χρήστης: εκεί σβήνουν. */
  const fainontai = () => !!d && orata && !ctx.styl && (ctx.xromatismos === 'yliko' || ctx.emfanisi?.api?.() === 'realistiki');

  /** Η θέση χρώματος ενός GlobalId σε όποιον όροφο κι αν είναι, ή null. */
  function xromaTou(gid) {
    for (const o of Object.values(d.orofoi)) if (Object.hasOwn(o, gid)) return o[gid];
    return null;
  }

  function vapse(rec) {
    if (!d || !rec?.kat?.valeVasi) return;
    const pal = rec.kat.uniforms.uVasi.value, orofos = d.orofoi[rec.id] ?? {};
    d.xromata.slice(0, pal.length).forEach((x, i) => pal[i].set(x.xroma));
    const proxeiro = ctx.proxeiro?.xromata(rec, xromaTou);   // στοιχεία του προχείρου (ADR-0044): από την εγκεκριμένη έκδοση
    let n = 0;
    (rec.feats || []).forEach((f, id) => {
      // στοιχείο ενωμένο από πολλά IFC: το πρώτο GlobalId που έχει χρώμα
      const gid = [f?.gid].flat().find(g => Object.hasOwn(orofos, g)), thesi = proxeiro ? (proxeiro[id] ?? -1) + 1 : gid === undefined ? 0 : orofos[gid] + 1;
      rec.kat.valeVasi(id, thesi);
      if (thesi) n++;
    });
    // στο πρόχειρο οι ζώνες ακολουθούν το χρώμα: μόνο όπου το στοιχείο κρατά το χρώμα του δικού του GlobalId
    rec.kat.valeZones?.(zonesOrofou(rec.feats, d.zones, (id, gid) => !proxeiro || (proxeiro[id] ?? null) === xromaTou(gid)).filter(z => z.thesi <= d.xromata.length));
    stoixeia.set(rec.id, n);
    rec.kat.uniforms.uVasiOn.value = fainontai() ? 1 : 0;
    if (!proxeiro) for (const p of ctx.FL.values()) if (p.kat && ctx.proxeiro?.orofos(p.id) === rec.id) vapse(p);   // ήρθε ο όροφος μετά το πρόχειρό του
  }

  /** Σε κάθε καρέ, φθηνά: ένας αριθμός ανά όροφο, ώστε καμία αλλαγή προβολής να μη χρειάζεται δικό της ακροατή. */
  function prinTiSxediasi() {
    const v = fainontai() ? 1 : 0;
    for (const rec of ctx.FL.values()) if (rec.kat?.uniforms.uVasiOn) rec.kat.uniforms.uVasiOn.value = v;
    return false;
  }

  const etoimo = !energo ? Promise.resolve(false) : diavaseXromata(ctx.r.fortosi, ctx.idx).then(x => {
    if (telos) return false;
    d = x;
    for (const rec of ctx.FL.values()) vapse(rec);
    ctx.zitaSxediasi?.();
    return true;
  }, e => {
    if (telos) return false;
    sfalma = e.kodikos ?? 'lathos';
    console.warn(`[v3] ${e.message}`);
    ctx.minima?.deixe?.(MINYMATA_XROMATON[sfalma]);
    return false;
  });
  if (energo) { ctx.anaFortosi?.push(vapse); ctx.proSxediasi?.push(prinTiSxediasi); }

  return {
    api: {
      /** Προβολή των χρωμάτων των όψεων· χωρίς όρισμα: φαίνονται τώρα; */
      orata(on) { if (on !== undefined) { orata = !!on; prinTiSxediasi(); ctx.zitaSxediasi?.(); } return fainontai(); },
      /** {energo, sfalma: null | 'alloMontelo' | 'lathos', xromata: [{id, onoma, xroma}], stoixeia: {όροφος: πλήθος}} */
      katastasi: () => ({ energo, sfalma, xromata: d ? structuredClone(d.xromata) : [], stoixeia: Object.fromEntries(stoixeia) }),
      etoimo,
    },
    katastrofi() {
      telos = true;
      for (const [l, f] of [[ctx.anaFortosi, vapse], [ctx.proSxediasi, prinTiSxediasi]]) { const i = l?.indexOf(f) ?? -1; if (i >= 0) l.splice(i, 1); }
    },
  };
}
