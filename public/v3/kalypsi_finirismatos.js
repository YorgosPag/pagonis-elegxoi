// 3D-ΦΙΝ-01: ποιο φινίρισμα ενός πακέτου σβήνει από μακριά. Μόνο όσο καλύπτεται από βάση (logiki.js, kalymmenaFinirismata).
import * as THREE from 'three';
import { emvadaOpseon, kalymmenaFinirismata } from './logiki.js';

/** Τα στοιχεία ενός φορτωμένου πακέτου {feats, meshes}, στη μορφή της kalymmenaFinirismata. Μία φορά στη φόρτωση. */
export function stoixeiaKalypsis(n) {
  const ana = new Map(), opseis = new Map();
  for (const o of n.meshes) {
    const fa = o.geometry.getAttribute('fid'); if (!fa) continue;
    if (!o.userData.tzami) emvadaOpseon(o.geometry.getAttribute('position'), fa, o.geometry.index, o.matrixWorld.elements, opseis);
  }
  for (const o of n.meshes) for (const i of o.userData.ids) {
    const x = ana.get(i) || { id: i, bb: n.feats[i]?.bb, ep: opseis.get(i), vasi: false, finirisma: false };
    if (o.userData.finirisma) x.finirisma = true; else if (!o.userData.tzami) x.vasi = true;
    ana.set(i, x);
  }
  return [...ana.values()];
}

/** Τα id φινιρίσματος του πακέτου που καλύπτονται από δική του βάση, ή από βάση άλλου πακέτου (`alles`). */
export const kalymmenaMazi = (dika, alles = []) =>
  kalymmenaFinirismata([...dika, ...alles.filter(e => e.vasi).map((e, i) => ({ ...e, id: `allo-${i}`, finirisma: false }))]);

/** Γράφει την κάλυψη στη γεωμετρία (aLodKal) και στο πακέτο (finKalymmena, για το κλικ). */
export function valeKalypsi(n, kalymmena) {
  n.finKalymmena = kalymmena;
  for (const o of n.meshes) {
    if (!o.userData.finirisma) continue;
    const fa = o.geometry.getAttribute('fid'), kal = o.geometry.getAttribute('aLodKal') ?? new THREE.BufferAttribute(new Float32Array(fa.count), 1);
    for (let i = 0; i < fa.count; i++) kal.array[i] = kalymmena.has(Math.round(fa.getX(i))) ? 1 : 0;
    kal.needsUpdate = true;
    o.geometry.setAttribute('aLodKal', kal);
  }
}
