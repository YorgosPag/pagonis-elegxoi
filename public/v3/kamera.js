// Οι δύο κάμερες του viewer (3D-ΠΡΟΒ 2): ορθογραφική (ISO 5456-2 όψεις, 5456-3 αξονομετρικό) και προοπτική (ISO 5456-4).
// Κοινό μέτρο για τις δύο: το ΜΙΣΟ ΥΨΟΣ της εικόνας σε μέτρα, στο βάθος ενός σημείου. Στην ορθογραφική είναι 1 / zoom
// (το πλαίσιο έχει μισό ύψος 1), άρα το ζουμ αλλάζει το πλαίσιο και όχι την απόσταση.
import * as THREE from 'three';

export const FOV = 38;
const EFAPTOMENI = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

export function kameres() {
  return { orthografiki: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000), prooptiki: new THREE.PerspectiveCamera(FOV, 1, 0.1, 2000) };
}

/** Αναλογία πλάτους / ύψους του canvas, και στις δύο. */
export function valeAnalogia(k, aspect) {
  for (const c of Object.values(k)) {
    if (c.isOrthographicCamera) { c.left = -aspect; c.right = aspect; } else c.aspect = aspect;
    c.updateProjectionMatrix();
  }
}

export const analogia = c => (c.isOrthographicCamera ? c.right / c.top : c.aspect);

/** Μισό ύψος της εικόνας (μ.) στο βάθος του σημείου p. */
export const misoYpsos = (c, p) => (c.isOrthographicCamera ? c.top / c.zoom : c.position.distanceTo(p) * EFAPTOMENI);

/** Απόσταση της προοπτικής κάμερας από τον στόχο, ώστε στον στόχο να φαίνεται αυτό το μισό ύψος. */
export const apostasiGiaMiso = miso => miso / EFAPTOMENI;

/** Μισό ύψος ώστε να χωρά το κουτί, κοιτώντας το από την κατεύθυνση u (μοναδιαία, από τον στόχο προς την κάμερα). */
export function misoGiaKouti(c, kouti, u) {
  const m = kouti.getSize(new THREE.Vector3()).multiplyScalar(0.5), asp = analogia(c);
  if (c.isPerspectiveCamera) {   // σφαίρα γύρω από το κουτί
    const fv = THREE.MathUtils.degToRad(FOV / 2), fh = Math.atan(EFAPTOMENI * asp);
    return Math.max(0.5, m.length()) / Math.sin(Math.min(fv, fh)) * 0.92 * EFAPTOMENI;
  }
  const dexia = new THREE.Vector3(0, 1, 0).cross(u).normalize(), pano = new THREE.Vector3().crossVectors(u, dexia);
  const ektasi = a => Math.abs(a.x) * m.x + Math.abs(a.y) * m.y + Math.abs(a.z) * m.z;   // προβολή του κουτιού στον άξονα
  return Math.max(0.5, ektasi(pano), ektasi(dexia) / asp) * 1.08;
}

/**
 * Όψη {stoxos, u, miso} ώστε ό,τι φαίνεται στο κέντρο να φαίνεται στο κέντρο της ελεύθερης περιοχής της οθόνης, όσο ένα
 * μέρος της το σκεπάζει πάνελ. perithoria = {aristera, dexia, pano, kato} σε κλάσματα πλάτους / ύψους. Όπως το «padding»
 * του fitBounds στους χάρτες (Mapbox GL). ELAXISTO: κάτω από αυτό το μέρος της οθόνης η σμίκρυνση δεν συνεχίζει.
 */
const ELAXISTO = 0.2;
export function opsiMePerithoria(c, { stoxos, u, miso }, perithoria) {
  if (!perithoria) return { stoxos, u, miso };
  const { aristera = 0, dexia = 0, pano = 0, kato = 0 } = perithoria;
  const m = miso / Math.max(ELAXISTO, Math.min(1 - aristera - dexia, 1 - pano - kato));
  const d = new THREE.Vector3(0, 1, 0).cross(u).normalize(), p = new THREE.Vector3().crossVectors(u, d);
  return { u, miso: m, stoxos: stoxos.clone().addScaledVector(d, -(aristera - dexia) * m * analogia(c)).addScaledVector(p, -(kato - pano) * m) };
}

/**
 * Η κάμερα για την όψη ενός θέματος BCF 3.0 (visinfo.xsd): OrthogonalCamera με ViewToWorldScale = ορατό ύψος σε μέτρα, ή
 * PerspectiveCamera με FieldOfView = κατακόρυφη γωνία σε μοίρες. Συντεταγμένες του IFC (Z πάνω): 3D (x, y, z) → (x, −z, y).
 */
export function kameraBcf(c) {
  const ifc = v => ({ x: v.x, y: v.z === 0 ? 0 : -v.z, z: v.y });
  const koina = {
    camera_view_point: ifc(c.position),
    camera_direction: ifc(new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion)),
    camera_up_vector: ifc(new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion)),
    aspect_ratio: analogia(c),
  };
  return c.isOrthographicCamera
    ? { orthogonal_camera: { ...koina, view_to_world_scale: 2 * misoYpsos(c) } }
    : { perspective_camera: { ...koina, field_of_view: c.fov } };
}
