// Κύβος προσανατολισμού (σημ. 17): μικρή δεύτερη σκηνή στην πάνω δεξιά γωνία του ΙΔΙΟΥ canvas (χωρίς στοιχείο σελίδας).
// Κλικ σε έδρα, ακμή ή γωνία → ομαλή μετάβαση σε εκείνη την όψη (26 όψεις), με την τρέχουσα κάμερα (V3-ΠΡΟΕΠ-01)· στην ορθογραφική: έδρες = όψεις
// (ISO 5456-2), γωνίες = ισομετρικά (ISO 5456-3). Βορράς από ρύθμιση vorras_deg
// (γωνία του βορρά από τον άξονα +y της κάτοψης, δεξιόστροφα· 0 = ο βορράς είναι το +y της κάτοψης).
// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΠΥΞΙΔΑ γύρω από τη βάση του κύβου, όπως το ViewCube του Revit / Navisworks (δακτύλιος με
// N, E, S, W): δακτύλιος με Β (πορτοκαλί, όπως η μύτη του βέλους βορρά της κάτοψης), Α, Ν, Δ. Ίδια πηγή γωνίας με το βέλος
// της κάτοψης (VORRAS της σελίδας → vorras_deg / kyvos.vorras()), γιατί ζει στην ίδια ομάδα που γυρίζει ο βορράς.
import * as THREE from 'three';
import { kateythynsiKyvou } from './logiki.js';
import { sxediaseGwnia } from './gwnia.js';

const MEGETHOS = 112, PERITHORIO = 10;   // px (CSS)· ο κύβος μένει ~50 px, γύρω του η πυξίδα
/** Πλευρά του τετραγώνου του κύβου (px CSS) και απόσταση από την πάνω δεξιά γωνία. */
export const MEGETHOS_KYVOU = MEGETHOS, PERITHORIO_KYVOU = PERITHORIO;
const MISO_PEDIO = 1.2;   // μισό πλάτος της ορθογραφικής κάμερας του κύβου (ο κύβος έχει πλευρά 1)
// σειρά υλικών του BoxGeometry: +x, −x, +y, −y, +z, −z  (κάτοψη +y = −z του 3D)
const ETIKETES = ['ΑΝΑΤΟΛΗ', 'ΔΥΣΗ', 'ΠΑΝΩ', 'ΚΑΤΩ', 'ΝΟΤΟΣ', 'ΒΟΡΡΑΣ'];
/** Πυξίδα: ακτίνα δακτυλίου, ακτίνα γραμμάτων, ύψος (κάτω από τη βάση του κύβου), χρώμα του Β = μύτη του βέλους της κάτοψης. */
export const PYXIDA = Object.freeze({ aktina: 0.8, grammata: 0.98, y: -0.55, xromaVorra: '#e65100', xroma: '#5a6878' });

/**
 * Τα σημεία της πυξίδας στις ΤΟΠΙΚΕΣ συντεταγμένες του κύβου (πριν τη στροφή του βορρά): Β στο +y της κάτοψης (−z του 3D),
 * Α στο +x, Ν στο −y (+z), Δ στο −x. Η ομάδα του κύβου τα γυρίζει κατά τον βορρά. Καθαρή λογική.
 */
export function simeiaPyxidas(r = PYXIDA.grammata, y = PYXIDA.y) {
  return [
    { gramma: 'Β', thesi: [0, y, -r], vorras: true },
    { gramma: 'Α', thesi: [r, y, 0], vorras: false },
    { gramma: 'Ν', thesi: [0, y, r], vorras: false },
    { gramma: 'Δ', thesi: [-r, y, 0], vorras: false },
  ];
}

export function kyvos(ctx) {
  const { canvas, signal } = ctx;
  const egg = canvas.ownerDocument;          // ο ΙΔΙΟΣ ο canvas που δόθηκε: όχι το καθολικό document της σελίδας
  const skini = new THREE.Scene();
  const kam = new THREE.OrthographicCamera(-MISO_PEDIO, MISO_PEDIO, MISO_PEDIO, -MISO_PEDIO, 0.1, 10);
  const omada = new THREE.Group();
  let vorras_deg = 0;
  const valeVorra = deg => { vorras_deg = Number(deg) || 0; omada.rotation.y = -THREE.MathUtils.degToRad(vorras_deg); };
  valeVorra(ctx.r.vorras_deg);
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

  // --- πυξίδα (ΚΑΤ-ΕΡΓ-01): δακτύλιος στο οριζόντιο επίπεδο, γραμμή προς τον βορρά, γράμματα Β / Α / Ν / Δ (sprites, πάντα όρθια)
  const pyxida = new THREE.Group(); pyxida.name = 'pyxida';
  const daktylios = new THREE.Mesh(new THREE.RingGeometry(PYXIDA.aktina - 0.035, PYXIDA.aktina, 64),
    new THREE.MeshBasicMaterial({ color: PYXIDA.xroma, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  daktylios.rotation.x = -Math.PI / 2; daktylios.position.y = PYXIDA.y;
  pyxida.add(daktylios);
  const mytiGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
    0, PYXIDA.y, -(PYXIDA.aktina + 0.12), 0.07, PYXIDA.y, -(PYXIDA.aktina - 0.02), -0.07, PYXIDA.y, -(PYXIDA.aktina - 0.02)], 3));
  const myti = new THREE.Mesh(mytiGeo, new THREE.MeshBasicMaterial({ color: PYXIDA.xromaVorra, side: THREE.DoubleSide }));
  myti.name = 'pyxida-myti'; pyxida.add(myti);
  function yfiGrammatos(g, vorras) {
    const c = egg.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${vorras ? 800 : 600} ${vorras ? 46 : 36}px Inter, "Segoe UI", Arial, sans-serif`;
    x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.strokeText(g, 32, 34);
    x.fillStyle = vorras ? PYXIDA.xromaVorra : '#0a2540'; x.fillText(g, 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  for (const s of simeiaPyxidas()) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: yfiGrammatos(s.gramma, s.vorras), depthTest: false, transparent: true }));
    sp.name = `pyxida-${s.gramma}`; sp.position.set(...s.thesi); sp.scale.setScalar(s.vorras ? 0.3 : 0.22); sp.renderOrder = 3;
    pyxida.add(sp);
  }
  omada.add(pyxida);

  let energos = true;
  const orthogonio = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    return { x: w - MEGETHOS - PERITHORIO, y: PERITHORIO, w: MEGETHOS, h: MEGETHOS, W: w, H: h };
  };

  ctx.metaSxediasi.push(rr => {
    if (!energos) return;
    const o = orthogonio();
    if (o.W < MEGETHOS * 2 || o.H < MEGETHOS * 1.5) return;
    sxediaseGwnia(rr, skini, kam, ctx.camera, o);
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
    katastrofi() {
      canvas.style.cursor = '';
      pyxida.traverse(o => { if (!o.isSprite) o.geometry?.dispose();   // η γεωμετρία των Sprite είναι κοινή του three.js
      if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
      geo.dispose(); ylika.forEach(m => { m.map.dispose(); m.dispose(); }); akmes.geometry.dispose(); akmes.material.dispose(); deiktis.geometry.dispose(); deiktis.material.dispose(); },
    api: {
      energos(on = !energos) { energos = !!on; ctx.zitaSxediasi(); return energos; },
      /** Βορράς σε μοίρες από το +y της κάτοψης, δεξιόστροφα· χωρίς όρισμα επιστρέφει τον τρέχοντα. */
      vorras(deg) { if (deg !== undefined) { valeVorra(deg); ctx.ev?.emit('vorras', vorras_deg); ctx.zitaSxediasi(); } return vorras_deg; },   // ΗΛΙΟΣ-3D (#450): ο ήλιος ακολουθεί
    },
  };
}
