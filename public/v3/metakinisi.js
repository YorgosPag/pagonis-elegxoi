// ΜΕΤ-ΣΕΛ (απόφαση 5/5 του Γιώργου 23/12/2026, εργασία του pagonis-bim): εντολή «Μετακίνηση» στη σελίδα, όπως η Move του Revit.
// Εδώ μόνο η ΚΑΘΑΡΗ λογική (χωρίς DOM, χωρίς three, ελέγχεται με `node --test`): παράμετροι, άξονες IFC ↔ σκηνής, κούμπωμα σε
// βήμα και σε άκρες άλλων στοιχείων, μορφή αριθμών, όριο επιβεβαίωσης. Το κουμπί και η φόρμα dx/dy/dz είναι στο
// metakinisi_ui.js, το φάντασμα και τα βελάκια (gizmo) στο metakinisi3d.js, το θέμα και το αίτημα JSON στο entoles.js.
// Η σελίδα ΔΕΝ μετακινεί το μοντέλο (Κ-099): γράφει θέμα BCF «Μετακίνηση» + αίτημα JSON (απόφαση 4/5) και το εφαρμόζει το
// ΜΕΤ-01 / ΜΕΤ-02 του pagonis-bim στην επόμενη έκδοση WIP.

/**
 * Παράμετροι με προεπιλογή (απόφαση 5/5: «βήμα, κουμπώματα και χρώματα είναι παράμετροι»). Η σελίδα δίνει μόνο ό,τι αλλάζει.
 *  · vima_m: κούμπωμα σε βήμα (Revit «increment snap»)· 0 = χωρίς βήμα.
 *  · koumpoma_akmes / anoxi_akmon_px: κούμπωμα σε άκρες ή ακμές άλλων στοιχείων (Revit «Snaps»: απόσταση έλξης σε pixel οθόνης).
 *  · perioxi_stoxon_m: πόσο μακριά στους άλλους δύο άξονες ψάχνει άκρες (μόνο κοντινά στοιχεία, όχι όλο το κτίριο).
 *  · orio_epivevaiosis_m: απόφαση 3/5 (5 m)· πάνω από αυτό η σελίδα ζητά επιβεβαίωση πριν στείλει. ΚΑΜΙΑ απόρριψη λόγω μεγέθους.
 *  · anoxi_thesis_m: απόφαση 3/5 (1e-6 m)· οι τιμές στρογγυλεύονται σε αυτήν, μετακίνηση μικρότερη = καμία μετακίνηση.
 *  · xromata: φάντασμα, ακμές του, βελάκια ανά άξονα IFC (X κόκκινο, Y πράσινο, Z μπλε, όπως σε Revit / ArchiCAD / three).
 */
export const PROEPILOGES_METAKINISIS = Object.freeze({
  vima_m: 0.01,
  koumpoma_akmes: true,
  anoxi_akmon_px: 10,
  perioxi_stoxon_m: 2,
  orio_epivevaiosis_m: 5,
  anoxi_thesis_m: 1e-6,
  xromata: Object.freeze({
    fantasma: '#2f80ed', fantasma_adiafaneia: 0.35, akmes: '#174ea6',
    X: '#d93025', Y: '#188038', Z: '#1a73e8', energos: '#f9ab00',
  }),
});

/** Όριο συντεταγμένων / μετακίνησης (μ.): μόνο για σκουπίδια (NaN, 1e300), ΟΧΙ όριο μεγέθους (απόφαση 3/5). */
export const ORIO_ARITHMOU = 1e6;
const XROMA_RE = /^#[0-9a-f]{6}$/i;
const arithmos = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Παράμετροι της σελίδας → πλήρεις, έγκυρες παράμετροι (ό,τι λείπει ή είναι άκυρο παίρνει την προεπιλογή). */
export function parametroiMetakinisis(p = {}) {
  const P = PROEPILOGES_METAKINISIS, x = p && typeof p === 'object' ? p : {};
  const pare = (k, min, max) => (arithmos(x[k], min, max) ? x[k] : P[k]);
  const xr = { ...P.xromata };
  for (const [k, v] of Object.entries(x.xromata ?? {})) {
    if (!Object.hasOwn(P.xromata, k)) continue;
    if (k === 'fantasma_adiafaneia' ? arithmos(v, 0.05, 1) : typeof v === 'string' && XROMA_RE.test(v)) xr[k] = v;
  }
  return Object.freeze({
    vima_m: pare('vima_m', 0, 10),
    koumpoma_akmes: typeof x.koumpoma_akmes === 'boolean' ? x.koumpoma_akmes : P.koumpoma_akmes,
    anoxi_akmon_px: pare('anoxi_akmon_px', 0, 100),
    perioxi_stoxon_m: pare('perioxi_stoxon_m', 0, 1000),
    orio_epivevaiosis_m: pare('orio_epivevaiosis_m', 0, ORIO_ARITHMOU),
    anoxi_thesis_m: pare('anoxi_thesis_m', 1e-9, 0.01),
    xromata: Object.freeze(xr),
  });
}

// --- άξονες: το IFC είναι Z πάνω (X, Y κάτοψη)· η σκηνή του three είναι y πάνω, με IFC Y = −z (ίδια σύμβαση με fantasmata.js).
/** Οι άξονες του IFC με τη σειρά τους. */
export const AXONES = Object.freeze(['X', 'Y', 'Z']);
const plin0 = v => v + 0;   // ποτέ «−0»
/** [dx, dy, dz] του IFC → [x, y, z] της σκηνής. */
export const ifcSeThree = ([x, y, z]) => [plin0(x), plin0(z), plin0(-y)];
/** [x, y, z] της σκηνής → [dx, dy, dz] του IFC. */
export const threeSeIfc = ([x, y, z]) => [plin0(x), plin0(-z), plin0(y)];
/** Κουτί της σκηνής [minx, miny, minz, maxx, maxy, maxz] (feature.bb του GLB) → κουτί IFC {min: [X, Y, Z], max: [X, Y, Z]}. */
export function koutiIfc(bb) {
  if (!Array.isArray(bb) || bb.length !== 6 || !bb.every(v => Number.isFinite(v))) return null;
  const a = threeSeIfc(bb.slice(0, 3)), b = threeSeIfc(bb.slice(3));
  return { min: a.map((v, i) => Math.min(v, b[i])), max: a.map((v, i) => Math.max(v, b[i])) };
}

/** Στρογγύλεμα στην ανοχή θέσης (1e-6 m), χωρίς «−0» και χωρίς θόρυβο κινητής υποδιαστολής. */
export function strongylo(v, anoxi = PROEPILOGES_METAKINISIS.anoxi_thesis_m) {
  const dek = Math.max(0, Math.round(-Math.log10(anoxi)));
  return Number((Math.round(v / anoxi) * anoxi).toFixed(dek)) + 0;
}

/**
 * Μετακίνηση {dx, dy, dz} (μ., παγκόσμιο σύστημα του IFC) → καθαρό αντίγραφο στρογγυλεμένο στην ανοχή, ή null:
 * όχι αριθμός, πέρα από το ORIO_ARITHMOU (σκουπίδια) ή μηδενική (κάτω από την ανοχή σε όλους τους άξονες: τίποτα να σταλεί).
 */
export function egkyriMetatopisi(m, { anoxi = PROEPILOGES_METAKINISIS.anoxi_thesis_m } = {}) {
  if (!m || typeof m !== 'object') return null;
  const v = [m.dx, m.dy, m.dz];
  if (!v.every(x => arithmos(x, -ORIO_ARITHMOU, ORIO_ARITHMOU))) return null;
  const [dx, dy, dz] = v.map(x => strongylo(x, anoxi));
  if (dx === 0 && dy === 0 && dz === 0) return null;
  return { dx, dy, dz };
}

/** Μέτρο της μετακίνησης |Δ| σε μ. */
export const metro = m => Math.hypot(m?.dx ?? 0, m?.dy ?? 0, m?.dz ?? 0);

/**
 * Απόφαση 3/5: πάνω από το όριο (5 m, παράμετρος) ζητείται επιβεβαίωση πριν από την αποστολή (συνήθως λάθος πληκτρολόγησης).
 * Αυστηρά «πάνω από»: 5,00 m ακριβώς δεν ρωτά. Η σύγκριση γίνεται στις στρογγυλεμένες τιμές της ανοχής.
 */
export function xreiazetaiEpivevaiosi(m, { orio_epivevaiosis_m = PROEPILOGES_METAKINISIS.orio_epivevaiosis_m, anoxi_thesis_m } = {}) {
  const x = egkyriMetatopisi(m, anoxi_thesis_m ? { anoxi: anoxi_thesis_m } : undefined);
  return !!x && metro(x) > orio_epivevaiosis_m;
}

// --- αριθμοί όπως τους γράφει ο Έλληνας μηχανικός: υποδιαστολή «,» (δεκτή και η «.»)
/**
 * Κείμενο πεδίου → μέτρα. «» / «  » = 0 (κενό πεδίο = καμία μετακίνηση στον άξονα)· «0,10», «-1.5», «+2» = αριθμός·
 * ό,τι άλλο (γράμματα, «1,2,3», «1e3») = null, ώστε η φόρμα να δείξει λάθος και να μη στείλει.
 */
export function diavaseMetra(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  if (typeof s !== 'string') return null;
  const t = s.trim().replace(/\s+/g, '').replace('−', '-');
  if (t === '') return 0;
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return null;
  const v = Number(t.replace(',', '.'));
  return Number.isFinite(v) && Math.abs(v) <= ORIO_ARITHMOU ? v + 0 : null;
}

/** Μέτρα → κείμενο με «,»: 0 → «0», 0,1 → «0,10», 0,125 → «0,125», 1 → «1,00» (τουλάχιστον 2 δεκαδικά, έως 6). */
export function morfiMetron(v) {
  const x = strongylo(Number(v) || 0);
  if (x === 0) return '0';
  let s = x.toFixed(6).replace(/0+$/, '');
  const [ak, dek = ''] = s.split('.');
  s = `${ak},${dek.padEnd(2, '0')}`;
  return s;
}

/** Περιγραφή για τον άνθρωπο (απόφαση 4/5): «Μετακίνηση dx=0,10 dy=0 dz=0 m». Το script ΔΕΝ τη διαβάζει ποτέ. */
export const keimenoMetakinisis = m => `Μετακίνηση dx=${morfiMetron(m.dx)} dy=${morfiMetron(m.dy)} dz=${morfiMetron(m.dz)} m`;

/** Ένδειξη απόστασης δίπλα στο φάντασμα: «Δ = 0,10 m» (μόνο ένας άξονας) ή «Δ = 0,50 m (dx 0,30 · dy 0,40)». */
export function endeixiApostasis(m) {
  const x = egkyriMetatopisi(m);
  if (!x) return 'Δ = 0 m';
  const mi = [['dx', x.dx], ['dy', x.dy], ['dz', x.dz]].filter(([, v]) => v !== 0);
  const kyria = `Δ = ${morfiMetron(metro(x))} m`;
  return mi.length === 1 ? kyria : `${kyria} (${mi.map(([k, v]) => `${k} ${morfiMetron(v)}`).join(' · ')})`;
}

/** Το κείμενο της επιβεβαίωσης πάνω από το όριο: «Σίγουρα 50,00 m;» + τι στέλνεται. */
export function keimenoEpivevaiosisOriou(m, { orio_epivevaiosis_m = PROEPILOGES_METAKINISIS.orio_epivevaiosis_m } = {}) {
  const x = egkyriMetatopisi(m);
  if (!x) return null;
  return [
    `Σίγουρα ${morfiMetron(metro(x))} m;`,
    `Η μετακίνηση είναι πάνω από ${morfiMetron(orio_epivevaiosis_m)} m και συνήθως είναι λάθος πληκτρολόγησης.`,
    keimenoMetakinisis(x),
  ].join('\n');
}

// --- κούμπωμα (Revit: increment snap + snaps σε άκρα / ακμές άλλων στοιχείων)
/** Κούμπωμα σε βήμα: 0,0137 με βήμα 0,01 → 0,01. Βήμα 0 = καμία αλλαγή (μόνο στρογγύλεμα στην ανοχή). */
export function koumpomaVima(t, vima = PROEPILOGES_METAKINISIS.vima_m) {
  if (!Number.isFinite(t)) return 0;
  return strongylo(vima > 0 ? Math.round(t / vima) * vima : t);
}

/**
 * Κούμπωμα σε άκρες ΑΛΛΩΝ στοιχείων πάνω στον άξονα της κίνησης: akres = [min, max] του στοιχείου που μετακινείται (αρχική
 * θέση, στον άξονα), stoxoi = συντεταγμένες άκρων άλλων στοιχείων στον ίδιο άξονα. Αν μια άκρη του στοιχείου, μετακινημένη
 * κατά t, πέφτει ως `anoxi` από στόχο, η μετακίνηση γίνεται ακριβώς στόχος − άκρη. Ο πλησιέστερος κερδίζει.
 * @returns {{t, stoxos, akri}|null}
 */
export function koumpomaAkmes(t, akres, stoxoi, anoxi) {
  if (!Number.isFinite(t) || !(anoxi > 0) || !Array.isArray(akres) || !Array.isArray(stoxoi)) return null;
  let kalyteri = null;
  for (const a of akres) {
    if (!Number.isFinite(a)) continue;
    for (const s of stoxoi) {
      if (!Number.isFinite(s)) continue;
      const nea = s - a, apo = Math.abs(nea - t);
      if (apo <= anoxi && (!kalyteri || apo < kalyteri.apo)) kalyteri = { t: strongylo(nea), stoxos: s, akri: a, apo };
    }
  }
  return kalyteri && { t: kalyteri.t, stoxos: kalyteri.stoxos, akri: kalyteri.akri };
}

/**
 * Το κούμπωμα του συρσίματος: πρώτα άκρες άλλων στοιχείων (αν ενεργό και κοντά), αλλιώς βήμα.
 * @returns {{t, eidos: 'akmi'|'vima'|'eleythero', stoxos?}}
 */
export function koumpoma(t, { vima_m = PROEPILOGES_METAKINISIS.vima_m, koumpoma_akmes = true, akres = [], stoxoi = [], anoxi = 0 } = {}) {
  if (koumpoma_akmes) {
    const a = koumpomaAkmes(t, akres, stoxoi, anoxi);
    if (a) return { t: a.t, eidos: 'akmi', stoxos: a.stoxos };
  }
  return { t: koumpomaVima(t, vima_m), eidos: vima_m > 0 ? 'vima' : 'eleythero' };
}

/**
 * Οι στόχοι κουμπώματος στον άξονα (0 = X, 1 = Y, 2 = Z του IFC): οι άκρες (min, max) των ΑΛΛΩΝ στοιχείων που βρίσκονται
 * κοντά στο στοιχείο στους άλλους δύο άξονες (επικάλυψη με περιθώριο `perioxi`). Ταξινομημένες, χωρίς διπλές.
 * kouti, alla = κουτιά IFC {min, max} (koutiIfc).
 */
export function stoxoiAxona(kouti, alla, axonas, perioxi = PROEPILOGES_METAKINISIS.perioxi_stoxon_m) {
  if (!kouti || ![0, 1, 2].includes(axonas)) return [];
  const loipoi = [0, 1, 2].filter(i => i !== axonas), set = new Set();
  for (const k of alla ?? []) {
    if (!k) continue;
    if (!loipoi.every(i => k.min[i] <= kouti.max[i] + perioxi && k.max[i] >= kouti.min[i] - perioxi)) continue;
    set.add(strongylo(k.min[axonas])); set.add(strongylo(k.max[axonas]));
  }
  return [...set].sort((a, b) => a - b);
}

// --- γεωμετρία του συρσίματος (χωρίς three: πίνακες [x, y, z])
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Σύρσιμο πάνω σε άξονα: η παράμετρος t του σημείου της ευθείας o + t·d (d μοναδιαίο) που είναι πλησιέστερο στην ακτίνα
 * του δείκτη ro + s·rd. Ακτίνα παράλληλη με τον άξονα (κοιτάς κατά μήκος του) → null: δεν μπορεί να συρθεί από εκεί.
 */
export function parametrosStonAxona(o, d, ro, rd) {
  const w = sub(o, ro), a = dot(d, d), b = dot(d, rd), c = dot(rd, rd), dd = dot(d, w), e = dot(rd, w);
  const den = a * c - b * b;
  if (Math.abs(den) < 1e-9 * a * c) return null;
  return (b * e - c * dd) / den;
}

/** Απόσταση (px) του σημείου p της οθόνης από το τμήμα a–b της οθόνης: για να «πιάνεται» το βελάκι με το ποντίκι. */
export function apostasiApoTmima(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1]], ap = [p[0] - a[0], p[1] - a[1]], l2 = ab[0] ** 2 + ab[1] ** 2;
  const t = l2 > 0 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * ab[0]), p[1] - (a[1] + t * ab[1]));
}
