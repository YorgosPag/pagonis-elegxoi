// Σύμβολο αξόνων X / Y / Z (ΑΞ-01): μικρό, κάτω αριστερά στον ΙΔΙΟ canvas, όπως Revit / Navisworks. Δείχνει το σύστημα του έργου
// (IFC: Z πάνω), το ίδιο με τις τιμές των τομών· ο βορράς του κύβου και του βέλους μετριέται από τον άξονα Y του.
// Μόνο ένδειξη: δεν πιάνει τον δείκτη. Όχι πλέγμα δαπέδου.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { apoIfc } from './logiki.js';
import { sxediaseGwnia } from './gwnia.js';

const MEGETHOS = 84, PERITHORIO = 8;   // px (CSS)
// αντίθεση ≥ 3:1 και σε λευκό και σε σκούρο φόντο (WCAG 1.4.11)· το γράμμα λέει τον άξονα χωρίς το χρώμα (1.4.1)
const AXONES = [['X', { x: 1, y: 0, z: 0 }, '#d32f2f'], ['Y', { x: 0, y: 1, z: 0 }, '#2e8b3d'], ['Z', { x: 0, y: 0, z: 1 }, '#2f7de0']];

const KELI = 64, EMPROS = 2;   // κελί γράμματος στην υφή (px)· πόσο προς τον θεατή: μπροστά από κάθε βέλος, όπως κι αν γυρίσει

export function axones(ctx) {
  const { canvas } = ctx, skini = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, -1, 10);
  const PANO = new THREE.Vector3(0, 1, 0), N = AXONES.length, meri = [], theseis = [];
  // Υφή N + 1 κελιών: τα γράμματα και ένα λευκό, όπου δείχνουν τα βέλη. Έτσι όλα βγαίνουν σε ΜΙΑ κλήση σχεδίασης (παλιός υπολογιστής).
  const k = canvas.ownerDocument.createElement('canvas'); k.width = KELI * (N + 1); k.height = KELI;
  const yfi = new THREE.CanvasTexture(k); yfi.colorSpace = THREE.SRGBColorSpace;
  yfi.premultiplyAlpha = true;   // αλλιώς τα διάφανα (μαύρα) εικονοστοιχεία γκριζάρουν την άκρη των γραμμάτων
  const prosthese = (g, xroma, u) => {
    const uv = g.getAttribute('uv'), x = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, ...u(uv.getX(i), uv.getY(i))); xroma.toArray(x, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(x, 3)); g.deleteAttribute('normal');
    meri.push(g);
  };
  for (const [, ifc, xroma] of AXONES) {
    const dir = new THREE.Vector3(...apoIfc(ifc)), q = new THREE.Quaternion().setFromUnitVectors(PANO, dir);
    theseis.push(dir.clone().multiplyScalar(1.05));
    for (const g of [new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8).translate(0, 0.3, 0), new THREE.ConeGeometry(0.1, 0.25, 12).translate(0, 0.72, 0)]) {
      prosthese(g.applyQuaternion(q), new THREE.Color(xroma), () => [(N + 0.5) / (N + 1), 0.5]);
    }
  }
  AXONES.forEach((_, i) => prosthese(new THREE.PlaneGeometry(0.5, 0.5), new THREE.Color(1, 1, 1), (u, v) => [(i + u) / (N + 1), v]));   // τελευταία: πάνω από τα βέλη
  const geo = mergeGeometries(meri), pos = geo.getAttribute('position'), prwti = pos.count - N * 4;
  meri.forEach(g => g.dispose());
  pos.setUsage(THREE.DynamicDrawUsage);
  const symvolo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, map: yfi, transparent: true, premultipliedAlpha: true, alphaTest: 0.02 }));
  symvolo.frustumCulled = false;
  skini.add(symvolo);

  /** Τα γράμματα κοιτούν πάντα τον θεατή. */
  const dexia = new THREE.Vector3(), pano = new THREE.Vector3(), pros = new THREE.Vector3(), p = new THREE.Vector3();
  function gyriseGrammata(q) {
    dexia.set(0.25, 0, 0).applyQuaternion(q); pano.set(0, 0.25, 0).applyQuaternion(q); pros.set(0, 0, EMPROS).applyQuaternion(q);
    theseis.forEach((th, i) => {
      for (let j = 0; j < 4; j++) {   // σειρά κορυφών του PlaneGeometry: πάνω αριστερά, πάνω δεξιά, κάτω αριστερά, κάτω δεξιά
        p.copy(th).add(pros).addScaledVector(dexia, j % 2 ? 1 : -1).addScaledVector(pano, j < 2 ? 1 : -1);
        pos.setXYZ(prwti + i * 4 + j, p.x, p.y, p.z);
      }
    });
    pos.clearUpdateRanges(); pos.addUpdateRange(prwti * 3, N * 12); pos.needsUpdate = true;
  }

  ctx.metaSxediasi.push(rr => {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (W < MEGETHOS * 3 || H < MEGETHOS * 3) return;   // πολύ μικρός canvas: μένει ο κύβος
    gyriseGrammata(ctx.camera.quaternion);
    sxediaseGwnia(rr, skini, kam, ctx.camera, { x: PERITHORIO, y: H - MEGETHOS - PERITHORIO, w: MEGETHOS, h: MEGETHOS, W, H });
  });

  return {
    /** Γράμματα στο χρώμα του μελανιού, με περίγραμμα στο χρώμα του φόντου: διαβάζονται και πάνω στο μοντέλο, σε κάθε θέμα. */
    thema(x) {
      const g = k.getContext('2d');
      g.clearRect(0, 0, k.width, KELI);
      g.fillStyle = '#fff'; g.fillRect(N * KELI, 0, KELI, KELI);
      g.font = '700 44px Inter, "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = x.fonto; g.fillStyle = x.melani;
      AXONES.forEach(([onoma], i) => { g.strokeText(onoma, (i + 0.5) * KELI, 34); g.fillText(onoma, (i + 0.5) * KELI, 34); });
      yfi.needsUpdate = true;
    },
    katastrofi() { geo.dispose(); symvolo.material.dispose(); yfi.dispose(); },
  };
}
