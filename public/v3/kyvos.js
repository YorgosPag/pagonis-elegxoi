// Κύβος προσανατολισμού (σημ. 17): μικρή δεύτερη σκηνή στην πάνω δεξιά γωνία του ΙΔΙΟΥ canvas (χωρίς στοιχείο σελίδας).
// Κλικ σε έδρα, ακμή ή γωνία → ομαλή μετάβαση σε εκείνη την όψη (26 όψεις), πάντα ορθογραφική: έδρες = όψεις
// (ISO 5456-2), γωνίες = ισομετρικά (ISO 5456-3). Βορράς από ρύθμιση vorras_deg
// (γωνία του βορρά από τον άξονα +y της κάτοψης, δεξιόστροφα· 0 = ο βορράς είναι το +y της κάτοψης).
import * as THREE from 'three';
import { kateythynsiKyvou } from './logiki.js';

const MEGETHOS = 96, PERITHORIO = 10;   // px (CSS)
// σειρά υλικών του BoxGeometry: +x, −x, +y, −y, +z, −z  (κάτοψη +y = −z του 3D)
const ETIKETES = ['ΑΝΑΤΟΛΗ', 'ΔΥΣΗ', 'ΠΑΝΩ', 'ΚΑΤΩ', 'ΝΟΤΟΣ', 'ΒΟΡΡΑΣ'];

export function kyvos(ctx) {
  const { canvas, signal } = ctx;
  const egg = canvas.ownerDocument;          // ο ΙΔΙΟΣ ο canvas που δόθηκε: όχι το καθολικό document της σελίδας
  const skini = new THREE.Scene();
  const kam = new THREE.OrthographicCamera(-0.95, 0.95, 0.95, -0.95, 0.1, 10);
  const omada = new THREE.Group();
  omada.rotation.y = -THREE.MathUtils.degToRad(Number(ctx.r.vorras_deg) || 0);
  skini.add(omada);

  function yfi(keimeno) {
    const c = egg.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#eef2f6'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#8a97a6'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
    g.fillStyle = '#0a2540'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${keimeno.length > 6 ? 19 : 24}px Inter, "Segoe UI", Arial, sans-serif`;
    g.fillText(keimeno, 64, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const ylika = ETIKETES.map(k => new THREE.MeshBasicMaterial({ map: yfi(k) }));
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const kyvosMesh = new THREE.Mesh(geo, ylika);
  omada.add(kyvosMesh);
  const akmes = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x5a6878 }));
  omada.add(akmes);
  // ένδειξη της περιοχής κάτω από τον δείκτη (έδρα / ακμή / γωνία)
  const deiktis = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff5c8a, transparent: true, opacity: 0.55, depthTest: false }));
  deiktis.visible = false; deiktis.renderOrder = 2; omada.add(deiktis);

  let energos = true;
  const orthogonio = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    return { x: w - MEGETHOS - PERITHORIO, y: PERITHORIO, w: MEGETHOS, h: MEGETHOS, W: w, H: h };
  };

  ctx.metaSxediasi.push(rr => {
    if (!energos) return;
    const o = orthogonio();
    if (o.W < MEGETHOS * 2 || o.H < MEGETHOS * 1.5) return;
    kam.position.set(0, 0, 3).applyQuaternion(ctx.camera.quaternion);
    kam.quaternion.copy(ctx.camera.quaternion);
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;
    rr.setScissorTest(true);
    rr.setViewport(o.x, o.H - o.y - o.h, o.w, o.h);
    rr.setScissor(o.x, o.H - o.y - o.h, o.w, o.h);
    rr.clearDepth();
    rr.render(skini, kam);
    rr.setScissorTest(false);
    rr.setViewport(0, 0, o.W, o.H);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });

  // --- δείκτης πάνω στον κύβο
  const ray = new THREE.Raycaster();
  function xtypima(e) {
    if (!energos) return null;
    const b = canvas.getBoundingClientRect(), o = orthogonio();
    const x = e.clientX - b.left - o.x, y = e.clientY - b.top - o.y;
    if (x < 0 || y < 0 || x > o.w || y > o.h) return null;
    ray.setFromCamera(new THREE.Vector2((x / o.w) * 2 - 1, -(y / o.h) * 2 + 1), kam);
    const h = ray.intersectObject(kyvosMesh, false)[0];
    if (!h) return { mesa: true, dir: null };
    const topiko = kyvosMesh.worldToLocal(h.point.clone());
    return { mesa: true, dir: kateythynsiKyvou(topiko.toArray()) };
  }
  function deixePerioxi(dir) {
    if (!dir) { if (deiktis.visible) { deiktis.visible = false; ctx.zitaSxediasi(); } return; }
    const d = dir.map(v => (v === 0 ? 0.64 : 0.2));
    deiktis.scale.set(...d);
    deiktis.position.set(...dir.map(v => v * 0.42));
    deiktis.visible = true;
    ctx.zitaSxediasi();
  }

  let pataei = null;
  canvas.addEventListener('pointerdown', e => {
    const h = xtypima(e);
    if (!h?.mesa) return;
    e.stopImmediatePropagation(); e.preventDefault();
    pataei = { id: e.pointerId, dir: h.dir };
  }, { capture: true, signal });
  canvas.addEventListener('pointerup', e => {
    if (!pataei || pataei.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    const h = xtypima(e), dir = h?.dir;
    pataei = null;
    if (!dir) return;
    const kosmos = new THREE.Vector3(...dir).applyAxisAngle(new THREE.Vector3(0, 1, 0), omada.rotation.y);
    ctx.ploigisi.apoKateythynsi(kosmos.toArray());
  }, { capture: true, signal });
  canvas.addEventListener('pointermove', e => {
    if (e.buttons && !pataei) return;
    const h = xtypima(e);
    canvas.style.cursor = h?.dir ? 'pointer' : '';
    deixePerioxi(h?.dir || null);
  }, { signal });
  canvas.addEventListener('pointerleave', () => deixePerioxi(null), { signal });

  return {
    katastrofi() { canvas.style.cursor = ''; geo.dispose(); ylika.forEach(m => { m.map.dispose(); m.dispose(); }); akmes.geometry.dispose(); akmes.material.dispose(); deiktis.geometry.dispose(); deiktis.material.dispose(); },
    api: {
      energos(on = !energos) { energos = !!on; ctx.zitaSxediasi(); return energos; },
      vorras(deg) { omada.rotation.y = -THREE.MathUtils.degToRad(Number(deg) || 0); ctx.zitaSxediasi(); },
    },
  };
}
