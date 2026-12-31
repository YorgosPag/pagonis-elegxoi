// 3D-ΚΟΥΦ-02: ο οδηγός των δύο επιπέδων λεπτομέρειας στα κουφώματα (πότε: lod_koufomaton.js · πώς: epipeda_koufomaton.js).
// Λειτουργεί ΜΟΝΟ όταν ο όροφος δηλώνει στο ευρετήριο `koufomata_konta: { sha256 }`. Αλλιώς δεν ζητά και δεν αλλάζει τίποτα.
//
// Το αναλυτικό GLB του ορόφου έρχεται μία φορά, όταν πρωτοπλησιάσει κούφωμα. Τα πλέγματά του μπαίνουν στα πλέγματα του ορόφου
// (rec.meshes) με τα στοιχεία, τα υλικά και την κατάσταση του ορόφου: επιλογή, απόκρυψη, κανόνες, προβολές, ακμές, τομή, μέτρηση και
// κίνηση δουλεύουν όπως σε κάθε στοιχείο. Αντιστοίχιση ΜΟΝΟ με GlobalId (Κ-099). Ο έλεγχος και η αλλαγή γίνονται όταν ηρεμεί η
// εικόνα: καμία δουλειά μέσα σε κίνηση. Σφάλμα φόρτωσης ή sha256 ⇒ ο όροφος μένει όπως είναι· γεγονός 'koufomataLod' {orofos, katastasi}.
import { antistoixisi, exeiKonta, koufomataKonta } from './lod_koufomaton.js';
import { deseStonOrofo, epipedoPlegmatos } from './epipeda_koufomaton.js';
import { prostheseStisKiniseis } from './prosthiki_plegmaton.js';
import { ouraOmalisFonto } from './omali_fonto.js';
import { proetoimaseEvretiria } from './evretirio_aktinas.js';
import { KANALI } from './ylika.js';

/** Πόσα κουφώματα ανά όροφο δείχνονται αναλυτικά μαζί, τα πιο κοντινά (ADR-0003: ανά σελίδα με ctx.parametroi). Ελαφριά: «Ποιότητα 3D». */
export const PROEPILOGES_KOUFOMATON_3D = Object.freeze({ megistoKonta: 60, megistoKontaElafria: 20 });
const EPIPEDO = 'ΚΟΥΦΩΜΑΤΑ';

export function koufomata3d(ctx) {
  const THREE = ctx.THREE, orofoi = new Map();   // όροφος → {rec, katastasi: 'adrani' | 'fortonei' | 'etoimo' | 'sfalma', koufomata, konta: Set, makrina, kontina}
  const { megistoKonta, megistoKontaElafria } = { ...PROEPILOGES_KOUFOMATON_3D, ...ctx.parametroi };
  let seAnamoni = false, telos = false;
  const isxyei = st => !telos && !ctx.katastrafike?.() && orofoi.get(st.rec.id) === st && ctx.FL.get(st.rec.id) === st.rec;

  /** Τα κουφώματα του ορόφου. Όχι όσα σχεδιάζει στοίβα (παραμετρικό ρολό): έχουν ήδη μία μόνο γεωμετρία ανά φυλλαράκι. */
  function koufomataTou(rec) {
    const ids = new Set();
    for (const o of rec.meshes) if (o.userData.ly === EPIPEDO) for (const i of o.userData.ids || []) ids.add(i);
    for (const o of rec.meshes) if (o.isInstancedMesh) for (const i of o.userData.ids || []) ids.delete(i);
    for (const s of rec.rola?.stoives || []) for (const i of [s.index, ...s.kourtina]) ids.delete(i);
    return [...ids].map(id => ({ id, bb: rec.feats[id]?.bb })).filter(k => Array.isArray(k.bb));
  }
  const apothesi = riza => riza?.traverse?.(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } });
  const pes = (st, katastasi, alla = {}) => { st.katastasi = katastasi; ctx.ev.emit('koufomataLod', { orofos: st.rec.id, katastasi, ...alla }); };

  async function fortose(st, sha256) {
    const { rec } = st;
    let g = null;
    pes(st, 'fortonei');
    try {
      g = await ctx.fortoseKonta(rec.id, sha256);
      if (!isxyei(st)) { apothesi(g.scene); return; }
      const { zevgaria } = antistoixisi(rec.feats, st.koufomata.map(k => k.id), g.parser.json.meshes?.[0]?.extras?.features || []);
      const apo = new Map([...zevgaria].flatMap(([id, meri]) => meri.map(m => [m, id]))), nea = [], perissia = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (o.isMesh) (deseStonOrofo(o.geometry, apo) ? nea : perissia).push(o); });
      for (const o of perissia) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }
      for (const o of nea) ctx.valeYliko(o, rec.id, rec.kat);
      // Η ομαλή σκίαση ξαναφτιάχνει κορυφές και δείκτες: πρώτα εκείνη, και στα πλέγματα του ορόφου, μετά τα επίπεδα.
      await rec.omala?.telos;
      if (ctx.fonto) await ouraOmalisFonto(nea, { fonto: ctx.fonto }).telos;
      await ctx.shaderEtoimoi?.(g.scene);
      await ctx.iremia?.();
      if (!isxyei(st)) { apothesi(g.scene); return; }
      // Μόνο όσα έχουν πράγματι αναλυτικό σχήμα· τα άλλα μένουν ως έχουν σε κάθε απόσταση
      const me = new Set(nea.flatMap(o => o.userData.ids));
      st.koufomata = st.koufomata.filter(k => me.has(k.id));
      st.makrina = rec.meshes.filter(o => !o.isInstancedMesh && o.userData.ids?.some(i => me.has(i))).map(epipedoPlegmatos);
      st.kontina = nea.map(epipedoPlegmatos);
      for (const e of st.kontina) e.vale(() => false);
      prostheseStisKiniseis(rec.meshes, nea);
      rec.meshes.push(...nea);
      g.scene.name = `koufomata-konta-${rec.id}`;
      rec.group.add(g.scene);
      ctx.vapse?.(rec);
      ctx.emfanisi.prosthetheikan?.(rec, nea);
      pes(st, 'etoimo');
      allaxe(st, st.konta, true);
      elegxos();
    } catch (e) {
      if (!isxyei(st)) return;
      if (g && !rec.meshes.some(o => o.parent === g.scene)) apothesi(g.scene);
      console.warn(`αναλυτικά κουφώματα ορόφου ${rec.id}: ${e.message}`);
      pes(st, 'sfalma', { mynima: e.message });
    }
  }

  /** Τα `konta` αναλυτικά, τα υπόλοιπα ελαφριά. */
  function allaxe(st, konta, panta = false) {
    st.konta = konta;
    const allagmena = [...st.makrina.filter(e => e.vale(id => !konta.has(id))), ...st.kontina.filter(e => e.vale(id => konta.has(id)))].map(e => e.o);
    if (!allagmena.length && !panta) return;
    ctx.oratotita.plegmata(st.rec);
    ctx.metaKinisi?.();   // ακμές και γέμισμα τομής στο νέο σχήμα, όπως μετά από κίνηση
    if (ctx.otanIremei) proetoimaseEvretiria(allagmena, ctx.otanIremei, () => !telos);
    ctx.zitaSxediasi();
  }

  function elegxos() {
    if (telos || ctx.katastrafike?.() || ctx.elafry) return;
    const p = new THREE.Vector3(), mAnaPx = c => ctx.emfanisi.mAnaPx(p.set(c[0], c[1], c[2]));
    const megisto = ctx.poiotita3d?.katigoria === 'elafria' ? megistoKontaElafria : megistoKonta;
    for (const id of ctx.oratoi()) {
      const rec = ctx.FL.get(id), fo = ctx.flo(id);
      if (!rec?.kat || !exeiKonta(fo)) continue;
      let st = orofoi.get(id);
      if (st?.rec !== rec) orofoi.set(id, st = { rec, katastasi: 'adrani', koufomata: koufomataTou(rec), konta: new Set(), makrina: [], kontina: [] });
      if (st.katastasi !== 'adrani' && st.katastasi !== 'etoimo') continue;
      const { konta, mpikan, vgikan } = koufomataKonta(st.koufomata.filter(k => !rec.kat.get(k.id, KANALI.kryfo)), mAnaPx, st.konta, { megisto });
      if (st.katastasi === 'adrani') { if (konta.size) fortose(st, fo.koufomata_konta.sha256); } else if (mpikan.length || vgikan.length) allaxe(st, konta);
    }
  }
  /** Σε κάθε καρέ, φθηνά: ένας έλεγχος όταν ηρεμήσει η εικόνα. */
  ctx.proSxediasi.push(() => {
    if (seAnamoni || telos || !ctx.oratoi().some(id => exeiKonta(ctx.flo(id)))) return false;
    seAnamoni = true;
    ctx.otanIremei(() => { seAnamoni = false; elegxos(); });
    return false;
  });

  return {
    api: { katastasi: id => orofoi.get(String(id))?.katastasi ?? 'adrani', konta: id => [...orofoi.get(String(id))?.konta ?? []] },
    katastrofi() { telos = true; orofoi.clear(); },   // τα πλέγματα είναι του ορόφου: φεύγουν μαζί του
  };
}
