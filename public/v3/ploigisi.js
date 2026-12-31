// Πλοήγηση (σημ. 11): περιστροφή γύρω από το ΣΗΜΕΙΟ ΚΛΙΚ (όπως ο Autodesk Viewer), χωρίς «πήδημα» της εικόνας·
// ταχύτητα ανάλογη με το ύψος του canvas· απόσβεση (συνεχίζει λίγο και σταματά)· ορατή κουκκίδα του σημείου.
// Μετακίνηση (δεξί κουμπί / δύο δάχτυλα) και ζουμ προς τον δείκτη: OrbitControls του three.js, με απόσβεση.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { seBox3 } from './koutia_thesis.js';
import { PROEPILOGES_ZOUM, seiraZoum } from './seira_zoum.js';
import { analogia, apostasiGiaMiso, kameraBcf, misoGiaKouti, misoYpsos, opsiMePerithoria } from './kamera.js';

const Y = new THREE.Vector3(0, 1, 0);
/**
 * Σχεδιαστικές τιμές της πλοήγησης (ΠΑΡ-01): παράμετροι με προεπιλογή. Το ploigisi τις δέχεται ως `ctx.parametroi`, το
 * opsiParathyrou ως τελευταίο όρισμα· οι παλιές σταθερές (ELAXISTI_APOSTASI, MEGISTO_ZOOM) μένουν ως οι προεπιλογές τους.
 */
export const PROEPILOGES_PLOIGISIS = Object.freeze({
  taxytita: 1.0,            // πλήρης κύκλος (2π) όταν ο δείκτης διασχίσει ολόκληρο το ύψος του canvas
  tauMs: 140,               // σταθερά απόσβεσης της αδράνειας
  metavasiMs: 450,          // διάρκεια της ομαλής μετάβασης της κάμερας
  elaxistiApostasi: 0.05,   // μ.: τόσο κοντά φτάνει η προοπτική κάμερα στην επιφάνεια κάτω από τον δείκτη
  megistoZoom: 200,         // ορθογραφική: ως 1 cm ύψος εικόνας (μισό ύψος = 1 / zoom, kamera.js)
  parathyroPx: 5,           // px: μικρότερο ορθογώνιο δεν είναι παράθυρο ζουμ (κλικ)
  vimaPliktrou: 100,        // πλήκτρα + / −: όσο μία θέση της ροδέλας (deltaY 100)
});
// αριθμητική ανοχή, όχι σχεδιαστική τιμή:
const KATAKORYFA = 1e-4;         // rad: τόσο γέρνει το «Πάνω», για να ορίζεται ότι ο βορράς είναι πάνω (< 1 cm σε όλο το κτίριο)
export const ELAXISTI_APOSTASI = PROEPILOGES_PLOIGISIS.elaxistiApostasi;
export const MEGISTO_ZOOM = PROEPILOGES_PLOIGISIS.megistoZoom;

/** Κοντινό επίπεδο της προοπτικής για απόσταση d από τον στόχο: πάντα πολύ μικρότερο από το d, ώστε να μην κόβεται
 *  η επιφάνεια που κοιτάμε από κοντά, και όσο μεγαλύτερο γίνεται, για ακρίβεια βάθους στα μακρινά. */
export const nearGiaApostasi = d => THREE.MathUtils.clamp(d / 50, 0.001, 1);

/**
 * Ζουμ με τη ροδέλα προς την ΕΠΙΦΑΝΕΙΑ κάτω από τον δείκτη. Το OrbitControls προχωρά την προοπτική κάμερα κατά
 * (1 − κλίμακα) × απόσταση από τον ΣΤΟΧΟ· όταν ο στόχος είναι πίσω από έναν τοίχο (π.χ. στο κέντρο του κτιρίου), η κάμερα
 * περνά μέσα από τον τοίχο. Εδώ, πριν από κάθε βήμα, ο στόχος μπαίνει στο βάθος της επιφάνειας κάτω από τον δείκτη,
 * πάνω στον άξονα της κάμερας (ο προσανατολισμός δεν αλλάζει)· έτσι το βήμα είναι ανάλογο της απόστασης από την
 * επιφάνεια, μικραίνει γεωμετρικά και η κάμερα δεν τη φτάνει ποτέ (minDistance = ELAXISTI_APOSTASI).
 * vres(clientX, clientY) → σημείο της γεωμετρίας κάτω από τον δείκτη (THREE.Vector3) ή null.
 */
export function zoomProsEpifaneia(controls, vres) {
  const arxiko = controls._handleMouseWheel;
  if (typeof arxiko !== 'function') return;
  controls._handleMouseWheel = function (event) {
    const kam = this.object, p = kam.isPerspectiveCamera && this.zoomToCursor ? vres(event.clientX, event.clientY) : null;
    if (p) {
      const f = kam.getWorldDirection(new THREE.Vector3()), vathos = p.clone().sub(kam.position).dot(f);
      if (vathos > 1e-6) this.target.copy(kam.position).addScaledVector(f, Math.max(vathos, this.minDistance));
    }
    arxiko.call(this, event);
  };
}

/**
 * Ζουμ με δύο δάχτυλα προς το σημείο ανάμεσά τους. Το OrbitControls (r170, ίδιο και στο τρέχον dev) δίνει στο
 * _updateZoomParameters το κέντρο του τσιμπήματος σε συντεταγμένες ΣΕΛΙΔΑΣ (pageX / pageY), ενώ αυτό αφαιρεί το
 * getBoundingClientRect, που είναι σε συντεταγμένες ΠΑΡΑΘΥΡΟΥ (clientX / clientY). Όταν η σελίδα έχει κυλήσει (κινητό),
 * το κέντρο πέφτει κάτω από την οθόνη κατά όσο έχει κυλήσει και όλο το μοντέλο φεύγει προς τα πάνω. Εδώ ξαναδίνουμε το
 * κέντρο σε συντεταγμένες παραθύρου (κύλιση = pageX − clientX του ίδιου γεγονότος), όπως το ζουμ με τη ροδέλα.
 */
export function zoomTsimpimatos(controls) {
  const arxiko = controls._handleTouchMoveDolly;
  if (typeof arxiko !== 'function') return;
  controls._handleTouchMoveDolly = function (event) {
    arxiko.call(this, event);
    const allo = this._getSecondPointerPosition(event);
    if (!this.zoomToCursor || !allo) return;
    const kx = event.pageX - event.clientX, ky = event.pageY - event.clientY;
    this._updateZoomParameters((event.pageX + allo.x) / 2 - kx, (event.pageY + allo.y) / 2 - ky);
  };
}

/**
 * Παράθυρο ζουμ (AutoCAD «ZOOM Window», Revit «Zoom in Region»): η όψη που γεμίζει την προβολή με το ορθογώνιο.
 * rect = {x0, y0, x1, y1} και b = {left, top, width, height} (ο canvas) σε client px. simeio = σημείο της γεωμετρίας κάτω
 * από το κέντρο του ορθογωνίου, ή null: τότε στο βάθος του τρέχοντος στόχου. Ίδια διεύθυνση θέασης, νέο κέντρο, κλίμακα
 * ώστε να χωρά ΟΛΟ το ορθογώνιο (η μεγάλη πλευρά του κατά την αναλογία της προβολής), ως τα όρια του κοντινού ζουμ.
 * → {stoxos, u (προς την κάμερα), miso (μισό ύψος εικόνας στον στόχο)} ή null (ορθογώνιο ≤ parathyroPx ή στόχος πίσω από την κάμερα).
 * P = οι παράμετροι (parathyroPx, megistoZoom, elaxistiApostasi).
 */
export function opsiParathyrou(camera, stoxos, rect, b, simeio = null, P = PROEPILOGES_PLOIGISIS) {
  const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
  if (!(w > P.parathyroPx && h > P.parathyroPx) || !(b.width > 0 && b.height > 0)) return null;
  camera.updateMatrixWorld();
  const ndc = new THREE.Vector2(((rect.x0 + rect.x1) / 2 - b.left) / b.width * 2 - 1, -(((rect.y0 + rect.y1) / 2 - b.top) / b.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
  const { ray } = rc;
  const f = camera.getWorldDirection(new THREE.Vector3());
  const vathos = p => p.clone().sub(camera.position).dot(f);
  const v = simeio && vathos(simeio) > 1e-6 ? vathos(simeio) : vathos(stoxos);
  if (camera.isPerspectiveCamera && !(v > 1e-6)) return null;
  const neos = ray.origin.clone().addScaledVector(ray.direction, (v - vathos(ray.origin)) / ray.direction.dot(f));
  const elaxisto = camera.isOrthographicCamera ? camera.top / P.megistoZoom : P.elaxistiApostasi / apostasiGiaMiso(1);
  // μισό ύψος στο ΒΑΘΟΣ v (πάνω στον άξονα), όχι στην απόσταση του νέου στόχου: εκεί θα σταθεί η κάμερα (topothetise)
  const miso = Math.max(elaxisto, misoYpsos(camera, camera.position.clone().addScaledVector(f, v)) * Math.max(w / b.width, h / b.height));
  return { stoxos: neos, u: f.negate(), miso };
}

export function ploigisi(ctx) {
  const P = { ...PROEPILOGES_PLOIGISIS, ...ctx.parametroi };
  const { canvas, signal, kameres } = ctx;
  let camera = ctx.camera;         // η ενεργή από τις δύο (kamera.js)
  const controls = new OrbitControls(camera, canvas);
  controls.enableRotate = false;   // την περιστροφή την κάνουμε εμείς (γύρω από το σημείο κλικ)
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  controls.maxZoom = P.megistoZoom;
  controls.minDistance = P.elaxistiApostasi;
  controls.listenToKeyEvents(canvas);
  zoomTsimpimatos(controls);
  // 3D-ΕΛΑΦ-02: μία ακτίνα στην αρχή της σειράς, όχι σε κάθε βήμα. meElafria: ίδιο σημείο και όταν η ελαφριά εικόνα κρύβει τα κουφώματα
  const zoum = seiraZoum({ ndc: ctx.ndc, canvas, get camera() { return camera; } }, n => ctx.aktina(n, null, null, { meElafria: true })[0]?.simeio ?? null, { ...PROEPILOGES_ZOUM, ...ctx.parametroi });
  zoomProsEpifaneia(controls, zoum.simeio);
  for (const onoma of ['_handleMouseWheel', '_handleTouchMoveDolly']) {
    const arxiko = controls[onoma];
    if (typeof arxiko === 'function') controls[onoma] = function (event) { arxiko.call(this, event); zoum.vima(); };
  }
  const offZoum = ['orofoi', 'oratotita', 'tomi'].map(g => ctx.ev.on?.(g, zoum.xexase));   // άλλο μοντέλο κάτω από τον δείκτη
  // F = «Εστίαση» (όπως στα Revit / Navisworks / Autodesk Viewer): στην επιλογή, αλλιώς σε όλο το μοντέλο
  canvas.addEventListener('keydown', e => {
    if ((e.key !== 'f' && e.key !== 'F') || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!ctx.epilogi?.api?.estiasi?.()) estiasi('tora');
  }, { signal });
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
  let metatopisi = null;           // {x, y, nai}: δεξί κουμπί ή δύο δάχτυλα (τα κάνει το OrbitControls)· nai = κουνήθηκε
  let metavasi = null;

  function peristrepse(yaw, pitch) {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const phi = Math.acos(THREE.MathUtils.clamp(f.dot(Y), -1, 1));                 // 0 = προς τα πάνω, π = προς τα κάτω
    const p = THREE.MathUtils.clamp(phi - pitch, KATAKORYFA, Math.PI - KATAKORYFA) - phi;     // όριο: όχι πέρα από την κατακόρυφο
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
    koukkida.scale.setScalar(Math.max(1e-3, misoYpsos(camera, pivot) * 0.012));
  }

  // --- δείκτης: ένας δείκτης με το αριστερό κουμπί (ή ένα δάχτυλο) = περιστροφή
  function onDown(e) {
    deiktes.set(e.pointerId, { x: e.clientX, y: e.clientY });
    adraneia = null; metavasi = null;
    if (deiktes.size !== 1 || !(e.pointerType === 'touch' || e.button === 0)) { peristrofi = null; metatopisi = { x: e.clientX, y: e.clientY, nai: false }; koukkida.visible = false; return; }
    const h = ctx.aktina(ctx.ndc(e.clientX, e.clientY))[0];
    if (h) pivot.copy(h.simeio); else pivot.copy(controls.target);
    peristrofi = { x: e.clientX, y: e.clientY, t: performance.now(), vy: 0, vp: 0, kinithike: false };
  }
  function onMove(e) {
    if (!deiktes.has(e.pointerId)) return;
    deiktes.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (metatopisi && controls.enabled && Math.hypot(e.clientX - metatopisi.x, e.clientY - metatopisi.y) > 5) metatopisi.nai = true;
    if (!peristrofi || deiktes.size !== 1) return;
    const dx = e.clientX - peristrofi.x, dy = e.clientY - peristrofi.y, t = performance.now();
    if (!peristrofi.kinithike && Math.hypot(dx, dy) <= 5) return;   // ≤ 5 px = κλικ (επιλογή), όχι περιστροφή
    peristrofi.kinithike = true;
    const h = Math.max(1, canvas.clientHeight), k = 2 * Math.PI * P.taxytita / h;
    const yaw = -dx * k, pitch = -dy * k, dt = Math.max(1, t - peristrofi.t);
    peristrepse(yaw, pitch);
    peristrofi.vy = 0.6 * peristrofi.vy + 0.4 * (yaw / dt);
    peristrofi.vp = 0.6 * peristrofi.vp + 0.4 * (pitch / dt);
    Object.assign(peristrofi, { x: e.clientX, y: e.clientY, t });
    koukkida.visible = true; megethosKoukkidas();
    ctx.ev.emit('kinisi', true);
  }
  function onUp(e) {
    deiktes.delete(e.pointerId); metatopisi = null;
    if (peristrofi?.kinithike && performance.now() - peristrofi.t < 80) adraneia = { vy: peristrofi.vy, vp: peristrofi.vp };
    else if (peristrofi?.kinithike) { koukkida.visible = false; ctx.ev.emit('kinisi', false); }
    peristrofi = null;
    ctx.zitaSxediasi();
  }
  canvas.addEventListener('pointerdown', onDown, { signal });
  canvas.addEventListener('pointermove', onMove, { signal });
  canvas.addEventListener('pointerup', onUp, { signal });
  canvas.addEventListener('pointercancel', onUp, { signal });
  canvas.addEventListener('lostpointercapture', e => { deiktes.delete(e.pointerId); if (!deiktes.size) metatopisi = null; }, { signal });

  // --- κάθε καρέ: αδράνεια, μετάβαση, απόσβεση OrbitControls, κοντινό / μακρινό επίπεδο
  let proigoumeno = 0;
  ctx.proSxediasi.push(t => {
    const dt = proigoumeno ? Math.min(50, t - proigoumeno) : 16;
    proigoumeno = t;
    let ksana = false;
    if (adraneia) {
      peristrepse(adraneia.vy * dt, adraneia.vp * dt);
      const f = Math.exp(-dt / P.tauMs);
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

  let olo = null;
  function kontaMakria() {
    olo ||= ctx.oria(ctx.SEIRA).getBoundingSphere(new THREE.Sphere());
    const aktina = Math.max(0.5, olo.radius), stoxos = controls.target, f = camera.getWorldDirection(new THREE.Vector3());
    let near, far;
    if (camera.isOrthographicCamera) {
      // Η απόσταση δεν αλλάζει την εικόνα· η κάμερα μένει όμως έξω από ΟΛΟ το μοντέλο (και πίσω από τον στόχο), ώστε να μην
      // το κόβει και η ακτίνα του κλικ να ξεκινά πάντα από έξω. Βάθος = απόσταση κατά τη διεύθυνση θέασης.
      const R = aktina + 2, vathos = p => p.clone().sub(camera.position).dot(f);
      let z = vathos(olo.center), t = vathos(stoxos);
      const thelo = Math.max(2 * R, z - t + 1);
      if (z < R + 0.1 || t < 0.5 || z > 2 * thelo) { camera.position.addScaledVector(f, z - thelo); t += thelo - z; z = thelo; }
      near = Math.max(0.01, Math.min(z - R, t - 1)); far = Math.max(z + R, t + 1);
    } else {
      const d = camera.position.distanceTo(stoxos);
      near = nearGiaApostasi(d); far = Math.max(1, aktina * 2) * 4; far = Math.max(far, d * 20);
    }
    if (Math.abs(near - camera.near) / camera.near > 0.05 || Math.abs(far - camera.far) / camera.far > 0.05) {
      camera.near = near; camera.far = far; camera.updateProjectionMatrix();
    }
  }

  // --- η όψη σε μορφή κοινή για τις δύο κάμερες: {stoxos, u = μοναδιαία προς την κάμερα, miso = μισό ύψος εικόνας στον στόχο}
  const opsi = () => ({ stoxos: controls.target.clone(), u: camera.position.clone().sub(controls.target).normalize(), miso: misoYpsos(camera, controls.target) });
  function topothetise({ stoxos, u, miso }) {
    controls.target.copy(stoxos);
    camera.position.copy(stoxos).addScaledVector(u, camera.isOrthographicCamera ? Math.max(1, (olo?.radius || 0) * 2) : apostasiGiaMiso(miso));
    if (camera.isOrthographicCamera) { camera.zoom = camera.top / miso; camera.updateProjectionMatrix(); }
    camera.up.copy(Y); camera.lookAt(stoxos);
    kontaMakria();
  }

  /** 'orthografiki' | 'prooptiki': αλλάζει κάμερα χωρίς να αλλάξει στόχος, διεύθυνση και κλίμακα στον στόχο. Χωρίς όρισμα: η τρέχουσα. */
  function provoli(p) {
    const nea = kameres[p];
    if (nea && nea !== camera) {
      const o = opsi();
      camera = ctx.camera = controls.object = nea;
      topothetise(o);
      ctx.ev.emit('provoli', p);
      ctx.zitaSxediasi();
    }
    return camera.isOrthographicCamera ? 'orthografiki' : 'prooptiki';
  }

  // --- ομαλή μετάβαση της κάμερας (κύβος, εστίαση, όψη)
  function metavasiSe(se, amesa = false) {
    adraneia = null;
    if (amesa) { topothetise(se); metavasi = null; } else metavasi = { apo: opsi(), se, t0: null };
    ctx.zitaSxediasi();
  }
  function vimaMetavasis(t) {
    const { apo, se } = metavasi;
    metavasi.t0 ??= t;
    const x = Math.min(1, (t - metavasi.t0) / P.metavasiMs), s = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    topothetise({ stoxos: apo.stoxos.clone().lerp(se.stoxos, s), u: slerpDir(apo.u, se.u, s), miso: THREE.MathUtils.lerp(apo.miso, se.miso, s) });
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

  let perithoria = null;   // () => τι σκεπάζουν τα πάνελ της σελίδας (panel_meletis.js)· χωρίς αυτό η εστίαση όπως πάντα
  /** Όψη από κατεύθυνση dir (από τον στόχο προς την κάμερα) πάνω σε κουτί, με την τρέχουσα κάμερα. Κατακόρυφα: ο βορράς πάνω. */
  function estiaseSe(dir, box, amesa) {
    const b = box && !box.isEmpty() ? box : ctx.oria();
    if (b.isEmpty()) return;
    const u = new THREE.Vector3(...dir).normalize();
    if (Math.hypot(u.x, u.z) < KATAKORYFA) u.set(0, Math.sign(u.y), KATAKORYFA * Math.sign(u.y)).normalize();
    metavasiSe(opsiMePerithoria(camera, { stoxos: b.getCenter(new THREE.Vector3()), u, miso: misoGiaKouti(camera, b, u) }, perithoria?.()), amesa);
  }
  /** Τυποποιημένη όψη («Πάνω», «3D», κύβος) με την ΤΡΕΧΟΥΣΑ κάμερα (V3-ΠΡΟΕΠ-01, όπως ο ViewCube των Revit / Autodesk Viewer):
   *  η προοπτική μένει προοπτική· η ορθογραφική δίνει τις παράλληλες όψεις του ISO 5456-2 / 5456-3. */
  function apoKateythynsi(dir, box = null, amesa = false) { estiaseSe(dir, box, amesa); }

  const ISO = [-1, 1, 1];   // ισομετρική από νοτιοδυτικά: ίσες γωνίες με τους τρεις άξονες (ISO 5456-3)
  function estiasi(opsiS = 'tora', omala = true, box = null) {
    if (Array.isArray(opsiS)) return apoKateythynsi(opsiS, box, !omala);
    if (opsiS === 'pano') return apoKateythynsi([0, 1, 0], box, !omala);
    if (opsiS === 'iso') return apoKateythynsi(ISO, box, !omala);
    const dir = camera.position.clone().sub(controls.target);
    return estiaseSe(dir.lengthSq() > 1e-9 ? dir.toArray() : ISO, box, !omala);
  }

  /** Κατάσταση κάμερας σε μέτρα, στο σύστημα του 3D· bcf = η ίδια για όψη BCF, στο σύστημα του IFC (kamera.js). */
  function katastasi() {
    const d = new THREE.Vector3(); camera.getWorldDirection(d);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    return {
      provoli: provoli(), thesi: camera.position.toArray(), stoxos: controls.target.toArray(), kateythynsi: d.toArray(), pano: up.toArray(),
      ypsos: 2 * misoYpsos(camera, controls.target), fov: camera.isPerspectiveCamera ? camera.fov : null, aspect: analogia(camera), bcf: kameraBcf(camera),
    };
  }

  /** Επαναφορά από katastasi(). Χωρίς provoli: μένει η τρέχουσα κάμερα· χωρίς ypsos: η κλίμακα από την απόσταση. */
  function orise({ thesi, stoxos, provoli: p, ypsos }, omala = true) {
    provoli(p);
    const s = new THREE.Vector3(...stoxos), u = new THREE.Vector3(...thesi).sub(s), miso = ypsos ? ypsos / 2 : u.length() / apostasiGiaMiso(1);
    metavasiSe({ stoxos: s, u: u.normalize(), miso }, !omala);
  }

  /** Παράθυρο ζουμ: rect = {x0, y0, x1, y1} σε clientX / clientY. Βάθος = η γεωμετρία στο κέντρο του. true αν έγινε. */
  function zoomParathyro(rect, amesa = false) {
    const h = ctx.aktina(ctx.ndc((rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2))[0];
    const se = opsiParathyrou(camera, controls.target, rect, canvas.getBoundingClientRect(), h?.simeio ?? null, P);
    if (!se) return false;
    metavasiSe(se, amesa);
    return true;
  }

  /**
   * Ζουμ με πλήκτρο: fora > 0 πιο κοντά, < 0 πιο μακριά, ένα βήμα προς το κέντρο της περιστροφής (controls.target), όχι προς τον
   * δείκτη. Κλίμακα και όρια (απόσταση, zoom) του ίδιου του OrbitControls, για προοπτική και ορθογραφική. true αν άλλαξε κάτι.
   */
  function zoomVima(fora) {
    if (!fora || !controls.enabled || !controls.enableZoom) return false;
    adraneia = null; metavasi = null; koukkida.visible = false;
    const klimaka = controls._getZoomScale(P.vimaPliktrou), prosDeikti = controls.zoomToCursor;
    if (fora > 0) controls._dollyIn(klimaka); else controls._dollyOut(klimaka);
    controls.zoomToCursor = false;
    const allaxe = controls.update();
    controls.zoomToCursor = prosDeikti;
    zoum.vima();
    ctx.zitaSxediasi();
    return allaxe;
  }

  return {
    estiasi, apoKateythynsi, orise, katastasi, kontaMakria, zoomParathyro, zoomVima,
    get kineitai() { return !!(peristrofi?.kinithike || adraneia || metavasi); },
    /** 3D-ΕΛΑΦ-02: ο χρήστης ζουμάρει ή μετακινεί τώρα (ροδέλα, + / −, δύο δάχτυλα, δεξί κουμπί): η πλήρης εικόνα περιμένει (apodosi.js). */
    get xeirismos() { return !!metatopisi?.nai || zoum.ypoloipo > 0; },
    /** 3D-ΕΛΑΦ-08: πατημένο κουμπί ή δάχτυλο πάνω στο 3D, και πριν κουνηθεί: το σύρσιμο ίσως αρχίζει τώρα. */
    get patimeno() { return deiktes.size > 0; },
    /** ms ως το τέλος της σειράς ζουμ· 0 = καμία. */
    get ypoloipoZoum() { return zoum.ypoloipo; },
    katastrofi() { offZoum.forEach(f => f?.()); controls.dispose(); koukkida.geometry.dispose(); koukkida.material.dispose(); },
    api: {
      pano: () => estiasi('pano'),
      iso: () => estiasi('iso'),
      /** Όλο το ορατό με την ίδια γωνία, ή το kouti [x0, y0, z0, x1, y1, z1] (3D-ΚΑΤ-03)· amesa: χωρίς κίνηση. */
      estiasi: ({ kouti, amesa = false } = {}) => estiasi('tora', !amesa, kouti ? seBox3(kouti) : null),
      apo: dir => apoKateythynsi(dir),
      /** Παράθυρο ζουμ: rect = {x0, y0, x1, y1} σε clientX / clientY. */
      zoomParathyro: (rect, amesa = false) => zoomParathyro(rect, amesa),
      /** Ένα βήμα ζουμ (πλήκτρα + / −): fora > 0 πιο κοντά, < 0 πιο μακριά. */
      zoomVima: fora => zoomVima(fora),
      katastasi,
      provoli, orise,
      /** Συνάρτηση → {aristera, dexia, pano, kato} σε κλάσματα της οθόνης ή null: οι εστιάσεις κεντράρουν στο ελεύθερο μέρος. */
      perithoria: f => { perithoria = typeof f === 'function' ? f : null; },
    },
  };
}
