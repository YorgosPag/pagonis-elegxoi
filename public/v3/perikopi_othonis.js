// Ό,τι είναι έξω από την οθόνη δεν πάει στην κάρτα γραφικών (3D-ΕΛΑΦ-02, ADR-0036). Το three.js αφήνει έξω ολόκληρα πλέγματα, με μια
// σφαίρα γύρω τους· κάθε πλέγμα όμως απλώνεται σε όλο τον όροφο, άρα από κοντά σχεδιάζονταν σχεδόν όλα για να φανούν λίγα.
// Εδώ, για ένα καρέ, κάθε πλέγμα σχεδιάζει μόνο από το πρώτο ως το τελευταίο στοιχείο του που ακουμπά την οπτική πυραμίδα (drawRange,
// με τα κουτιά του evretirio_aktinas.js). Ίδια κλήση σχεδίασης, ίδια γεωμετρία, ίδια εικόνα: λείπουν μόνο τρίγωνα εκτός οθόνης.
import * as THREE from 'three';
import { etoimoEvretirio } from './evretirio_aktinas.js';

/** Τιμές (ADR-0003): ανά σελίδα με `parametroi`. */
export const PROEPILOGES_PERIKOPIS = Object.freeze({ perikopiOthonis: true });   // false: όπως πριν, ολόκληρα τα πλέγματα

/** Θέση κουτιού (6 αριθμοί από το b) ως προς τα επίπεδα [x, y, z, w]: 0 = έξω, 1 = κόβεται, 2 = ολόκληρο μέσα. */
function thesi(K, b, E) {
  let mesa = 2;
  for (let i = 0; i < E.length; i += 4) {
    const x = E[i], y = E[i + 1], z = E[i + 2], w = E[i + 3];
    if (x * K[x > 0 ? b + 3 : b] + y * K[y > 0 ? b + 4 : b + 1] + z * K[z > 0 ? b + 5 : b + 2] + w < 0) return 0;
    if (mesa === 2 && x * K[x > 0 ? b : b + 3] + y * K[y > 0 ? b + 1 : b + 4] + z * K[z > 0 ? b + 2 : b + 5] + w < 0) mesa = 1;
  }
  return mesa;
}

/** Τα έξι επίπεδα της κάμερας στις τοπικές συντεταγμένες ενός πλέγματος: από τις γραμμές του προβολή × όψη × θέση (Gribb, Hartmann). */
function epipeda(PV, matrixWorld, M, E) {
  const m = M.multiplyMatrices(PV, matrixWorld).elements;
  for (let k = 0; k < 6; k++) { const a = k >> 1, s = k & 1 ? -1 : 1; for (let j = 0; j < 4; j++) E[k * 4 + j] = m[j * 4 + 3] + s * m[j * 4 + a]; }
  return E;
}

/** {arxi, plithos} σε δείκτες για το drawRange, ή null: ολόκληρο. e = ευρετήριο της γεωμετρίας, E = επίπεδα στις δικές της συντεταγμένες. */
export function eurosOthonis(e, E) {
  const olo = thesi(e.olo, 0, E);
  if (olo === 2) return null;
  if (olo === 0) return { arxi: 0, plithos: 0 };
  let a = 0, z = e.n - 1;
  while (a <= z && !thesi(e.koutia, a * 6, E)) a++;
  if (a > z) return { arxi: 0, plithos: 0 };
  while (!thesi(e.koutia, z * 6, E)) z--;
  return a === 0 && z === e.n - 1 ? null : { arxi: e.arxi[a], plithos: e.arxi[z] + e.plithos[z] - e.arxi[a] };
}

/**
 * ctx: {FL, renderer, parametroi}. → perikopse(camera) → epanafora(): καλούνται γύρω από τα περάσματα που βλέπουν με την ΙΔΙΑ κάμερα.
 * Μένουν ολόκληρα: με σκιές (στοιχείο εκτός οθόνης ρίχνει σκιά μέσα), στοίβες, και πλέγμα που κινείται ή δεν έχει ακόμη ευρετήριο.
 */
export function perikopiOthonis(ctx) {
  const { perikopiOthonis: energi } = { ...PROEPILOGES_PERIKOPIS, ...ctx.parametroi };
  const PV = new THREE.Matrix4(), M = new THREE.Matrix4(), E = new Float64Array(24), komena = [];
  const epanafora = () => { for (const r of komena) { r.start = 0; r.count = Infinity; } komena.length = 0; };
  return function perikopse(camera) {
    epanafora();
    if (!energi || ctx.renderer?.shadowMap?.enabled) return epanafora;
    camera.updateMatrixWorld();
    PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const idi = new Set();
    for (const rec of ctx.FL.values()) {
      if (rec.group?.visible === false) continue;
      for (const o of rec.meshes) {
        const g = o.geometry, r = g.drawRange;
        if (!o.visible || o.isInstancedMesh || idi.has(g) || r.start !== 0 || r.count !== Infinity) continue;
        idi.add(g);
        const e = etoimoEvretirio(g), x = e && eurosOthonis(e, epipeda(PV, o.matrixWorld, M, E));
        if (x) { r.start = x.arxi; r.count = x.plithos; komena.push(r); }
      }
    }
    return epanafora;
  };
}
