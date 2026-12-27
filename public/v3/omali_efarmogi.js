// Ομαλή σκίαση των καμπυλών (3D-ΑΚΜ-02) σε δύο μέρη, γύρω από τον υπολογισμό (akmes.kanonikaKampylon): η είσοδός του από μια γεωμετρία, και η
// εφαρμογή του αποτελέσματος. Τα δύο μαζί στο ίδιο βήμα: ylika.omaliSkiasi· με τον υπολογισμό σε worker: omali_fonto.js.
import * as THREE from 'three';

/** Αντίγραφο χαρακτηριστικού με τις κορυφές `pigi`, ίδιου τύπου και ίδιου normalized (και από interleaved). */
function antigrafo(a, pigi) {
  const c = a.itemSize, inter = a.isInterleavedBufferAttribute, src = inter ? a.data.array : a.array, vima = inter ? a.data.stride : c, arxi = inter ? a.offset : 0;
  const x = new src.constructor(pigi.length * c);
  for (let i = 0; i < pigi.length; i++) for (let k = 0; k < c; k++) x[i * c + k] = src[pigi[i] * vima + arxi + k];
  return new THREE.BufferAttribute(x, c, a.normalized);
}

/** Θέσεις, στοιχείο ανά κορυφή και δείκτες. deiktes: ο πίνακας της γεωμετρίας (όχι αντίγραφο). */
export function eisodosOmalis(geometria) {
  const p = geometria.getAttribute('position'), f = geometria.getAttribute('fid'), n = p.count;
  const thesi = new Float32Array(n * 3), fid = new Int32Array(n);
  for (let i = 0; i < n; i++) { thesi[i * 3] = p.getX(i); thesi[i * 3 + 1] = p.getY(i); thesi[i * 3 + 2] = p.getZ(i); fid[i] = Math.round(f.getX(i)); }
  return { thesi, fid, deiktes: geometria.index ? geometria.index.array : Uint32Array.from({ length: n }, (_, i) => i) };
}

/** Το αποτέλεσμα του kanonikaKampylon στη γεωμετρία. Τα παλιά buffers της GPU ελευθερώνονται (dispose· το three.js ανεβάζει τα νέα). */
export function efarmoseOmali(geometria, ap) {
  geometria.dispose();
  const nea = new Map();
  for (const [onoma, a] of Object.entries(geometria.attributes)) {
    if (onoma === 'normal') continue;
    if (!nea.has(a)) nea.set(a, antigrafo(a, ap.pigi));
    geometria.setAttribute(onoma, nea.get(a));
  }
  geometria.setAttribute('normal', new THREE.BufferAttribute(ap.kanonika, 3, true));
  geometria.setIndex(new THREE.BufferAttribute(ap.pigi.length < 65536 ? Uint16Array.from(ap.deiktes) : ap.deiktes, 1));
  geometria.morphAttributes = {};
  geometria.clearGroups();
  geometria.computeBoundingBox(); geometria.computeBoundingSphere();
}
