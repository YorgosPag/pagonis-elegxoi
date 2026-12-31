// Γέμισμα τομής (poche, ISO 128-50) ΠΑΝΩ στο επίπεδο που κόβει (3D-ΠΡΟΒ 2). Πριν φαίνονταν οι πίσω όψεις των κομμένων στερεών·
// από ακριβώς πάνω, σε ορθογραφική, η μόνη πίσω όψη ενός τοίχου είναι η βάση του, που τη σκεπάζει το δάπεδο: ο τοίχος χανόταν.
// Τώρα: μέτρηση στο stencil (πίσω όψεις +1, μπροστινές −1) με κομμένα ΜΟΝΟ τα επίπεδα από τα οποία ΜΠΑΙΝΕΙ η ματιά στο μοντέλο.
// Όπου μένει διάφορο του 0, η ματιά μπήκε μέσα σε στερεό, δηλαδή εκεί φαίνεται τομή. Ένα πέρασμα για όλα τα επίπεδα μαζί.
// Μετέχουν μόνο όσα στοιχεία κόβονται και είναι πράγματι κλειστά, σε κάθε ακμή (kleista_sterea.js· αλλιώς η τρύπα τους θα μετρούσε ως στερεό).
// Σχεδιάζεται ΠΡΙΝ από το μοντέλο και γράφει βάθος, ώστε τζάμια και ακμές να μπαίνουν σωστά μπροστά του.
// ΤΟΜΗ-ISO-01: περίγραμμα κάθε κομμένου στοιχείου και γέμισμα των ανοιχτών (perigramma_tomis.js, ΜΕΤΑ από το μοντέλο)·
// χρώμα τομής ενιαίο (thema.poche) ή του υλικού του IFC (xromaTomis 'yliko': ένα πέρασμα stencil ανά χρώμα).
// ΟΜΑΔ-09: τα δίκτυα κόβονται πάντα στο χρώμα τους. Δεν μπαίνουν στο stencil (θα ήθελαν ένα πέρασμα ανά χρώμα), αλλά γεμίζουν με
// πολύγωνα όπως τα ανοιχτά: όλα τα χρώματα ενός ορόφου σε μία κλήση σχεδίασης.
import * as THREE from 'three';
import { anoixtaStoixeia, pocheOrato } from './logiki.js';
import { perigrammaTomis } from './perigramma_tomis.js';
import { PLATOS_AKMON, PLATOS_PERIGRAMMATOS } from './tomi_iso.js';
import { meKatastasi, simeiaKosmou } from './ylika.js';
import { ekdosiOrofou } from './arthroseis.js';
import { denKleinoun } from './kleista_sterea.js';
import { koutiaOrofou, seBox3 } from './koutia_thesis.js';
import { XROMA_XORIS_YLIKO } from './stathera_ylikou.js';
import { xromaSystimatos } from './xroma_systimatos.js';

export { XROMA_XORIS_YLIKO };   // για συμβατότητα: η τιμή ζει στο stathera_ylikou.js

/** Τα επίπεδα από τα οποία η ματιά περνά από την κομμένη πλευρά στην ορατή (normal = προς την ορατή). */
export function epipedaEisodou(camera, epipeda) {
  if (!camera.isOrthographicCamera) return epipeda.filter(p => p.distanceToPoint(camera.position) < 0);
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  return epipeda.filter(p => p.normal.dot(f) > 1e-9);
}

/** Το χρώμα ενός πλέγματος στην τομή: του δικτύου του, αλλιώς του υλικού (yliko_rgb του IFC, αλλιώς layer_rgb). */
export function xromaYlikou(o) {
  const e = o.userData.vasiko?.userData || {};
  return xromaSystimatos(e) || e.yliko_rgb || e.layer_rgb || XROMA_XORIS_YLIKO;
}

export function gemisma(ctx) {
  const sfragides = new THREE.Scene(), skiniFyllou = new THREE.Scene(), lista = [];
  const monoEpilegmena = { value: 0 };
  const fyllo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 0 }));
  skiniFyllou.add(fyllo);
  const xroma = new THREE.Color();
  const perigramma = perigrammaTomis(ctx);
  let tropos = ctx.r?.xromaTomis === 'yliko' ? 'yliko' : 'poche';
  let mePerigramma = true;   // ΤΟΜΗ-ISO-01: το πέρασμα μετά το μοντέλο (περίγραμμα, γέμισμα ανοιχτών)

  const yliko = (kat, side) => meKatastasi(new THREE.MeshBasicMaterial({
    side, colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: side === THREE.BackSide ? THREE.IncrementWrapStencilOp : THREE.DecrementWrapStencilOp,
  }), kat, ctx.xromaEpilogis, { monoEpilegmena });

  /**
   * Τα στερεά ενός ορόφου σε μία γεωμετρία (2 κλήσεις σχεδίασης). Μετέχουν όσα στοιχεία κλείνουν σε κάθε ακμή
   * (denKleinoun): το «κλειστό» του υλικού είναι ένδειξη, όχι εγγύηση, και ό,τι δεν κλείνει θα έβαφε και έξω από το επίπεδο. Ποια τρίγωνα σχεδιάζονται το ορίζουν οι δείκτες (kommena).
   * trigona: ΟΛΑ τα τρίγωνα ανά στοιχείο (για το περίγραμμα) · klista: τα κλειστά ανά στοιχείο και χρώμα υλικού (stencil) ·
   * anoixta: όσα γεμίζουν με πολύγωνα ανά στοιχείο: τα ανοιχτά και όλα τα δίκτυα· systimata: τα στοιχεία δικτύων → είναι κλειστό;
   * sxedon: ανοιχτά μόνο κατά λίγο (anoixtaStoixeia): όχι στο stencil, αλλά το κλικ στην τομή τους τα πιάνει.
   */
  function trigonaOrofou(rec) {
    const meri = rec.meshes.filter(o => !o.userData.tzami).map(o => ({ o, ...simeiaKosmou(o) })), n = meri.reduce((s, m) => s + m.fid.length, 0);
    const thesi = new Float32Array(n * 3), fid = new Float32Array(n), el = new Float32Array(n), xr = new Float32Array(n * 3);
    const trigona = new Map(), klista = new Map(), anoixta = new Map(), xromata = new Map(), systimata = new Map(), sxedon = new Set(), c = new THREE.Color();
    const meros = (m, id) => { let s = m.get(id); if (!s) { s = { varia: [], elafria: [] }; m.set(id, s); } return s; };
    let arxi = 0, posoi = 0;
    for (const { o, thesi: th, fid: f, deiktes } of meri) {
      const anoixtaMeri = denKleinoun(th, deiktes, f), poly = new Set(anoixtaStoixeia(th, deiktes, f, o.userData.kleisto ? 0.05 : 0.001));
      for (const id of anoixtaMeri) if (!poly.has(id)) sxedon.add(id);
      const hex = xromaYlikou(o), diktyo = !!xromaSystimatos(o.userData.vasiko?.userData), k = o.userData.elafry ? 'elafria' : 'varia';
      c.set(hex);
      thesi.set(th, arxi * 3); fid.set(f, arxi);
      for (let i = 0; i < f.length; i++) { xr[(arxi + i) * 3] = c.r; xr[(arxi + i) * 3 + 1] = c.g; xr[(arxi + i) * 3 + 2] = c.b; el[arxi + i] = o.userData.elafry ? 1 : 0; }
      for (let t = 0; t + 2 < deiktes.length; t += 3) {
        const id = f[deiktes[t]], tr = [deiktes[t] + arxi, deiktes[t + 1] + arxi, deiktes[t + 2] + arxi];
        meros(trigona, id)[k].push(...tr);
        if (!xromata.has(id)) xromata.set(id, [c.r, c.g, c.b]);
        if (diktyo && !systimata.has(id)) systimata.set(id, !poly.has(id));
        if (diktyo || anoixtaMeri.has(id)) { meros(anoixta, id)[k].push(...tr); continue; }
        let ana = klista.get(id);
        if (!ana) { ana = new Map(); klista.set(id, ana); }
        meros(ana, hex)[k].push(...tr);
        posoi += 3;
      }
      arxi += f.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(thesi, 3));
    geo.setAttribute('fid', new THREE.BufferAttribute(fid, 1));
    geo.setAttribute('el', new THREE.BufferAttribute(el, 1));
    geo.setAttribute('xr', new THREE.BufferAttribute(xr, 3));
    if (systimata.size) geo.setAttribute('sys', new THREE.BufferAttribute(Uint8Array.from(fid, id => (systimata.has(id) ? 1 : 0)), 1));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(posoi), 1));
    return { geo, trigona, klista, anoixta, xromata, systimata, sxedon, ekdosi: ekdosiOrofou(rec) };
  }

  /** Τα κουτιά όπως τα βλέπει και η επιλογή (koutia_thesis.js): στοίβες και όσα κινήθηκαν στην τρέχουσα θέση τους. */
  const koutiaTora = rec => koutiaOrofou(rec).map(b => (b ? seBox3(b) : null));

  /**
   * Το αντίγραφο του ορόφου για την τομή. 3D-ΕΛΑΦ-03: το ζητά η kommena, στην πρώτη τομή που κόβει κάτι σε αυτόν· στο άνοιγμα δεν φτιάχνεται.
   */
  function vale(rec) {
    const tr = trigonaOrofou(rec), { geo } = tr, omada = new THREE.Group();
    for (const side of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(geo, yliko(rec.kat, side)); m.frustumCulled = false; omada.add(m); }
    sfragides.add(omada);
    rec.gemisma = {
      ...tr, omada, koutia: koutiaTora(rec),
      kommena: new Set(), kommenaOla: new Set(), xromataKommenon: [], epipeda: [], varia: 0, ola: 0,
    };
    perigramma.vale(rec);
    lista.push(rec);
  }

  // όροφος χωρίς αντίγραφο → {epipeda, ekdosi}: η τρέχουσα τομή, που δεν κόβει τίποτα σε αυτόν
  const epipedaXoris = new WeakMap();
  /** Κόβουν τα επίπεδα κάποιο στοιχείο του ορόφου; Ίδιος κανόνας με την kommena, μόνο από τα κουτιά. */
  function kovetai(rec, epipeda) {
    const koutia = koutiaTora(rec);
    return rec.meshes.some(o => !o.userData.tzami && (o.userData.ids ?? [null]).some(id => !koutia[id] || pocheOrato(koutia[id], epipeda)));
  }

  /** Τα τρίγωνα στις τρέχουσες θέσεις, μετά από κίνηση. Μαζί και τα κουτιά: το bb του μοντέλου είναι κλειστό. */
  function freskare(rec) {
    const g = rec.gemisma, palia = g.geo;
    Object.assign(g, trigonaOrofou(rec));
    for (const m of g.omada.children) m.geometry = g.geo;
    g.koutia = koutiaTora(rec);
    palia.dispose();
  }

  /** Τέλος κίνησης: με ενεργή τομή ξαναφτιάχνονται τώρα το γέμισμα και το περίγραμμα· χωρίς τομή, στην επόμενη (kommena). true αν άλλαξαν. */
  function ananeosi(rec) {
    const g = rec.gemisma, e = epipedaXoris.get(rec);
    if (!g && e?.epipeda.length && e.ekdosi !== ekdosiOrofou(rec)) { kommena(rec, e.epipeda); return !!rec.gemisma; }   // κινήθηκε, και ίσως μπήκε στην τομή
    if (!g?.epipeda.length || g.ekdosi === ekdosiOrofou(rec)) return false;
    kommena(rec, g.epipeda);
    return true;
  }

  /**
   * Ποια στοιχεία του ορόφου κόβουν αυτά τα επίπεδα. Καλείται από το tomes.js σε κάθε αλλαγή τομής.
   * Σειρά δεικτών: ενιαίο χρώμα → [όλα τα βαριά, όλα τα ελαφριά]· χρώμα υλικού → ανά χρώμα [βαριά, ελαφριά] (xromataKommenon).
   */
  function kommena(rec, epipeda) {
    if (!rec.gemisma) {
      epipedaXoris.set(rec, { epipeda, ekdosi: ekdosiOrofou(rec) });
      if (!epipeda.length || !rec.kat || !kovetai(rec, epipeda)) return;
      epipedaXoris.delete(rec); vale(rec);
    }
    const g = rec.gemisma;
    if (epipeda.length && g.ekdosi !== ekdosiOrofou(rec)) freskare(rec);
    g.epipeda = epipeda;
    const kovei = id => (g.koutia[id] ? pocheOrato(g.koutia[id], epipeda) : epipeda.length > 0);
    const stencil = [...g.klista.keys()].filter(kovei);
    g.kommena = new Set([...stencil, ...[...g.sxedon].filter(kovei), ...[...g.systimata].filter(([id, kleisto]) => kleisto && kovei(id)).map(([id]) => id)]);   // το κλικ στην τομή τους τα πιάνει (pyrinas.aktina)
    g.kommenaOla = new Set([...g.trigona.keys()].filter(kovei));
    const ix = g.geo.index;
    let n = 0;
    g.xromataKommenon = [];
    if (tropos === 'yliko') {
      const ana = new Map();
      for (const id of stencil) for (const [hex, m] of g.klista.get(id)) { if (!ana.has(hex)) ana.set(hex, []); ana.get(hex).push(m); }
      for (const [hex, meri] of ana) {
        const arxi = n;
        for (const m of meri) { ix.array.set(m.varia, n); n += m.varia.length; }
        const varia = n - arxi;
        for (const m of meri) { ix.array.set(m.elafria, n); n += m.elafria.length; }
        g.xromataKommenon.push({ hex, arxi, varia, ola: n - arxi });
      }
      g.varia = n;
    } else {
      for (const k of ['varia', 'elafria']) {
        for (const id of stencil) for (const m of g.klista.get(id).values()) { ix.array.set(m[k], n); n += m[k].length; }
        if (k === 'varia') g.varia = n;
      }
    }
    g.ola = n;
    ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true;
    perigramma.kommena(rec, epipeda);
  }

  function kalypse(rr, epipeda, eisodou) {
    let perasmata = 0;
    rr.clippingPlanes = eisodou;
    rr.render(sfragides, ctx.camera); perasmata++;
    const kouti = ctx.oria(ctx.SEIRA), megethos = kouti.getSize(new THREE.Vector3()).length() * 2 + 10, kentro = kouti.getCenter(new THREE.Vector3());
    for (const p of eisodou) {
      p.projectPoint(kentro, fyllo.position);
      fyllo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.normal);
      fyllo.scale.set(megethos, megethos, 1);
      rr.clippingPlanes = epipeda.filter(x => x !== p);
      rr.render(skiniFyllou, ctx.camera); perasmata++;
    }
    return perasmata;
  }

  /** Χρώμα υλικού: ένα πέρασμα (stencil + φύλλα) ανά χρώμα, για όλους τους ορόφους μαζί. */
  function kalypseAnaXroma(rr, epipeda, eisodou) {
    const m = fyllo.material, xromataOla = new Set(lista.flatMap(r => r.gemisma.xromataKommenon.map(x => x.hex)));
    const oratos = new Map(lista.map(r => [r, r.gemisma.omada.visible]));
    let perasmata = 0, proto = true;
    for (const hex of xromataOla) {
      let kati = false;
      for (const r of lista) {
        const g = r.gemisma, x = g.xromataKommenon.find(y => y.hex === hex), n = x ? (ctx.elafry ? x.varia : x.ola) : 0;
        g.omada.visible = oratos.get(r) && n > 0;
        if (g.omada.visible) { g.geo.setDrawRange(x.arxi, n); kati = true; }
      }
      if (!kati) continue;
      if (!proto) rr.clearStencil();
      proto = false;
      m.color.set(hex);
      perasmata += kalypse(rr, epipeda, eisodou);
    }
    for (const [r, v] of oratos) { r.gemisma.omada.visible = v; r.gemisma.geo.setDrawRange(0, ctx.elafry ? r.gemisma.varia : r.gemisma.ola); }
    return perasmata;
  }

  /** Πριν από τη σχεδίαση του μοντέλου. Επιστρέφει πόσα περάσματα έκανε· 0 = καμία τομή δεν φαίνεται και η οθόνη ΔΕΝ καθαρίστηκε. */
  function sxediase(rr) {
    const epipeda = rr.clippingPlanes, eisodou = epipedaEisodou(ctx.camera, epipeda);
    if (!eisodou.length || ctx.emfanisi.api() === 'syrma') return 0;
    for (const { gemisma: g, group } of lista) {
      // ελαφριά λειτουργία: κουφώματα και κάγκελα δεν φαίνονται, ούτε η τομή τους. Με χρώμα υλικού τα ελαφριά είναι ανά χρώμα
      // (kalypseAnaXroma): εδώ μετρά μόνο αν υπάρχει κάτι να σχεδιαστεί.
      const n = ctx.elafry ? (tropos === 'yliko' ? g.xromataKommenon.reduce((s, x) => s + x.varia, 0) : g.varia) : g.ola;
      g.omada.visible = group.visible && n > 0;
      g.geo.setDrawRange(0, tropos === 'yliko' ? g.ola : n);
    }
    if (!lista.some(r => r.gemisma.omada.visible)) return 0;
    const m = fyllo.material, { diafanes, adiafaneiaTomis } = ctx.emfanisi;
    if (m.transparent !== diafanes) m.needsUpdate = true;
    m.transparent = diafanes; m.opacity = adiafaneiaTomis; m.depthWrite = !diafanes;
    m.color.copy(xroma); monoEpilegmena.value = 0;
    rr.autoClear = false; rr.clear();
    let perasmata = tropos === 'yliko' ? kalypseAnaXroma(rr, epipeda, eisodou) : kalypse(rr, epipeda, eisodou);
    // το επιλεγμένο, αν κόβεται: ξανά μόνο αυτό, με το χρώμα της επιλογής
    const ep = ctx.epilogi.trexousa;
    let xromaEp = xroma;
    for (const { id, gemisma: g } of lista) {
      g.omada.visible &&= !!ep && id === ep.orofos && g.kommena.has(ep.id) && g.klista.has(ep.id);
      if (g.omada.visible) {
        g.geo.setDrawRange(0, ctx.elafry ? g.varia : g.ola);
        if (tropos === 'yliko') { const c = g.xromata.get(ep.id); if (c) xromaEp = new THREE.Color().setRGB(...c); }
      }
    }
    if (lista.some(r => r.gemisma.omada.visible)) {
      m.color.copy(xromaEp).lerp(ctx.xromaEpilogis.value, 0.72); monoEpilegmena.value = 1;
      const func = m.depthFunc; m.depthFunc = THREE.LessEqualDepth;
      rr.clearStencil();
      perasmata += kalypse(rr, epipeda, eisodou);
      m.depthFunc = func;
    }
    rr.clippingPlanes = epipeda; rr.autoClear = true;
    return perasmata;
  }

  /** ΜΕΤΑ από το μοντέλο (pyrinas.js): περίγραμμα και γέμισμα των ανοιχτών. Επιστρέφει πόσα περάσματα έκανε. */
  function metaModelou(rr) {
    const epipeda = rr.clippingPlanes, eisodou = epipedaEisodou(ctx.camera, epipeda);
    if (!eisodou.length || !mePerigramma) return 0;
    // ISO 128-23: η γραμμή της τομής φαίνεται σε κάθε προβολή· στο συρματόπλεγμα μόνο αυτή (χωρίς γέμισμα)
    return perigramma.sxediase(rr, epipeda, eisodou, ctx.emfanisi.api() === 'syrma');
  }

  return {
    vale, kommena, ananeosi, sxediase, metaModelou,
    thema(x) { xroma.set(x.poche); perigramma.thema(x); },
    /** 'poche' (ενιαίο χρώμα τομής, προεπιλογή) ή 'yliko' (χρώμα υλικού του IFC). Χωρίς όρισμα: το τρέχον. */
    /** Περίγραμμα της τομής (ISO 128-23): με boolean ανάβει / σβήνει· επιστρέφει {energo, platos, akmes} (πάχη σε px οθόνης). */
    perigrammaTomis(k) {
      if (k !== undefined) mePerigramma = !!k;
      return { energo: mePerigramma, platos: PLATOS_PERIGRAMMATOS, akmes: PLATOS_AKMON };
    },
    xromaTomis(t) {
      if (t === undefined) return tropos;
      tropos = t === 'yliko' ? 'yliko' : 'poche';
      perigramma.xromaTomis(tropos);
      for (const rec of lista) kommena(rec, rec.gemisma.epipeda);
      return tropos;
    },
    katastrofi() {
      perigramma.katastrofi();
      fyllo.geometry.dispose(); fyllo.material.dispose();
      for (const { gemisma: g } of lista) { g.geo.dispose(); g.omada.children.forEach(m => m.material.dispose()); }
      lista.length = 0;
    },
  };
}
