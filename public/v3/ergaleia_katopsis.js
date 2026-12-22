// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΕΡΓΑΛΕΙΑ της κάτοψης 2D, στο ίδιο στυλ με τη γραμμή εργαλείων του 3D. Όπως οι μεγάλοι
// (Revit, ArchiCAD, ACC, BIMcollab): κάθε όψη έχει τα δικά της εργαλεία με το ίδιο στυλ, και οι κοινές λειτουργίες υπάρχουν
// και στις δύο. Εδώ η ΚΑΘΑΡΗ λογική (χωρίς DOM): μέτρηση με έλξη (snap) σε κορυφές και ακμές, μορφή αποτελέσματος,
// πλαίσιο εστίασης, σχέδιο SVG της μέτρησης. Η σελίδα δίνει τη γεωμετρία και ζωγραφίζει.
//
// Συντεταγμένες: του έργου σε μέτρα (x, y), όπως τα πολύγωνα της κάτοψης και το epilogi.apoKatopsi(x, y). Στο SVG της σελίδας
// το y είναι ανάποδα (svg y = −y)· οι συναρτήσεις svg* παίρνουν συντεταγμένες έργου και γράφουν συντεταγμένες SVG.

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const simeioOk = p => Array.isArray(p) && p.length >= 2 && arithmos(p[0]) && arithmos(p[1]);
const f3 = v => +(+v).toFixed(4) + 0;

/** Ανοχή έλξης σε px οθόνης (όπως το «snap» των CAD: ~10 px γύρω από τον δείκτη). */
export const ANOXI_PX = 10;

/**
 * Γραμμές έλξης από όσα ζωγραφίζει η κάτοψη. grammes = [{s, kleisti}] με s = [[x, y], …] ή επίπεδο [x0, y0, x1, y1, …].
 * Κλειστή γραμμή (πολύγωνο, τρύπα) = και η ακμή από το τελευταίο στο πρώτο. Άκυρα κομμάτια φεύγουν.
 */
export function grammesElxis(grammes) {
  const ap = [];
  for (const g of grammes || []) {
    const s = g && g.s;
    if (!Array.isArray(s) || !s.length) continue;
    const pts = Array.isArray(s[0]) ? s.filter(simeioOk).map(p => [p[0], p[1]]) : [];
    if (!Array.isArray(s[0])) for (let i = 0; i + 1 < s.length; i += 2) if (arithmos(s[i]) && arithmos(s[i + 1])) pts.push([s[i], s[i + 1]]);
    if (pts.length < 1) continue;
    ap.push({ s: pts, kleisti: !!g.kleisti && pts.length > 2 });
  }
  return ap;
}

/** Το πλησιέστερο σημείο του τμήματος ab στο p, και η απόστασή του. */
export function plisiesteroSeTmima(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
  const q = [a[0] + t * dx, a[1] + t * dy];
  return { simeio: q, apostasi: Math.hypot(p[0] - q[0], p[1] - q[1]) };
}

/**
 * Έλξη (snap): σημείο p (μ.) → {x, y, eidos} με eidos 'koryfi' (κορυφή πολυγώνου ή άκρο γραμμής), 'akmi' (πάνω σε ακμή) ή
 * null (ελεύθερο σημείο). Η κορυφή κερδίζει την ακμή μέσα στην ανοχή, όπως στα CAD. anoxi σε μέτρα (= ANOXI_PX × μ. ανά px).
 */
export function elxi(p, grammes, anoxi) {
  if (!simeioOk(p)) return null;
  const tol = arithmos(anoxi) && anoxi > 0 ? anoxi : 0;
  let koryfi = null, dk = tol, akmi = null, da = tol;
  for (const g of grammes || []) {
    const s = g.s, n = s.length;
    for (let i = 0; i < n; i++) {
      const a = s[i], d = Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (d <= dk) { dk = d; koryfi = a; }
      const b = i + 1 < n ? s[i + 1] : (g.kleisti ? s[0] : null);
      if (!b) continue;
      const q = plisiesteroSeTmima(p, a, b);
      if (q.apostasi <= da) { da = q.apostasi; akmi = q.simeio; }
    }
  }
  if (koryfi) return { x: koryfi[0], y: koryfi[1], eidos: 'koryfi' };
  if (akmi) return { x: akmi[0], y: akmi[1], eidos: 'akmi' };
  return { x: p[0], y: p[1], eidos: null };
}

/** Απόσταση δύο σημείων {x, y} σε μέτρα. */
export const apostasi = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** Μήκος σε μέτρα με 2 δεκαδικά, ελληνική γραφή: 1234.5 → «1.234,50 μ.». Μη αριθμός → «—». */
export function morfiApostasis(d) {
  if (!arithmos(d) || d < 0) return '—';
  const [ak, dek] = d.toFixed(2).split('.');
  return `${ak.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dek} μ.`;
}

/** Κείμενο της υπόδειξης της μέτρησης: «3,25 μ. · Δx 3,00 · Δy 1,25». */
export function keimenoMetrisis(a, b) {
  const d = apostasi(a, b), m = v => morfiApostasis(Math.abs(v)).replace(' μ.', '');
  return `${morfiApostasis(d)} · Δx ${m(b.x - a.x)} · Δy ${m(b.y - a.y)}`;
}

/**
 * Πλαίσιο εστίασης για κουτιά SVG [{x, y, width, height}] (getBBox): η ένωσή τους με περιθώριο (μ.) → [x, y, w, h] για viewBox,
 * ή null χωρίς έγκυρο κουτί. Μηδενικό πλάτος / ύψος (σημείο, γραμμή) μεγαλώνει ως το ελάχιστο, ώστε το ζουμ να μη «σκάει».
 */
export function plaisioEstiasis(koutia, perithorio = 1.5, elaxisto = 2) {
  const k = (koutia || []).filter(b => b && [b.x, b.y, b.width, b.height].every(arithmos) && b.width >= 0 && b.height >= 0);
  if (!k.length) return null;
  const x0 = Math.min(...k.map(b => b.x)), y0 = Math.min(...k.map(b => b.y));
  const x1 = Math.max(...k.map(b => b.x + b.width)), y1 = Math.max(...k.map(b => b.y + b.height));
  const w = Math.max(x1 - x0 + 2 * perithorio, elaxisto), h = Math.max(y1 - y0 + 2 * perithorio, elaxisto);
  return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
}

/**
 * Σημάδι έλξης σε SVG, σταθερού μεγέθους στην οθόνη (k = μ. ανά px): τετράγωνο στην κορυφή (όπως το Endpoint των CAD),
 * ρόμβος στην ακμή (Nearest), μικρός σταυρός στο ελεύθερο σημείο.
 */
export function svgElxis(e, k) {
  if (!e || !arithmos(e.x) || !arithmos(e.y) || !(k > 0)) return '';
  const x = f3(e.x), y = f3(-e.y), r = f3(6 * k);
  if (e.eidos === 'koryfi') return `<rect class="k2-elxi k2-elxi-koryfi" x="${f3(x - r)}" y="${f3(y - r)}" width="${f3(2 * r)}" height="${f3(2 * r)}"/>`;
  if (e.eidos === 'akmi') return `<path class="k2-elxi k2-elxi-akmi" d="M${x} ${f3(y - r)}L${f3(x + r)} ${y}L${x} ${f3(y + r)}L${f3(x - r)} ${y}Z"/>`;
  return `<path class="k2-elxi k2-elxi-eleuthero" d="M${f3(x - r)} ${y}H${f3(x + r)}M${x} ${f3(y - r)}V${f3(y + r)}"/>`;
}

/** Η γραμμή της μέτρησης σε SVG (από a ως b, συντεταγμένες έργου), με τα άκρα της (k = μ. ανά px). */
export function svgMetrisis(a, b, k) {
  if (!a || !b || !(k > 0)) return '';
  const r = f3(3 * k);
  return `<line class="k2-metrisi" x1="${f3(a.x)}" y1="${f3(-a.y)}" x2="${f3(b.x)}" y2="${f3(-b.y)}"/>`
    + [a, b].map(p => `<circle class="k2-akro" cx="${f3(p.x)}" cy="${f3(-p.y)}" r="${r}"/>`).join('');
}
