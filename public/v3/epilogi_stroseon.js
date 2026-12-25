// Βοηθοί για τα αντικείμενα των στρώσεων της μελέτης πάνω στον viewer v3 (ομάδα stroseis_meletis.js): ετικέτες ύψους και
// ορατότητα. Η επιλογή τους ΔΕΝ είναι εδώ: είναι η ίδια με του IFC (ΜΕΛ-ΕΠΙΛ-02, eggrafi_stroseon.js → epilogi.js).

/** Στρώση των ετικετών ύψους της σελίδας (sprite πάνω από κάθε σημείο, userData.l). */
export const STROSI_YPSON = 'ypsi3d';
/** Η ετικέτα ύψους ζωγραφίζεται τόσα εκ. πάνω από το σημείο της (hlab της σελίδας). */
export const ETIKETA_PANO_EK = 12;

/**
 * ΣΗΜΕΙΑ-HOVER-01: το σημείο (mesh με userData.i) που ανήκει σε μια ετικέτα ύψους: ίδια x, z στον ίδιο γονέα,
 * ETIKETA_PANO_EK εκ. πιο κάτω. Η ετικέτα δεν έχει δικό της δείκτη πληροφορίας· το κλικ πάνω της επιλέγει το σημείο της.
 */
export function simeioEtiketas(etiketa) {
  if (!etiketa?.isSprite || etiketa.userData?.l !== STROSI_YPSON) return null;
  const p = etiketa.position, y = p.y - ETIKETA_PANO_EK;
  let kalytero = null, d0 = Infinity;
  etiketa.parent?.traverse?.(o => {
    if (!o.isMesh || o.userData?.i == null) return;
    const q = o.position, d = Math.abs(q.x - p.x) + Math.abs(q.z - p.z) + Math.abs(q.y - y);
    if (d < d0) { d0 = d; kalytero = o; }
  });
  return d0 < 1 ? kalytero : null;   // < 1 εκ.: η ίδια θέση (το hlab γράφεται από το ίδιο x, y, z με το σημείο)
}

/** Ορατό μόνο αν είναι ορατός και κάθε πρόγονός του (τα φίλτρα στρώσεων κρύβουν ομάδες). */
export function einaiOrato(o) {
  for (let x = o; x; x = x.parent) if (x.visible === false) return false;
  return true;
}
