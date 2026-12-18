// Προβολή του μοντέλου (3D-ΠΡΟΒ 2), όπως τα «visual styles» των Revit / Navisworks. Πέντε τρόποι:
//   skiasi   σκίαση με ακμές (προεπιλογή)
//   grammes  κρυμμένες γραμμές: επιφάνειες στο χρώμα του χαρτιού, ακμές με μελάνι· ό,τι είναι πίσω δεν φαίνεται
//   xray     ημιδιάφανα· σε απομόνωση («Μόνο αυτό») το στοιχείο συμπαγές και τα υπόλοιπα γκρίζα ημιδιάφανα
//   syrma    συρματόπλεγμα: μόνο ακμές, και οι πίσω
//   realistiki  (3D-ΠΡΟΒ 3) χρώμα υλικού, φως περιβάλλοντος, σκιές, χωρίς ακμές· φτιάχνεται μόνο όταν διαλεχτεί (realistiki.js)
// Ακμές: οι πραγματικές του στοιχείου (akmes.js), ΕΝΑ LineSegments ανά όροφο, με την ίδια κατάσταση στοιχείων (ylika.js).
import * as THREE from 'three';
import { akmesStoixeion } from './akmes.js';
import { misoYpsos } from './kamera.js';
import { meKatastasi, simeiaKosmou } from './ylika.js';
import { realistiki } from './realistiki.js';

export const TROPOI = ['skiasi', 'grammes', 'xray', 'syrma', 'realistiki'];
const XRAY = { epifaneia: 0.16, tzami: 0.08, tomi: 0.3, akmi: 0.45, epilogi: 0.75, fantasma: 0.13 };   // αδιαφάνειες

export function emfanisi(ctx) {
  let tropos = TROPOI.includes(ctx.r.emfanisi) ? ctx.r.emfanisi : TROPOI[0];
  // uXarti: rgb + λειτουργία (0 = το χρώμα του υλικού, 1 = επίπεδο χρώμα, 2 = με σκίαση) · uEpilA: ελάχιστη αδιαφάνεια επιλεγμένου
  const uniforms = { uXarti: { value: new THREE.Vector4(1, 1, 1, 0) }, uEpilA: { value: 0 } };
  const uPx = { value: 1 };        // μ. ανά px σε βάθος 1 (ylika.js)
  const xarti = new THREE.Color(), melani = new THREE.Color(), gkri = new THREE.Color();

  /** Όλες οι ακμές ενός ορόφου σε ένα αντικείμενο (μία κλήση σχεδίασης). Φτιάχνονται όταν χρειαστούν πρώτη φορά. */
  function ftiaxeAkmes(r) {
    const meri = r.meshes.map(o => { const s = simeiaKosmou(o); return akmesStoixeion(s.thesi, s.deiktes, s.fid); });
    const enose = k => {
      const ap = new Float32Array(meri.reduce((s, m) => s + m[k].length, 0));
      let i = 0; for (const m of meri) { ap.set(m[k], i); i += m[k].length; }
      return ap;
    };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(enose('thesi'), 3));
    geo.setAttribute('fid', new THREE.BufferAttribute(enose('fid'), 1));
    geo.setAttribute('pykn', new THREE.BufferAttribute(enose('pyknotita'), 1));
    r.akmes = new THREE.LineSegments(geo, meKatastasi(new THREE.LineBasicMaterial({ color: melani, transparent: true, depthWrite: false }), r.kat, ctx.xromaEpilogis, { uPx }));
    r.akmes.renderOrder = -1;   // ημιδιάφανες, αλλά πριν από τα τζάμια
    r.akmes.name = `akmes-${r.id}`; r.akmes.raycast = () => {};
    r.group.add(r.akmes);
  }

  /** Τα κρυμμένα από την απομόνωση, γκρίζα: ίδια γεωμετρία, υλικό που δείχνει ΜΟΝΟ τα κρυφά στοιχεία. Δεν επιλέγονται. */
  function ftiaxeFantasmata(r) {
    const yl = new THREE.MeshLambertMaterial({ color: gkri, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: XRAY.fantasma, depthWrite: false, forceSinglePass: true });
    meKatastasi(yl, r.kat, ctx.xromaEpilogis, { monoKryfa: true });
    r.fantasmata = r.meshes.map(o => {
      const m = new THREE.Mesh(o.geometry, yl);
      m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld);
      m.raycast = () => {}; m.userData.apo = o;
      r.group.add(m);
      return m;
    });
  }

  function diafaneia(m, transparent, opacity, depthWrite, forceSinglePass = false) {
    if (m.transparent !== transparent) m.needsUpdate = true;
    Object.assign(m, { transparent, opacity, depthWrite, forceSinglePass });
  }

  function efarmogi() {
    const xray = tropos === 'xray', syrma = tropos === 'syrma', real = tropos === 'realistiki', apomonosi = ctx.oratotita.apomonosi, diafanes = xray && !apomonosi;
    // Σε αργό υπολογιστή (apodosi.js) οι ακμές σβήνουν όσο κινείται η εικόνα. Οι «κρυμμένες γραμμές» δείχνουν τότε σκιασμένο
    // χαρτί, αλλιώς θα έμενε κενή οθόνη· στο συρματόπλεγμα οι ακμές μένουν, γιατί δεν υπάρχει τίποτα άλλο.
    const meAkmes = syrma || (!real && !(ctx.elafry || ctx.xorisAkmes)), leitourgia = tropos !== 'grammes' ? 0 : meAkmes ? 1 : 2;
    // ρεαλιστική: δικό της υλικό ανά πλέγμα (realistiki.js)· στις άλλες, το υλικό της σκιασμένης. Η πλευρά (τομή) ακολουθεί.
    if (real && !ctx.realistiki) ctx.realistiki = realistiki(ctx);
    for (const r of ctx.FL.values()) {
      if (!r.kat) continue;
      for (const o of r.meshes) {
        const m = real ? ctx.realistiki.yliko(o) : o.userData.vasiko;
        if (o.material === m) continue;
        if (m.side !== o.material.side) { m.side = o.material.side; m.needsUpdate = true; }
        o.material = m;
      }
    }
    if (ctx.realistiki && (real || ctx.realistiki.energi)) ctx.realistiki.energo(real);
    const x = leitourgia === 2 ? xarti.clone().lerp(melani, 0.2) : xarti;
    uniforms.uXarti.value.set(x.r, x.g, x.b, leitourgia);
    uniforms.uEpilA.value = diafanes ? XRAY.epilogi : 0;
    for (const r of ctx.FL.values()) {
      if (!r.kat) continue;
      for (const o of r.meshes) {
        const tzami = o.userData.tzami;
        o.material.visible = !syrma;   // όχι o.visible: το κλικ βρίσκει τα στοιχεία και στο συρματόπλεγμα
        if (diafanes) diafaneia(o.material, true, tzami ? XRAY.tzami : XRAY.epifaneia, false, true);
        else if (tzami && tropos !== 'grammes') diafaneia(o.material, true, 0.32, false);
        else diafaneia(o.material, false, 1, true);
      }
      if (meAkmes && !r.akmes) ftiaxeAkmes(r);
      if (r.akmes) { r.akmes.visible = meAkmes; r.akmes.material.opacity = diafanes ? XRAY.akmi : 1; }
      if (xray && apomonosi && !r.fantasmata) ftiaxeFantasmata(r);
      for (const m of r.fantasmata || []) {
        const d = m.userData.apo.userData;
        m.visible = xray && apomonosi && d.exeiKryfa && !(ctx.elafry && d.elafry);
      }
    }
    ctx.zitaSxediasi();
  }

  function thema(x) {
    xarti.set(x.xarti || x.fonto); melani.set(x.melani); gkri.set(x.fantasma);
    for (const r of ctx.FL.values()) { r.akmes?.material.color.copy(melani); r.fantasmata?.[0]?.material.color.copy(gkri); }
    efarmogi();
  }

  /** Σε κάθε καρέ: η κλίμακα της οθόνης, για την πυκνότητα των ακμών. */
  function prinTiSxediasi() {
    const c = ctx.camera;
    uPx.value = 2 * misoYpsos(c, c.getWorldDirection(new THREE.Vector3()).add(c.position)) / Math.max(1, ctx.canvas.clientHeight);
    ctx.realistiki?.prinTiSxediasi();
  }

  return {
    uniforms, efarmogi, thema, prinTiSxediasi,
    /** X-ray χωρίς απομόνωση: όλα ημιδιάφανα, και το γέμισμα της τομής (gemisma.js). */
    get diafanes() { return tropos === 'xray' && !ctx.oratotita.apomonosi; },
    get adiafaneiaTomis() { return this.diafanes ? XRAY.tomi : 1; },
    /** Αλλαγή προβολής· χωρίς όρισμα, ή με άγνωστο, απλώς επιστρέφει την τρέχουσα. */
    api(t) {
      if (TROPOI.includes(t) && t !== tropos) { tropos = t; efarmogi(); ctx.ev.emit('emfanisi', tropos); }
      return tropos;
    },
  };
}
