// ΚΑΤ-ΕΡΓ-01 / ΣΥΝΔ-ΟΨΕΩΝ (Γιώργος 21/12/2026, μετά τη δοκιμή του wiring4): το ΙΔΙΟ στοιχείο που επιλέχθηκε στο 3D (τοίχος,
// κολόνα, κούφωμα, πλάκα …) φαίνεται και στην κάτοψη, όπως στο Revit (η επιλογή φαίνεται στο ίδιο στοιχείο σε κάθε όψη) και
// στο Split View του ACC. Το αποτύπωμα βγαίνει από την ΠΡΑΓΜΑΤΙΚΗ γεωμετρία του GLB (Κ-099: μία πηγή), όχι από το κουτί bb.
//
// Καθαρή λογική, χωρίς DOM και χωρίς three.js. Η σελίδα δίνει τα πλέγματα του ορόφου ως
//   {position, fid, index, matrix}  με position / fid = χαρακτηριστικά με count και getX/getY/getZ (όπως το BufferAttribute,
//   και interleaved), index = με count και getX ή null, matrix = 16 αριθμοί κατά στήλη (Object3D.matrixWorld.elements).
// Προβολή στην κάτοψη: x = x, y = −z (ίδια με το epilogi.apoKatopsi και το syndesi_opseon.js).
//
// ΣΙΛΟΥΕΤΑ (ΑΠΟΤ-02, 21/12/2026, όπως Revit / ArchiCAD): το επιλεγμένο στοιχείο στην κάτοψη = το ΠΕΡΙΓΡΑΜΜΑ της ΕΝΩΣΗΣ της
// οριζόντιας προβολής ΟΛΩΝ των τριγώνων του (πάνω, κάτω, λοξές όψεις), με παχιά γραμμή και ομοιόμορφο ημιδιάφανο γέμισμα, χωρίς
// εσωτερικές ακμές τριγωνισμού. Τα κατακόρυφα τρίγωνα (μηδενικό εμβαδό στην κάτοψη) πέφτουν. Γιατί όχι μόνο η «πάνω όψη»: η
// επιλογή πάνω / κάτω όψης γινόταν με το εμβαδό, που σε πρίσμα είναι ίσο, άρα κρινόταν από θόρυβο· τα στοιχεία που έπαιρναν την
// κάτω όψη είχαν ανάποδη φορά στο κοινό path και το fill-rule nonzero τα ΑΚΥΡΩΝΕ πάνω σε γειτονικά (π.χ. σκαλί + πάτημα) →
// «άδεια» σκαλοπάτια και τρίγωνα στις σφήνες. Τώρα: κάθε βρόχος έχει σταθερή φορά (έξω αριστερόστροφα, τρύπες δεξιόστροφα).
// Στοιχείο χωρίς εμβαδό στην κάτοψη (π.χ. τζάμι μηδενικού πάχους): το κυρτό περίβλημα των κορυφών του (λεπτή γραμμή).
// Χωρίς γεωμετρία: το κουτί bb (τελευταία λύση).

/** Πόσα στοιχεία σχεδιάζονται το πολύ (ίδιο όριο με το syndesi_opseon.ORIO_POLLON). */
export const ORIO_STOIXEION = 200;
/** Κάναβος κορυφών στην κάτοψη (μ.): 0,01 χιλ. Κοινές κορυφές γειτονικών τριγώνων γίνονται ΙΔΙΕΣ. */
const KANAVOS = 1e5;
/** Ελάχιστο εμβαδό τριγώνου στην κάτοψη (μ²) για να μετρά: κάτω από αυτό είναι κατακόρυφη όψη. */
export const ELAXISTO_EMVADO = 1e-9;
// πόσο δίπλα στην ακμή κοιτάμε αν υπάρχει υλικό (μ.): πάνω από τον θόρυβο της κβάντισης του GLB (KHR_mesh_quantization,
// ~0,2 χιλ. στους ορόφους μας), ώστε σχισμές «Τ» να μη δίνουν ψεύτικες γραμμές· πολύ κάτω από κάθε πραγματικό πάχος.
// Πρώτα 0,3 χιλ.· αν κάποιος βρόχος δεν κλείσει (στοιχείο με λεπτομέρειες στενότερες από αυτό, π.χ. προφίλ κουφωμάτων), ξανά με 0,01 χιλ.
const DELTA = [3e-4, 1e-5];
const SYGGRAMMIKA = 1.5e-4;   // απόσταση (μ.) κάτω από την οποία δύο ακμές θεωρούνται στην ίδια ευθεία
const EPS = 1e-12;

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const pinakas = m => (Array.isArray(m) || ArrayBuffer.isView(m)) && m.length === 16 && Array.prototype.every.call(m, arithmos);
const MONADIAIOS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const kanavos = v => Math.round(v * KANAVOS) / KANAVOS + 0;
const kleidi = p => `${p[0]},${p[1]}`;
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Σημείο 3D × πίνακας 4×4 κατά στήλη → [x, y, z]. */
function metasxim(e, x, y, z) {
  const w = e[3] * x + e[7] * y + e[11] * z + e[15] || 1;
  return [(e[0] * x + e[4] * y + e[8] * z + e[12]) / w, (e[1] * x + e[5] * y + e[9] * z + e[13]) / w, (e[2] * x + e[6] * y + e[10] * z + e[14]) / w];
}

/**
 * Τα τρίγωνα των στοιχείων `ids` (id χαρακτηριστικού fid) από τα πλέγματα, προβεβλημένα στην κάτοψη.
 * → Map id → {trigona: [[[x, y], [x, y], [x, y]], …] (όλα, με εμβαδό στην κάτοψη, αριστερόστροφα), koryfes: [[x, y], …]}.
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
      const k = [a, b, c].map(i => metasxim(e, P.getX(i), P.getY(i), P.getZ(i))).map(p => [kanavos(p[0]), kanavos(-p[2])]);
      if (!k.every(p => arithmos(p[0]) && arithmos(p[1]))) continue;
      let x = ap.get(id);
      if (!x) ap.set(id, x = { trigona: [], koryfes: [] });
      x.koryfes.push(...k);
      const A = cross(k[0], k[1], k[2]) / 2;
      if (Math.abs(A) >= ELAXISTO_EMVADO) x.trigona.push(A > 0 ? k : [k[0], k[2], k[1]]);
    }
  }
  return ap;
}

/** Κάναβος αναζήτησης (κουτιά) για τρίγωνα / ακμές: γρήγορη εύρεση γειτόνων, ώστε η ένωση να μένει σχεδόν γραμμική. */
function kanavosAnazitisis(kouta) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of kouta) { x0 = Math.min(x0, k[0]); y0 = Math.min(y0, k[1]); x1 = Math.max(x1, k[2]); y1 = Math.max(y1, k[3]); }
  const n = Math.max(1, Math.ceil(Math.sqrt(kouta.length))), w = Math.max(x1 - x0, y1 - y0, 1e-9), s = w / n * 1.0001;
  const keli = new Map(), ix = v => Math.floor((v - x0) / s), iy = v => Math.floor((v - y0) / s);
  kouta.forEach((k, i) => {
    for (let a = ix(k[0]); a <= ix(k[2]); a++) for (let b = iy(k[1]); b <= iy(k[3]); b++) {
      const kl = a * 100003 + b; let l = keli.get(kl);
      if (!l) keli.set(kl, l = []);
      l.push(i);
    }
  });
  return {
    /** δείκτες με κουτί που αγγίζει το [xa, ya, xb, yb] (χωρίς διπλά) */
    geitones(xa, ya, xb, yb) {
      const ap = new Set();
      for (let a = ix(xa); a <= ix(xb); a++) for (let b = iy(ya); b <= iy(yb); b++) for (const i of keli.get(a * 100003 + b) || []) ap.add(i);
      return ap;
    },
  };
}

const koutiTrigonou = t => [Math.min(t[0][0], t[1][0], t[2][0]), Math.min(t[0][1], t[1][1], t[2][1]), Math.max(t[0][0], t[1][0], t[2][0]), Math.max(t[0][1], t[1][1], t[2][1])];
const koutiAkmis = ([a, b]) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];

/** Γνήσια μέσα σε αριστερόστροφο τρίγωνο (όχι πάνω στις ακμές). */
const mesa = (p, t) => cross(t[0], t[1], p) > 0 && cross(t[1], t[2], p) > 0 && cross(t[2], t[0], p) > 0;

/** Τομή τμημάτων pq και rs → [t στο pq, u στο rs] (και στα άκρα), ή null· συγγραμμικά → null (τα χειρίζεται ο καλών). */
function tomi(p, q, r, s) {
  const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1], d = dx * ey - dy * ex;
  if (Math.abs(d) < EPS) return null;
  const fx = r[0] - p[0], fy = r[1] - p[1], t = (fx * ey - fy * ex) / d, u = (fx * dy - fy * dx) / d;
  return t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS ? [t, u] : null;
}

/**
 * Το περίγραμμα της ΕΝΩΣΗΣ ενός συνόλου τριγώνων της κάτοψης → {vroxoi: [[[x, y], …], …] ή null, akmes: [[x0, y0, x1, y1], …]}.
 * vroxoi: κλειστοί βρόχοι με το υλικό ΑΡΙΣΤΕΡΑ (έξω αριστερόστροφα, τρύπες δεξιόστροφα) → σωστό γέμισμα με fill-rule nonzero·
 * null αν κάποιος βρόχος δεν έκλεισε (αριθμητικά), οπότε ο καλών γεμίζει με τα ίδια τα τρίγωνα (όλα αριστερόστροφα).
 * Μέθοδος (ακμές + δειγματοληψία, χωρίς βιβλιοθήκη): (1) ακμή κοινή σε δύο τρίγωνα από αντίθετες μεριές = εσωτερική, φεύγει·
 * (2) οι υπόλοιπες κόβονται στις τομές τους (και στις κορυφές «Τ»)· (3) κάθε κομμάτι μένει αν ακριβώς ΜΙΑ από τις δύο πλευρές
 * του (σε απόσταση DELTA) είναι μέσα σε κάποιο τρίγωνο· (4) ένωση των κομματιών σε βρόχους, συγχώνευση συγγραμμικών.
 */
export function enosiTrigonon(trigona) {
  // 1. καθαρά τρίγωνα: κάναβος, εμβαδό, αριστερόστροφα, χωρίς διπλά
  const T = [], eidame = new Set();
  for (const t0 of trigona || []) {
    if (!Array.isArray(t0) || t0.length !== 3 || !t0.every(p => Array.isArray(p) && arithmos(p[0]) && arithmos(p[1]))) continue;
    let t = t0.map(p => [kanavos(p[0]), kanavos(p[1])]);
    const A = cross(t[0], t[1], t[2]) / 2;
    if (!(Math.abs(A) >= ELAXISTO_EMVADO)) continue;
    if (A < 0) t = [t[0], t[2], t[1]];
    const id = t.map(kleidi).sort().join('|');
    if (eidame.has(id)) continue;
    eidame.add(id); T.push(t);
  }
  if (!T.length) return { vroxoi: [], akmes: [] };
  // 2. ακμές: εσωτερικές (και οι δύο φορές) φεύγουν
  const akm = new Map();
  for (const t of T) for (let i = 0; i < 3; i++) {
    const a = t[i], b = t[(i + 1) % 3], ka = kleidi(a), kb = kleidi(b);
    if (ka === kb) continue;
    const kl = ka < kb ? ka + '|' + kb : kb + '|' + ka;
    let x = akm.get(kl);
    if (!x) akm.set(kl, x = { a: ka < kb ? a : b, b: ka < kb ? b : a, emp: false, pis: false });
    if (ka < kb) x.emp = true; else x.pis = true;
  }
  const E = [...akm.values()].filter(x => !(x.emp && x.pis)).map(x => [x.a, x.b]);
  // 3. κόψιμο στις τομές (κάθε ζεύγος μία φορά, ίδιο σημείο και για τις δύο ακμές)
  const kE = kanavosAnazitisis(E.map(koutiAkmis)), kT = kanavosAnazitisis(T.map(koutiTrigonou));
  const simeia = E.map(() => []);
  E.forEach((e, i) => {
    const k = koutiAkmis(e);
    for (const j of kE.geitones(k[0], k[1], k[2], k[3])) {
      if (j <= i) continue;
      const f = E[j], r = tomi(e[0], e[1], f[0], f[1]);
      if (r) {
        const p = [kanavos(e[0][0] + r[0] * (e[1][0] - e[0][0])), kanavos(e[0][1] + r[0] * (e[1][1] - e[0][1]))];
        if (r[0] > EPS && r[0] < 1 - EPS) simeia[i].push([r[0], p]);
        if (r[1] > EPS && r[1] < 1 - EPS) simeia[j].push([r[1], p]);
        continue;
      }
      // συγγραμμικές που επικαλύπτονται: η καθεμιά κόβεται στα άκρα της άλλης
      const Le = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
      if (Math.abs(cross(e[0], e[1], f[0])) > SYGGRAMMIKA * Le || Math.abs(cross(e[0], e[1], f[1])) > SYGGRAMMIKA * Le) continue;
      for (const [g, h, l] of [[e, f, i], [f, e, j]]) {
        const dx = g[1][0] - g[0][0], dy = g[1][1] - g[0][1], L2 = dx * dx + dy * dy;
        for (const p of h) {
          const t = ((p[0] - g[0][0]) * dx + (p[1] - g[0][1]) * dy) / L2;
          if (t > EPS && t < 1 - EPS) simeia[l].push([t, p]);
        }
      }
    }
  });
  const kalypsi = p => { for (const i of kT.geitones(p[0], p[1], p[0], p[1])) if (mesa(p, T[i])) return true; return false; };
  const tmimata = E.flatMap((e, i) => {
    const s = [[0, e[0]], ...simeia[i].sort((x, y) => x[0] - y[0]), [1, e[1]]], ap = [];
    for (let k = 0; k + 1 < s.length; k++) {
      const u = s[k][1], v = s[k + 1][1];
      if (Math.hypot(v[0] - u[0], v[1] - u[1]) > 1 / KANAVOS) ap.push([u, v]);
    }
    return ap;
  });
  // 4. κάθε κομμάτι: όριο αν αλλάζει η κάλυψη από τη μία πλευρά στην άλλη· φορά με το υλικό αριστερά
  let K = null, vroxoi = null;
  for (const delta of DELTA) {
    const kommatia = new Map();
    for (const [u, v] of tmimata) {
      const dx = v[0] - u[0], dy = v[1] - u[1], L = Math.hypot(dx, dy);
      const d = Math.min(delta, L / 4), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], nx = -dy / L * d, ny = dx / L * d;
      const ar = kalypsi([m[0] + nx, m[1] + ny]), de = kalypsi([m[0] - nx, m[1] - ny]);
      if (ar === de) continue;
      const [p, q] = ar ? [u, v] : [v, u], kl = kleidi(p) + '>' + kleidi(q);
      if (!kommatia.has(kl)) kommatia.set(kl, [p, q]);
    }
    const k = [...kommatia.values()], vr = vroxoiApoKommatia(k);
    if (!K) K = k;   // οι ακμές της πρώτης δοκιμής (ανθεκτικές στον θόρυβο), ακόμη κι αν δεν κλείσουν βρόχοι
    if (vr) { K = k; vroxoi = vr; break; }
  }
  return { vroxoi, akmes: synchoneusi(K) };
}

/** Κατευθυνόμενα κομμάτια → κλειστοί βρόχοι (χωρίς συγγραμμικές ενδιάμεσες κορυφές), ή null αν κάποιο μένει ανοιχτό. */
function vroxoiApoKommatia(K) {
  const apo = new Map();
  for (const k of K) { const kl = kleidi(k[0]); let l = apo.get(kl); if (!l) apo.set(kl, l = []); l.push(k); }
  const xr = new Set(), vroxoi = [];
  for (const k0 of K) {
    if (xr.has(k0)) continue;
    const v = [k0[0]], arxi = kleidi(k0[0]);
    let k = k0;
    for (;;) {
      xr.add(k);
      const kl = kleidi(k[1]);
      if (kl === arxi) break;
      v.push(k[1]);
      const ep = (apo.get(kl) || []).find(x => !xr.has(x));
      if (!ep || v.length > K.length + 1) return null;
      k = ep;
    }
    // συγγραμμικές κορυφές φεύγουν (ίδια ευθεία, ίδια φορά)
    const c = v.filter((p, i) => {
      const a = v[(i + v.length - 1) % v.length], b = v[(i + 1) % v.length];
      const ux = p[0] - a[0], uy = p[1] - a[1], wx = b[0] - p[0], wy = b[1] - p[1];
      return Math.abs(ux * wy - uy * wx) > 1e-12 * Math.hypot(ux, uy) * Math.hypot(wx, wy) || ux * wx + uy * wy < 0;
    });
    if (c.length >= 3) vroxoi.push(c);
  }
  return vroxoi;
}

/** Κομμάτια της ίδιας ευθείας που ακουμπούν → ένα τμήμα [x0, y0, x1, y1] (λιγότερες γραμμές στο SVG). */
function synchoneusi(K) {
  const eftheies = new Map();
  for (const [p, q] of K) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L;
    const c = dx * p[1] - dy * p[0], kl = `${Math.round(dx * 1e6)},${Math.round(dy * 1e6)},${Math.round(c * KANAVOS)}`;
    let e = eftheies.get(kl);
    if (!e) eftheies.set(kl, e = { dx, dy, t: [] });
    const t0 = dx * p[0] + dy * p[1], t1 = dx * q[0] + dy * q[1];
    e.t.push([t0, t1, p, q]);
  }
  const ap = [];
  for (const e of eftheies.values()) {
    e.t.sort((a, b) => a[0] - b[0]);
    let [s0, s1, p, q] = e.t[0];
    for (const x of e.t.slice(1)) {
      if (x[0] <= s1 + 1 / KANAVOS) { if (x[1] > s1) { s1 = x[1]; q = x[3]; } } else { ap.push([p[0], p[1], q[0], q[1]]); [s0, s1, p, q] = x; }
    }
    ap.push([p[0], p[1], q[0], q[1]]);
  }
  return ap;
}

/** Συμβατότητα: μόνο οι ακμές του περιγράμματος της ένωσης → [[x0, y0, x1, y1], …]. */
export function perigramma(trigona) {
  return enosiTrigonon(trigona).akmes;
}

/** Κυρτό περίβλημα σημείων [[x, y], …] (μονότονη αλυσίδα του Andrew) → πολύγωνο αριστερόστροφα, χωρίς διπλά. */
export function kyrtoPerivlima(simeia) {
  const p = [...new Map((simeia || []).filter(q => Array.isArray(q) && arithmos(q[0]) && arithmos(q[1])).map(q => [`${Math.round(q[0] * 1000)},${Math.round(q[1] * 1000)}`, [q[0], q[1]]])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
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
 * Το αποτύπωμα κάθε στοιχείου: {gemisma: [πολύγωνα], akmes: [[x0, y0, x1, y1]], pigi: 'geometria' | 'kyrto' | 'kouti'} ή null.
 * gemisma = οι βρόχοι της ένωσης (ή, αν δεν έκλεισαν, τα τρίγωνα, όλα αριστερόστροφα): με fill-rule nonzero ποτέ δεν ακυρώνονται.
 * tr = ό,τι έδωσε το trigonaStoixeion για το στοιχείο (ή τίποτα), bb = το κουτί του (εφεδρεία).
 */
export function apotypomaStoixeiou(tr, bb = null) {
  if (tr && tr.trigona && tr.trigona.length) {
    const en = enosiTrigonon(tr.trigona);
    if (en.akmes.length) return { gemisma: en.vroxoi || tr.trigona, akmes: en.akmes, pigi: 'geometria' };
  }
  const k = tr && tr.koryfes && tr.koryfes.length ? kyrtoPerivlima(tr.koryfes) : null;
  const poly = k && k.length >= 2 ? k : apoKouti(bb);
  if (!poly || poly.length < 2) return null;
  const akmes = (poly.length === 2 ? [poly[0]] : poly).map((p, i) => { const q = poly[(i + 1) % poly.length]; return [p[0], p[1], q[0], q[1]]; })
    .filter(a => a[0] !== a[2] || a[1] !== a[3]);
  return { gemisma: poly.length >= 3 ? [poly] : [], akmes, pigi: k && k.length >= 2 ? 'kyrto' : 'kouti' };
}

const f3 = v => +(+v).toFixed(3) + 0;

/**
 * Τα αποτυπώματα σε SVG της κάτοψης (svg y = −y): {gemisma: d του γεμίσματος (βρόχοι), akmes: d του περιγράμματος}.
 * Ένα path για όλα, ώστε η ημιδιαφάνεια να είναι ομοιόμορφη: με fill-rule nonzero (προεπιλογή) και βρόχους σταθερής φοράς
 * τα επικαλυπτόμενα στοιχεία ούτε «σκουραίνουν» ούτε ακυρώνονται, και οι τρύπες μένουν τρύπες.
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
