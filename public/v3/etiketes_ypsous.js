// ΣΗΜΕΙΑ-ΕΤΙΚ-02: οι ετικέτες ύψους των σημείων Η/Μ στο 3D της μελέτης («Πρίζα +0,30 μ.»).
// Η σελίδα φτιάχνει ένα sprite ανά σημείο (στρώση ypsi3d) και ορίζει το `visible` του από τις στρώσεις της. Το module δεν
// αγγίζει ποτέ το `visible`: ντύνει το sprite (είδος + ύψος), του κρατά σταθερό μέγεθος στην οθόνη και το κρύβει με
// `opacity` όταν δεν φαίνεται το σημείο του. Με κλειστή στρώση, μία ετικέτα δείχνει το σημείο κάτω από τον δείκτη και μία
// το επιλεγμένο. Όπως Revit / Navisworks: η σημείωση ακολουθεί την ορατότητα του στοιχείου της.
// Το THREE εγχέεται (ένα three ανά σκηνή)· το document δεν αναζητείται (ΟΡΟΣ).
import { einaiOrato, simeioEtiketas } from './epilogi_stroseon.js';
import { EIDI_SIMEION, einaiEtiketaYpsous, einaiSimeio, metra } from './simeia_3d.js';
import { OROFOS_STROSEON } from './orofos_stroseon.js';

/** Όψη της ετικέτας, σε px της οθόνης (CSS). ANALYSI: εικονοστοιχεία του καμβά ανά px, για καθαρά γράμματα. */
export const PROEPILOGES_ETIKETAS = Object.freeze({ YPSOS_PX: 20, GRAMMATA_PX: 12, KENO_PX: 5, ANALYSI: 2 });
/** Από αυτή την αδιαφάνεια και πάνω, ένα στοιχείο της μελέτης κρύβει ό,τι είναι πίσω του. */
const ADIAFANO = 0.95;

/** «Πρίζα +0,30 μ.»: σύντομο είδος από το χρώμα, αλλιώς ο τίτλος της σελίδας ως την παύλα, και το ύψος με πρόσημο. */
export function keimenoEtiketas(simeio, { perigrafi = null } = {}) {
  const xroma = `#${simeio.material.color.getHexString()}`, eidos = EIDI_SIMEION.find(e => e.xroma === xroma);
  const info = typeof perigrafi === 'function' ? perigrafi(simeio.userData.i)?.[0] : null;
  const onoma = eidos?.syntomo || String(info || eidos?.titlos || 'Σημείο').split(' — ')[0];
  const y = simeio.position.y / 100;
  return `${onoma} ${y > 0 ? '+' : ''}${metra(y)} μ.`;
}

/** Μέτρα του κόσμου ανά px της οθόνης στο βάθος του σημείου p· ισχύει και στις δύο κάμερες, με το ζουμ τους. */
export function metraAnaPx(camera, p, ypsosPx) {
  const vathos = camera.isOrthographicCamera ? 1 : -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
  return 2 * Math.max(vathos, 0) / camera.projectionMatrix.elements[5] / ypsosPx;
}

/** → (αντικείμενο) → το έκρυψε ο χρήστης («Κρύψε», «Μόνο αυτό»); Αυτό γράφεται στο `kat` της εγγραφής των στρώσεων, όχι στο `visible`. */
export function kryfoStroseon({ rec = null, kryfo = 0 } = {}) {
  const r = rec?.(OROFOS_STROSEON);
  return o => !!r?.kat?.get(r.idTou(o), kryfo);
}

/**
 * Κρύβεται το σημείο; Ναι όταν η στρώση του είναι κλειστή ή το έκρυψε ο χρήστης (einaiKryfo), όταν το κόβει η τομή ή όταν
 * μπροστά του είναι αδιαφανές στοιχείο.
 * Ό,τι βρίσκεται μέσα στην ακτίνα της σφαίρας δεν μετρά: η πρίζα κάθεται πάνω στον τοίχο της.
 * aktina(ndc) → χτυπήματα του IFC ({simeio, tzami}), από το κοντινότερο· diafanes: «φάντασμα», το IFC δεν κρύβει.
 */
export function simeioKrymmeno({ THREE, camera, simeio, aktina = null, plana = [], diafanes = false, empodia = [], einaiKryfo = () => false }) {
  if (!einaiOrato(simeio) || einaiKryfo(simeio)) return true;
  const p = simeio.getWorldPosition(new THREE.Vector3());
  if (plana.some(q => q.distanceToPoint(p) < 0)) return true;
  const aktinaSfairas = (simeio.geometry.parameters?.radius ?? 0) * simeio.matrixWorld.getMaxScaleOnAxis();
  const ndc = p.clone().project(camera), rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
  const bathos = p.clone().sub(rc.ray.origin).dot(rc.ray.direction);
  const mprosta = q => q.clone().sub(rc.ray.origin).dot(rc.ray.direction) < bathos && q.distanceTo(p) > aktinaSfairas;
  if (!diafanes && aktina?.(new THREE.Vector2(ndc.x, ndc.y))?.some(h => !h.tzami && mprosta(h.simeio))) return true;
  return rc.intersectObjects(empodia, false).some(h => mprosta(h.point) && plana.every(q => q.distanceToPoint(h.point) >= 0));
}

/** Τα ορατά αδιαφανή στοιχεία των στρώσεων (έπιπλα, ντουλάπια), που κρύβουν όσα σημεία είναι πίσω τους. */
export function empodiaStroseon(riza, einaiKryfo = () => false) {
  const l = [];
  riza.traverse(o => {
    if (o.isMesh && !einaiSimeio(o) && einaiOrato(o) && !einaiKryfo(o) && !Array.isArray(o.material) && !(o.material.transparent && o.material.opacity < ADIAFANO)) l.push(o);
  });
  return l;
}

/**
 * Χρώμα token λυμένο σε rgb. Η τιμή του token είναι light-dark(…), που ο καμβάς αγνοεί και ζωγραφίζει μαύρο· το λύνει ο
 * browser πάνω σε ένα προσωρινό στοιχείο, με το θέμα της σελίδας. Χωρίς CSS ή χωρίς το token: το εφεδρικό.
 */
export function xromaKamva(doc, token, efedriko) {
  const para = doc.defaultView, riza = doc.documentElement;
  if (!para?.getComputedStyle || !riza?.append) return efedriko;
  const d = doc.createElement('span');
  d.style.color = `var(${token}, ${efedriko})`;
  riza.append(d);
  const xroma = para.getComputedStyle(d).color;
  d.remove();
  return xroma || efedriko;
}

/** Η εικόνα της ετικέτας. Χρώματα από τα tokens της σελίδας (ADR-0017). → {texture, logos: πλάτος / ύψος} */
function eikona(THREE, doc, keimeno) {
  const { YPSOS_PX: h, GRAMMATA_PX, KENO_PX, ANALYSI: k } = PROEPILOGES_ETIKETAS;
  const st = doc.defaultView?.getComputedStyle?.(doc.documentElement), token = (t, allios) => st?.getPropertyValue(t).trim() || allios;
  const cv = doc.createElement('canvas'), c = cv.getContext('2d'), font = `600 ${GRAMMATA_PX * k}px ${token('--font', 'sans-serif')}`;
  c.font = font;
  cv.width = Math.ceil(c.measureText(keimeno).width) + 2 * KENO_PX * k; cv.height = h * k;
  c.font = font;   // η αλλαγή μεγέθους μηδενίζει τις ρυθμίσεις του καμβά
  c.fillStyle = xromaKamva(doc, '--card', 'white'); c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = xromaKamva(doc, '--mute', 'gray'); c.lineWidth = k; c.strokeRect(k / 2, k / 2, cv.width - k, cv.height - k);
  c.fillStyle = xromaKamva(doc, '--ink', 'black'); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(keimeno, cv.width / 2, cv.height / 2);
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, logos: cv.width / cv.height };
}

/**
 * Ντύνει τις ετικέτες της ομάδας και δίνει τον έλεγχό τους.
 * katastasi() → {camera, aktina, rec, kryfo, plana, diafanes, ypsosPx} κάθε φορά. zita(kinithike): ζητά νέο έλεγχο (με
 * καθυστέρηση, ο καλών)· kinithike = άλλαξε η κάμερα ή η εμφάνιση από την προηγούμενη σχεδίαση, άρα η αναμονή ξαναρχίζει.
 * Κάθε ετικέτα που σχεδιάζεται με άλλη κάμερα ή εμφάνιση από του τελευταίου ελέγχου ζητά μόνη της νέον: έτσι πιάνεται
 * και το άνοιγμα της στρώσης από τη σελίδα, χωρίς συνεχή επανάληψη.
 * → {krymmeno(sprite), protoElegxou(), deixe(ρόλος, i | null), katharise()}
 */
export function ntyseEtiketes({ THREE, doc, riza, katastasi, zita = () => {}, perigrafi = null }) {
  const tis = new Map(), monadikes = new Map(), etiketes = [];
  riza.updateMatrixWorld(true);
  riza.traverse(o => { if (einaiEtiketaYpsous(o)) etiketes.push(o); });
  let ypografi = null, proigoumeni = null;   // του τελευταίου ελέγχου, της τελευταίας σχεδίασης
  // Χωρίς τα επίπεδα κοπής: το γέμισμα της τομής τα αλλάζει μέσα στο ίδιο καρέ (gemisma.js) και ο έλεγχος δεν θα τελείωνε
  // ποτέ. Για την τομή ζητά έλεγχο ο καλών (γεγονός 'tomi').
  const ypografiTora = k => [...k.camera.matrixWorld.elements, ...k.camera.projectionMatrix.elements, k.diafanes, k.ypsosPx].join();

  function megethos(o, k) {
    const px = metraAnaPx(k.camera, o.getWorldPosition(new THREE.Vector3()), k.ypsosPx) / o.parent.matrixWorld.getMaxScaleOnAxis();
    const h = PROEPILOGES_ETIKETAS.YPSOS_PX * px * (o.userData.megethynsi ?? 1);
    o.scale.set(h * o.userData.logos, h, 1);
    o.updateMatrixWorld(true);
  }
  function prinSxediastei() {
    const k = katastasi();
    if (!k?.camera) return;
    megethos(this, k);
    const y = ypografiTora(k), kinithike = y !== proigoumeni;
    proigoumeni = y;
    if (this.userData.elegxthike !== true || ypografi !== y) zita(kinithike);
  }
  function etoimase(o, simeio) {
    o.center.set(0.5, 0);   // η κάτω πλευρά πάνω από το σημείο: το σταθερό μέγεθος δεν το σκεπάζει από μακριά
    o.material.transparent = true; o.material.opacity = 0;   // αόρατη ως τον πρώτο έλεγχο
    o.userData.statheroPx = true;
    o.onBeforeRender = prinSxediastei;
    tis.set(o, simeio);
  }
  for (const o of etiketes) {
    const simeio = simeioEtiketas(o);
    if (!simeio) continue;
    const e = eikona(THREE, doc, keimenoEtiketas(simeio, { perigrafi }));
    o.material.map?.dispose(); o.material.map = e.texture; o.material.needsUpdate = true;
    o.userData.logos = e.logos;
    etoimase(o, simeio);
  }

  const vgale = rolos => { const m = monadikes.get(rolos); if (m) { m.removeFromParent(); m.material.dispose(); tis.delete(m); monadikes.delete(rolos); } };
  /**
   * Η ετικέτα ενός μόνο σημείου, με κλειστή στρώση. rolos: 'perasma' ή 'epilogi'· i = userData.i του σημείου, null = καμία.
   * Αντίγραφο της ετικέτας του σημείου χωρίς userData.l, ώστε οι στρώσεις της σελίδας να μην το αγγίζουν.
   */
  function deixe(rolos, i) {
    const proto = etiketes.find(o => i != null && tis.get(o)?.userData.i === i);
    if (monadikes.has(rolos) && monadikes.get(rolos).userData.proto === proto) return;
    vgale(rolos);
    if (!proto) return;
    const m = proto.clone();
    m.material = proto.material.clone();
    m.userData = { monadiki: true, logos: proto.userData.logos, proto };
    m.visible = true; m.layers.enable(0);   // το πρωτότυπο κρυμμένου σημείου είναι εκτός κάμερας (eggrafi_stroseon.js)
    etoimase(m, tis.get(proto));
    proto.parent.add(m); monadikes.set(rolos, m);
  }

  let empodia = [], tora = null, einaiKryfo;
  return {
    deixe,
    /** Πριν από κάθε έλεγχο: μεγέθη για την τωρινή κάμερα και η κατάσταση που θα ελεγχθεί. */
    protoElegxou() {
      tora = katastasi();
      if (!tora?.camera) return;
      tora.camera.updateMatrixWorld(); riza.updateMatrixWorld(true);
      ypografi = ypografiTora(tora); einaiKryfo = kryfoStroseon(tora); empodia = empodiaStroseon(riza, einaiKryfo);
      for (const o of tis.keys()) { megethos(o, tora); o.userData.elegxthike = einaiOrato(o); }
    },
    /** true όταν η ετικέτα δεν πρέπει να σχεδιαστεί: κρυμμένο σημείο, ή το ίδιο σημείο έχει ήδη ορατή ετικέτα. */
    krymmeno(o) {
      const simeio = tis.get(o);
      if (!simeio || !tora?.camera) return false;
      if (o.userData.monadiki && einaiOrato(o.userData.proto)) return true;
      const m = monadikes.get('epilogi');
      if (o === monadikes.get('perasma') && m && tis.get(m) === simeio) return true;
      return simeioKrymmeno({ THREE, ...tora, simeio, empodia, einaiKryfo });
    },
    katharise() {
      for (const rolos of [...monadikes.keys()]) vgale(rolos);
      for (const o of etiketes) if (tis.has(o)) { o.onBeforeRender = () => {}; o.material.map.dispose(); }
      tis.clear();
    },
  };
}
