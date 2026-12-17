// Πλοήγηση (σημ. 11): περιστροφή γύρω από το ΣΗΜΕΙΟ ΚΛΙΚ (όπως ο Autodesk Viewer), χωρίς «πήδημα» της εικόνας·
// ταχύτητα ανάλογη με το ύψος του canvas· απόσβεση (συνεχίζει λίγο και σταματά)· ορατή κουκκίδα του σημείου.
// Μετακίνηση (δεξί κουμπί / δύο δάχτυλα) και ζουμ προς τον δείκτη: OrbitControls του three.js, με απόσβεση.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const Y = new THREE.Vector3(0, 1, 0);
const TAXYTITA = 1.0;            // πλήρης κύκλος (2π) όταν ο δείκτης διασχίσει ολόκληρο το ύψος του canvas
const TAU_MS = 140;              // σταθερά απόσβεσης της αδράνειας
const METAVASI_MS = 450;

export function ploigisi(ctx) {
  const { camera, canvas, signal } = ctx;
  const controls = new OrbitControls(camera, canvas);
  controls.enableRotate = false;   // την περιστροφή την κάνουμε εμείς (γύρω από το σημείο κλικ)
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  controls.listenToKeyEvents(canvas);
  controls.addEventListener('change', () => ctx.zitaSxediasi());
  ctx.controls = controls;

  // κουκκίδα του σημείου περιστροφής: σταθερό μέγεθος στην οθόνη, πάντα μπροστά
  const koukkida = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5c8a, depthTest: false, transparent: true, opacity: 0.9 }));
  koukkida.renderOrder = 999; koukkida.visible = false; koukkida.raycast = () => {};
  ctx.scene.add(koukkida);

  const pivot = new THREE.Vector3();
  const deiktes = new Map();       // pointerId → {x, y}
  let peristrofi = null;           // {x, y, t, vy, vp}
  let adraneia = null;             // {vy, vp} rad/ms
  let metavasi = null;

  function peristrepse(yaw, pitch) {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const phi = Math.acos(THREE.MathUtils.clamp(f.dot(Y), -1, 1));                 // 0 = προς τα πάνω, π = προς τα κάτω
    const p = THREE.MathUtils.clamp(phi - pitch, 0.002, Math.PI - 0.002) - phi;     // όριο: όχι πέρα από την κατακόρυφο
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const q = new THREE.Quaternion().setFromAxisAngle(Y, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(right, -p));
    camera.position.sub(pivot).applyQuaternion(q).add(pivot);
    controls.target.sub(pivot).applyQuaternion(q).add(pivot);
    camera.quaternion.premultiply(q);
    camera.up.copy(Y);
    ctx.zitaSxediasi();
  }

  function megethosKoukkidas() {
    koukkida.position.copy(pivot);
    const d = camera.position.distanceTo(pivot);
    koukkida.scale.setScalar(Math.max(1e-3, d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.012));
  }

  // --- δείκτης: ένας δείκτης με το αριστερό κουμπί (ή ένα δάχτυλο) = περιστροφή
  function onDown(e) {
    deiktes.set(e.pointerId, { x: e.clientX, y: e.clientY });
    adraneia = null; metavasi = null;
    if (deiktes.size !== 1 || !(e.pointerType === 'touch' || e.button === 0)) { peristrofi = null; koukkida.visible = false; return; }
    const h = ctx.aktina(ctx.ndc(e.clientX, e.clientY))[0];
    if (h) pivot.copy(h.simeio); else pivot.copy(controls.target);
    peristrofi = { x: e.clientX, y: e.clientY, t: performance.now(), vy: 0, vp: 0, kinithike: false };
  }
  function onMove(e) {
    if (!deiktes.has(e.pointerId)) return;
    deiktes.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!peristrofi || deiktes.size !== 1) return;
    const dx = e.clientX - peristrofi.x, dy = e.clientY - peristrofi.y, t = performance.now();
    if (!peristrofi.kinithike && Math.hypot(dx, dy) <= 5) return;   // ≤ 5 px = κλικ (επιλογή), όχι περιστροφή
    peristrofi.kinithike = true;
    const h = Math.max(1, canvas.clientHeight), k = 2 * Math.PI * TAXYTITA / h;
    const yaw = -dx * k, pitch = -dy * k, dt = Math.max(1, t - peristrofi.t);
    peristrepse(yaw, pitch);
    peristrofi.vy = 0.6 * peristrofi.vy + 0.4 * (yaw / dt);
    peristrofi.vp = 0.6 * peristrofi.vp + 0.4 * (pitch / dt);
    Object.assign(peristrofi, { x: e.clientX, y: e.clientY, t });
    koukkida.visible = true; megethosKoukkidas();
    ctx.ev.emit('kinisi', true);
  }
  function onUp(e) {
    deiktes.delete(e.pointerId);
    if (peristrofi?.kinithike && performance.now() - peristrofi.t < 80) adraneia = { vy: peristrofi.vy, vp: peristrofi.vp };
    else if (peristrofi?.kinithike) { koukkida.visible = false; ctx.ev.emit('kinisi', false); }
    peristrofi = null;
    ctx.zitaSxediasi();
  }
  canvas.addEventListener('pointerdown', onDown, { signal });
  canvas.addEventListener('pointermove', onMove, { signal });
  canvas.addEventListener('pointerup', onUp, { signal });
  canvas.addEventListener('pointercancel', onUp, { signal });
  canvas.addEventListener('lostpointercapture', e => deiktes.delete(e.pointerId), { signal });

  // --- κάθε καρέ: αδράνεια, μετάβαση, απόσβεση OrbitControls, κοντινό / μακρινό επίπεδο
  let proigoumeno = 0;
  ctx.proSxediasi.push(t => {
    const dt = proigoumeno ? Math.min(50, t - proigoumeno) : 16;
    proigoumeno = t;
    let ksana = false;
    if (adraneia) {
      peristrepse(adraneia.vy * dt, adraneia.vp * dt);
      const f = Math.exp(-dt / TAU_MS);
      adraneia.vy *= f; adraneia.vp *= f;
      if (Math.abs(adraneia.vy) + Math.abs(adraneia.vp) < 2e-5) { adraneia = null; koukkida.visible = false; ctx.ev.emit('kinisi', false); }
      else { megethosKoukkidas(); ksana = true; }
    }
    if (metavasi) ksana = vimaMetavasis(t) || ksana;
    if (controls.update()) ksana = true;
    kontaMakria();
    if (!ksana) proigoumeno = 0;
    return ksana;
  });

  function kontaMakria() {
    const d = camera.position.distanceTo(controls.target), diag = Math.max(1, ctx.oria(ctx.SEIRA).getSize(new THREE.Vector3()).length());
    const near = THREE.MathUtils.clamp(d / 150, 0.01, 1), far = Math.max(diag * 4, d * 20);
    if (Math.abs(near - camera.near) / camera.near > 0.05 || Math.abs(far - camera.far) / camera.far > 0.05) {
      camera.near = near; camera.far = far; camera.updateProjectionMatrix();
    }
  }

  // --- ομαλή μετάβαση της κάμερας (κύβος, εστίαση, όψη)
  function metavasiSe(stoxos, thesi, amesa = false) {
    if (amesa) {
      controls.target.copy(stoxos); camera.position.copy(thesi); camera.up.copy(Y); camera.lookAt(stoxos);
      metavasi = null; ctx.zitaSxediasi(); return;
    }
    const apo = { stoxos: controls.target.clone(), dir: camera.position.clone().sub(controls.target), t0: null };
    const se = { stoxos: stoxos.clone(), dir: thesi.clone().sub(stoxos) };
    metavasi = { apo, se, la: apo.dir.length(), lb: se.dir.length(), qa: new THREE.Vector3().copy(apo.dir).normalize(), qb: new THREE.Vector3().copy(se.dir).normalize() };
    ctx.zitaSxediasi();
  }
  function vimaMetavasis(t) {
    const m = metavasi;
    if (m.apo.t0 == null) m.apo.t0 = t;
    const x = Math.min(1, (t - m.apo.t0) / METAVASI_MS), s = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const dir = slerpDir(m.qa, m.qb, s).multiplyScalar(THREE.MathUtils.lerp(m.la, m.lb, s));
    controls.target.lerpVectors(m.apo.stoxos, m.se.stoxos, s);
    camera.position.copy(controls.target).add(dir);
    camera.up.copy(Y);
    camera.lookAt(controls.target);
    if (x >= 1) { metavasi = null; ctx.ev.emit('kamera', katastasi()); return false; }
    return true;
  }
  function slerpDir(a, b, s) {
    const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
    if (dot > 0.9995) return a.clone().lerp(b, s).normalize();
    let axon = new THREE.Vector3().crossVectors(a, b);
    if (axon.lengthSq() < 1e-10) axon = Math.abs(a.y) < 0.9 ? new THREE.Vector3().crossVectors(a, Y) : new THREE.Vector3(1, 0, 0);
    return a.clone().applyAxisAngle(axon.normalize(), Math.acos(dot) * s);
  }

  /** Απόσταση ώστε να χωρά το κουτί στην οθόνη. */
  function apostasiGia(box) {
    const r = Math.max(0.5, box.getSize(new THREE.Vector3()).length() / 2);
    const fv = THREE.MathUtils.degToRad(camera.fov / 2), fh = Math.atan(Math.tan(fv) * camera.aspect);
    return r / Math.sin(Math.min(fv, fh)) * 0.92;
  }

  /** Όψη από κατεύθυνση dir (από τον στόχο προς την κάμερα) πάνω σε κουτί. Κατακόρυφα: μικρή κλίση προς +z ⇒ βορράς πάνω. */
  function apoKateythynsi(dir, box = null, amesa = false) {
    const b = box && !box.isEmpty() ? box : ctx.oria();
    if (b.isEmpty()) return;
    const c = b.getCenter(new THREE.Vector3()), d = apostasiGia(b), u = new THREE.Vector3(...dir).normalize();
    if (Math.abs(u.y) > 0.999) u.set(0, Math.sign(u.y), 0.002 * Math.sign(u.y)).normalize();
    metavasiSe(c, c.clone().addScaledVector(u, d), amesa);
  }

  const ISO = [-0.55, 0.55, 0.62];
  function estiasi(opsi = 'tora', omala = true, box = null) {
    if (opsi === 'pano') return apoKateythynsi([0, 1, 0], box, !omala);
    if (opsi === 'iso') return apoKateythynsi(ISO, box, !omala);
    const dir = camera.position.clone().sub(controls.target);
    return apoKateythynsi(dir.lengthSq() > 1e-9 ? dir.toArray() : ISO, box, !omala);
  }

  /** Κατάσταση κάμερας σε μέτρα (για όψεις BCF στη Φ2: CameraViewPoint / CameraDirection / CameraUpVector / FieldOfView). */
  function katastasi() {
    const d = new THREE.Vector3(); camera.getWorldDirection(d);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    return { thesi: camera.position.toArray(), stoxos: controls.target.toArray(), kateythynsi: d.toArray(), pano: up.toArray(), fov: camera.fov, aspect: camera.aspect };
  }

  return {
    estiasi, apoKateythynsi, metavasiSe, katastasi,
    get kineitai() { return !!(peristrofi?.kinithike || adraneia || metavasi); },
    katastrofi() { controls.dispose(); koukkida.geometry.dispose(); koukkida.material.dispose(); },
    api: {
      pano: () => estiasi('pano'),
      iso: () => estiasi('iso'),
      estiasi: () => estiasi('tora'),
      apo: dir => apoKateythynsi(dir),
      katastasi,
      /** Επαναφορά όψης (π.χ. από αποθηκευμένη όψη στη Φ2). */
      orise({ thesi, stoxos }, omala = true) { metavasiSe(new THREE.Vector3(...stoxos), new THREE.Vector3(...thesi), !omala); },
    },
  };
}
