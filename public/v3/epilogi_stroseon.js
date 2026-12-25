// ΜΕΛ-ΕΠΙΛ-01: κλικ σε στοιχείο των στρώσεων της μελέτης (έπιπλα, Η/Μ, ζώνες) πάνω στον viewer v3.
// Η επιλογή του v3 (epilogi.js) βλέπει μόνο τα στοιχεία του IFC· οι στρώσεις της μελέτης μπαίνουν στη σκηνή ως ξεχωριστή
// ομάδα (stroseis_meletis.js) και θέλουν δική τους ακτίνα. Μία πηγή: η ακτίνα και ο τονισμός ζουν ΕΔΩ, όχι μέσα στο
// κέλυφος meleti.html. Κάθε μέρος των στρώσεων που κάνει κλικ έχει userData.i = ο δείκτης της πληροφορίας του στην
// πλευρική στήλη της σελίδας (INFO[i]).
// Το THREE εγχέεται (ένα three ανά σκηνή): το module δεν εισάγει δικό του.

/** Εκατοστά του δείκτη πάνω από τα οποία το γεγονός είναι σύρσιμο (περιστροφή), όχι κλικ. */
export const KLIK_PX = 5;
/** Χρώμα τονισμού (emissive) του επιλεγμένου στοιχείου: ίδιο με τον τονισμό του παλιού 3D της σελίδας. */
export const XROMA_TONISMOU = 0x553300;
/** ΣΗΜΕΙΑ-HOVER-01: τα σημεία Η/Μ είναι MeshBasicMaterial (χωρίς emissive)· επιλεγμένα παίρνουν αυτό το χρώμα. */
export const XROMA_EPILOGIS_SIMEIOU = 0xffb300;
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

/**
 * Το στοιχείο των στρώσεων κάτω από ένα σημείο του καμβά.
 * @param {{THREE, camera, riza: object, clientX: number, clientY: number, rect: {left, top, width, height}}} r
 * @returns {{i: number, object: object} | null} το κοντινότερο ορατό mesh με userData.i, αλλιώς null
 */
export function vresStoixeioStroseon({ THREE, camera, riza, clientX, clientY, rect } = {}) {
  if (!THREE || !camera || !riza || !rect?.width || !rect?.height) return null;
  riza.updateMatrixWorld?.(true);          // η ομάδα μόλις τοποθετήθηκε: ο πίνακας κόσμου μπορεί να μην έχει ανανεωθεί ακόμη
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1), camera);
  // ΣΗΜΕΙΑ-HOVER-01: η ετικέτα ύψους (sprite) μετρά ως το σημείο της
  for (const q of rc.intersectObject(riza, true)) {
    if (!einaiOrato(q.object) || krymmeniEtiketa(q.object)) continue;
    const o = q.object.isSprite ? simeioEtiketas(q.object) : q.object;
    if (o?.isMesh && o.userData?.i != null) return { i: o.userData.i, object: o };
  }
  return null;
}

/**
 * Τονίζει όλα τα ορατά μέρη με userData.i = i· επιστρέφει συνάρτηση που τα επαναφέρει. Υλικά με emissive: emissive·
 * χωρίς (MeshBasicMaterial, τα σημεία Η/Μ): το χρώμα τους γίνεται XROMA_EPILOGIS_SIMEIOU.
 */
export function tonise(riza, i) {
  const palia = [];
  riza?.traverse?.(o => {
    if (!o.isMesh || o.userData?.i !== i || !einaiOrato(o)) return;
    const m = o.material;
    if (m?.emissive) { palia.push([m.emissive, m.emissive.getHex()]); m.emissive.setHex(XROMA_TONISMOU); }
    else if (m?.color) { palia.push([m.color, m.color.getHex()]); m.color.setHex(XROMA_EPILOGIS_SIMEIOU); }
  });
  return () => { for (const [c, x] of palia) c.setHex(x); };
}

/**
 * Δένει το κλικ του καμβά με τις στρώσεις: κλικ (όχι σύρσιμο) σε στοιχείο → τονισμός + otan(i).
 * Ακούει στη φάση σύλληψης (capture), ώστε καμία άλλη λειτουργία του v3 πάνω στον ίδιο καμβά να μην το κόψει.
 * `pare()` δίνει κάθε φορά {THREE, camera, riza} (η κάμερα του v3 αλλάζει μεταξύ προοπτικής / ορθογραφικής).
 * @param {HTMLCanvasElement} cv
 * @param {{pare: () => {THREE, camera, riza}, otan: (i: number) => void, anergi?: () => boolean}} r
 * @returns {() => void} αφαίρεση των ακροατών και του τονισμού
 */
export function deseEpilogiStroseon(cv, { pare, otan, anergi = () => false } = {}) {
  if (!cv?.addEventListener || typeof pare !== 'function' || typeof otan !== 'function') return () => {};
  let kato = null, epanafora = null;
  const down = e => { kato = e.isPrimary !== false && !(e.button > 0) ? { x: e.clientX, y: e.clientY } : null; };
  const up = e => {
    const k = kato; kato = null;
    if (!k || e.button > 0 || Math.hypot(e.clientX - k.x, e.clientY - k.y) > KLIK_PX || anergi()) return;
    const { THREE, camera, riza } = pare() ?? {};
    const h = vresStoixeioStroseon({ THREE, camera, riza, clientX: e.clientX, clientY: e.clientY, rect: cv.getBoundingClientRect() });
    if (!h) return;
    epanafora?.(); epanafora = tonise(riza, h.i);
    otan(h.i);
  };
  cv.addEventListener('pointerdown', down, true);
  cv.addEventListener('pointerup', up, true);
  return () => {
    cv.removeEventListener('pointerdown', down, true);
    cv.removeEventListener('pointerup', up, true);
    epanafora?.(); epanafora = null;
  };
}
