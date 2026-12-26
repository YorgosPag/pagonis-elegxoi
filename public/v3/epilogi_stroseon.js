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

/** Ετικέτα που την έκρυψε η αποφυγή επικάλυψης ή ο έλεγχος του σημείου της: δεν πιάνει ούτε πέρασμα ούτε κλικ. */
export const krymmeniEtiketa = o => !!o?.isSprite && o.material?.opacity === 0;

/** Ορατό μόνο αν είναι ορατός και κάθε πρόγονός του (τα φίλτρα στρώσεων κρύβουν ομάδες). */
export function einaiOrato(o) {
  for (let x = o; x; x = x.parent) if (x.visible === false) return false;
  return true;
}

/** Ανοχή (μ.) στη σύγκριση με το IFC: έπιπλο που ακουμπά σε τοίχο ή δάπεδο δεν χάνεται από το σφάλμα της κοινής όψης. */
export const ANOXI_EPAFIS = 0.02;
/**
 * Τα χτυπήματα του IFC και των στρώσεων με τη σειρά που τα βλέπει ο θεατής: απόσταση, με δύο εξαιρέσεις. Η ετικέτα ύψους
 * προηγείται (ζωγραφίζεται πάνω από όλα). Τζάμι μπροστά από έπιπλο έρχεται αμέσως μετά από αυτό: το έπιπλο φαίνεται μέσα
 * από το τζάμι, άρα το κλικ το πιάνει. Αδιαφανές στοιχείο μπροστά κρύβει κανονικά.
 */
export function seiraMeStroseis(ifc, stroseis, anoxi = ANOXI_EPAFIS) {
  const thesi = h => h.apostasi - (stroseis.includes(h) ? anoxi : 0);
  const ola = [...ifc, ...stroseis.filter(h => !h.etiketa)].sort((a, b) => thesi(a) - thesi(b));
  const proto = ola.findIndex(h => !h.tzami);
  if (proto > 0 && stroseis.includes(ola[proto])) ola.unshift(...ola.splice(proto, 1));
  return [...stroseis.filter(h => h.etiketa), ...ola];
}
