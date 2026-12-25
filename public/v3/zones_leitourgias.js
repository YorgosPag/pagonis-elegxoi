// ΖΩΝΕΣ-ΛΕΙΤ-01: ζώνες λειτουργίας (clearance / operation zones) και έλεγχος «σύγκρουσης ζώνης».
// Όπως οι μεγάλοι: στα Revit / ArchiCAD κάθε πόρτα, ντουλάπι ή συσκευή έχει αόρατο όγκο με τον χώρο που χρειάζεται για να
// ανοίξει. Στα Solibri / Navisworks / BIMcollab ο έλεγχος ξεχωρίζει τη «σκληρή» σύγκρουση (στερεό × στερεό) από τη
// «σύγκρουση ζώνης» (ζώνη λειτουργίας × στερεό ή ζώνη). Στο IFC η ζώνη είναι αναπαράσταση «Clearance» του στοιχείου.
//
// Μία πηγή αλήθειας (Κ-099): η ζώνη ΔΕΝ γράφεται με το χέρι. Βγαίνει από την άρθρωση του στοιχείου (arthroseis.js, ADR-0014),
// που βγαίνει από το IFC (Pset PAGONIS_Arthrosi, OperationType ή μεντεσέδες). Η ζώνη είναι ο όγκος που σαρώνει το κινητό
// μέρος από το «κλειστό» (0) ως το «τέρμα ανοιχτό» (1): πρίσμα με κυρτό πολύγωνο σε κάτοψη (x, z) και εύρος ύψους (y).
// Για περιστροφή ως 180° το κυρτό περίβλημα του τομέα είναι ακριβώς ο τομέας· για μεγαλύτερη γωνία είναι συντηρητικό (μεγαλύτερο).
// Καθαρή λογική, χωρίς DOM και χωρίς THREE· μονάδες μέτρα, άξονες του GLB (Y πάνω), κουτιά [x0, y0, z0, x1, y1, z1].

import { elegxosArthrosis, thesiSimeiou } from './arthroseis.js';
import { ANOXI_SYGKROUSIS } from './sygkrouseis.js';

/** Παράμετροι με προεπιλογή (κανόνας Γιώργου: κάθε τιμή είναι παράμετρος). */
export const PROEPILOGES_ZONON = Object.freeze({
  deigmata: 16,            // βήματα δειγματοληψίας της κίνησης 0..1 (περισσότερα = πιστότερο τόξο)
  anoxi: ANOXI_SYGKROUSIS, // μ.· επικάλυψη ως την ανοχή = επαφή, όχι σύγκρουση (ίδια με τη σκληρή σύγκρουση)
});
export const KANONAS_ZONI_STEREO = 'ζώνη×στερεό';
export const KANONAS_ZONI_ZONI = 'ζώνη×ζώνη';
export const KANONAS_ZONI_TOIXOS = 'ζώνη×τοίχος';
export const EIDOS_ZONIS = 'ΣΥΓΚΡΟΥΣΗ ΖΩΝΗΣ';

const ari = v => typeof v === 'number' && Number.isFinite(v);
const egkyroKouti = b => Array.isArray(b) && b.length === 6 && b.every(ari) && b[3] >= b[0] && b[4] >= b[1] && b[5] >= b[2];

/** Οι 8 κορυφές ενός κουτιού. */
export function koryfesKoutiou(b) {
  const [x0, y0, z0, x1, y1, z1] = b, out = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) out.push([x, y, z]);
  return out;
}

/** Κυρτό περίβλημα σημείων [x, z] (monotone chain), αριστερόστροφα, χωρίς συνευθειακά. */
export function kyrtoPerivlima(simeia) {
  const p = [...new Map(simeia.map(q => [`${q[0].toFixed(9)},${q[1].toFixed(9)}`, q])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo.at(-2), lo.at(-1), q) <= 1e-12) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (hi.length >= 2 && cross(hi.at(-2), hi.at(-1), q) <= 1e-12) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/**
 * Η ζώνη λειτουργίας ενός κινητού στοιχείου: ο όγκος που σαρώνει το κουτί του (bb, κλειστή θέση) κατά την άρθρωση.
 * Επιστρέφει { ok: true, zoni: { id, polygono: [[x, z]…], y: [y0, y1], bb } } ή { ok: false, logos }.
 */
export function zoniApoArthrosi({ id, bb, arthrosi }, { deigmata = PROEPILOGES_ZONON.deigmata } = {}) {
  if (!egkyroKouti(bb)) return { ok: false, logos: 'χωρίς έγκυρο κουτί' };
  const e = elegxosArthrosis(arthrosi);
  if (!e.ok) return { ok: false, logos: e.logos };
  const n = Math.max(1, Math.floor(ari(deigmata) ? deigmata : PROEPILOGES_ZONON.deigmata));
  const k = koryfesKoutiou(bb), pts = [];
  for (let i = 0; i <= n; i++) for (const p of k) pts.push(thesiSimeiou(e.arthrosi, i / n, p));
  const polygono = kyrtoPerivlima(pts.map(p => [p[0], p[2]]));
  const ys = pts.map(p => p[1]), xs = polygono.map(p => p[0]), zs = polygono.map(p => p[1]);
  const y = [Math.min(...ys), Math.max(...ys)];
  return { ok: true, zoni: { id, polygono, y, bb: [Math.min(...xs), y[0], Math.min(...zs), Math.max(...xs), y[1], Math.max(...zs)] } };
}

/** Ορθογώνιο κάτοψης (x, z) ενός κουτιού, ως πολύγωνο αριστερόστροφα. */
const polygonoKoutiou = b => [[b[0], b[2]], [b[3], b[2]], [b[3], b[5]], [b[0], b[5]]];

/**
 * Βάθος επικάλυψης δύο κυρτών πολυγώνων (SAT): το ελάχιστο μήκος διείσδυσης στους άξονες χωρισμού, ή 0 αν χωρίζονται.
 */
export function vathosEpikalypsis(A, B) {
  if (A.length < 3 || B.length < 3) return 0;
  let elaxisto = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const nx = -(b[1] - a[1]), nz = b[0] - a[0], m = Math.hypot(nx, nz);
    if (m < 1e-12) continue;
    const proj = Q => { let lo = Infinity, hi = -Infinity; for (const q of Q) { const d = (q[0] * nx + q[1] * nz) / m; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
    const [a0, a1] = proj(A), [b0, b1] = proj(B), d = Math.min(a1, b1) - Math.max(a0, b0);
    if (d <= 0) return 0;
    elaxisto = Math.min(elaxisto, d);
  }
  return elaxisto === Infinity ? 0 : elaxisto;
}

const epikalypsiY = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);

/**
 * Συγκρούσεις ζώνης. zones: [{ id, polygono, y, agnoei?: [id] }] (από zoniApoArthrosi)· stereA: [{ id, bb }].
 * Ελέγχει ζώνη × στερεό και ζώνη × ζώνη. Ένα στερεό μπορεί να φέρει δικό του `kanonas` (π.χ. KANONAS_ZONI_TOIXOS). Η ζώνη αγνοεί το ίδιο της το στοιχείο και όσα δίνει στο `agnoei`
 * (π.χ. τον φορέα: το κουφάρι του ντουλαπιού, τον τοίχο της πόρτας). Επικάλυψη ως την ανοχή = επαφή.
 * Αποτέλεσμα σε σταθερή σειρά: [{ zoni, me, kanonas, vathos, dy }].
 */
export function vresSygkrouseisZonon(zones, stereA, { anoxi = PROEPILOGES_ZONON.anoxi } = {}) {
  const Z = (Array.isArray(zones) ? zones : []).filter(z => z && Array.isArray(z.polygono) && z.polygono.length >= 3 && Array.isArray(z.y));
  const S = (Array.isArray(stereA) ? stereA : []).filter(s => s && egkyroKouti(s.bb));
  const agnoei = z => new Set([z.id, ...(Array.isArray(z.agnoei) ? z.agnoei : [])]);
  const out = [];
  for (const z of Z) {
    const ag = agnoei(z);
    for (const s of S) {
      if (ag.has(s.id)) continue;
      const dy = epikalypsiY(z.y, [s.bb[1], s.bb[4]]);
      if (!(dy > anoxi)) continue;
      const v = vathosEpikalypsis(z.polygono, polygonoKoutiou(s.bb));
      if (v > anoxi) out.push({ zoni: z.id, me: s.id, kanonas: s.kanonas ?? KANONAS_ZONI_STEREO, vathos: v, dy });
    }
  }
  for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) {
    const a = Z[i], b = Z[j];
    if (agnoei(a).has(b.id) || agnoei(b).has(a.id)) continue;
    const dy = epikalypsiY(a.y, b.y);
    if (!(dy > anoxi)) continue;
    const v = vathosEpikalypsis(a.polygono, b.polygono);
    if (v > anoxi) out.push({ zoni: a.id, me: b.id, kanonas: KANONAS_ZONI_ZONI, vathos: v, dy });
  }
  return out;
}

/** Ευρήματα για τη λίστα «Έλεγχος επίπλωσης», ξεχωριστά από τη σκληρή σύγκρουση (eidos = ΣΥΓΚΡΟΥΣΗ ΖΩΝΗΣ). */
export function evrimataZonon(sygkrouseis, onoma = id => String(id)) {
  return (sygkrouseis || []).map(s => ({
    eidos: EIDOS_ZONIS, kanonas: s.kanonas, a: s.zoni, b: s.me,
    t: `${EIDOS_ZONIS}: η ζώνη λειτουργίας του «${onoma(s.zoni)}» πέφτει σε «${onoma(s.me)}» (${Math.round(s.vathos * 100)} εκ.)`,
  }));
}
