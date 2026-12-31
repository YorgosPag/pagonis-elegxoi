// Προβολέας φύλλου (σελίδα «Σχέδια άδειας»): μετακίνηση και ζουμ μιας εικόνας <img> με ποντίκι, αφή και πλήκτρα.
// Τα μαθηματικά του ζουμ είναι τα ίδια με τις κατόψεις (v3/zoom_katopsis.js, ADR-0002: κάθε λειτουργία μία φορά).
// Η όψη είναι viewBox [x, y, w, h] σε μονάδες φύλλου. Αλλάζει το μέγεθος της εικόνας και όχι το transform: το SVG
// ξαναζωγραφίζεται σε κάθε ζουμ, οπότε οι γραμμές μένουν καθαρές.
import { estiasiSeKouti, syntelestisRodelas, zoomSeSimeio } from './v3/zoom_katopsis.js';

export const PERITHORIO = 0.02;    // αέρας γύρω από το φύλλο στην «Προσαρμογή»
export const VIMA_ZOOM = 1.25;     // κουμπιά και πλήκτρα + / −
export const VIMA_KINISIS = 0.1;   // βέλη: κλάσμα της οθόνης

/** Όρια ζουμ ανάλογα με το φύλλο: από το 1/200 του πλάτους του ως 10 φορές το πλάτος του. */
export const oriaFyllou = f => ({ elaxisto: f.w / 200, megisto: Math.max(f.w, f.h) * 10 });

/** Όλο το φύλλο μέσα στην οθόνη W × H. */
export const prosarmogi = (f, W, H) => estiasiSeKouti([0, 0, f.w, f.h], W / H, PERITHORIO, oriaFyllou(f));

/** Μετακίνηση κατά (dx, dy) px οθόνης: το φύλλο ακολουθεί το χέρι. */
export const metakinise = (vb, dx, dy, W) => [vb[0] - dx * vb[2] / W, vb[1] - dy * vb[2] / W, vb[2], vb[3]];

/** Δύο δάχτυλα: από [a, b] σε [a2, b2] (px οθόνης). Το σημείο κάτω από το μέσο τους μένει κάτω από το μέσο τους. */
export function dyoDaktyla(vb, [a, b], [a2, b2], W, oria) {
  const meso = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], apostasi = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const m = meso(a, b), m2 = meso(a2, b2), d = apostasi(a, b), d2 = apostasi(a2, b2);
  const k = d > 0 && d2 > 0 ? d / d2 : 1;
  const z = zoomSeSimeio(vb, [vb[0] + m[0] * vb[2] / W, vb[1] + m[1] * vb[2] / W], k, oria);
  return metakinise(z, m2[0] - m[0], m2[1] - m[1], W);
}

/** Νέο μέγεθος οθόνης: ίδιο κέντρο και ίδιο πλάτος όψης, νέα αναλογία. */
export function neoMegethos(vb, W, H) {
  const h = vb[2] * H / W;
  return [vb[0], vb[1] + (vb[3] - h) / 2, vb[2], h];
}

/**
 * Συνδέει τον προβολέα. `skini`: το πλαίσιο (overflow:hidden, position:relative), `img`: η εικόνα μέσα του.
 * → { fyllo(f | null), zoom(k), prosarmose() }· το ζουμ k < 1 πλησιάζει.
 */
export function provoleas(skini, img) {
  let f = null, vb = null, prosarmosmeno = true;
  const daktyla = new Map();
  const plaisio = () => skini.getBoundingClientRect();

  function grapse() {
    if (!f || !vb) return;
    const k = plaisio().width / vb[2];
    img.style.width = `${f.w * k}px`;
    img.style.height = `${f.h * k}px`;
    img.style.left = `${-vb[0] * k}px`;
    img.style.top = `${-vb[1] * k}px`;
  }
  function orise(neo, prosarmosi = false) { if (neo) { vb = neo; prosarmosmeno = prosarmosi; grapse(); } }
  function prosarmose() {
    const r = plaisio();
    if (f && r.width > 0 && r.height > 0) orise(prosarmogi(f, r.width, r.height), true);
  }
  const zoom = (k, p = null) => { if (vb) orise(zoomSeSimeio(vb, p, k, oriaFyllou(f))); };
  const simeio = e => { const r = plaisio(); return [e.clientX - r.left, e.clientY - r.top]; };

  skini.addEventListener('wheel', e => {
    if (!vb) return;
    e.preventDefault();
    const [x, y] = simeio(e), s = vb[2] / plaisio().width;
    zoom(syntelestisRodelas(e.deltaY, e.deltaMode), [vb[0] + x * s, vb[1] + y * s]);
  }, { passive: false });
  skini.addEventListener('pointerdown', e => {
    if (!vb || (e.pointerType === 'mouse' && e.button > 1) || daktyla.size >= 2) return;
    if (e.button === 1) e.preventDefault();   // μεσαίο κουμπί: μετακίνηση όπως στο CAD, όχι αυτόματη κύλιση
    daktyla.set(e.pointerId, simeio(e));
    skini.setPointerCapture?.(e.pointerId);
  });
  skini.addEventListener('pointermove', e => {
    if (!daktyla.has(e.pointerId) || !vb) return;
    const prin = [...daktyla.values()], W = plaisio().width;
    daktyla.set(e.pointerId, simeio(e));
    const meta = [...daktyla.values()];
    orise(meta.length === 2 ? dyoDaktyla(vb, prin, meta, W, oriaFyllou(f)) : metakinise(vb, meta[0][0] - prin[0][0], meta[0][1] - prin[0][1], W));
  });
  const telos = e => { daktyla.delete(e.pointerId); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) skini.addEventListener(t, telos);
  skini.addEventListener('dblclick', prosarmose);
  skini.addEventListener('keydown', e => {
    if (!vb || e.ctrlKey || e.metaKey || e.altKey) return;
    const r = plaisio(), dx = r.width * VIMA_KINISIS, dy = r.height * VIMA_KINISIS;
    const kin = { ArrowLeft: [dx, 0], ArrowRight: [-dx, 0], ArrowUp: [0, dy], ArrowDown: [0, -dy] }[e.key];
    if (kin) orise(metakinise(vb, ...kin, r.width));
    else if (e.key === '+' || e.key === '=') zoom(1 / VIMA_ZOOM);
    else if (e.key === '-' || e.key === '_') zoom(VIMA_ZOOM);
    else if (['0', 'f', 'F', 'φ', 'Φ'].includes(e.key)) prosarmose();
    else return;
    e.preventDefault();
  });
  const RO = skini.ownerDocument?.defaultView?.ResizeObserver;
  if (RO) {
    new RO(() => {
      const r = plaisio();
      if (!f || !(r.width > 0 && r.height > 0)) return;
      if (prosarmosmeno || !vb) prosarmose(); else { vb = neoMegethos(vb, r.width, r.height); grapse(); }
    }).observe(skini);
  }
  return {
    fyllo(neo) { f = neo; vb = null; prosarmosmeno = true; daktyla.clear(); prosarmose(); },
    zoom: k => zoom(k),
    prosarmose,
  };
}
