// Γέμισμα τομής (poche, ISO 128-50) ΠΑΝΩ στο επίπεδο που κόβει (3D-ΠΡΟΒ 2). Πριν φαίνονταν οι πίσω όψεις των κομμένων στερεών·
// από ακριβώς πάνω, σε ορθογραφική, η μόνη πίσω όψη ενός τοίχου είναι η βάση του, που τη σκεπάζει το δάπεδο: ο τοίχος χανόταν.
// Τώρα: μέτρηση στο stencil (πίσω όψεις +1, μπροστινές −1) με κομμένα ΜΟΝΟ τα επίπεδα από τα οποία ΜΠΑΙΝΕΙ η ματιά στο μοντέλο.
// Όπου μένει διάφορο του 0, η ματιά μπήκε μέσα σε στερεό, δηλαδή εκεί φαίνεται τομή. Ένα πέρασμα για όλα τα επίπεδα μαζί.
// Μετέχουν μόνο όσα στοιχεία κόβονται και είναι πράγματι κλειστά (αλλιώς η τρύπα τους θα μετρούσε ως στερεό).
// Σχεδιάζεται ΠΡΙΝ από το μοντέλο και γράφει βάθος, ώστε τζάμια και ακμές να μπαίνουν σωστά μπροστά του.
import * as THREE from 'three';
import { anoixtaStoixeia, pocheOrato } from './logiki.js';
import { meKatastasi, simeiaKosmou } from './ylika.js';

/** Τα επίπεδα από τα οποία η ματιά περνά από την κομμένη πλευρά στην ορατή (normal = προς την ορατή). */
export function epipedaEisodou(camera, epipeda) {
  if (!camera.isOrthographicCamera) return epipeda.filter(p => p.distanceToPoint(camera.position) < 0);
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  return epipeda.filter(p => p.normal.dot(f) > 1e-9);
}

export function gemisma(ctx) {
  const sfragides = new THREE.Scene(), skiniFyllou = new THREE.Scene(), lista = [];
  const monoEpilegmena = { value: 0 };
  const fyllo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 0 }));
  skiniFyllou.add(fyllo);
  const xroma = new THREE.Color();

  const yliko = (kat, side) => meKatastasi(new THREE.MeshBasicMaterial({
    side, colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: side === THREE.BackSide ? THREE.IncrementWrapStencilOp : THREE.DecrementWrapStencilOp,
  }), kat, ctx.xromaEpilogis, { monoEpilegmena });

  /**
   * Τα στερεά ενός ορόφου σε μία γεωμετρία (2 κλήσεις σχεδίασης). Μετέχουν όσα στοιχεία είναι πράγματι κλειστά: το «κλειστό»
   * του υλικού είναι ένδειξη, όχι εγγύηση. Ποια τρίγωνα σχεδιάζονται το ορίζουν οι δείκτες (kommena).
   */
  function vale(rec) {
    const meri = rec.meshes.filter(o => !o.userData.tzami).map(o => ({ o, ...simeiaKosmou(o) })), n = meri.reduce((s, m) => s + m.fid.length, 0);
    const thesi = new Float32Array(n * 3), fid = new Float32Array(n), trigona = new Map();   // στοιχείο → δείκτες, χωριστά τα «ελαφριά»
    let arxi = 0, posoi = 0;
    for (const { o, thesi: th, fid: f, deiktes } of meri) {
      const anoixta = new Set(anoixtaStoixeia(th, deiktes, f, o.userData.kleisto ? 0.05 : 0.001));
      thesi.set(th, arxi * 3); fid.set(f, arxi);
      for (let t = 0; t + 2 < deiktes.length; t += 3) {
        const id = f[deiktes[t]];
        if (anoixta.has(id)) continue;
        const s = trigona.get(id) || { varia: [], elafria: [] }; trigona.set(id, s);
        s[o.userData.elafry ? 'elafria' : 'varia'].push(deiktes[t] + arxi, deiktes[t + 1] + arxi, deiktes[t + 2] + arxi);
        posoi += 3;
      }
      arxi += f.length;
    }
    const geo = new THREE.BufferGeometry(), omada = new THREE.Group();
    geo.setAttribute('position', new THREE.BufferAttribute(thesi, 3));
    geo.setAttribute('fid', new THREE.BufferAttribute(fid, 1));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(posoi), 1));
    for (const side of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(geo, yliko(rec.kat, side)); m.frustumCulled = false; omada.add(m); }
    sfragides.add(omada);
    const koutia = rec.feats.map(x => (x.bb ? new THREE.Box3(new THREE.Vector3(...x.bb.slice(0, 3)), new THREE.Vector3(...x.bb.slice(3))) : null));
    rec.gemisma = { omada, geo, trigona, koutia, kommena: new Set(), varia: 0, ola: 0 };
    lista.push(rec);
  }

  /** Ποια στοιχεία του ορόφου κόβουν αυτά τα επίπεδα. Καλείται από το tomes.js σε κάθε αλλαγή τομής. */
  function kommena(rec, epipeda) {
    const g = rec.gemisma;
    if (!g) return;
    g.kommena = new Set([...g.trigona.keys()].filter(id => (g.koutia[id] ? pocheOrato(g.koutia[id], epipeda) : epipeda.length > 0)));
    const ix = g.geo.index;
    let n = 0;
    for (const k of ['varia', 'elafria']) {
      for (const id of g.kommena) { const t = g.trigona.get(id)[k]; ix.array.set(t, n); n += t.length; }
      if (k === 'varia') g.varia = n;
    }
    g.ola = n;
    ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true;
  }

  function kalypse(rr, epipeda, eisodou) {
    let calls = 0;
    rr.clippingPlanes = eisodou;
    rr.render(sfragides, ctx.camera); calls += rr.info.render.calls;
    const kouti = ctx.oria(ctx.SEIRA), megethos = kouti.getSize(new THREE.Vector3()).length() * 2 + 10, kentro = kouti.getCenter(new THREE.Vector3());
    for (const p of eisodou) {
      p.projectPoint(kentro, fyllo.position);
      fyllo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.normal);
      fyllo.scale.set(megethos, megethos, 1);
      rr.clippingPlanes = epipeda.filter(x => x !== p);
      rr.render(skiniFyllou, ctx.camera); calls += rr.info.render.calls;
    }
    return calls;
  }

  /** Πριν από τη σχεδίαση του μοντέλου. Επιστρέφει κλήσεις σχεδίασης· 0 = καμία τομή δεν φαίνεται και η οθόνη ΔΕΝ καθαρίστηκε. */
  function sxediase(rr) {
    const epipeda = rr.clippingPlanes, eisodou = epipedaEisodou(ctx.camera, epipeda);
    if (!eisodou.length || ctx.emfanisi.api() === 'syrma') return 0;
    for (const { gemisma: g, group } of lista) {
      const n = ctx.elafry ? g.varia : g.ola;   // ελαφριά λειτουργία: κουφώματα και κάγκελα δεν φαίνονται, ούτε η τομή τους
      g.omada.visible = group.visible && n > 0;
      g.geo.setDrawRange(0, n);
    }
    if (!lista.some(r => r.gemisma.omada.visible)) return 0;
    const m = fyllo.material, { diafanes, adiafaneiaTomis } = ctx.emfanisi;
    if (m.transparent !== diafanes) m.needsUpdate = true;
    m.transparent = diafanes; m.opacity = adiafaneiaTomis; m.depthWrite = !diafanes;
    m.color.copy(xroma); monoEpilegmena.value = 0;
    rr.autoClear = false; rr.clear();
    let calls = kalypse(rr, epipeda, eisodou);
    // το επιλεγμένο, αν κόβεται: ξανά μόνο αυτό, με το χρώμα της επιλογής
    const ep = ctx.epilogi.trexousa;
    for (const { id, gemisma: g } of lista) g.omada.visible &&= !!ep && id === ep.orofos && g.kommena.has(ep.id);
    if (lista.some(r => r.gemisma.omada.visible)) {
      m.color.copy(xroma).lerp(ctx.xromaEpilogis.value, 0.72); monoEpilegmena.value = 1;
      const func = m.depthFunc; m.depthFunc = THREE.LessEqualDepth;
      rr.clearStencil();
      calls += kalypse(rr, epipeda, eisodou);
      m.depthFunc = func;
    }
    rr.clippingPlanes = epipeda; rr.autoClear = true;
    return calls;
  }

  return {
    vale, kommena, sxediase,
    thema(x) { xroma.set(x.poche); },
    katastrofi() {
      fyllo.geometry.dispose(); fyllo.material.dispose();
      for (const { gemisma: g } of lista) { g.geo.dispose(); g.omada.children.forEach(m => m.material.dispose()); }
      lista.length = 0;
    },
  };
}
