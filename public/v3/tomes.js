// Τομές (σημ. 14): οριζόντια στο ύψος τομής του ορόφου (+1,00, όπως η κάτοψη), κατακόρυφη Χ ή Υ με θέση,
// και ΚΟΥΤΙ ΤΟΜΗΣ = 6 επίπεδα με λαβές (BCF: ClippingPlanes). Γέμισμα τομής (poche) μόνο όπου κόβει ενεργό επίπεδο.
import * as THREE from 'three';
import { epipedaKoutiou, pocheOrato } from './logiki.js';

const ELAXISTO = 0.1;   // μ., ελάχιστο πλάτος κουτιού
const AXONES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export function tomes(ctx) {
  const { renderer, canvas, signal } = ctx;
  const s = { orizontia: true, katheti: null, thesi: 0.5, anapodi: false, kouti: null };
  const plH = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), plV = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const plB = AXONES.map(() => new THREE.Plane());

  // --- επικάλυψη (ακμές + λαβές του κουτιού): δική της σκηνή, χωρίς επίπεδα τομής, πάντα μπροστά
  const epikalypsi = new THREE.Scene();
  const akmes = new THREE.Box3Helper(new THREE.Box3(), 0xff5c8a);
  akmes.material.depthTest = false; akmes.material.transparent = true;
  epikalypsi.add(akmes);
  const geoLavis = new THREE.SphereGeometry(1, 20, 14);
  const labes = AXONES.map((a, i) => {
    const m = new THREE.Mesh(geoLavis, new THREE.MeshBasicMaterial({ color: i < 2 ? 0xd84a4a : i < 4 ? 0x3fa34d : 0x3d7bd9, depthTest: false, transparent: true, opacity: 0.95 }));
    m.userData.i = i; m.renderOrder = 1000; epikalypsi.add(m); return m;
  });
  epikalypsi.visible = false;

  ctx.metaSxediasi.push(rr => {
    if (!epikalypsi.visible) return;
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position));
    rr.render(epikalypsi, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });
  function megethosLavis(p) {
    const d = ctx.camera.position.distanceTo(p);
    return Math.max(1e-3, d * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)) * 0.022);
  }

  function enimeroseKouti() {
    const { min, max } = s.kouti;
    epipedaKoutiou(min.toArray(), max.toArray()).forEach((p, i) => plB[i].set(new THREE.Vector3(...p.n), p.c));
    akmes.box.set(min, max);
    const c = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
    labes.forEach((m, i) => {
      const a = AXONES[i], k = a.findIndex(v => v !== 0);
      m.position.copy(c).setComponent(k, a[k] > 0 ? min.getComponent(k) : max.getComponent(k));
    });
  }

  function efarmogi() {
    const energa = [], fo = ctx.flo(ctx.orofos), hOk = fo?.stathmes?.tomi !== undefined;
    if (s.orizontia && hOk) { plH.constant = fo.stathmes.tomi; energa.push(plH); }
    if (s.katheti) {
      const b = ctx.oria(), ax = s.katheti === 'x' ? 'x' : 'z', p = b.min[ax] + (b.max[ax] - b.min[ax]) * s.thesi;
      const n = new THREE.Vector3(s.katheti === 'x' ? 1 : 0, 0, s.katheti === 'y' ? 1 : 0).multiplyScalar(s.anapodi ? -1 : 1);
      plV.normal.copy(n); plV.constant = -n.dot(new THREE.Vector3(s.katheti === 'x' ? p : 0, 0, s.katheti === 'y' ? p : 0));
      energa.push(plV);
    }
    if (s.kouti) { enimeroseKouti(); energa.push(...plB); }
    epikalypsi.visible = !!s.kouti;
    renderer.clippingPlanes = energa;
    const tomi = energa.length > 0;
    for (const rec of ctx.FL.values()) for (const o of rec.meshes) {
      if (!o.userData.kleisto) continue;   // τζάμια και ανοιχτά κελύφη: πάντα και οι δύο όψεις
      const side = tomi ? THREE.FrontSide : THREE.DoubleSide;
      if (o.material.side !== side) { o.material.side = side; o.material.needsUpdate = true; }
      // poche ΜΟΝΟ όπου κόβει ενεργό επίπεδο (όχι σε όλα τα κλειστά στερεά όλων των ορόφων)
      if (o.userData.didymo) o.userData.didymo.visible = tomi && pocheOrato(o.userData.kouti, energa);
    }
    ctx.zitaSxediasi();
    ctx.ev.emit('tomi', katastasi());
  }
  ctx.anaFortosi.push(() => efarmogi());

  // --- σύρσιμο λαβής: η θέση πάνω στον άξονα = το κοντινότερο σημείο του άξονα στην ακτίνα του δείκτη
  const ray = new THREE.Raycaster();
  let syrsimo = null;
  function simeioStonAxona(e, arxi, dir) {
    ray.setFromCamera(ctx.ndc(e.clientX, e.clientY), ctx.camera);
    const w0 = arxi.clone().sub(ray.ray.origin), b = dir.dot(ray.ray.direction), d = dir.dot(w0), ee = ray.ray.direction.dot(w0);
    const den = 1 - b * b;
    if (Math.abs(den) < 1e-6) return null;
    return (b * ee - d) / den;    // παράμετρος t πάνω στον άξονα (arxi + t·dir)
  }
  canvas.addEventListener('pointerdown', e => {
    if (!s.kouti || !(e.pointerType === 'touch' || e.button === 0)) return;
    ray.setFromCamera(ctx.ndc(e.clientX, e.clientY), ctx.camera);
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position) * 1.6);   // λίγο μεγαλύτερος στόχος για το δάχτυλο
    const h = ray.intersectObjects(labes, false)[0];
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position));
    if (!h) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const i = h.object.userData.i, a = AXONES[i], k = a.findIndex(v => v !== 0);
    const dir = new THREE.Vector3(...a.map(Math.abs));
    syrsimo = { i, k, dir, arxi: h.object.position.clone(), t0: null, timi0: (a[k] > 0 ? s.kouti.min : s.kouti.max).getComponent(k), id: e.pointerId };
    syrsimo.t0 = simeioStonAxona(e, syrsimo.arxi, dir);
    canvas.setPointerCapture(e.pointerId);
  }, { capture: true, signal });
  canvas.addEventListener('pointermove', e => {
    if (!syrsimo || e.pointerId !== syrsimo.id) return;
    e.stopImmediatePropagation();
    const t = simeioStonAxona(e, syrsimo.arxi, syrsimo.dir);
    if (t == null || syrsimo.t0 == null) return;
    const { k, i } = syrsimo, nea = syrsimo.timi0 + (t - syrsimo.t0);
    if (AXONES[i][k] > 0) s.kouti.min.setComponent(k, Math.min(nea, s.kouti.max.getComponent(k) - ELAXISTO));
    else s.kouti.max.setComponent(k, Math.max(nea, s.kouti.min.getComponent(k) + ELAXISTO));
    efarmogi();
  }, { capture: true, signal });
  const telos = e => { if (syrsimo && e.pointerId === syrsimo.id) { e.stopImmediatePropagation(); syrsimo = null; } };
  canvas.addEventListener('pointerup', telos, { capture: true, signal });
  canvas.addEventListener('pointercancel', telos, { capture: true, signal });

  /** Κατάσταση· epipeda σε μορφή BCF ClippingPlane: Location + Direction (προς το μέρος που ΔΕΝ φαίνεται). */
  function katastasi() {
    const pl = renderer.clippingPlanes || [];
    return {
      orizontia: s.orizontia, orizontiaDiathesimi: ctx.flo(ctx.orofos)?.stathmes?.tomi !== undefined,
      katheti: s.katheti, thesi: s.thesi, anapodi: s.anapodi,
      kouti: s.kouti ? { min: s.kouti.min.toArray(), max: s.kouti.max.toArray() } : null,
      epipeda: pl.map(p => ({ location: p.coplanarPoint(new THREE.Vector3()).toArray(), direction: p.normal.clone().negate().toArray() })),
    };
  }

  return {
    efarmogi,
    katastrofi() { geoLavis.dispose(); labes.forEach(m => m.material.dispose()); akmes.geometry.dispose(); akmes.material.dispose(); },
    api: {
      orizontia(on = !s.orizontia) { s.orizontia = !!on; efarmogi(); return s.orizontia; },
      /** 'x' | 'y' | null */
      katheti(axonas) { s.katheti = axonas === 'x' || axonas === 'y' ? axonas : null; efarmogi(); return s.katheti; },
      thesi(t) { s.thesi = THREE.MathUtils.clamp(Number(t) || 0, 0, 1); efarmogi(); },
      anapodi() { s.anapodi = !s.anapodi; efarmogi(); },
      /** Κουτί τομής: γύρω από την επιλογή (+1 μ.) αν υπάρχει, αλλιώς γύρω από ό,τι φαίνεται. Ή ρητά {min, max}. */
      kouti(on = !s.kouti, oria = null) {
        if (!on) { s.kouti = null; efarmogi(); return false; }
        let b;
        if (oria) b = new THREE.Box3(new THREE.Vector3(...oria.min), new THREE.Vector3(...oria.max));
        else {
          const ep = ctx.epilogi.trexousa, f = ep && ctx.FL.get(ep.orofos)?.feats[ep.id];
          b = f?.bb ? new THREE.Box3(new THREE.Vector3(...f.bb.slice(0, 3)), new THREE.Vector3(...f.bb.slice(3))).expandByScalar(1) : ctx.oria().expandByScalar(0.05);
        }
        if (b.isEmpty()) return false;
        s.kouti = { min: b.min.clone(), max: b.max.clone() };
        efarmogi();
        return true;
      },
      katastasi,
    },
  };
}
