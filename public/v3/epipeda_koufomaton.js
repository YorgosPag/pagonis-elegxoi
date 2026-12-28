// 3D-ΚΟΥΦ-02 (ADR-0036): τα δύο επίπεδα λεπτομέρειας των κουφωμάτων πάνω στα πλέγματα του ορόφου. Κάθε στιγμή σχεδιάζεται ΕΝΑ
// επίπεδο ανά κούφωμα, με τον πιο απλό τρόπο: οι δείκτες της γεωμετρίας έχουν μόνο τα τρίγωνα που φαίνονται. Έτσι ακμές, γέμισμα
// τομής, μέτρηση, ακτίνα και ταυτότητα, που όλα διαβάζουν τους δείκτες, βλέπουν το ίδιο με την οθόνη χωρίς δικό τους κανόνα.
import * as THREE from 'three';
import { cacheKampylon } from './ylika.js';

/** Γράφει σε κάθε κορυφή ενός αναλυτικού πλέγματος το στοιχείο του ΟΡΟΦΟΥ. apo: στοιχείο αναλυτικού → στοιχείο ορόφου· όσα δεν έχει μένουν έξω. → έμεινε κάτι; */
export function deseStonOrofo(geometria, apo) {
  const f = geometria.getAttribute('_feature_id_0');
  if (!f) return false;
  const nea = Float32Array.from({ length: f.count }, (_, i) => apo.get(Math.round(f.getX(i))) ?? -1);
  const ix = geometria.index?.array ?? Uint32Array.from({ length: f.count }, (_, i) => i), menoun = [];
  for (let t = 0; t + 2 < ix.length; t += 3) if (nea[ix[t]] >= 0) menoun.push(ix[t], ix[t + 1], ix[t + 2]);
  const a = new THREE.BufferAttribute(nea, 1);
  geometria.setAttribute('_feature_id_0', a); geometria.setAttribute('fid', a);
  geometria.setIndex(new THREE.BufferAttribute(ix.constructor.from(menoun), 1));
  return menoun.length > 0;
}

/**
 * Ένα πλέγμα που δείχνει μέρος των στοιχείων του. Μετά την ομαλή σκίαση (omali_efarmogi.js), που αλλάζει τους δείκτες.
 * → {o, exei(id), vale(fainetai: id → bool) → άλλαξε;}
 */
export function epipedoPlegmatos(o) {
  const g = o.geometry, fid = g.getAttribute('fid');
  const olo = g.index?.array ?? Uint32Array.from({ length: g.getAttribute('position').count }, (_, i) => i), maska = cacheKampylon(g).maska;
  const omades = [], ids = new Set();   // συνεχόμενα τρίγωνα του ίδιου στοιχείου
  for (let t = 0; t + 2 < olo.length; t += 3) {
    const id = Math.round(fid.getX(olo[t])), k = omades.at(-1);
    if (k?.id === id) k.eos = t + 3; else { omades.push({ id, apo: t, eos: t + 3, fainetai: true }); ids.add(id); }
  }
  return {
    o, exei: id => ids.has(id),
    vale(fainetai) {
      let allaxe = false, n = 0;
      for (const k of omades) { const nai = !!fainetai(k.id); if (nai !== k.fainetai) { k.fainetai = nai; allaxe = true; } if (nai) n += k.eos - k.apo; }
      if (!allaxe) return false;
      const ix = new olo.constructor(n), mk = maska ? new Uint8Array(n / 3) : maska;
      let i = 0;
      for (const k of omades) if (k.fainetai) { ix.set(olo.subarray(k.apo, k.eos), i); if (maska) mk.set(maska.subarray(k.apo / 3, k.eos / 3), i / 3); i += k.eos - k.apo; }
      g.dispose();   // αλλιώς ο παλιός πίνακας δεικτών μένει στην κάρτα γραφικών
      g.setIndex(new THREE.BufferAttribute(ix, 1));
      g.userData.kampyles = { maska: mk };   // η ανάλυση καμπυλών είναι ανά τρίγωνο: ακολουθεί τους δείκτες
      o.userData.adeio = n === 0;   // τίποτα να σχεδιαστεί (oratotita.js)
      o.userData.ekdosiKinisis = (o.userData.ekdosiKinisis || 0) + 1;   // όπως η κίνηση (arthroseis.js): ακμές, τομή, κουτιά και μέτρηση ξαναγίνονται
      return true;
    },
  };
}
