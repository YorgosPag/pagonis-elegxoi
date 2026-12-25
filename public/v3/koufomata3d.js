// 3D-ΚΟΥΦ-01 (#51): ο οδηγός του LOD κουφωμάτων στον πυρήνα (η λογική είναι στο lod_koufomaton.js, όπως το metrisi.js με το metrisi3d.js).
// Λειτουργεί ΜΟΝΟ αν η σελίδα δώσει r.fortosiKonta (async id → ArrayBuffer | Uint8Array | {sha, b64}) ΚΑΙ ο όροφος δηλώνει στο ευρετήριο
// `koufomata_konta: { sha256 }`. Αλλιώς δεν κάνει τίποτα και η σελίδα μένει όπως σήμερα (το σημερινό μακρινό GLB).
//
// Πώς: το «κοντινό» GLB του ορόφου φορτώνεται ΜΙΑ φορά, όταν πρωτοπλησιάσει κούφωμα (lazy)· σπάει σε ένα πλέγμα ανά (feature, υλικό).
// Όταν το κούφωμα πλησιάσει (κριτήριο μ./px, με υστέρηση), δείχνονται τα πλέγματά του με polygonOffset μπροστά από το μακρινό
// (το μακρινό ΔΕΝ κρύβεται: μένει επιλέξιμο και δεν αγγίζει τα κανάλια κατάστασης). Αντιστοίχιση ΜΟΝΟ με GlobalId (Κ-099).
// Σφάλμα φόρτωσης ή sha ⇒ ο όροφος μένει μακρινός, η σελίδα δεν σπάει· γεγονός 'koufomataLod' {orofos, katastasi}.
import { koufomataKonta, exeiKonta, antistoixisi } from './lod_koufomaton.js';
import { OFFSET_KLISIS } from './logiki.js';
import { STROSI_ID } from './akmes_id.js';
import { ADIAFANEIA_TZAMIOU, XROMA_XORIS_YLIKO } from './stathera_ylikou.js';

/**
 * polygonOffset [factor, units] των κοντινών (ΑΚΜΕΣ-ΚΟΥΦ-01, #500): ΜΟΝΟ units, όπως οι όψεις του #487 (logiki.OFFSET_KLISIS).
 * Με factor −4 μια ξυστή όψη ερχόταν μπροστά ως 4 px κλίσης βάθους (εκατοστά), και το πλαίσιο περνούσε μπροστά από τα φιλαράκια
 * του ρολού. Με ίδια κλίση (0) σε κοντινά και μακρινά, η σειρά όπου συμπίπτουν τη δίνουν μόνο τα units: −4 < +1..+3 του μακρινού.
 */
export const OFFSET_KONTA = Object.freeze([OFFSET_KLISIS, -4]);

const ELAXISTO_MS = 150;   // ο έλεγχος απόστασης δεν τρέχει ανά καρέ
/** Χρόνοι (ADR-01 σημ. 5): ανά σελίδα με ctx.parametroi· η σταθερά πάνω = ψευδώνυμο. */
export const PROEPILOGES_KOUFOMATON_3D = Object.freeze({ elaxistoMs: ELAXISTO_MS });
/** Υλικό των κοντινών κουφωμάτων (ΠΑΡ-01): αδιαφάνεια του τζαμιού και χρώμα όταν το GLB δεν δίνει layer_rgb / yliko_rgb. */
export const YLIKO_KONTA = Object.freeze({ adiafaneiaTzamiou: ADIAFANEIA_TZAMIOU, xromaXoris: XROMA_XORIS_YLIKO });

/** Σπάει ένα BufferGeometry με ιδιότητα feature id σε {feature → BufferGeometry} (κοινή θέση/κάθετοι, δικό του index). */
export function spaseAnaFeature(THREE, geometry, onoma = '_feature_id_0') {
  const fa = geometry.getAttribute(onoma) || geometry.getAttribute('fid');
  const index = geometry.index ? geometry.index.array : null, n = index ? index.length : geometry.getAttribute('position').count;
  const omades = new Map();
  for (let i = 0; i + 2 < n; i += 3) {
    const a = index ? index[i] : i, f = fa ? Math.round(fa.getX(a)) : 0;
    if (!omades.has(f)) omades.set(f, []);
    omades.get(f).push(index ? index[i] : i, index ? index[i + 1] : i + 1, index ? index[i + 2] : i + 2);
  }
  const apo = new Map();
  for (const [f, dk] of omades) {
    const g = new THREE.BufferGeometry();
    for (const [k, att] of Object.entries(geometry.attributes)) g.setAttribute(k, att);
    g.setIndex(dk);
    apo.set(f, g);
  }
  return apo;
}

export function koufomata3d(ctx) {
  const THREE = ctx.THREE, r = ctx.r, nea = new Map();   // id ορόφου → { katastasi: 'adrani' | 'fortonei' | 'etoimo' | 'sfalma', group, meriAnaGid: Map(index → [mesh]), proigoumena: Set, zevgaria }
  let teleytaio = 0, anenergo = false;
  const { elaxistoMs } = { ...PROEPILOGES_KOUFOMATON_3D, ...ctx.parametroi };
  const energo = () => typeof r.fortosiKonta === 'function' && typeof ctx.fortoseKonta === 'function';

  const koufomataTouRec = rec => {
    const ids = new Set();
    for (const o of rec.meshes) if (o.userData.ly === 'ΚΟΥΦΩΜΑΤΑ') for (const i of o.userData.ids || []) ids.add(i);
    return [...ids].map(id => ({ id, bb: rec.feats[id]?.bb })).filter(k => Array.isArray(k.bb));
  };

  async function fortose(rec, fo) {
    const st = { katastasi: 'fortonei', group: new THREE.Group(), meri: new Map(), proigoumena: new Set(), zevgaria: new Map(), koufomata: koufomataTouRec(rec) };
    nea.set(rec.id, st);
    ctx.ev.emit('koufomataLod', { orofos: rec.id, katastasi: st.katastasi });
    try {
      const g = await ctx.fortoseKonta(rec.id, fo.koufomata_konta.sha256);
      if (ctx.katastrafike?.() || nea.get(rec.id) !== st) { disposeGroup(g.scene); return; }
      const featsKonta = g.parser.json.meshes?.[0]?.extras?.features || [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        const e = o.material.userData || {}, tzami = !!e.tzami;
        const yliko = new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide, transparent: tzami, opacity: tzami ? YLIKO_KONTA.adiafaneiaTzamiou : 1, depthWrite: !tzami, color: e.layer_rgb || e.yliko_rgb || YLIKO_KONTA.xromaXoris, polygonOffset: true, polygonOffsetFactor: OFFSET_KONTA[0], polygonOffsetUnits: OFFSET_KONTA[1] });
        for (const [f, geo] of spaseAnaFeature(THREE, o.geometry)) {
          const m = new THREE.Mesh(geo, yliko); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); m.visible = false;
          st.group.add(m);
          if (!st.meri.has(f)) st.meri.set(f, []);
          st.meri.get(f).push(m);
        }
      });
      st.zevgaria = antistoixisi(rec.feats, st.koufomata.map(k => k.id), featsKonta).zevgaria;
      // #484: τα αδιαφανή κοντινά μέρη γράφουν στο ID buffer με το id του κουφώματος του ορόφου, ώστε οι ακμές του να
      // κρατούν την ανοχή βάθους πάνω του και να κρύβονται αυστηρά πίσω από ξένα στοιχεία (akmes_id.js).
      for (const [kid, jj] of st.zevgaria) for (const j of jj) for (const m of st.meri.get(j) || []) {
        if (m.userData.idStathero !== undefined || m.material.transparent) continue;
        m.userData = { orofos: rec.id, idStathero: kid }; m.layers.enable(STROSI_ID);
      }
      st.group.name = `koufomata-konta-${rec.id}`;
      st.katastasi = 'etoimo';
      rec.group.add(st.group);
      ctx.ev.emit('koufomataLod', { orofos: rec.id, katastasi: st.katastasi });
      ctx.zitaSxediasi();
    } catch (e) {
      if (nea.get(rec.id) !== st) return;
      st.katastasi = 'sfalma';   // ο όροφος μένει μακρινός
      console.warn(`κοντινά κουφώματα ορόφου ${rec.id}: ${e.message}`);
      ctx.ev.emit('koufomataLod', { orofos: rec.id, katastasi: st.katastasi, mynima: e.message });
    }
  }

  const disposeGroup = riza => riza?.traverse?.(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose?.(); });

  /** Ο έλεγχος απόστασης: καλείται από το καρέ. Επιστρέφει true αν θέλει κι άλλο καρέ (δεν χρειάζεται: αλλάζει ορατότητα μόνο). */
  function elegxos(t) {
    if (anenergo || !energo() || t - teleytaio < elaxistoMs) return false;
    teleytaio = t;
    let allaxe = false;
    const p = new THREE.Vector3();
    for (const id of ctx.oratoi()) {
      const rec = ctx.FL.get(id), fo = ctx.flo(id);
      if (!rec?.kat || !exeiKonta(fo)) continue;
      let st = nea.get(id);
      const mAnaPx = c => ctx.emfanisi.mAnaPx(p.set(c[0], c[1], c[2]));
      if (!st) {
        // lazy: φορτώνει μόνο όταν κάποιο κούφωμα μπει στο όριο «κοντά»
        if (koufomataKonta(koufomataTouRec(rec), mAnaPx).konta.size) fortose(rec, fo);
        continue;
      }
      if (st.katastasi !== 'etoimo') continue;
      const a = koufomataKonta(st.koufomata, mAnaPx, st.proigoumena);
      for (const kid of [...a.mpikan, ...a.vgikan]) {
        const orato = a.konta.has(kid);
        for (const j of st.zevgaria.get(kid) || []) for (const m of st.meri.get(j) || []) m.visible = orato;
        allaxe = true;
      }
      st.proigoumena = a.konta;
    }
    if (allaxe) ctx.zitaSxediasi();
    return false;
  }
  ctx.proSxediasi.push(elegxos);

  return {
    api: { katastasi: id => nea.get(String(id))?.katastasi ?? 'adrani' },
    katastrofi() {
      anenergo = true;
      for (const st of nea.values()) { st.group.removeFromParent(); disposeGroup(st.group); }
      nea.clear();
    },
  };
}
