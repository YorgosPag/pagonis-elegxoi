// 3D-ΜΕΣΑ-01, βήμα 2: οι χώροι (IfcSpace) του χωριστού GLB `index.xoroi` στο 3D. Φορτώνουν lazy, μόνο όταν ζητηθούν
// (επίπεδο ΧΩΡΟΙ_* από το «Επίπεδα 3D» ή «Μπες μέσα»), με υποχρεωτικό έλεγχο sha256 απέναντι στο ευρετήριο. Κρυφοί στην
// αρχή (index.xoroi.orato = false). Δεν μπαίνουν στη λίστα modules της κάτοψης: κάθε όροφος των χώρων κρέμεται ως παιδί
// του group του ίδιου ορόφου (ctx.FL), όπως τα κοντινά κουφώματα (koufomata3d.js), και δεν «πιάνεται» από την επιλογή.
// Πρότυπο: IFC4 IfcSpace ως ξεχωριστή ομάδα που ανάβει / σβήνει (Revit «Rooms» · Solibri «Spaces» · BIMcollab Zoom).

import { metaferePlegma } from './metafora_plegmatos.js';

export const KLEIDI_XORON = 'xoroi';
/**
 * Φόρτωση με μνήμη μόνο για το GLB των χώρων: το διαβάζουν η σελίδα (όροφος του ακινήτου), ο επιλογέας ακινήτου
 * (meleti-fortotis.js) και ο v3 όταν ανάψουν οι χώροι· μία ανάγνωση από τη βάση (όριο λήψεων του Spark).
 * Οι όροφοι περνούν όπως είναι. Σε αποτυχία ξαναδοκιμάζει.
 */
export function fortosiMeMnimi(pigi) {
  let xoroi = null;
  return id => {
    if (String(id) !== KLEIDI_XORON) return pigi(id);
    if (!xoroi) xoroi = Promise.resolve().then(() => pigi(id)).catch(e => { xoroi = null; throw e; });
    return xoroi;
  };
}

export const PROTHEMA = 'ΧΩΡΟΙ_';
export const einaiEpipedoXoron = ly => String(ly ?? '').startsWith(PROTHEMA);

/** Ο όροφος ενός mesh από το _feature_id_0 της πρώτης κορυφής (ένα primitive ανά (όροφο, υλικό), montelo_3d_glb.py). */
export function orofosMesh(mesh, feats) {
  const fa = mesh.geometry?.getAttribute?.('_feature_id_0') || mesh.geometry?.getAttribute?.('fid');
  if (!fa || !fa.count) return null;
  const f = feats?.[Math.round(fa.getX(0))]?.f;
  return f == null ? null : String(f);
}

export function xoroi3d(ctx) {
  const ix = ctx.idx?.xoroi;
  const energo = !!ix?.sha256 && typeof ctx.r?.fortosi === 'function' && typeof ctx.fortoseXorous === 'function';
  const epipeda = energo ? Object.keys(ix.layers ?? {}) : [];
  const anamma = new Set(ix?.orato ? epipeda : []);   // κρυφοί στην αρχή
  const anaOrofo = new Map();   // όροφος → { group, feats }
  let katastasi = energo ? 'adrani' : 'anenergo', yposxesi = null, sfalma = null, anestalmena = false;

  function stisimo(gltf) {
    const THREE = ctx.THREE;
    const feats = gltf.parser?.json?.meshes?.[0]?.extras?.features ?? [];
    const meshes = [];
    gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const m of meshes) {
      const ly = m.material?.userData?.layer ?? '';
      const d = ix.diafaneia?.[ly] ?? m.material?.userData?.diafaneia ?? 0.75;
      const xr = ix.layers?.[ly] ?? m.material?.userData?.layer_rgb;
      m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(xr || '#5aa0e6'), transparent: true, opacity: Math.max(0.05, 1 - d), depthWrite: false, side: THREE.DoubleSide });
      m.userData = { ...m.userData, ly, xoroi: true };
      m.raycast = () => {};   // όχι στην επιλογή / στις μετρήσεις
      m.renderOrder = 2;
      const f = orofosMesh(m, feats); if (f == null) continue;
      if (!anaOrofo.has(f)) { const g = new THREE.Group(); g.name = `xoroi_${f}`; g.visible = false; anaOrofo.set(f, { group: g, feats: [] }); }
      metaferePlegma(ctx.THREE, m, anaOrofo.get(f).group);
    }
    feats.forEach((ft, i) => { const o = anaOrofo.get(String(ft?.f)); if (o) o.feats.push({ ...ft, fid: i }); });
  }

  /** Lazy: μία φόρτωση το πολύ· νέα δοκιμή μόνο μετά από σφάλμα. */
  function fortose() {
    if (!energo) return Promise.resolve(false);
    if (yposxesi) return yposxesi;
    katastasi = 'fortonei'; ctx.ev?.emit('xoroi', { katastasi });
    yposxesi = Promise.resolve().then(() => ctx.fortoseXorous(ix.sha256)).then(gltf => {
      if (ctx.katastrafike?.()) return false;
      stisimo(gltf); katastasi = 'etoimo'; enimerose(); ctx.ev?.emit('xoroi', { katastasi }); return true;
    }, e => {
      sfalma = e; katastasi = 'sfalma'; yposxesi = null; ctx.ev?.emit('xoroi', { katastasi, sfalma: String(e?.message ?? e) }); return false;
    });
    return yposxesi;
  }

  /** Κάθε όροφος χώρων στο group του ίδιου ορόφου· ορατός όταν ο όροφος φαίνεται και το επίπεδό του είναι αναμμένο. */
  function enimerose() {
    const oratoi = new Set((ctx.oratoi?.() ?? []).map(String));
    for (const [f, o] of anaOrofo) {
      const rec = ctx.FL?.get(f) ?? ctx.FL?.get(Number(f));
      if (rec?.group && o.group.parent !== rec.group) rec.group.add(o.group);
      o.group.visible = !anestalmena && oratoi.has(f) && anamma.size > 0;
      for (const m of o.group.children) m.visible = anamma.has(m.userData.ly);
    }
    ctx.zitaSxediasi?.();
  }

  function vale(ly, orato) {
    if (!epipeda.includes(ly)) return false;
    if (orato) anamma.add(ly); else anamma.delete(ly);
    if (orato && katastasi !== 'etoimo') fortose();
    enimerose();
    ctx.ev?.emit('oratotita', { xoroi: [...anamma] });
    return true;
  }

  if (energo) ctx.ev?.on?.('orofoi', enimerose);

  return {
    energo,
    epipeda: () => [...epipeda],
    einai: ly => epipeda.includes(ly),
    orato: ly => anamma.has(ly),
    vale,
    /** «Όλα» των Επιπέδων 3D: χώροι που ξεκινούν ορατοί ξαναφαίνονται· οι κλειστοί μένουν όπως τους έβαλε ο χρήστης. */
    oratoi: () => [...anamma],
    /** Επαναφορά προηγούμενης προβολής: ακριβώς αυτά ορατά. */
    orise(lys) { anamma.clear(); for (const ly of lys) if (epipeda.includes(ly)) anamma.add(ly); if (anamma.size && katastasi !== 'etoimo') fortose(); enimerose(); },
    arxika() { if (ix?.orato) epipeda.filter(ly => !anamma.has(ly)).forEach(ly => vale(ly, true)); },
    fortose,
    /** ΦΩΣ-ΑΕΡΑΣ-01: όσο οι χώροι είναι βαμμένοι κατά κατάσταση (fos_aeras_3d.js), δεν ζωγραφίζονται και εδώ από πάνω. */
    anastoli(nai) { anestalmena = !!nai; enimerose(); },
    katastasi: () => katastasi,
    sfalma: () => sfalma,
    /** Τα στοιχεία των χώρων ενός ορόφου (features του GLB των χώρων, με fid)· [] πριν φορτωθούν. */
    featsOrofou: id => anaOrofo.get(String(id))?.feats ?? [],
    orofoi: () => [...anaOrofo.keys()],
  };
}
