// ΣΥΓ-01 (σημ. 16, 29): ΕΝΑ module μέτρησης για κάτοψη, 3D και διαμέρισμα, όπως το «Measure» του Autodesk Viewer / ACC και του
// Navisworks: απόσταση, εμβαδό επιφάνειας, γωνία, υψόμετρο σημείου, ελάχιστη απόσταση ανάμεσα σε δύο στοιχεία, και κούμπωμα
// (snap) σε κορυφή, μέσο, ακμή ή επιφάνεια με ένδειξη. Εδώ ΜΟΝΟ η καθαρή λογική (χωρίς THREE, χωρίς DOM): γεωμετρία, έλξη,
// κατάσταση του εργαλείου, κείμενα. Το εργαλείο του 3D είναι το metrisi3d.js· η κάτοψη (ergaleia_katopsis.js) δίνει το ίδιο κείμενο.
//
// Σημεία: {x, y, z} σε μέτρα. Στο 3D είναι συντεταγμένες της σκηνής (y προς τα πάνω = υψόμετρο ως προς το ±0,00 του μοντέλου)·
// στην κάτοψη {x, y} χωρίς z (z = 0). Μονάδες: μ. με ακρίβεια εκατοστού στην εμφάνιση (2 δεκαδικά)· ο υπολογισμός είναι πλήρης.
import { morfiApostasis } from './ergaleia_katopsis.js';
import { morfiStathmis } from './logiki.js';

export { morfiApostasis };

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
/** Σημείο σε {x, y, z} (z = 0 όταν λείπει) ή null. Δέχεται και [x, y, z]. */
export function simeio(p) {
  if (Array.isArray(p)) p = { x: p[0], y: p[1], z: p[2] };
  if (!p || !arithmos(p.x) || !arithmos(p.y)) return null;
  return { x: p.x, y: p.y, z: arithmos(p.z) ? p.z : 0 };
}
const afairesi = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const esoteriko = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const exoteriko = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const mikos = a => Math.hypot(a.x, a.y, a.z);
const syn = (a, b, t = 1) => ({ x: a.x + b.x * t, y: a.y + b.y * t, z: a.z + b.z * t });
const sfigma = v => Math.max(0, Math.min(1, v));

/** Τα είδη μέτρησης, με τη σειρά των κουμπιών (ίδια σε κάτοψη και 3D). */
export const EIDI = Object.freeze(['apostasi', 'emvado', 'gonia', 'ypsometro', 'elaxisti']);
/** Ετικέτες και πόσα σημεία θέλει κάθε είδος (emvado: ≥ 3, κλείνει με Enter, διπλό κλικ ή κλικ στο πρώτο σημείο). */
export const ONOMATA = Object.freeze({ apostasi: 'Απόσταση', emvado: 'Εμβαδό', gonia: 'Γωνία', ypsometro: 'Υψόμετρο', elaxisti: 'Ελάχιστη απόσταση' });
export const SIMEIA = Object.freeze({ apostasi: 2, emvado: Infinity, gonia: 3, ypsometro: 1, elaxisti: 2 });
/** Ανοχή έλξης σε px οθόνης (ίδια με την κάτοψη, ergaleia_katopsis.ANOXI_PX). */
export const ANOXI_PX = 10;
/** Σειρά προτεραιότητας της έλξης, όπως στα CAD: κορυφή (Endpoint) > μέσο (Midpoint) > ακμή (Nearest) > επιφάνεια. */
export const ELXEIS = Object.freeze(['koryfi', 'meso', 'akmi', 'epifaneia']);

// ---------------------------------------------------------------- γεωμετρία

/** Απόσταση δύο σημείων με τις διαφορές της: {d, dx, dy, dz, orizontia}. Στο 3D το dy είναι η κατακόρυφη διαφορά. */
export function apostasi3(a, b) {
  a = simeio(a); b = simeio(b);
  if (!a || !b) return null;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  return { d: Math.hypot(dx, dy, dz), dx, dy, dz, orizontia: Math.hypot(dx, dz) };
}

/**
 * Εμβαδό επίπεδου (ή σχεδόν επίπεδου) πολυγώνου στον χώρο, με τη μέθοδο Newell: |Σ pᵢ × pᵢ₊₁| / 2. Επιστρέφει {emvado, kathetos,
 * perimetros} ή null για λιγότερα από 3 σημεία. Ίδιο αποτέλεσμα σε όποιο επίπεδο κι αν βρίσκεται (δάπεδο, τοίχος, κεκλιμένη στέγη).
 */
export function emvadoPolygonou(simeia) {
  const s = (simeia || []).map(simeio).filter(Boolean);
  if (s.length < 3) return null;
  let n = { x: 0, y: 0, z: 0 }, perimetros = 0;
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = s[(i + 1) % s.length];
    n = syn(n, exoteriko(a, b));
    perimetros += mikos(afairesi(b, a));
  }
  const L = mikos(n);
  return { emvado: L / 2, kathetos: L > 0 ? { x: n.x / L, y: n.y / L, z: n.z / L } : null, perimetros };
}

/** Γωνία στην κορυφή b, ανάμεσα στα ba και bc, σε μοίρες (0–180). null αν κάποιο σκέλος έχει μηδενικό μήκος. */
export function gonia(a, b, c) {
  a = simeio(a); b = simeio(b); c = simeio(c);
  if (!a || !b || !c) return null;
  const u = afairesi(a, b), v = afairesi(c, b), lu = mikos(u), lv = mikos(v);
  if (!(lu > 1e-9) || !(lv > 1e-9)) return null;
  return Math.atan2(mikos(exoteriko(u, v)), esoteriko(u, v)) * 180 / Math.PI;
}

/**
 * Υψόμετρο σημείου: sxetiko = ως προς το ±0,00 του κτιρίου (το y της σκηνής) · apolyto = sxetiko + RefElevation του IfcSite,
 * ΜΟΝΟ όταν το IFC το έχει (αλλιώς null, ποτέ μαντεψιά). stathmi (προαιρετικό) = στάθμη του ορόφου → apoStathmi.
 */
export function ypsometro(p, { refElevation = null, stathmi = null } = {}) {
  p = simeio(p);
  if (!p) return null;
  return {
    sxetiko: p.y,
    apolyto: arithmos(refElevation) ? refElevation + p.y : null,
    apoStathmi: arithmos(stathmi) ? p.y - stathmi : null,
  };
}

/** Το πλησιέστερο σημείο του τμήματος ab στο p: {simeio, t, apostasi}. */
export function plisiesteroSeTmima3(p, a, b) {
  const ab = afairesi(b, a), L2 = esoteriko(ab, ab);
  const t = L2 > 0 ? sfigma(esoteriko(afairesi(p, a), ab) / L2) : 0;
  const q = syn(a, ab, t);
  return { simeio: q, t, apostasi: mikos(afairesi(p, q)) };
}

/** Το πλησιέστερο σημείο του τριγώνου abc στο p (Ericson, Real-Time Collision Detection §5.1.5). */
export function plisiesteroSeTrigono(p, a, b, c) {
  const ab = afairesi(b, a), ac = afairesi(c, a), ap = afairesi(p, a);
  const d1 = esoteriko(ab, ap), d2 = esoteriko(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = afairesi(p, b), d3 = esoteriko(ab, bp), d4 = esoteriko(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return syn(a, ab, d1 / (d1 - d3));
  const cp = afairesi(p, c), d5 = esoteriko(ab, cp), d6 = esoteriko(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return syn(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return syn(b, afairesi(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const den = 1 / (va + vb + vc);
  return syn(syn(a, ab, vb * den), ac, vc * den);
}

/** Πλησιέστερα σημεία δύο τμημάτων p1q1, p2q2 (Ericson §5.1.9): {a, b, apostasi}. */
export function plisiesteraTmimaton(p1, q1, p2, q2) {
  const d1 = afairesi(q1, p1), d2 = afairesi(q2, p2), r = afairesi(p1, p2);
  const a = esoteriko(d1, d1), e = esoteriko(d2, d2), f = esoteriko(d2, r);
  let s, t;
  if (a <= 1e-12 && e <= 1e-12) { s = 0; t = 0; }
  else if (a <= 1e-12) { s = 0; t = sfigma(f / e); }
  else {
    const c = esoteriko(d1, r);
    if (e <= 1e-12) { t = 0; s = sfigma(-c / a); }
    else {
      const b = esoteriko(d1, d2), den = a * e - b * b;
      s = den > 1e-12 ? sfigma((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = sfigma(-c / a); } else if (t > 1) { t = 1; s = sfigma((b - c) / a); }
    }
  }
  const x = syn(p1, d1, s), y = syn(p2, d2, t);
  return { a: x, b: y, apostasi: mikos(afairesi(x, y)) };
}

/** Τομή τμήματος pq με τρίγωνο abc (Möller–Trumbore) → σημείο ή null. */
function tomiTmimatosTrigonou(p, q, a, b, c) {
  const d = afairesi(q, p), e1 = afairesi(b, a), e2 = afairesi(c, a), h = exoteriko(d, e2), det = esoteriko(e1, h);
  if (Math.abs(det) < 1e-12) return null;
  const f = 1 / det, s = afairesi(p, a), u = f * esoteriko(s, h);
  if (u < 0 || u > 1) return null;
  const qq = exoteriko(s, e1), v = f * esoteriko(d, qq);
  if (v < 0 || u + v > 1) return null;
  const t = f * esoteriko(e2, qq);
  return t >= 0 && t <= 1 ? syn(p, d, t) : null;
}

const trigono = (T, i) => [{ x: T[i], y: T[i + 1], z: T[i + 2] }, { x: T[i + 3], y: T[i + 4], z: T[i + 5] }, { x: T[i + 6], y: T[i + 7], z: T[i + 8] }];
function kouti(T, i) {
  const k = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let j = 0; j < 9; j += 3) for (let a = 0; a < 3; a++) { const v = T[i + j + a]; if (v < k[a]) k[a] = v; if (v > k[3 + a]) k[3 + a] = v; }
  return k;
}
const apostasiKoution = (k, m) => Math.hypot(Math.max(0, k[0] - m[3], m[0] - k[3]), Math.max(0, k[1] - m[4], m[1] - k[4]), Math.max(0, k[2] - m[5], m[2] - k[5]));

/** Ελάχιστη απόσταση δύο τριγώνων: {a, b, apostasi} (a στο πρώτο, b στο δεύτερο). */
export function elaxistiTrigonon(A, B) {
  let best = { a: null, b: null, apostasi: Infinity };
  const kratise = (a, b) => { const d = mikos(afairesi(a, b)); if (d < best.apostasi) best = { a, b, apostasi: d }; };
  for (let i = 0; i < 3; i++) {                 // ακμή με ακμή, και ακμή που περνά μέσα από το άλλο τρίγωνο (= τέμνονται)
    const p = A[i], q = A[(i + 1) % 3];
    for (let j = 0; j < 3; j++) { const r = plisiesteraTmimaton(p, q, B[j], B[(j + 1) % 3]); if (r.apostasi < best.apostasi) best = r; }
    const x = tomiTmimatosTrigonou(p, q, B[0], B[1], B[2]); if (x) return { a: x, b: x, apostasi: 0 };
    const y = tomiTmimatosTrigonou(B[i], B[(i + 1) % 3], A[0], A[1], A[2]); if (y) return { a: y, b: y, apostasi: 0 };
  }
  for (const p of A) kratise(p, plisiesteroSeTrigono(p, B[0], B[1], B[2]));   // κορυφή με επιφάνεια
  for (const p of B) kratise(plisiesteroSeTrigono(p, A[0], A[1], A[2]), p);
  return best;
}

/**
 * Ελάχιστη απόσταση ανάμεσα σε δύο στοιχεία (π.χ. ελεύθερο ύψος κάτω από δοκάρι, απόσταση σωλήνα από τοίχο), όπως το «Minimum
 * distance» του Navisworks / Autodesk Viewer. A, B = τρίγωνα σε επίπεδο πίνακα [x0,y0,z0, x1,y1,z1, x2,y2,z2, …] (9 ανά τρίγωνο).
 * Αποκλεισμός ζευγών με τα κουτιά τους (ό,τι απέχει περισσότερο από το καλύτερο ως τώρα δεν εξετάζεται). → {a, b, apostasi} ή null.
 */
export function elaxistiApostasi(A, B) {
  const nA = Math.floor((A?.length || 0) / 9), nB = Math.floor((B?.length || 0) / 9);
  if (!nA || !nB) return null;
  // δέντρο κουτιών (BVH) σε κάθε στοιχείο και διπλή διάσχιση «κοντινότερο πρώτα», όπως το three-mesh-bvh (closestPointToGeometry):
  // ζεύγος κόμβων που απέχει όσο ή περισσότερο από το καλύτερο ως τώρα δεν ανοίγεται · O(n log n) αντί για O(nA·nB) και όταν
  // το ένα στοιχείο είναι μέσα στο κουτί του άλλου (διαγώνιο δοκάρι πάνω από πλάκα, σωλήνας μέσα σε σκάλα)
  const kA = Array.from({ length: nA }, (_, i) => kouti(A, i * 9)), kB = Array.from({ length: nB }, (_, j) => kouti(B, j * 9));
  const dA = dentro(kA), dB = dentro(kB);
  let best = null;
  const fyllo = (na, nb) => {
    for (let p = na.lo; p < na.hi; p++) {
      const i = dA.idx[p];
      for (let q = nb.lo; q < nb.hi; q++) {
        const j = dB.idx[q];
        if (best && apostasiKoution(kA[i], kB[j]) >= best.apostasi) continue;
        const r = elaxistiTrigonon(trigono(A, i * 9), trigono(B, j * 9));
        if (!best || r.apostasi < best.apostasi) best = r;
      }
    }
  };
  const zeygos = (na, nb, kat) => {
    if (best && (best.apostasi === 0 || kat >= best.apostasi)) return;
    if (!na.a && !nb.a) { fyllo(na, nb); return; }
    const spaseA = !nb.a || (na.a && megethos(na.k) >= megethos(nb.k));
    const x = spaseA ? [[na.a, nb], [na.b, nb]] : [[na, nb.a], [na, nb.b]];
    const d = x.map(([u, v]) => apostasiKoution(u.k, v.k));
    const seira = d[0] <= d[1] ? [0, 1] : [1, 0];
    for (const n of seira) zeygos(x[n][0], x[n][1], d[n]);
  };
  zeygos(dA.riza, dB.riza, apostasiKoution(dA.riza.k, dB.riza.k));
  return best;
}
const megethos = k => Math.hypot(k[3] - k[0], k[4] - k[1], k[5] - k[2]);
/** BVH πάνω σε κουτιά τριγώνων: μέση τιμή στον μεγαλύτερο άξονα, ως 4 τρίγωνα ανά φύλλο. idx = σειρά των τριγώνων στα φύλλα. */
function dentro(K) {
  const idx = K.map((_, i) => i), kentro = (i, a) => K[i][a] + K[i][a + 3];
  const ftiaxe = (lo, hi) => {
    const k = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let p = lo; p < hi; p++) for (let a = 0; a < 3; a++) { const b = K[idx[p]]; if (b[a] < k[a]) k[a] = b[a]; if (b[a + 3] > k[a + 3]) k[a + 3] = b[a + 3]; }
    if (hi - lo <= 4) return { k, lo, hi };
    const ex = [k[3] - k[0], k[4] - k[1], k[5] - k[2]], ax = ex.indexOf(Math.max(...ex));
    const s = idx.slice(lo, hi).sort((u, v) => kentro(u, ax) - kentro(v, ax));
    for (let p = lo; p < hi; p++) idx[p] = s[p - lo];
    const mid = (lo + hi) >> 1;
    return { k, lo, hi, a: ftiaxe(lo, mid), b: ftiaxe(mid, hi) };
  };
  return { riza: ftiaxe(0, K.length), idx };
}

// ---------------------------------------------------------------- έλξη (snap)

/**
 * Έλξη στο 3D. akmes = [[a, b], …] οι ΠΡΑΓΜΑΤΙΚΕΣ ακμές του στοιχείου κάτω από τον δείκτη (όχι οι διαγώνιοι των τριγώνων,
 * akmes.js) σε συντεταγμένες σκηνής · epifaneia = το σημείο της ακτίνας πάνω στο στοιχείο (ή null) · proj(p) → {x, y} px οθόνης ·
 * deiktis = {x, y} px του δείκτη · aktina = {o, d} η ακτίνα του δείκτη (για ακριβές σημείο πάνω σε ακμή υπό προοπτική).
 * Σειρά: κορυφή > μέσο > ακμή > επιφάνεια, μέσα σε anoxiPx. orato(p) → false = ο υποψήφιος δεν φαίνεται (κρυμμένος πίσω από
 * όψη ή κομμένος από τομή) και δεν μετρά: όπως στο Autodesk Viewer, η έλξη πιάνει μόνο ό,τι βλέπει ο χρήστης.
 * → {simeio, eidos, akmi?} ή null (κενό).
 */
export function elxi3d({ akmes = [], epifaneia = null, proj, deiktis, aktina = null, anoxiPx = ANOXI_PX, orato = null } = {}) {
  if (typeof proj !== 'function' || !deiktis) return epifaneia ? { simeio: simeio(epifaneia), eidos: 'epifaneia' } : null;
  const dOthonis = p => { const s = proj(p); return s && arithmos(s.x) && arithmos(s.y) ? Math.hypot(s.x - deiktis.x, s.y - deiktis.y) : Infinity; };
  // ισοπαλία στην οθόνη (≤ ½ px: π.χ. πάνω και κάτω κορυφή στην κάτοψη) → κερδίζει ό,τι είναι πιο κοντά στο σημείο που χτυπήθηκε
  // (η ορατή πλευρά), όχι ό,τι ήρθε πρώτο
  const e3 = epifaneia && simeio(epifaneia), d3 = p => (e3 ? Math.hypot(p.x - e3.x, p.y - e3.y, p.z - e3.z) : 0);
  // υποψήφιοι ανά κατηγορία μέσα στην ανοχή, ο καλύτερος πρώτος (ισοπαλία ≤ ½ px: πιο κοντά στο σημείο που χτυπήθηκε)
  const kat = { koryfi: [], meso: [], akmi: [] };
  const vale = (lista, d, p, akmi) => { if (d <= anoxiPx) lista.push({ d, p, akmi }); };
  for (const e of akmes || []) {
    const a = simeio(e?.[0]), b = simeio(e?.[1]);
    if (!a || !b) continue;
    for (const p of [a, b]) vale(kat.koryfi, dOthonis(p), p);
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
    vale(kat.meso, dOthonis(m), m, [a, b]);
    // σημείο της ακμής πλησιέστερα στην ακτίνα (ακριβές και υπό προοπτική)· χωρίς ακτίνα, στο τμήμα της οθόνης
    let q;
    if (aktina?.o && aktina?.d) {
      const o = simeio(aktina.o), dir = simeio(aktina.d), L = 1e6;
      q = plisiesteraTmimaton(a, b, o, syn(o, dir, L)).a;
    } else {
      const sa = proj(a), sb = proj(b);
      if (!sa || !sb) continue;
      const t = plisiesteroSeTmima3({ x: deiktis.x, y: deiktis.y, z: 0 }, { x: sa.x, y: sa.y, z: 0 }, { x: sb.x, y: sb.y, z: 0 }).t;
      q = syn(a, afairesi(b, a), t);
    }
    vale(kat.akmi, dOthonis(q), q, [a, b]);
  }
  const seira = (x, y) => (Math.abs(x.d - y.d) <= 0.5 ? d3(x.p) - d3(y.p) : x.d - y.d);
  // η ορατότητα (ακτίνα, ακριβή) ελέγχεται νωχελικά, με τη σειρά της προτεραιότητας: συνήθως μία κλήση, για τον νικητή
  for (const eidos of ['koryfi', 'meso', 'akmi']) {
    for (const c of kat[eidos].sort(seira)) {
      if (orato && orato(c.p) === false) continue;
      return eidos === 'koryfi' ? { simeio: c.p, eidos } : { simeio: c.p, eidos, akmi: c.akmi };
    }
  }
  return epifaneia ? { simeio: simeio(epifaneia), eidos: 'epifaneia' } : null;
}

// ---------------------------------------------------------------- κατάσταση του εργαλείου

/** Νέα μέτρηση: {eidos, simeia: [], stoixeia: [], kleisto}. Άγνωστο είδος → 'apostasi'. */
export function nea(eidos = 'apostasi') {
  return { eidos: EIDI.includes(eidos) ? eidos : 'apostasi', simeia: [], stoixeia: [], kleisto: false };
}

/** Τελείωσε η μέτρηση (έχει όσα σημεία θέλει, ή το εμβαδό έκλεισε); */
export function teleiose(m) {
  if (!m) return false;
  if (m.eidos === 'emvado') return m.kleisto && m.simeia.length >= 3;
  return m.simeia.length >= SIMEIA[m.eidos];
}

/**
 * Προσθέτει σημείο (και, για την ελάχιστη απόσταση, το στοιχείο του: {orofos, id}). Μετά από τελειωμένη μέτρηση ξεκινά νέα του
 * ίδιου είδους (όπως το Autodesk Viewer). Στο εμβαδό, σημείο πάνω στο πρώτο (ίδιο σημείο) κλείνει το πολύγωνο. Επιστρέφει νέο αντικείμενο.
 */
export function prosthese(m, p, stoixeio = null) {
  m = teleiose(m) ? nea(m.eidos) : (m || nea());
  const s = simeio(p);
  if (!s) return m;
  if (m.eidos === 'elaxisti' && !stoixeio) return m;          // χρειάζεται στοιχείο, όχι κενό
  if (m.eidos === 'emvado' && m.simeia.length >= 3 && mikos(afairesi(s, m.simeia[0])) < 1e-6) return kleise(m);
  return { ...m, simeia: [...m.simeia, s], stoixeia: [...m.stoixeia, stoixeio] };
}

/** Κλείνει το πολύγωνο του εμβαδού (Enter / διπλό κλικ), αν έχει ≥ 3 σημεία. */
export function kleise(m) {
  return m && m.eidos === 'emvado' && m.simeia.length >= 3 ? { ...m, kleisto: true } : m;
}

/** Αναίρεση του τελευταίου σημείου (Backspace). */
export function anairesi(m) {
  if (!m) return m;
  if (m.kleisto) return { ...m, kleisto: false };
  return { ...m, simeia: m.simeia.slice(0, -1), stoixeia: m.stoixeia.slice(0, -1) };
}

/**
 * Το αποτέλεσμα της μέτρησης (τελειωμένης ή όχι, με προαιρετικό σημείο «υπό τον δείκτη» για ζωντανή ένδειξη). A, B για την ελάχιστη
 * απόσταση = τρίγωνα των δύο στοιχείων (δίνονται από το εργαλείο). → {eidos, timi, keimeno, ...} ή null.
 */
export function apotelesma(m, { deiktis = null, refElevation = null, stathmi = null, trigona = null } = {}) {
  if (!m) return null;
  const s = deiktis && !teleiose(m) ? [...m.simeia, simeio(deiktis)].filter(Boolean) : m.simeia;
  switch (m.eidos) {
    case 'apostasi': {
      if (s.length < 2) return null;
      const r = apostasi3(s[0], s[1]);
      return { eidos: m.eidos, timi: r.d, ...r, keimeno: keimenoApostasis(r) };
    }
    case 'emvado': {
      const r = emvadoPolygonou(s);
      if (!r) return null;
      return { eidos: m.eidos, timi: r.emvado, ...r, keimeno: `${morfiEmvadou(r.emvado)} · περίμετρος ${morfiApostasis(r.perimetros)}` };
    }
    case 'gonia': {
      if (s.length < 3) return null;
      const g = gonia(s[0], s[1], s[2]);
      return g == null ? null : { eidos: m.eidos, timi: g, keimeno: morfiGonias(g) };
    }
    case 'ypsometro': {
      if (!s.length) return null;
      const r = ypsometro(s[0], { refElevation, stathmi });
      return { eidos: m.eidos, timi: r.sxetiko, ...r, keimeno: keimenoYpsometrou(r) };
    }
    case 'elaxisti': {
      if (m.simeia.length < 2 || !trigona) return null;
      const r = elaxistiApostasi(trigona[0], trigona[1]);
      if (!r) return null;
      const d = apostasi3(r.a, r.b);
      return { eidos: m.eidos, timi: r.apostasi, a: r.a, b: r.b, ...d, keimeno: keimenoApostasis(d) };
    }
    default: return null;
  }
}

// ---------------------------------------------------------------- κείμενα (ελληνική γραφή, ακρίβεια εκατοστού)

const dekadika = (v, n) => {
  const [ak, dek] = Math.abs(v).toFixed(n).split('.');
  return `${v < 0 && +Math.abs(v).toFixed(n) !== 0 ? '−' : ''}${ak.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${dek ? ',' + dek : ''}`;
};

/** Εμβαδό: 12.3456 → «12,35 μ²». */
export function morfiEmvadou(a) { return arithmos(a) && a >= 0 ? `${dekadika(a, 2)} μ²` : '—'; }
/** Γωνία: 89.996 → «90,0°». */
export function morfiGonias(g) { return arithmos(g) ? `${dekadika(g, 1)}°` : '—'; }

/** «3,61 μ. · Δx 3,00 · Δy 2,00 · Δz 0,00» (3D: Δy = κατακόρυφη)· στην κάτοψη χωρίς Δz. */
export function keimenoApostasis(r, { kat = false } = {}) {
  if (!r) return '—';
  const m = v => dekadika(Math.abs(v), 2);
  if (kat) return `${morfiApostasis(r.d)} · Δx ${m(r.dx)} · Δy ${m(r.dy)}`;
  return `${morfiApostasis(r.d)} · οριζόντια ${m(r.orizontia)} · κατακόρυφα ${m(r.dy)}`;
}

/** «+3,20 (ως προς ±0,00) · απόλυτο +45,70» ή χωρίς το απόλυτο όταν το IFC δεν έχει RefElevation. */
export function keimenoYpsometrou(r) {
  if (!r) return '—';
  let t = `${morfiStathmis(r.sxetiko)} (ως προς ±0,00)`;
  if (arithmos(r.apoStathmi)) t += ` · ${morfiStathmis(r.apoStathmi)} από τη στάθμη`;
  if (arithmos(r.apolyto)) t += ` · απόλυτο ${morfiStathmis(r.apolyto)}`;
  return t;
}

/** Οδηγία για το επόμενο βήμα (υπόδειξη δίπλα στο εργαλείο, και για αναγνώστες οθόνης). */
export function odigia(m) {
  if (!m) return '';
  const n = teleiose(m) ? 0 : m.simeia.length;
  switch (m.eidos) {
    case 'apostasi': return n ? 'Κλικ στο δεύτερο σημείο' : 'Κλικ στο πρώτο σημείο';
    case 'emvado': return n < 3 ? `Κλικ στις κορυφές της επιφάνειας (${n}/3+)` : 'Κλικ στην επόμενη κορυφή · Enter ή διπλό κλικ: κλείσιμο';
    case 'gonia': return ['Κλικ στο πρώτο σκέλος', 'Κλικ στην κορυφή της γωνίας', 'Κλικ στο δεύτερο σκέλος'][n];
    case 'ypsometro': return 'Κλικ σε σημείο';
    case 'elaxisti': return n ? 'Κλικ στο δεύτερο στοιχείο' : 'Κλικ στο πρώτο στοιχείο';
    default: return '';
  }
}
