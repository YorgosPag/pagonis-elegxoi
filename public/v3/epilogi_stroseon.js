// ΜΕΛ-ΕΠΙΛ-01 (#497): κλικ σε στοιχείο των στρώσεων της μελέτης (έπιπλα, Η/Μ, ζώνες) πάνω στον viewer v3.
// Η επιλογή του v3 (epilogi.js) βλέπει μόνο τα στοιχεία του IFC· οι στρώσεις της μελέτης μπαίνουν στη σκηνή ως ξεχωριστή
// ομάδα (stroseis_meletis.js) και θέλουν δική τους ακτίνα. Μία πηγή: η ακτίνα και ο τονισμός ζουν ΕΔΩ, όχι μέσα στο
// κέλυφος meleti.html. Κάθε μέρος των στρώσεων που κάνει κλικ έχει userData.i = ο δείκτης της πληροφορίας του στην
// πλευρική στήλη της σελίδας (INFO[i]).
// Το THREE εγχέεται (ένα three ανά σκηνή, #466): το module δεν εισάγει δικό του.

/** Εκατοστά του δείκτη πάνω από τα οποία το γεγονός είναι σύρσιμο (περιστροφή), όχι κλικ. */
export const KLIK_PX = 5;
/** Χρώμα τονισμού (emissive) του επιλεγμένου στοιχείου: ίδιο με τον τονισμό του παλιού 3D της σελίδας. */
export const XROMA_TONISMOU = 0x553300;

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
  const h = rc.intersectObject(riza, true).find(q => q.object.isMesh && q.object.userData?.i != null && einaiOrato(q.object));
  return h ? { i: h.object.userData.i, object: h.object } : null;
}

/** Τονίζει (emissive) όλα τα ορατά μέρη με userData.i = i· επιστρέφει συνάρτηση που τα επαναφέρει. */
export function tonise(riza, i) {
  const palia = [];
  riza?.traverse?.(o => {
    if (!o.isMesh || o.userData?.i !== i || !o.material?.emissive || !einaiOrato(o)) return;
    palia.push([o.material, o.material.emissive.getHex()]);
    o.material.emissive.setHex(XROMA_TONISMOU);
  });
  return () => { for (const [m, x] of palia) m.emissive.setHex(x); };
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
