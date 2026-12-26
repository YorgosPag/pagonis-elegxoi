// ΣΥΓ-ΜΕΛ-01, μέρος 2: προσαρμογέας από τα δεδομένα της σελίδας μελέτης (`D` του meleti.html) στον πυρήνα
// `sygkrouseis.js`. Καθαρή λογική, χωρίς DOM. Η μελέτη δίνει εκατοστά σε κάτοψη (x, z) και ύψη (y)· ο πυρήνας θέλει
// κουτιά [x0, y0, z0, x1, y1, z1] σε μέτρα. Η ομάδα βγαίνει από τη ΛΙΣΤΑ στην οποία ανήκει το στοιχείο (D.beams = δοκάρια,
// D.walls με υλικό ΣΚΥΡΟΔΕΜΑ = φέροντες τοίχοι), ποτέ από όνομα. Τα JSON της μελέτης είναι μεταβατικά (Κ-099): όταν
// μεταφερθούν στο IFC (ΜΕΛ-IFC) ο ίδιος πυρήνας θα πάρει κλάση IFC και GlobalId κατευθείαν.

import { vresSygkrouseis, omadaApoIfc, ANOXI_SYGKROUSIS } from './sygkrouseis.js';

// Κανένα ύψος δεν είναι γραμμένο εδώ (ADR-0003): το δίνει όποιος καλεί, από το IFC του έργου. Στοιχείο χωρίς ύψος δεν
// ελέγχεται με μαντεψιά· φαίνεται στο `paraleifthike`.
export const EIDOS_SYGKROUSIS = 'ΣΥΓΚΡΟΥΣΗ';

const ari = v => Number.isFinite(v);

// Κουτί σε μέτρα από ορθογώνιο κάτοψης (cm) και ύψη (cm). Αντεστραμμένα άκρα διορθώνονται.
function koutiCm(x0, z0, x1, z1, y0, y1) {
  if (![x0, z0, x1, z1, y0, y1].every(ari)) return null;
  const m = v => v / 100;
  return [m(Math.min(x0, x1)), m(Math.min(y0, y1)), m(Math.min(z0, z1)), m(Math.max(x0, x1)), m(Math.max(y0, y1)), m(Math.max(z0, z1))];
}

// Πολύγωνο κάτοψης → [x0, z0, x1, z1] ΜΟΝΟ αν είναι ορθογώνιο παράλληλο στους άξονες· αλλιώς null, ώστε ένα
// πολύγωνο σε σχήμα Γ να μη μετρά με το περιβάλλον κουτί του (ψευδείς συγκρούσεις). Τα null φαίνονται στο `paraleifthike`.
export function orthogonioApoPolygono(p) {
  if (!Array.isArray(p) || p.length < 4) return null;
  if (!p.every(q => Array.isArray(q) && ari(q[0]) && ari(q[1]))) return null;
  const xs = [...new Set(p.map(q => q[0]))], zs = [...new Set(p.map(q => q[1]))];
  if (xs.length !== 2 || zs.length !== 2) return null;
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
}

/**
 * Στοιχεία για τον πυρήνα από το `D` της μελέτης: [{ id, omada, ifc, bb, onoma, kato }].
 * `kato` = ορθογώνιο κάτοψης σε cm [x0, z0, x1, z1] και `y` = [y0, y1] σε cm, για να δείξει η σελίδα το σημείο.
 * `dokari` = { katw, panw } και `ypsosToixou` σε cm από το τελικό δάπεδο, για όσα η μελέτη δεν γράφει ύψος· χωρίς αυτά bb = null.
 * Οι ζώνες (όνομα ΖΩΝΗ…) είναι περιοχές, όχι αντικείμενα, και δεν μπαίνουν.
 */
export function stoixeiaApoMeleti(D, { dokari = null, ypsosToixou = null } = {}) {
  const out = [];
  (D?.beams || []).forEach((q, i) => {
    const ok = Array.isArray(q) && q.length >= 4;
    out.push({
      id: `dokari:${i}`, ifc: 'IFCBEAM', omada: omadaApoIfc('IFCBEAM'), onoma: 'Δοκάρι',
      kato: ok ? [Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])] : null,
      y: [dokari?.katw, dokari?.panw],
      bb: ok ? koutiCm(q[0], q[1], q[2], q[3], dokari?.katw, dokari?.panw) : null,
    });
  });
  (D?.walls || []).forEach((w, i) => {
    if (w?.m !== 'ΣΚΥΡΟΔΕΜΑ') return;   // οι άλλοι τοίχοι είναι Α· ο πυρήνας δεν ελέγχει Α × Α, οπότε δεν χρειάζονται
    const r = orthogonioApoPolygono(w.p), y1 = ari(w.y1) ? w.y1 : ypsosToixou;
    out.push({
      id: `toixos:${i}`, ifc: 'IFCWALL', omada: omadaApoIfc('IFCWALL', true), onoma: 'Φέρων τοίχος',
      kato: r, y: [0, y1], bb: r ? koutiCm(r[0], r[1], r[2], r[3], 0, y1) : null,
    });
  });
  (D?.epipla || []).forEach((f, i) => {
    const n = String(f?.n || '');
    if (n.startsWith('ΖΩΝΗ')) return;
    const xs = (f?.p || []).map(q => q?.[0]), zs = (f?.p || []).map(q => q?.[1]);
    const ok = xs.length >= 3 && xs.every(ari) && zs.every(ari) && ari(f.y1);
    const kato = ok ? [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] : null;
    const y0 = ari(f?.y0) ? f.y0 : 0;
    out.push({
      id: `epiplo:${i}`, ifc: null, omada: 'A', onoma: f?.kwd || n || `έπιπλο ${i}`,
      kato, y: [y0, f?.y1], bb: kato ? koutiCm(kato[0], kato[1], kato[2], kato[3], y0, f.y1) : null,
    });
  });
  return out;
}

const cm = v => Math.round(v * 1000) / 10;   // μέτρα → εκ. με ένα δεκαδικό

/**
 * Συγκρούσεις της μελέτης: { sygkrouseis: [{ s, alla, kanonas, epikalypsi }], paraleifthike, stoixeia }.
 * Το `paraleifthike` κρατά τα id χωρίς έγκυρο κουτί (φέρων τοίχος που δεν είναι ορθογώνιος, στοιχείο χωρίς ύψος).
 */
export function sygkrouseisMeletis(D, epiloges = {}) {
  const stoixeia = stoixeiaApoMeleti(D, epiloges);
  const { sygkrouseis, paraleifthike } = vresSygkrouseis(stoixeia, { anoxi: epiloges.anoxi ?? ANOXI_SYGKROUSIS });
  return { sygkrouseis, paraleifthike, stoixeia };
}

/**
 * Ευρήματα στη μορφή της λίστας ευρημάτων της σελίδας (FND): { t, k: 'ΣΥΓΚΡΟΥΣΗ', kanonas, refs: [{ n, t, polys, y0, y1 }] }.
 * Το κείμενο λέει τι, με τι και πόσο (εκ.), ώστε να διαβάζεται και χωρίς 3D.
 */
export function evrimataSygkrouseon(D, epiloges = {}) {
  const { sygkrouseis, stoixeia } = sygkrouseisMeletis(D, epiloges);
  const ana = new Map(stoixeia.map(s => [s.id, s]));
  const ref = s => {
    const [x0, z0, x1, z1] = s.kato;
    return { n: s.onoma, t: 'm', polys: [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], y0: s.y[0], y1: s.y[1] };
  };
  return sygkrouseis.map(({ s, alla, kanonas, epikalypsi: e }) => {
    const a = ana.get(s), b = ana.get(alla);
    return {
      t: `${b.onoma} × ${a.onoma}: επικάλυψη ${cm(e.dx)} × ${cm(e.dz)} εκ. σε ύψος ${cm(e.min[1])}–${cm(e.max[1])} εκ.`,
      k: EIDOS_SYGKROUSIS, kanonas, refs: [ref(b), ref(a)],
    };
  });
}
