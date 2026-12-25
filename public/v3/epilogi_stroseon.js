// ΜΕΛ-ΕΠΙΛ-01: κλικ σε στοιχείο των στρώσεων της μελέτης (έπιπλα, Η/Μ, ζώνες) πάνω στον viewer v3.
// Η επιλογή του v3 (epilogi.js) βλέπει μόνο τα στοιχεία του IFC· οι στρώσεις της μελέτης μπαίνουν στη σκηνή ως ξεχωριστή
// ομάδα (stroseis_meletis.js) και θέλουν δική τους ακτίνα. Μία πηγή: η ακτίνα και ο τονισμός ζουν ΕΔΩ, όχι μέσα στο
// κέλυφος meleti.html. Κάθε μέρος των στρώσεων που κάνει κλικ έχει userData.i = ο δείκτης της πληροφορίας του στην
// πλευρική στήλη της σελίδας (INFO[i]).
// Το THREE εγχέεται (ένα three ανά σκηνή): το module δεν εισάγει δικό του.

/** Εκατοστά του δείκτη πάνω από τα οποία το γεγονός είναι σύρσιμο (περιστροφή), όχι κλικ. */
export const KLIK_PX = 5;
/** Χρώμα τονισμού (emissive) του επιλεγμένου στοιχείου. ΜΕΛ-ΕΠΙΛ-02: πιο έντονο από το παλιό 3D (0x553300), που σχεδόν
 *  δεν φαινόταν πάνω στα ανοιχτά έπιπλα· μαζί με το περίγραμμα XROMA_PERIGRAMMATOS. */
export const XROMA_TONISMOU = 0x7a3a00;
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
    if (!einaiOrato(q.object)) continue;
    const o = q.object.isSprite ? simeioEtiketas(q.object) : q.object;
    if (o?.isMesh && o.userData?.i != null) return { i: o.userData.i, object: o, apostasi: q.distance };
  }
  return null;
}

/** ΜΕΛ-ΕΠΙΛ-02: περίγραμμα του επιλεγμένου στοιχείου, στο χρώμα της επιλογής του IFC (pyrinas.js, XROMATA.epilogi). */
export const XROMA_PERIGRAMMATOS = 0xff5c8a;
/** ΜΕΛ-ΕΠΙΛ-02: emissive στο πέρασμα του ποντικιού (pre-highlight): περίπου η μισή ένταση της επιλογής, όπως στο IFC. */
export const XROMA_PERASMATOS = 0x2a1a00;
/** Αναμονή ανάμεσα σε δύο ακτίνες του περάσματος (ms), όπως στα σημεία Η/Μ (simeia_3d.js). */
export const PERASMA_MS = 40;
/** ΜΕΛ-ΕΠΙΛ-03: ανοχή (μ. κόσμου) στη σύγκριση με το εμπόδιο: έπιπλο που ακουμπά σε τοίχο ή δάπεδο μένει επιλέξιμο. */
export const EMPODIO_ANOXI = 0.02;

/**
 * Τονίζει όλα τα ορατά μέρη με userData.i = i· επιστρέφει συνάρτηση που τα επαναφέρει. Υλικά με emissive: emissive·
 * χωρίς (MeshBasicMaterial, τα σημεία Η/Μ): το χρώμα τους γίνεται XROMA_EPILOGIS_SIMEIOU.
 * ΜΕΛ-ΕΠΙΛ-02: τα υλικά των στρώσεων μοιράζονται ανάμεσα σε στοιχεία (ένα ανά στρώση)· ο τονισμός γίνεται σε ΑΝΤΙΓΡΑΦΟ
 * του υλικού κάθε μέρους, ώστε να φωτίζεται μόνο το στοιχείο και όχι όλη η στρώση. Με THREE, και περίγραμμα (επιλογή).
 * perasma = απαλός τονισμός του περάσματος (χωρίς περίγραμμα, χωρίς τα σημεία Η/Μ που έχουν δικό τους, simeia_3d.js).
 */
export function tonise(riza, i, { THREE = null, perasma = false } = {}) {
  const allages = [], poroi = [];
  riza?.traverse?.(o => {
    if (!o.isMesh || o.userData?.i !== i || !einaiOrato(o) || !o.material || Array.isArray(o.material)) return;
    const arxiko = o.material;
    if (perasma && !arxiko.emissive) return;
    const m = arxiko.clone();
    if (m.emissive) m.emissive.setHex(perasma ? XROMA_PERASMATOS : XROMA_TONISMOU);
    else if (m.color) m.color.setHex(XROMA_EPILOGIS_SIMEIOU);
    poroi.push(m); allages.push([o, arxiko, m]); o.material = m;
    if (perasma || !THREE?.EdgesGeometry || !o.geometry || !arxiko.emissive) return;
    const g = new THREE.EdgesGeometry(o.geometry, 20), ym = new THREE.LineBasicMaterial({ color: XROMA_PERIGRAMMATOS, depthTest: false });
    const ln = new THREE.LineSegments(g, ym);
    ln.renderOrder = 45; ln.raycast = () => {};   // πάνω από όλα, και δεν «κλέβει» το κλικ
    poroi.push(g, ym); allages.push([ln, null]); o.add(ln);
  });
  return () => {
    // μόνο αν το υλικό είναι ακόμη το δικό μας (άλλος τονισμός από πάνω το έχει ήδη επαναφέρει ή αλλάξει)
    for (const [o, m, diko] of allages) { if (!m) o.parent?.remove(o); else if (o.material === diko) o.material = m; }
    for (const p of poroi) p.dispose?.();
    allages.length = 0; poroi.length = 0;
  };
}

/**
 * ΜΕΛ-ΕΠΙΛ-03: σήμα πάνω στο pointerup ενός κλικ που το πήρε η επιλογή των στρώσεων (έπιπλο). Το αγνοεί μόνο η επιλογή του
 * IFC (epilogi.js)· το συμβάν φτάνει κανονικά στο OrbitControls, στο ploigisi.js και στο perasma.js, που κλείνουν εκεί το
 * δικό τους πάτημα (αλλιώς, π.χ., το OrbitControls κρατά τον δείκτη και χάνεται η επόμενη κίνηση της κάμερας).
 * Symbol.for: το ίδιο σήμα χωρίς εξάρτηση ανάμεσα στα δύο modules.
 */
export const SIMA_STROSEON = Symbol.for('pagonis.v3.epilogiStroseon');
/** Το κλικ (pointerup) το πήρε ήδη η επιλογή των στρώσεων; */
export const piastikeApoStroseis = e => !!e?.[SIMA_STROSEON];

/**
 * Δένει το κλικ του καμβά με τις στρώσεις: κλικ (όχι σύρσιμο) σε στοιχείο → τονισμός + otan(i).
 * ΜΕΛ-ΕΠΙΛ-02: και πέρασμα του ποντικιού (pre-highlight, όπως το IFC στο perasma.js): το στοιχείο κάτω από τον δείκτη
 * φωτίζεται απαλά και ο δείκτης γίνεται χέρι. Μόνο ποντίκι, χωρίς πατημένο κουμπί (όχι κατά την περιστροφή).
 * Ακούει στη φάση σύλληψης (capture), ώστε καμία άλλη λειτουργία του v3 πάνω στον ίδιο καμβά να μην το κόψει.
 * `pare()` δίνει κάθε φορά {THREE, camera, riza} (η κάμερα του v3 αλλάζει μεταξύ προοπτικής / ορθογραφικής).
 * `sxediase()` = νέα σχεδίαση μετά από αλλαγή τονισμού (ο v3 σχεδιάζει κατ' απαίτηση). `prinEpilogi()` = πριν από τον
 * τονισμό του κλικ (π.χ. τέλος του «Δείξε στο 3D», που έχει τα δικά του υλικά). Η συνάρτηση που επιστρέφεται έχει και
 * `.katharise()`: σβήνει πέρασμα και τονισμό επιλογής χωρίς να βγάλει τους ακροατές.
 * @param {HTMLCanvasElement} cv
 * @param {{pare: () => {THREE, camera, riza}, otan: (i: number) => void, anergi?: () => boolean, sxediase?: () => void, prinEpilogi?: () => void, tora?: () => number}} r
 * @returns {(() => void) & {katharise: () => void}} αφαίρεση των ακροατών και του τονισμού
 */
export function deseEpilogiStroseon(cv, { pare, otan, anergi = () => false, sxediase = () => {}, prinEpilogi = () => {}, tora = () => Date.now(), empodio = () => null, stamata = false } = {}) {
  if (!cv?.addEventListener || typeof pare !== 'function' || typeof otan !== 'function') return Object.assign(() => {}, { katharise() {} });
  let kato = null, epanafora = null, epilegmeno = null, perasma = null, teleytaia = -Infinity;
  const xePerasma = () => {
    if (!perasma) return false;
    perasma.epanafora(); perasma = null;
    if (cv.style) cv.style.cursor = '';
    return true;
  };
  // ΜΕΛ-ΕΠΙΛ-03: στοιχείο πίσω από ό,τι άλλο σχεδιάζεται (empodio = απόσταση του πρώτου αδιαφανούς, π.χ. τοίχος IFC) δεν πιάνεται
  const krymmeno = (h, e) => { const d = empodio(e.clientX, e.clientY); return d != null && h.apostasi != null && d < h.apostasi - EMPODIO_ANOXI; };
  const down = e => { kato = e.isPrimary !== false && !(e.button > 0) ? { x: e.clientX, y: e.clientY } : null; };
  const up = e => {
    const k = kato; kato = null;
    if (!k || e.button > 0 || Math.hypot(e.clientX - k.x, e.clientY - k.y) > KLIK_PX || anergi()) return;
    const { THREE, camera, riza } = pare() ?? {};
    const h = vresStoixeioStroseon({ THREE, camera, riza, clientX: e.clientX, clientY: e.clientY, rect: cv.getBoundingClientRect() });
    if (!h || krymmeno(h, e)) return;
    if (stamata) e[SIMA_STROSEON] = true;   // ΜΕΛ-ΕΠΙΛ-03: μία επιλογή· η επιλογή του IFC από πίσω το αγνοεί, η κάμερα όχι
    xePerasma();
    prinEpilogi();
    epanafora?.(); epanafora = tonise(riza, h.i, { THREE }); epilegmeno = h.i;
    sxediase();
    otan(h.i);
  };
  const move = e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (e.buttons > 0 || anergi()) { if (xePerasma()) sxediase(); return; }
    const t = tora();
    if (t - teleytaia < PERASMA_MS) return;
    teleytaia = t;
    const { THREE, camera, riza } = pare() ?? {};
    const h = vresStoixeioStroseon({ THREE, camera, riza, clientX: e.clientX, clientY: e.clientY, rect: cv.getBoundingClientRect() });
    const i = h && h.i !== epilegmeno && !krymmeno(h, e) ? h.i : null;
    if (perasma?.i === i && i !== null) return;
    const allaxe = xePerasma();
    if (i !== null) {
      perasma = { i, epanafora: tonise(riza, i, { perasma: true }) };
      if (cv.style) cv.style.cursor = 'pointer';
    }
    if (allaxe || i !== null) sxediase();
  };
  const leave = () => { if (xePerasma()) sxediase(); };
  cv.addEventListener('pointerdown', down, true);
  cv.addEventListener('pointerup', up, true);
  cv.addEventListener('pointermove', move, true);
  cv.addEventListener('pointerleave', leave, true);
  const katharise = () => { xePerasma(); epanafora?.(); epanafora = null; epilegmeno = null; };
  return Object.assign(() => {
    cv.removeEventListener('pointerdown', down, true);
    cv.removeEventListener('pointerup', up, true);
    cv.removeEventListener('pointermove', move, true);
    cv.removeEventListener('pointerleave', leave, true);
    katharise();
  }, { katharise, epilegmeno: () => epilegmeno });
}
