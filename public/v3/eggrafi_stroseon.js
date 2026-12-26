// ΜΕΛ-ΕΠΙΛ-02: μία επιλογή για όλα. Οι στρώσεις της μελέτης (έπιπλα, φύλλα, συρτάρια, σημεία Η/Μ) γίνονται ΕΓΓΡΑΦΗ με την
// ίδια μορφή που έχει ένας όροφος του IFC στον πυρήνα (feats, kat, meshes: ctx.FL), και μπαίνουν στο ctx.xena. Έτσι η επιλογή
// (epilogi.js), η προεπισήμανση και το Tab (perasma.js), η απομόνωση (oratotita.js, parathyro_apomonosis.js) και η εστίαση
// δουλεύουν με τον ΙΔΙΟ κώδικα και το ίδιο χρώμα. Όταν τα έπιπλα έρθουν ως IfcFurniture, θα είναι στοιχεία του ορόφου και
// αυτή η εγγραφή απλώς δεν θα έχει τίποτα να δηλώσει.
// Κάθε πλέγμα παίρνει attribute `fid` (όπως το _FEATURE_ID_0 του GLB) και η κατάσταση (κρυφό, επιλογή, πέρασμα) γράφεται στο
// ίδιο υλικό με τον shader των στοιχείων του IFC (ylika.meKatastasi): ορατή σε κάθε υλικό, και σε ημιδιάφανο.
import * as THREE from 'three';
import { KANALI, KatastasiStoixeion, meKatastasi } from './ylika.js';
import { kleidi } from './logiki.js';
import { einaiOrato, krymmeniEtiketa, simeioEtiketas, STROSI_YPSON } from './epilogi_stroseon.js';
import { OROFOS_STROSEON } from './orofos_stroseon.js';

export { OROFOS_STROSEON };

/** Ελάχιστη αδιαφάνεια του επιλεγμένου σε ημιδιάφανο υλικό (ίδια με το X-ray του emfanisi.js). */
export const PROEPILOGES_EGGRAFIS = Object.freeze({ adiafaneiaEpilogis: 0.75 });

/** Η κατάσταση των στοιχείων· οι ετικέτες (sprite) δεν περνούν από τον shader και κρύβονται με τις στρώσεις της κάμερας. */
class KatastasiStroseon extends KatastasiStoixeion {
  constructor(n) { super(n); this.etiketes = []; }
  ananeoseEtiketes() { for (const [o, id] of this.etiketes) if (this.get(id, KANALI.kryfo)) o.layers.disable(0); else o.layers.enable(0); }
  set(id, kanali, timi) { super.set(id, kanali, timi); if (kanali === KANALI.kryfo) this.ananeoseEtiketes(); }
  ola(kanali, timi) { super.ola(kanali, timi); if (kanali === KANALI.kryfo) this.ananeoseEtiketes(); }
}

/** Σταθερό fid σε όλες τις κορυφές· γεωμετρία που μοιράζεται με άλλο στοιχείο αντιγράφεται. */
function valeFid(o, id) {
  const palio = o.geometry.getAttribute('fid');
  if (palio && palio.getX(0) !== id) o.geometry = o.geometry.clone();
  o.geometry.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count).fill(id), 1));
}

/**
 * Η εγγραφή των στρώσεων. riza = η ομάδα τους (ήδη στη θέση της). Στοιχείο = ό,τι έχει ίδιο userData.i (ο δείκτης της
 * πληροφορίας στη σελίδα). Ακμές και τόξα χωρίς δείκτη ανήκουν στο στοιχείο της ίδιας στρώσης που χτίστηκε πριν από αυτά·
 * ό,τι μένει (διαδρομή, ζώνες) κρύβεται στην απομόνωση αλλά δεν επιλέγεται (`mono: 'orato'`).
 * @param {THREE.Object3D} riza
 * @param {{perigrapse?: ({kouti, l, i, o}) => object, onoma?: string, ekAnaMetro?: number, xromaEpilogis?: {value}}} r
 *   perigrapse = τα πεδία του στοιχείου (stoixeia_meletis.perigrafeasMeletis)· kouti σε εκ. της μελέτης (x, y κάτοψης, ύψος)
 */
export function eggrafiStroseon(riza, { perigrapse = () => ({}), onoma = 'Μελέτη', xromaEpilogis = { value: new THREE.Color('#ffb300') }, ...parametroi } = {}) {
  const P = { ...PROEPILOGES_EGGRAFIS, ...parametroi };
  riza.updateMatrixWorld(true);
  const omades = new Map(), sprites = [];   // κλειδί → {i, l, melh}
  let teleytaio = null;
  riza.traverse(o => {
    const l = String(o.userData?.l ?? ''), i = o.userData?.i;
    if (o.isSprite) { sprites.push(o); return; }
    if (!(o.isMesh || o.isLine) || !o.geometry?.getAttribute?.('position')?.count) return;
    if (i != null) teleytaio = { k: `i${i}`, l };
    else if (teleytaio?.l !== l) teleytaio = { k: `l${l}`, l };
    if (!omades.has(teleytaio.k)) omades.set(teleytaio.k, { i: i ?? null, l, melh: [] });
    omades.get(teleytaio.k).melh.push(o);
  });

  // κουτί στις μονάδες της μελέτης: ως προς τη ρίζα, z = −y της σελίδας
  const pros = riza.matrixWorld.clone().invert(), M = new THREE.Matrix4(), b = new THREE.Box3();
  const koutiMeletis = melh => {
    const k = new THREE.Box3();
    for (const o of melh) { o.geometry.computeBoundingBox(); k.union(b.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(pros, o.matrixWorld))); }
    return [k.min.x, -k.max.z, k.max.x, -k.min.z, k.min.y, k.max.y];
  };
  const lista = [...omades.values()].map(g => {
    const plegmata = g.melh.filter(o => o.isMesh);
    const x = g.i == null ? { mono: 'orato', n: '' } : perigrapse({ kouti: koutiMeletis(plegmata.length ? plegmata : g.melh), l: g.l, i: g.i, o: plegmata[0] ?? null }) ?? {};
    return { ...g, plegmata, feat: { ...x, i: g.i } };
  });

  const feats = lista.map(g => g.feat), kat = new KatastasiStroseon(feats.length), idTou = new Map(), ylika = new Set();
  const emfanisi = { uXarti: { value: new THREE.Vector4(0, 0, 0, 0) }, uEpilA: { value: P.adiafaneiaEpilogis } };
  lista.forEach((g, id) => {
    for (const o of g.melh) {
      idTou.set(o, id); valeFid(o, id);
      if (o.isMesh) o.userData.ids = [id];   // όπως τα πλέγματα του ορόφου: το διαβάζει το παράθυρο απομόνωσης
      for (const m of [o.material].flat()) if (!ylika.has(m)) { ylika.add(m); meKatastasi(m, kat, xromaEpilogis, { emfanisi }); m.needsUpdate = true; }
    }
  });
  for (const o of sprites) { const id = idTou.get(simeioEtiketas(o)); if (id != null) { idTou.set(o, id); kat.etiketes.push([o, id]); } }

  const epilexima = id => feats[id] && feats[id].mono !== 'orato';
  const stoxoi = [...idTou.keys()].filter(o => !o.isLine && epilexima(idTou.get(o)));
  return {
    id: OROFOS_STROSEON, onoma, xeno: true, group: riza, feats, kat, meshes: lista.flatMap(g => g.plegmata),
    /** Το στοιχείο ενός αντικειμένου της σκηνής (πλέγμα, ακμή, ετικέτα) ή undefined. */
    idTou: o => idTou.get(o),
    /** Κουτιά ανά στοιχείο ΤΩΡΑ (φύλλα και συρτάρια κινούνται)· null = δεν φαίνεται ή δεν επιλέγεται (koutia_thesis.koutiaOrofou). */
    koutia() {
      riza.updateMatrixWorld(true);
      return lista.map((g, id) => {
        const k = new THREE.Box3();
        if (epilexima(id)) for (const o of g.plegmata) if (einaiOrato(o)) k.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        return k.isEmpty() ? null : [...k.min.toArray(), ...k.max.toArray()];
      });
    },
    /** Χτυπήματα της ακτίνας στα ορατά, μη κρυφά στοιχεία, με τη μορφή του ctx.aktina. Η ετικέτα ύψους μετρά ως το σημείο της. */
    xtypimata(raycaster) {
      riza.updateMatrixWorld(true);
      return raycaster.intersectObjects(stoxoi.filter(o => einaiOrato(o) && !krymmeniEtiketa(o) && !kat.get(idTou.get(o), KANALI.kryfo)), false).map(h => {
        const id = idTou.get(h.object);
        return { orofos: OROFOS_STROSEON, id, k: kleidi(OROFOS_STROSEON, id), simeio: h.point.clone(), apostasi: h.distance, tzami: false, etiketa: h.object.userData.l === STROSI_YPSON };
      });
    },
    apothesi: () => kat.dispose(),
  };
}
