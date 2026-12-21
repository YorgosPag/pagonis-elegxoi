// 3D-ΟΡΟΦ-01 (#220, απόφαση Γιώργου 21/12/2026): όταν το 3D δείχνει έναν όροφο («ως εδώ» / «μόνο ο όροφος»), οι όροφοι ΑΠΟ
// ΠΑΝΩ φαίνονται μόνο ως λεπτές αχνές ακμές στις ΠΙΣΩ πλευρές τους (ως προς την κάμερα), χωρίς γέμισμα. Με το ποντίκι από
// πάνω η ακμή φωτίζεται και φαίνεται το όνομα του ορόφου· με κλικ η προβολή πηγαίνει σε εκείνον τον όροφο.
// Όπως οι μεγάλοι: ArchiCAD «Ghost Story», Revit «Underlay» / ghosting του section box, Navisworks / ACC ghosting, Dalux
// (επιλογή επιπέδου από το 3D). Δεν υπάρχει επίσημο πρότυπο· είναι καθιερωμένη πρακτική.
//
// Το περίγραμμα κάθε ορόφου (κάτοψη x, y· στο 3D x, −z) βγαίνει μία φορά και μένει στη μνήμη, με σειρά προτίμησης:
//   1. fo.perigramma του ευρετηρίου (κάτοψη [[x, y], …]), όταν το δώσει το pagonis-bim από το IFC (Κ-099: μία πηγή)·
//   2. το κυρτό περίβλημα των κουτιών (bb) των στοιχείων του ορόφου, αν ο όροφος έχει ήδη φορτωθεί (δεδομένα του GLB)·
//   3. το κουτί του ορόφου στο ευρετήριο (bbox).
// Κανένα νέο κατέβασμα ορόφου μόνο για το φάντασμα. Σε κάθε καρέ ξαναβρίσκονται μόνο οι πίσω πλευρές (λίγες δεκάδες ακμές):
// καμία επίπτωση στον ρυθμό καρέ. Σε καθαρή κάτοψη από πάνω δεν υπάρχουν πίσω πλευρές, άρα τίποτα δεν σχεδιάζεται.
//
// Οι καθαρές συναρτήσεις (χωρίς three.js / DOM) ελέγχονται με `node --test`· το three.js έρχεται από το ctx (ctx.THREE).
import { kyrtoPerivlima, apoKouti } from './apotypoma_3d.js';

/** Κάτω από αυτό το οριζόντιο μέρος της κατεύθυνσης της κάμερας (ημίτονο ~10°) η όψη θεωρείται κάτοψη: κανένα φάντασμα. */
export const ORIO_KATOPSIS = 0.17;
/** Απόσταση από την ακμή (px) που μετρά ως «πάνω στο φάντασμα»: ποντίκι / δάχτυλο. */
export const KLIK_PX = { mouse: 6, pen: 8, touch: 14 };
const ADIAFANEIA = 0.32, ADIAFANEIA_FOTOS = 0.95;

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const simeio = q => Array.isArray(q) && q.length >= 2 && arithmos(q[0]) && arithmos(q[1]);

/** Οι όροφοι πάνω από τον τρέχοντα που ΔΕΝ φαίνονται (με τη σειρά του ευρετηρίου, από κάτω προς τα πάνω). «all»: κανένας. */
export function yperkeimenoi(seira, orofos, leitourgia) {
  if (leitourgia === 'all') return [];
  const i = seira.indexOf(String(orofos));
  return i < 0 ? [] : seira.slice(i + 1);
}

/** Προσημασμένο εμβαδό πολυγώνου της κάτοψης (θετικό = αριστερόστροφο). */
export function embado(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
  return a / 2;
}

/** Το περίγραμμα αριστερόστροφα, χωρίς άκυρα σημεία· null αν δεν σχηματίζει επιφάνεια. */
export function katharoPerigramma(p) {
  const k = (Array.isArray(p) ? p : []).filter(simeio).map(q => [q[0], q[1]]);
  if (k.length < 3 || Math.abs(embado(k)) < 1e-6) return null;
  return embado(k) < 0 ? k.reverse() : k;
}

/**
 * Το περίγραμμα του ορόφου στην κάτοψη ([[x, y], …], αριστερόστροφα) και από πού βγήκε: 'ifc' | 'stoixeia' | 'bbox'.
 * @param fo όροφος του ευρετηρίου  @param feats τα χαρακτηριστικά του φορτωμένου GLB ({bb}) ή null
 */
export function perigrammaOrofou(fo, feats = null) {
  const ifc = katharoPerigramma(fo?.perigramma);
  if (ifc) return { poly: ifc, apo: 'ifc' };
  if (Array.isArray(feats) && feats.length) {
    const s = [];
    for (const f of feats) { const k = apoKouti(f?.bb); if (k) s.push(...k); }
    const h = katharoPerigramma(kyrtoPerivlima(s));
    if (h) return { poly: h, apo: 'stoixeia' };
  }
  const b = katharoPerigramma(apoKouti(fo?.bbox));
  return b ? { poly: b, apo: 'bbox' } : null;
}

/** Στάθμες του φαντάσματος (y του 3D): κάτω = η στάθμη του ορόφου, πάνω = η κορυφή του κουτιού του. null αν λείπουν. */
export function stathmesOrofou(fo) {
  const y0 = arithmos(fo?.stathmes?.L) ? fo.stathmes.L : fo?.bbox?.[1];
  let y1 = fo?.bbox?.[4];
  if (!arithmos(y0)) return null;
  if (!arithmos(y1) || y1 <= y0) y1 = y0 + 3;
  return { y0, y1 };
}

/**
 * Ποιες ακμές του περιγράμματος (ακμή i: poly[i] → poly[i+1]) είναι ΠΙΣΩ πλευρές: η εξωτερική κάθετός τους κοιτά μακριά από την
 * κάμερα. opsi = {kateythynsi: [x, y, z] η κατεύθυνση της κάμερας στο 3D (μοναδιαία), thesi: [x, y] θέση της κάμερας στην
 * κάτοψη για προοπτική, null για ορθογραφική}. Σε κάτοψη από πάνω (σχεδόν κατακόρυφη ματιά): καμία.
 */
export function pisoAkmes(poly, opsi) {
  const n = poly?.length || 0, ap = new Array(n).fill(false);
  const k = opsi?.kateythynsi;
  if (!n || !Array.isArray(k)) return ap;
  const ox = k[0], oy = -k[2], oriz = Math.hypot(ox, oy);   // στην κάτοψη: x = x, y = −z
  if (oriz < ORIO_KATOPSIS) return ap;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy);
    if (m < 1e-9) continue;
    const nx = dy / m, ny = -dx / m;   // εξωτερική κάθετος σε αριστερόστροφο πολύγωνο
    let vx = ox, vy = oy;
    if (simeio(opsi.thesi)) { vx = (a[0] + b[0]) / 2 - opsi.thesi[0]; vy = (a[1] + b[1]) / 2 - opsi.thesi[1]; }
    const vm = Math.hypot(vx, vy);
    ap[i] = vm > 1e-9 && (nx * vx + ny * vy) / vm > 0.02;
  }
  return ap;
}

/**
 * Τμήματα γραμμών του φαντάσματος στο 3D ([x, y, z, x, y, z, …]): οι πίσω ακμές στη στάθμη y0 (και στην y1 αν pano), και
 * κατακόρυφες στις κορυφές τους. Ένα πέρασμα, χωρίς διπλές κατακόρυφες.
 */
export function grammesFantasmatos(poly, piso, y0, y1, { pano = false } = {}) {
  const ap = [], n = poly.length, korifes = new Set();
  for (let i = 0; i < n; i++) {
    if (!piso[i]) continue;
    const a = poly[i], b = poly[(i + 1) % n];
    ap.push(a[0], y0, -a[1] + 0, b[0], y0, -b[1] + 0);
    if (pano) ap.push(a[0], y1, -a[1] + 0, b[0], y1, -b[1] + 0);
    korifes.add(i); korifes.add((i + 1) % n);
  }
  for (const i of korifes) { const a = poly[i]; ap.push(a[0], y0, -a[1] + 0, a[0], y1, -a[1] + 0); }
  return ap;
}

/** Απόσταση σημείου από ευθύγραμμο τμήμα (2D, px). */
export function apostasiTmimatos(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Το κοντινότερο τμήμα της οθόνης ({id, a, b}) σε απόσταση ≤ px → {id, d}· αλλιώς null. */
export function kontinotero(tmimata, p, px) {
  let ap = null;
  for (const t of tmimata || []) {
    const d = apostasiTmimatos(p, t.a, t.b);
    if (d <= px && (!ap || d < ap.d)) ap = { id: t.id, d };
  }
  return ap;
}

/** Το module του viewer: σκηνή μόνο με γραμμές, σχεδιάζεται μετά το μοντέλο, χωρίς τα επίπεδα τομής. */
export function fantasmata(ctx) {
  const { THREE, canvas, ev, signal } = ctx;
  const skini = new THREE.Scene();
  const yliko = new THREE.LineBasicMaterial({ color: 0x8b95a1, transparent: true, opacity: ADIAFANEIA, depthWrite: false });
  const ylikoFotos = new THREE.LineBasicMaterial({ color: 0x141821, transparent: true, opacity: ADIAFANEIA_FOTOS, depthWrite: false });
  const grammes = new THREE.LineSegments(new THREE.BufferGeometry(), yliko);
  const fotos = new THREE.LineSegments(new THREE.BufferGeometry(), ylikoFotos);
  grammes.frustumCulled = fotos.frustumCulled = false;   // αλλάζουν κάθε καρέ· το κουτί τους δεν ξαναϋπολογίζεται
  fotos.renderOrder = 1;
  skini.add(grammes, fotos);

  let energo = ctx.r?.fantasmata !== false, fotismeno = null, tmimata3d = [];   // [{id, a: Vector3, b: Vector3}] του τελευταίου καρέ
  const perigrammata = new Map();   // id → {poly, apo} | null (μία φορά ανά όροφο· ξανά όταν φορτωθεί ο όροφος)
  const dir = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();

  function perigramma(id) {
    if (!perigrammata.has(id)) perigrammata.set(id, perigrammaOrofou(ctx.flo(id), ctx.FL.get(id)?.feats || null));
    return perigrammata.get(id);
  }
  ctx.anaFortosi.push(rec => { if (perigrammata.get(rec.id)?.apo === 'bbox') perigrammata.delete(rec.id); });

  function valeGeometria(obj, arr) {
    const g = obj.geometry, a = g.getAttribute('position');
    if (!a || a.array.length < arr.length) {
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(arr.length, 96) * 2), 3).setUsage(THREE.DynamicDrawUsage));
    }
    const p = g.getAttribute('position');
    p.array.set(arr); p.needsUpdate = true;
    g.setDrawRange(0, arr.length / 3);
    obj.visible = arr.length > 0;
  }

  const panw = () => (energo ? yperkeimenoi(ctx.SEIRA, ctx.orofos, ctx.leitourgia) : []);

  /** Ξαναβρίσκει τις πίσω πλευρές για την τωρινή κάμερα (λίγες δεκάδες ακμές). */
  function ypologise() {
    const ids = panw(), cam = ctx.camera;
    tmimata3d = [];
    if (!ids.length) { grammes.visible = fotos.visible = false; return false; }
    cam.getWorldDirection(dir);
    const opsi = { kateythynsi: [dir.x, dir.y, dir.z], thesi: cam.isOrthographicCamera ? null : [cam.position.x, -cam.position.z] };
    const ola = [];
    let fotArr = [];
    for (const id of ids) {
      const p = perigramma(id), st = stathmesOrofou(ctx.flo(id));
      if (!p || !st) continue;
      const piso = pisoAkmes(p.poly, opsi);
      const arr = grammesFantasmatos(p.poly, piso, st.y0, st.y1);
      for (let i = 0; i < arr.length; i += 6) tmimata3d.push({ id, a: [arr[i], arr[i + 1], arr[i + 2]], b: [arr[i + 3], arr[i + 4], arr[i + 5]] });
      for (const v of arr) ola.push(v);
      if (id === fotismeno) fotArr = grammesFantasmatos(p.poly, piso, st.y0, st.y1, { pano: true });
    }
    valeGeometria(grammes, ola);
    valeGeometria(fotos, fotArr);
    return ola.length > 0;
  }

  ctx.metaSxediasi.push(rr => {
    if (!ypologise()) return;
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;   // τα φαντάσματα είναι ΠΑΝΩ από την οριζόντια τομή: δεν κόβονται
    rr.render(skini, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });

  // --- ετικέτα «4ος όροφος» δίπλα στον δείκτη
  const goneas = canvas.parentElement, egg = canvas.ownerDocument;
  let etiketa = null;
  if (goneas && egg?.createElement) {
    etiketa = egg.createElement('div');
    etiketa.className = 'v3-fantasma';
    etiketa.hidden = true;
    if (etiketa.style) Object.assign(etiketa.style, { position: 'absolute', zIndex: '3', pointerEvents: 'none', padding: '2px 8px', borderRadius: '4px', font: '600 12px/1.4 system-ui, sans-serif', whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(0,0,0,.25)' });
    goneas.append?.(etiketa);
  }
  const onoma = id => ctx.flo(id)?.onoma || `Όροφος ${id}`;

  /** Ο όροφος-φάντασμα κάτω από σημείο της οθόνης (clientX, clientY) ή null. */
  function ston(clientX, clientY, px = KLIK_PX.mouse) {
    if (!tmimata3d.length) return null;
    const b = canvas.getBoundingClientRect(), cam = ctx.camera, scr = [];
    const seOthoni = v => [(v.x + 1) / 2 * b.width, (1 - v.y) / 2 * b.height];
    for (const t of tmimata3d) {
      pa.set(...t.a).project(cam); pb.set(...t.b).project(cam);
      if (Math.abs(pa.z) > 1 && Math.abs(pb.z) > 1) continue;   // πίσω από την κάμερα / έξω από το βάθος
      scr.push({ id: t.id, a: seOthoni(pa), b: seOthoni(pb) });
    }
    const id = kontinotero(scr, [clientX - b.left, clientY - b.top], px)?.id ?? null;
    // Το στοιχείο του μοντέλου κάτω από τον δείκτη έχει προτεραιότητα (όπως το Underlay του Revit, που δεν επιλέγεται
    // πάνω από ορατή γεωμετρία). Η ακτίνα ρίχνεται μόνο όταν υπάρχει υποψήφιο φάντασμα, άρα σπάνια.
    if (id && ctx.aktina && ctx.ndc && ctx.aktina(ctx.ndc(clientX, clientY)).length) return null;
    return id;
  }

  function fotise(id, e = null) {
    if (id !== fotismeno) { fotismeno = id; canvas.style.cursor = id ? 'pointer' : ''; ctx.zitaSxediasi(); }
    if (!etiketa) return;
    etiketa.hidden = !id;
    if (!id) return;
    etiketa.textContent = onoma(id);
    if (e && goneas.getBoundingClientRect) {
      const g = goneas.getBoundingClientRect();
      etiketa.style.left = `${e.clientX - g.left + 12}px`; etiketa.style.top = `${e.clientY - g.top + 12}px`;
    }
  }

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || ctx.ploigisi?.kineitai) { if (fotismeno) fotise(null); return; }
    fotise(ston(e.clientX, e.clientY), e);
  }, { signal });
  canvas.addEventListener('pointerleave', () => { if (fotismeno) fotise(null); }, { signal });
  const off = [ev.on('orofoi', () => { fotise(null); ctx.zitaSxediasi(); })];

  function thema(x = ctx.xromata()) {
    yliko.color.set(x.fantasma || '#8b95a1');
    ylikoFotos.color.set(x.melani || '#141821');
    if (etiketa?.style) { etiketa.style.background = x.melani || '#141821'; etiketa.style.color = x.fonto || '#f4f1ea'; }
    ctx.zitaSxediasi();
  }

  return {
    thema,
    ston,
    /** Κλικ (από το epilogi.js, ΠΡΙΝ από την επιλογή στοιχείου): πάνω σε φάντασμα → μετάβαση σε εκείνον τον όροφο, true. */
    klik(clientX, clientY, pointerType = 'mouse') {
      const id = ston(clientX, clientY, KLIK_PX[pointerType] ?? KLIK_PX.mouse);
      if (!id) return false;
      fotise(null);
      ev.emit('fantasma', { orofos: id });
      ctx.valeOrofo(id, ctx.leitourgia);
      return true;
    },
    /** true / false: φαίνονται τα φαντάσματα· χωρίς όρισμα η κατάσταση. */
    api(nai) {
      if (nai === undefined) return energo;
      energo = !!nai; if (!energo) fotise(null);
      ctx.zitaSxediasi();
      return energo;
    },
    get tmimata() { return tmimata3d; },
    katastrofi() {
      off.forEach(f => f()); etiketa?.remove?.();
      grammes.geometry.dispose(); fotos.geometry.dispose(); yliko.dispose(); ylikoFotos.dispose();
    },
  };
}
