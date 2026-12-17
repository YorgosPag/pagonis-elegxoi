// Καθαρή λογική του viewer: χωρίς three.js και χωρίς DOM, ώστε να ελέγχεται με `node --test`.

/** Κάτοψη (x, y σε μ.) → σύστημα της σελίδας 3D (glTF, Y πάνω): x → x, y → −z (ευρετήριο: «κάτοψη x, y → glTF x, −z»). */
export const katopsiSe3d = (x, y) => ({ x, z: -y });

/** Σημείο 3D → κάτοψη. */
export const tridiastatoSeKatopsi = (x, z) => ({ x, y: z === 0 ? 0 : -z });

/** Οι όροφοι που φαίνονται: «one» μόνο ο όροφος, «upto» ως τον όροφο, «all» όλοι. */
export function orofoiOratoi(seira, orofos, leitourgia) {
  const i = seira.indexOf(orofos);
  if (i < 0) return seira.length ? [seira[0]] : [];
  if (leitourgia === 'one') return [orofos];
  if (leitourgia === 'all') return seira.slice();
  return seira.slice(0, i + 1);
}

/** Κλειδί στοιχείου: όροφος + αύξων αριθμός μέσα στο GLB του ορόφου. */
export const kleidi = (orofos, id) => `${orofos}#${id}`;

export function apoKleidi(k) {
  const i = String(k).lastIndexOf('#');
  return { orofos: k.slice(0, i), id: Number(k.slice(i + 1)) };
}

/** Τα χτυπήματα της ακτίνας (με σειρά απόστασης) → μοναδικά στοιχεία, με τη σειρά που συναντώνται. */
export function monadika(kleidia) {
  const dei = new Set();
  return kleidia.filter(k => (dei.has(k) ? false : (dei.add(k), true)));
}

/**
 * Κύκλος επιλογής (σημ. 13): ξανά κλικ στο ίδιο σημείο (≤ px, ≤ ms) με τα ίδια στοιχεία κάτω από τον δείκτη →
 * το επόμενο ΔΙΑΦΟΡΕΤΙΚΟ στοιχείο. Αλλιώς το πρώτο (ό,τι είναι μπροστά, και γυαλί).
 * @param prin {x, y, t, kleidia, i} | null  @param klik {x, y, t}  @param kleidia μοναδικά, με σειρά απόστασης
 * @returns {x, y, t, kleidia, i} (i = −1 αν δεν χτύπησε τίποτα)
 */
export function kyklosEpilogis(prin, klik, kleidia, { px = 5, ms = 1500 } = {}) {
  if (!kleidia.length) return { ...klik, kleidia, i: -1 };
  const idio = prin && prin.i >= 0
    && Math.hypot(klik.x - prin.x, klik.y - prin.y) <= px
    && klik.t - prin.t <= ms
    && prin.kleidia.length === kleidia.length
    && prin.kleidia.every((k, j) => k === kleidia[j]);
  return { ...klik, kleidia, i: idio ? (prin.i + 1) % kleidia.length : 0 };
}

/**
 * Κύβος προσανατολισμού: σημείο πάνω στον κύβο (τοπικές συντ., ακμή 1, κέντρο 0) → κατεύθυνση θέασης
 * έδρα (1 μη μηδενικός άξονας), ακμή (2) ή γωνία (3). akri = πλάτος ζώνης ακμής/γωνίας ως κλάσμα της ακμής.
 */
export function kateythynsiKyvou([x, y, z], akri = 0.18) {
  const orio = 0.5 - akri;
  const d = [x, y, z].map(v => (v > orio ? 1 : v < -orio ? -1 : 0));
  if (d.every(v => v === 0)) {   // (δεν συμβαίνει στην επιφάνεια) → ο μεγαλύτερος άξονας
    const a = [x, y, z].map(Math.abs), m = a.indexOf(Math.max(...a));
    d[m] = Math.sign([x, y, z][m]) || 1;
  }
  return d;
}

/**
 * Τα 6 επίπεδα ενός κουτιού τομής, στη μορφή του three.js Plane (normal · p + constant ≥ 0 = κρατιέται):
 * κάθε επίπεδο κοιτά ΠΡΟΣ ΤΑ ΜΕΣΑ. ClippingPlanes του BCF = τα ίδια 6 (σημ. 14).
 */
export function epipedaKoutiou(min, max) {
  return [
    { n: [1, 0, 0], c: -min[0] }, { n: [-1, 0, 0], c: max[0] },
    { n: [0, 1, 0], c: -min[1] }, { n: [0, -1, 0], c: max[1] },
    { n: [0, 0, 1], c: -min[2] }, { n: [0, 0, -1], c: max[2] },
  ];
}

/**
 * Γέμισμα τομής (poche) μόνο όπου κόβει: το δίδυμο ενός κλειστού στερεού φαίνεται μόνο αν (α) το κουτί του τέμνεται
 * από ΕΝΑ τουλάχιστον ενεργό επίπεδο ΚΑΙ (β) δεν βρίσκεται ολόκληρο στην κομμένη πλευρά ΚΑΝΕΝΟΣ άλλου (Φ1γ): με
 * clipIntersection = false, στερεό ολόκληρο έξω από ΕΝΑ επίπεδο δεν φαίνεται καθόλου, άρα ούτε poche (π.χ. όροφος έξω
 * από στενό κουτί τομής, του οποίου τα άπειρα κατακόρυφα επίπεδα τον «τέμνουν»). Ακριβές για ευθυγραμμισμένα κουτιά,
 * συντηρητικό (δείχνει) για πλάγια επίπεδα. plana / kouti: THREE.Plane / THREE.Box3 (Plane.intersectsBox /
 * distanceToPoint του three.js· το κέντρο ως απλό {x, y, z}, ώστε το αρχείο να μένει χωρίς three.js).
 */
export function pocheOrato(kouti, plana) {
  if (!kouti || !plana.some(p => p.intersectsBox(kouti))) return false;
  const { min: a, max: b } = kouti, kentro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  return !plana.some(p => !p.intersectsBox(kouti) && p.distanceToPoint(kentro) < 0);
}

/**
 * Στοιχεία που ΔΕΝ είναι κλειστά στερεά, ό,τι κι αν δηλώνει το υλικό τους: το διανυσματικό εμβαδό (άθροισμα των καθέτων) ενός
 * κλειστού κελύφους είναι 0. Σε πλάκες εξωστών λείπει από το GLB η κάτω όψη· αντίθετα, πολλοί τοίχοι δηλώνονται ανοιχτοί και κλείνουν.
 * anoxi = υπόλοιπο που συγχωρείται, ως ποσοστό της επιφάνειας (μικρές τρύπες της απλοποίησης).
 * thesi: x, y, z ανά σημείο · deiktes: 3 ανά τρίγωνο · fid: στοιχείο ανά σημείο.
 */
export function anoixtaStoixeia(thesi, deiktes, fid, anoxi) {
  const ana = new Map();
  for (let t = 0; t + 2 < deiktes.length; t += 3) {
    const [a, b, c] = [deiktes[t] * 3, deiktes[t + 1] * 3, deiktes[t + 2] * 3];
    const u = [0, 1, 2].map(i => thesi[b + i] - thesi[a + i]), w = [0, 1, 2].map(i => thesi[c + i] - thesi[a + i]);
    const k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], f = fid[deiktes[t]];
    const s = ana.get(f) || [0, 0, 0, 0]; ana.set(f, s);
    for (let i = 0; i < 3; i++) s[i] += k[i];
    s[3] += Math.hypot(...k);
  }
  return [...ana].filter(([, s]) => Math.hypot(s[0], s[1], s[2]) > anoxi * s[3]).map(([f]) => f);
}

/** Ποσοστημόριο (0–1) ταξινομημένου πίνακα. */
function pososto(taxin, p) {
  if (!taxin.length) return 0;
  const i = Math.min(taxin.length - 1, Math.max(0, Math.ceil(p * taxin.length) - 1));
  return taxin[i];
}

/**
 * Στατιστικά καρέ από διαστήματα μεταξύ διαδοχικών καρέ (ms).
 * fps = καρέ / συνολικός χρόνος· «1% χαμηλά» = fps του 99ου ποσοστημορίου χρόνου καρέ (όπως τα εργαλεία μέτρησης).
 */
export function statistikaKare(diastimata) {
  const d = diastimata.filter(x => Number.isFinite(x) && x > 0);
  if (!d.length) return { kare: 0, fps: 0, mesos_ms: 0, p50_ms: 0, p95_ms: 0, p99_ms: 0, xamila1_fps: 0, max_ms: 0 };
  const taxin = d.slice().sort((a, b) => a - b), athroisma = d.reduce((s, x) => s + x, 0);
  const st = r => Math.round(r * 10) / 10;
  return {
    kare: d.length,
    fps: st(1000 * d.length / athroisma),
    mesos_ms: st(athroisma / d.length),
    p50_ms: st(pososto(taxin, 0.5)),
    p95_ms: st(pososto(taxin, 0.95)),
    p99_ms: st(pososto(taxin, 0.99)),
    xamila1_fps: st(1000 / pososto(taxin, 0.99)),
    max_ms: st(taxin[taxin.length - 1]),
  };
}

/** Αναζήτηση στο δέντρο: χωρίς τόνους, κεφαλαία/πεζά ίδια, όλες οι λέξεις πρέπει να υπάρχουν. */
export const kanonikopoiisi = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function tairiazei(keimeno, erotisi) {
  const k = kanonikopoiisi(keimeno);
  return kanonikopoiisi(erotisi).split(/\s+/).filter(Boolean).every(l => k.includes(l));
}

/** Ετικέτα στοιχείου (κωδικός, αλλιώς όνομα). */
export const etiketa = f => (f && (f.kod || f.n)) || '—';

/** Επίπεδο (layer) στοιχείου, όπως το γράφει το δέντρο. */
export const epipedoStoixeiou = f => (f && f.ly) || '—';

/** Κατάσταση γονέα από τα παιδιά του, σε τιμές aria-checked· null = δεν έχει παιδιά. */
export const tritiKatastasi = (kryfa, synolo) => (!synolo ? null : !kryfa ? 'true' : kryfa === synolo ? 'false' : 'mixed');

/** Το BCF δεν προορίζεται για λίστες πάνω από 1000 στοιχεία (Φ0, §2). */
export const ORIO_BCF = 1000;

/**
 * Ορατότητα → BCF Components / Visibility (ονόματα του BCF API: default_visibility, exceptions[].ifc_guid).
 * Προεπιλογή = αυτή που δίνει τη μικρότερη λίστα. Με olaGnosta = false (υπάρχουν στοιχεία που δεν φορτώθηκαν, άρα δεν
 * φαίνονται και δεν ξέρουμε το GlobalId τους) η προεπιλογή είναι ΠΑΝΤΑ «κρυφό»: αλλιώς θα δηλώνονταν ορατά.
 * @param stoixeia [{gid, orato}]
 * @returns {{visibility, xoris_gid, pano_apo_orio}} xoris_gid = στοιχεία χωρίς GlobalId που η λίστα ΔΕΝ μπορεί να εκφράσει
 */
export function oratotitaBcf(stoixeia, olaGnosta = true) {
  const orata = new Set(), kryfa = new Set();
  for (const s of stoixeia) if (s.gid) (s.orato ? orata : kryfa).add(s.gid);
  for (const g of orata) kryfa.delete(g);   // ένα στοιχείο του IFC σε πολλά κομμάτια: φαίνεται αν φαίνεται έστω ένα
  const proepilogi = olaGnosta && kryfa.size <= orata.size;
  const exceptions = [...(proepilogi ? kryfa : orata)].map(ifc_guid => ({ ifc_guid }));
  return {
    visibility: { default_visibility: proepilogi, exceptions },
    xoris_gid: stoixeia.filter(s => !s.gid && s.orato !== proepilogi).length,
    pano_apo_orio: exceptions.length > ORIO_BCF,
  };
}
