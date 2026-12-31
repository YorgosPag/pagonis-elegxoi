// ΣΥΝΔ-ΟΨΕΩΝ: αμφίδρομη επιλογή ανάμεσα στην κάτοψη 2D και στο 3D, στη διπλή προβολή («Κάτοψη + 3D», ?provoli=dipla).
// Όπως οι μεγάλοι: στο Split View του Autodesk Docs / ACC η επιλογή σε μία όψη φωτίζει το ίδιο αντικείμενο στην άλλη και
// πηγαίνει σε αυτό· στο Revit η επιλογή ισχύει σε όλες τις όψεις. Το πέρασμα του δείκτη (hover) ΔΕΝ συγχρονίζεται: μένει
// στην όψη κάτω από το ποντίκι. Καθαρή λογική, χωρίς DOM και χωρίς three.js: τα καλεί η σελίδα.
//
// Συντεταγμένες κάτοψης = του έργου σε μέτρα (x, y), όπως τα πολύγωνα της σελίδας και το epilogi.apoKatopsi(x, y).
// 3D (Y πάνω): x = x, z = −y (logiki.tridiastatoSeKatopsi). bb του GLB = [minx, miny, minz, maxx, maxy, maxz].
//
// Αντιστοίχιση στοιχείου 3D → περιοχή της κάτοψης (το «τι είναι από κάτω»):
//   1. το σημείο του κλικ στο 3D (ή, χωρίς κλικ, το κέντρο του αποτυπώματος): η ΠΑΝΩ περιοχή που το περιέχει, με τη σειρά
//      σχεδίασης, δηλαδή ό,τι θα έπιανε ένα κλικ της κάτοψης στο ίδιο σημείο (συμμετρία με το κλικ κάτοψη → 3D)·
//   2. αλλιώς η περιοχή με τη μεγαλύτερη επικάλυψη με το αποτύπωμα (bb) του στοιχείου·
//   3. αλλιώς καμία (στοιχείο έξω από κάθε περιοχή, ή σε όροφο που η κάτοψη δεν έχει).
// Η σελίδα δεν έχει κοινό κωδικό χώρου / διαμερίσματος ανάμεσα στα πολύγωνα και στο GLB, γι' αυτό η αντιστοίχιση είναι κατά θέση.

/** Πόσα στοιχεία μιας πολλαπλής επιλογής αντιστοιχίζονται το πολύ (π.χ. «Παράθυρο» με χιλιάδες στοιχεία). */
export const ORIO_POLLON = 200;
const EPS = 1e-9;

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const simeioOk = s => !!s && arithmos(s.x) && arithmos(s.y);
const bbOk = bb => Array.isArray(bb) && bb.length === 6 && bb.every(arithmos) && bb[0] <= bb[3] && bb[1] <= bb[4] && bb[2] <= bb[5];
const polyOk = p => Array.isArray(p) && p.length >= 3 && p.every(q => Array.isArray(q) && arithmos(q[0]) && arithmos(q[1]));
const pinakas = m => (Array.isArray(m) || ArrayBuffer.isView(m)) && m.length === 16;

/** Σημείο μέσα σε πολύγωνο [[x, y], …] (ακτίνα, κανόνας άρτιου-περιττού). */
export function mesaSePolygono(x, y, poly) {
  if (!polyOk(poly)) return false;
  let mesa = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) mesa = !mesa;
  }
  return mesa;
}

/**
 * Σημείο μέσα σε περιοχή {p, h}: εξωτερικό πολύγωνο p και τρύπες h. Ίδιος κανόνας με το SVG της σελίδας (fill-rule: evenodd):
 * μετρούν όλοι οι δακτύλιοι μαζί.
 */
export function mesaSePerioxi(x, y, perioxi) {
  if (!perioxi || !polyOk(perioxi.p)) return false;
  let n = mesaSePolygono(x, y, perioxi.p) ? 1 : 0;
  for (const h of perioxi.h || []) if (mesaSePolygono(x, y, h)) n++;
  return n % 2 === 1;
}

/** Εμβαδό πολυγώνου (απόλυτο, τ.μ.). */
export function emvado(poly) {
  if (!polyOk(poly)) return 0;
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  return Math.abs(s) / 2;
}

/** Αποτύπωμα στην κάτοψη ενός bb του 3D: {x0, y0, x1, y1} σε μέτρα του έργου, ή null. */
export function apotypoma(bb) {
  if (!bbOk(bb)) return null;
  const k = v => v + 0;   // ποτέ «−0»
  return { x0: bb[0], y0: k(-bb[5]), x1: bb[3], y1: k(-bb[2]) };
}

const kentro = r => ({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });

/** Το κομμάτι του πολυγώνου μέσα στο ορθογώνιο (Sutherland–Hodgman). */
function kopsimo(poly, r) {
  const tomi = (a, b, ax, v) => { const t = (v - a[ax]) / (b[ax] - a[ax]); return ax === 0 ? [v, a[1] + t * (b[1] - a[1])] : [a[0] + t * (b[0] - a[0]), v]; };
  const akmes = [[0, r.x0, 1], [0, r.x1, -1], [1, r.y0, 1], [1, r.y1, -1]];
  let out = poly;
  for (const [ax, v, s] of akmes) {
    const mesa = q => s * (q[ax] - v) >= 0, inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      if (mesa(b)) { if (!mesa(a)) out.push(tomi(a, b, ax, v)); out.push(b); } else if (mesa(a)) out.push(tomi(a, b, ax, v));
    }
    if (!out.length) return [];
  }
  return out;
}

/** Εμβαδό της περιοχής {p, h} μέσα στο ορθογώνιο {x0, y0, x1, y1} (τ.μ.): το εξωτερικό μείον τις τρύπες. */
export function epikalypsi(perioxi, r) {
  if (!perioxi || !polyOk(perioxi.p) || !r) return 0;
  const e = p => emvado(kopsimo(p, r));
  const a = e(perioxi.p) - (perioxi.h || []).filter(polyOk).reduce((s, h) => s + e(h), 0);
  return a > EPS ? a : 0;
}

/**
 * Ποια περιοχή της κάτοψης αντιστοιχεί σε ένα στοιχείο του 3D. stoixeio = {simeio: {x, y} κάτοψης | null, bb}.
 * perioxes = [{k, i, p, h}] με τη σειρά σχεδίασης (η τελευταία είναι πάνω). Επιστρέφει δείκτη στο perioxes ή −1.
 */
export function perioxiGiaStoixeio(stoixeio, perioxes) {
  if (!stoixeio || !Array.isArray(perioxes) || !perioxes.length) return -1;
  const r = apotypoma(stoixeio.bb);
  for (const s of [stoixeio.simeio, r && kentro(r)].filter(simeioOk)) {
    for (let j = perioxes.length - 1; j >= 0; j--) if (mesaSePerioxi(s.x, s.y, perioxes[j])) return j;
  }
  if (!r) return -1;
  let kalyteri = -1, max = 0;
  perioxes.forEach((p, j) => { const a = epikalypsi(p, r); if (a > 0 && a >= max - EPS) { kalyteri = j; max = Math.max(max, a); } });
  return kalyteri;
}

/**
 * Πολλαπλή επιλογή: οι περιοχές όλων των στοιχείων, μοναδικές, με πρώτη αυτή του τρέχοντος (stoixeia[0]).
 * Αν το τρέχον δεν αντιστοιχεί πουθενά, πρώτη μπαίνει η επόμενη που βρέθηκε. Εξετάζονται το πολύ `orio` στοιχεία.
 */
export function perioxesGiaEpilogi(stoixeia, perioxes, orio = ORIO_POLLON) {
  const ap = [];
  for (const s of (stoixeia || []).slice(0, Math.max(0, orio))) {
    const j = perioxiGiaStoixeio(s, perioxes);
    if (j >= 0 && !ap.includes(j)) ap.push(j);
  }
  return ap;
}

/**
 * Όροφος του 3D (id ευρετηρίου) → ο ίδιος όροφος της κάτοψης (τιμή από τη λίστα της), ή null αν η κάτοψη δεν τον έχει.
 * Μένει για μία έκδοση (3D-ΟΡΟΦ-05): τη ζητά η προηγούμενη σελίδα, αν είναι ήδη ανοιχτή όταν αλλάζουν τα modules. Η νέα σελίδα
 * χρησιμοποιεί μόνο την antistoixiaOrofon, που ξέρει και τη στέγη.
 */
export function orofosKatopsis(orofos3d, orofoiKatopsis) {
  if (orofos3d == null) return null;
  const f = (orofoiKatopsis || []).find(x => String(x) === String(orofos3d));
  return f === undefined ? null : f;
}

/** Το id της στέγης στο ευρετήριο 3D. Η κάτοψη τη λέει με τον αριθμό του τελευταίου ορόφου της, που αλλάζει από έργο σε έργο. */
export const STEGI = 'st';

/** Ο πιο ψηλός όροφος της κάτοψης· με ονόματα αντί για αριθμούς, ο τελευταίος της λίστας. */
const teleftaios = orofoi => (orofoi.length && orofoi.every(f => String(f).trim() !== '' && Number.isFinite(Number(f)))
  ? orofoi.reduce((a, b) => (Number(b) > Number(a) ? b : a)) : orofoi.at(-1));

/**
 * 3D-ΟΡΟΦ-05: η ΜΙΑ αντιστοίχιση ανάμεσα στους ορόφους της κάτοψης (τιμές της λίστας της) και του 3D (id του ευρετηρίου).
 * Ίδιο όνομα ως κείμενο = ίδιος όροφος. Η στέγη του 3D είναι ο τελευταίος όροφος της κάτοψης, αν αυτός λείπει από το 3D.
 * → { se3d(f) → id | null, seKatopsi(id) → f | null }· null = δεν υπάρχει στην άλλη όψη (η σελίδα το λέει, minimaOrofon).
 */
export function antistoixiaOrofon(orofoiKatopsis, orofoi3d, { stegi = STEGI } = {}) {
  const katopsi = [...(orofoiKatopsis || [])], ids = new Set([...(orofoi3d || [])].map(String));
  const apoKatopsi = new Map(), apo3d = new Map();
  const zeygari = (f, id) => { apoKatopsi.set(String(f), id); apo3d.set(id, f); };
  for (const f of katopsi) if (ids.has(String(f))) zeygari(f, String(f));
  const pano = teleftaios(katopsi);
  if (pano !== undefined && ids.has(stegi) && !apo3d.has(stegi) && !apoKatopsi.has(String(pano))) zeygari(pano, stegi);
  return { se3d: f => apoKatopsi.get(String(f)) ?? null, seKatopsi: id => apo3d.get(String(id)) ?? null };
}

/** Τι γράφει η σελίδα όταν κάτοψη (f) και 3D (id3d) δεν δείχνουν τον ίδιο όροφο· '' όταν τον δείχνουν. */
export function minimaOrofon(antistoixia, f, id3d, onomaKatopsis = f) {
  if (antistoixia.se3d(f) === null) return `Ο όροφος «${onomaKatopsis}» δεν υπάρχει στο 3D`;
  return antistoixia.seKatopsi(id3d) === null ? `Ο όροφος αυτός δεν έχει κάτοψη· η κάτοψη δείχνει «${onomaKatopsis}»` : '';
}

/**
 * Μετακίνηση της κάτοψης ώστε να φανεί το κουτί (μονάδες του SVG): vb = [x, y, w, h], kouti = {x, y, width, height}.
 * null αν το κουτί φαίνεται ήδη ολόκληρο. Αλλιώς ίδιο ζουμ με το κουτί στο κέντρο· αν δεν χωρά, ζουμ έξω ώστε να χωρά
 * με περιθώριο (όπως το select(…, zoom) της σελίδας: 3 μ. γύρω), με την ίδια αναλογία πλευρών.
 */
export function metakinisiOpsis(vb, kouti, perithorio = 3) {
  if (!Array.isArray(vb) || vb.length !== 4 || !vb.every(arithmos) || !(vb[2] > 0) || !(vb[3] > 0)) return null;
  if (!kouti || ![kouti.x, kouti.y, kouti.width, kouti.height].every(arithmos)) return null;
  const [x, y, w, h] = vb, k = kouti;
  if (k.x >= x - EPS && k.y >= y - EPS && k.x + k.width <= x + w + EPS && k.y + k.height <= y + h + EPS) return null;
  const kx = k.x + k.width / 2, ky = k.y + k.height / 2;
  const s = Math.max(1, (k.width + 2 * perithorio) / w, (k.height + 2 * perithorio) / h);
  return [kx - w * s / 2, ky - h * s / 2, w * s, h * s];
}

/** Ένωση πολλών bb του 3D σε ένα, ή null. */
export function enosiKoution(bbs) {
  const ok = (bbs || []).filter(bbOk);
  if (!ok.length) return null;
  return [0, 1, 2].map(i => Math.min(...ok.map(b => b[i]))).concat([3, 4, 5].map(i => Math.max(...ok.map(b => b[i]))));
}

/** Σημείο του 3D → συντεταγμένες συσκευής (NDC), με πίνακες 4×4 κατά στήλη (Matrix4.elements). null πίσω από την κάμερα. */
export function seNdc([x, y, z], view, proj) {
  const m = (e, v) => [0, 1, 2, 3].map(r => e[r] * v[0] + e[4 + r] * v[1] + e[8 + r] * v[2] + e[12 + r] * v[3]);
  const c = m(proj, m(view, [x, y, z, 1]));
  if (!(c[3] > EPS)) return null;
  return { x: c[0] / c[3], y: c[1] / c[3], z: c[2] / c[3] };
}

/**
 * Φαίνεται το στοιχείο στο 3D; Ναι, αν το κέντρο του bb είναι μέσα στο πλαίσιο της κάμερας (με περιθώριο `perithorio`,
 * κλάσμα του μισού πλάτους). view = camera.matrixWorldInverse.elements, proj = camera.projectionMatrix.elements.
 * Δεν ελέγχει αν κάτι άλλο το κρύβει από μπροστά. Χωρίς έγκυρα δεδομένα: true (καμία κίνηση της κάμερας).
 */
export function fainetaiSto3d(bb, view, proj, perithorio = 0.05) {
  if (!bbOk(bb) || !pinakas(view) || !pinakas(proj)) return true;
  const n = seNdc([(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2], view, proj);
  const o = 1 - perithorio;
  return !!n && Math.abs(n.x) <= o && Math.abs(n.y) <= o && n.z >= -1 && n.z <= 1;
}
