// ΚΑΤ-ΕΡΓ-01 / ΣΥΝΔ-ΟΨΕΩΝ (Γιώργος 21/12/2026, μετά τη δοκιμή του wiring4): το ΙΔΙΟ στοιχείο που επιλέχθηκε στο 3D (τοίχος,
// κολόνα, κούφωμα, πλάκα …) φαίνεται και στην κάτοψη, όπως στο Revit (η επιλογή φαίνεται στο ίδιο στοιχείο σε κάθε όψη) και
// στο Split View του ACC. Το αποτύπωμα βγαίνει από την ΠΡΑΓΜΑΤΙΚΗ γεωμετρία του GLB (Κ-099: μία πηγή), όχι από το κουτί bb.
//
// Καθαρή λογική, χωρίς DOM και χωρίς three.js. Η σελίδα δίνει τα πλέγματα του ορόφου ως
//   {position, fid, index, matrix}  με position / fid = χαρακτηριστικά με count και getX/getY/getZ (όπως το BufferAttribute,
//   και interleaved), index = με count και getX ή null, matrix = 16 αριθμοί κατά στήλη (Object3D.matrixWorld.elements).
// Προβολή στην κάτοψη: x = x, y = −z (ίδια με το epilogi.apoKatopsi και το syndesi_opseon.js).
//
// Περίγραμμα: από τα τρίγωνα που κοιτάζουν προς τα ΠΑΝΩ (η «οροφή» του στοιχείου = το αποτύπωμά του): οι ακμές που ανήκουν σε
// ΕΝΑ μόνο τέτοιο τρίγωνο είναι το περίγραμμα (σωστό και για σχήμα Γ, με τρύπες κ.λπ.). Στοιχείο χωρίς οριζόντια πάνω όψη
// (π.χ. κατακόρυφο τζάμι): το κυρτό περίβλημα όλων των κορυφών του. Χωρίς γεωμετρία: το κουτί bb (τελευταία λύση).

/** Πόσα στοιχεία σχεδιάζονται το πολύ (ίδιο όριο με το syndesi_opseon.ORIO_POLLON). */
export const ORIO_STOIXEION = 200;
/** Πόσο «προς τα πάνω» κοιτάζει ένα τρίγωνο για να μετρά ως αποτύπωμα (συνημίτονο με τον άξονα Y του 3D). */
export const ELAXISTO_NY = 0.2;
const KBANTO = 1000;   // κλειδιά ακμών στο χιλιοστό (κοινές κορυφές από διαφορετικά τρίγωνα)
const EPS = 1e-12;

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const pinakas = m => (Array.isArray(m) || ArrayBuffer.isView(m)) && m.length === 16 && Array.prototype.every.call(m, arithmos);
const MONADIAIOS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Σημείο 3D × πίνακας 4×4 κατά στήλη → [x, y, z]. */
function metasxim(e, x, y, z) {
  const w = e[3] * x + e[7] * y + e[11] * z + e[15] || 1;
  return [(e[0] * x + e[4] * y + e[8] * z + e[12]) / w, (e[1] * x + e[5] * y + e[9] * z + e[13]) / w, (e[2] * x + e[6] * y + e[10] * z + e[14]) / w];
}

/**
 * Τα τρίγωνα των στοιχείων `ids` (id χαρακτηριστικού fid) από τα πλέγματα, σε συντεταγμένες κόσμου.
 * → Map id → {pano, kato: [[[x, y], [x, y], [x, y]], …] (τρίγωνα που κοιτάζουν πάνω / κάτω, στην κάτοψη), koryfes: [[x, y], …]}.
 * Πάνω και κάτω χωριστά: η πάνω και η κάτω όψη μιας πλάκας έχουν το ίδιο περίγραμμα, και μαζί θα το έσβηναν (ακμές ×2).
 * Ένα πέρασμα ανά πλέγμα, όσα κι αν είναι τα στοιχεία (ως ORIO_STOIXEION).
 */
export function trigonaStoixeion(plegmata, ids) {
  const zita = new Set([...(ids || [])].slice(0, ORIO_STOIXEION).map(Number).filter(Number.isInteger));
  const ap = new Map();
  if (!zita.size) return ap;
  for (const m of plegmata || []) {
    const P = m && m.position, F = m && m.fid;
    if (!P || !F || !(P.count > 0) || typeof P.getX !== 'function' || typeof F.getX !== 'function') continue;
    const I = m.index && typeof m.index.getX === 'function' ? m.index : null, e = pinakas(m.matrix) ? m.matrix : MONADIAIOS;
    const n = I ? I.count : P.count;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2;
      const id = Math.round(F.getX(a));
      if (!zita.has(id)) continue;
      const [A, B, C] = [a, b, c].map(i => metasxim(e, P.getX(i), P.getY(i), P.getZ(i)));
      if (![A, B, C].every(p => p.every(arithmos))) continue;
      let x = ap.get(id);
      if (!x) ap.set(id, x = { pano: [], kato: [], koryfes: [] });
      const k = [A, B, C].map(p => [p[0], -p[2] + 0]);
      x.koryfes.push(...k);
      // κάθετο του τριγώνου στον κόσμο (μετά τον πίνακα· και με καθρέφτη)· |ny| γιατί τα υλικά είναι DoubleSide
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz);
      if (L > EPS && Math.abs(ny) / L >= ELAXISTO_NY) (ny > 0 ? x.pano : x.kato).push(k);
    }
  }
  return ap;
}

const kleidi = p => `${Math.round(p[0] * KBANTO)},${Math.round(p[1] * KBANTO)}`;
const emvadoTrigonou = ([a, b, c]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

/**
 * Το περίγραμμα ενός συνόλου τριγώνων της κάτοψης → [[x0, y0, x1, y1], …]: τα κομμάτια ακμών που καλύπτονται ΜΟΝΟ μία φορά
 * (μονός αριθμός φορών). Οι ακμές μετρούν ανά ευθεία, ώστε να δουλεύει και με κορυφές «Τ» (ακμή του ενός τριγώνου που
 * μοιράζεται μόνο ένα κομμάτι της με τον γείτονα, συνηθισμένο στα πλέγματα του IFC). Εκφυλισμένα τρίγωνα δεν μετρούν· το ίδιο
 * τρίγωνο δύο φορές (ίδιες 3 κορυφές) μετρά μία.
 */
export function perigramma(trigona) {
  const eidame = new Set(), eftheies = new Map();
  for (const t of trigona || []) {
    if (!Array.isArray(t) || t.length !== 3 || !(emvadoTrigonou(t) > 1e-8)) continue;
    const id = t.map(kleidi).sort().join('|');
    if (eidame.has(id)) continue;
    eidame.add(id);
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!(L > 1 / KBANTO)) continue;
      let dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      if (dx < -1e-9 || (Math.abs(dx) <= 1e-9 && dy < 0)) { dx = -dx; dy = -dy; }
      // ευθεία = κατεύθυνση (στο 1/10000) + απόσταση από την αρχή (στο χιλιοστό)
      const c = dx * a[1] - dy * a[0], k = `${Math.round(dx * 1e4)},${Math.round(dy * 1e4)},${Math.round(c * KBANTO)}`;
      let e = eftheies.get(k);
      if (!e) eftheies.set(k, e = { dx, dy, c, t: [] });
      const t0 = dx * a[0] + dy * a[1], t1 = dx * b[0] + dy * b[1];
      e.t.push([Math.min(t0, t1), Math.max(t0, t1)]);
    }
  }
  const ap = [];
  for (const e of eftheies.values()) {
    // σημεία αλλαγής, και σε κάθε διάστημα ανάμεσά τους η ισοτιμία της κάλυψης
    const s = [...new Set(e.t.flatMap(([a, b]) => [Math.round(a * KBANTO), Math.round(b * KBANTO)]))].sort((p, q) => p - q);
    let arxi = null;
    for (let i = 0; i + 1 < s.length; i++) {
      const m = (s[i] + s[i + 1]) / 2 / KBANTO;
      const monos = e.t.reduce((n, [a, b]) => n + (a < m && m < b ? 1 : 0), 0) % 2 === 1;
      if (monos && arxi === null) arxi = s[i];
      if ((!monos || i + 2 === s.length) && arxi !== null) {
        const telos = monos ? s[i + 1] : s[i], t0 = arxi / KBANTO, t1 = telos / KBANTO;
        // σημείο της ευθείας: t·d + c·n, με n = (−dy, dx)
        const pt = t => [t * e.dx - e.c * e.dy, t * e.dy + e.c * e.dx];
        const [p0, p1] = [pt(t0), pt(t1)];
        ap.push([p0[0], p0[1], p1[0], p1[1]]);
        arxi = null;
      }
    }
  }
  return ap;
}

/** Κυρτό περίβλημα σημείων [[x, y], …] (μονότονη αλυσίδα του Andrew) → πολύγωνο αριστερόστροφα, χωρίς διπλά. */
export function kyrtoPerivlima(simeia) {
  const p = [...new Map((simeia || []).filter(q => Array.isArray(q) && arithmos(q[0]) && arithmos(q[1])).map(q => [kleidi(q), [q[0], q[1]]])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const kato = [], pano = [];
  for (const q of p) { while (kato.length >= 2 && cross(kato[kato.length - 2], kato[kato.length - 1], q) <= 0) kato.pop(); kato.push(q); }
  for (const q of [...p].reverse()) { while (pano.length >= 2 && cross(pano[pano.length - 2], pano[pano.length - 1], q) <= 0) pano.pop(); pano.push(q); }
  return kato.slice(0, -1).concat(pano.slice(0, -1));
}

/** Αποτύπωμα από το κουτί bb = [minx, miny, minz, maxx, maxy, maxz] του 3D → ορθογώνιο της κάτοψης, ή null. */
export function apoKouti(bb) {
  if (!Array.isArray(bb) || bb.length !== 6 || !bb.every(arithmos)) return null;
  const x0 = bb[0], x1 = bb[3], y0 = -bb[5] + 0, y1 = -bb[2] + 0;
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/**
 * Το αποτύπωμα κάθε στοιχείου: {gemisma: [τρίγωνα] | [πολύγωνο], akmes: [[x0, y0, x1, y1]], pigi: 'geometria' | 'kyrto' | 'kouti'}
 * ή null. tr = ό,τι έδωσε το trigonaStoixeion για το στοιχείο (ή τίποτα), bb = το κουτί του (εφεδρεία).
 */
export function apotypomaStoixeiou(tr, bb = null) {
  // η πλευρά με το μεγαλύτερο εμβαδό (κανονικά η πάνω· η κάτω αν το πλέγμα έχει ανάποδη φορά τριγώνων)
  const E = l => (l || []).reduce((s, t) => s + emvadoTrigonou(t), 0);
  const pl = tr ? (E(tr.pano) >= E(tr.kato) ? tr.pano : tr.kato) : null;
  if (pl && pl.length) {
    const akmes = perigramma(pl);
    if (akmes.length) return { gemisma: pl.filter(t => emvadoTrigonou(t) > 1e-8), akmes, pigi: 'geometria' };
  }
  const k = tr && tr.koryfes && tr.koryfes.length ? kyrtoPerivlima(tr.koryfes) : null;
  const poly = k && k.length >= 2 ? k : apoKouti(bb);
  if (!poly || poly.length < 2) return null;
  const akmes = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return [p[0], p[1], q[0], q[1]]; }).filter(a => a[0] !== a[2] || a[1] !== a[3]);
  return { gemisma: poly.length >= 3 ? [poly] : [], akmes, pigi: k && k.length >= 2 ? 'kyrto' : 'kouti' };
}

const f3 = v => +(+v).toFixed(3) + 0;

/**
 * Τα αποτυπώματα σε SVG της κάτοψης (svg y = −y): {gemisma: d του γεμίσματος (πολύγωνα / τρίγωνα), akmes: d του περιγράμματος}.
 * Ένα path για όλα, ώστε η ημιδιαφάνεια να είναι ομοιόμορφη (fill-rule nonzero: τα επικαλυπτόμενα τρίγωνα δεν «σκουραίνουν»).
 */
export function svgApotypomaton(apotypomata) {
  let g = '', a = '';
  for (const x of apotypomata || []) {
    if (!x) continue;
    for (const p of x.gemisma || []) if (p.length >= 3) g += 'M' + p.map(q => `${f3(q[0])} ${f3(-q[1])}`).join('L') + 'Z';
    for (const e of x.akmes || []) a += `M${f3(e[0])} ${f3(-e[1])}L${f3(e[2])} ${f3(-e[3])}`;
  }
  return { gemisma: g, akmes: a };
}
