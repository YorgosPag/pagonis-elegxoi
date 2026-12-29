// Καθαρή λογική του viewer: χωρίς three.js και χωρίς DOM, ώστε να ελέγχεται με `node --test`.

import { einaiIfcGuid } from './themata.js';

/** Κάτοψη (x, y σε μ.) → σύστημα της σελίδας 3D (glTF, Y πάνω): x → x, y → −z (ευρετήριο: «κάτοψη x, y → glTF x, −z»). */
export const katopsiSe3d = (x, y) => ({ x, z: -y });

/** Σημείο 3D → κάτοψη. */
export const tridiastatoSeKatopsi = (x, z) => ({ x, y: z === 0 ? 0 : -z });

/**
 * Οι όροφοι που φαίνονται: «one» μόνο ο όροφος, «upto» ως τον όροφο, «all» όλοι.
 * mazi: όροφοι που φαίνονται ως ένα σύνολο (τα επίπεδα μιας μεζονέτας, ADR-0023)· με «one» σε έναν από αυτούς φαίνονται όλοι.
 */
export function orofoiOratoi(seira, orofos, leitourgia, mazi = []) {
  const i = seira.indexOf(orofos);
  if (i < 0) return seira.length ? [seira[0]] : [];
  if (leitourgia === 'one') return mazi.includes(orofos) ? seira.filter(id => mazi.includes(id)) : [orofos];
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

/**
 * ΤΟΜΗ-DEB-01: debounce με leading και trailing, όπως το debounce του lodash. Η πρώτη κλήση μιας ριπής
 * εκτελείται αμέσως (καμία καθυστέρηση στη μεμονωμένη αλλαγή). Οι επόμενες, ως ms από την τελευταία, μαζεύονται σε
 * ΜΙΑ κλήση στο τέλος της ριπής, με τα τελευταία ορίσματα. flush(): η εκκρεμής κλήση τώρα· cancel(): πετιέται.
 */
export function debounce(fn, ms) {
  let xronos = null, ekkremei = null;
  const lixi = () => { xronos = null; if (ekkremei) { const a = ekkremei; ekkremei = null; fn(...a); } };
  function d(...a) {
    if (xronos === null) fn(...a); else ekkremei = a;
    clearTimeout(xronos); xronos = setTimeout(lixi, ms);
  }
  d.flush = () => { if (xronos !== null) { clearTimeout(xronos); lixi(); } };
  d.cancel = () => { clearTimeout(xronos); xronos = null; ekkremei = null; };
  d.ekkremei = () => ekkremei !== null;
  return d;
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
// τελικό ς = σ: αλλιώς το toLowerCase γράμμα-γράμμα (kommatiaTairiasmatos) δίνει «σ» και όλη η λέξη «ς»
export const kanonikopoiisi = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');

export function tairiazei(keimeno, erotisi) {
  const k = kanonikopoiisi(keimeno);
  return kanonikopoiisi(erotisi).split(/\s+/).filter(Boolean).every(l => k.includes(l));
}

/**
 * 3D-ΔΕΝΤΡΟ-01: ΠΟΥ ταιριάζει η αναζήτηση μέσα στο κείμενο, με τον ίδιο κανόνα με το `tairiazei` (χωρίς τόνους,
 * χωρίς πεζά / κεφαλαία, κάθε λέξη της αναζήτησης). → [[apo, eos], …] στο ΑΡΧΙΚΟ κείμενο (eos αποκλειστικό), με σειρά,
 * ενωμένα όπου επικαλύπτονται· [] αν καμία λέξη δεν βρίσκεται. Για τονισμό (<mark>) στα αποτελέσματα, όπως Navisworks / VS Code.
 */
export function kommatiaTairiasmatos(keimeno, erotisi) {
  const k = String(keimeno ?? ''), arxi = [];   // arxi[i] = θέση στο αρχικό του i-οστού χαρακτήρα του κανονικοποιημένου
  let n = '';
  for (let i = 0; i < k.length;) {
    const cp = k.codePointAt(i), c = String.fromCodePoint(cp), m = kanonikopoiisi(c);
    for (let j = 0; j < m.length; j++) arxi.push(i);
    n += m; i += c.length;
  }
  arxi.push(k.length);
  const ap = [];
  for (const l of new Set(kanonikopoiisi(erotisi).split(/\s+/).filter(Boolean))) {
    for (let j = n.indexOf(l); j !== -1; j = n.indexOf(l, j + 1)) {
      let eos = arxi[j + l.length];
      while (eos < k.length && kanonikopoiisi(k[eos]) === '') eos++;   // οι τόνοι που ακολουθούν ανήκουν στο γράμμα
      ap.push([arxi[j], eos]);
    }
  }
  ap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const enomena = [];
  for (const [a, b] of ap) { const t = enomena.at(-1); if (t && a <= t[1]) t[1] = Math.max(t[1], b); else enomena.push([a, b]); }
  return enomena;
}

/** Ετικέτα στοιχείου (κωδικός, αλλιώς όνομα). */
export const etiketa = f => (f && (f.kod || f.n)) || '—';

/**
 * ΕΠΙΛ-GID-01: το αναγνώσιμο σήμα του στοιχείου (IFC `Tag`, π.χ. «Κ2.01»), όταν το γράφει ο εμπλουτισμός (`tag`).
 * Το όνομα (`n`) είναι ο τύπος και επαναλαμβάνεται· το σήμα ξεχωρίζει το στοιχείο στα μάτια, η επιλογή μένει στο GlobalId.
 */
export const simaStoixeiou = f => (f && typeof f.tag === 'string' && f.tag.trim()) || '';

/** Ετικέτα με το σήμα δίπλα, όταν υπάρχει και δεν είναι ήδη η ίδια η ετικέτα: «ΠΟΡΤΕΣ_3×5 · Κ2.01». */
export const etiketaMeSima = f => {
  const e = etiketa(f), t = simaStoixeiou(f);
  return t && t !== e ? `${e} · ${t}` : e;
};

/** Επίπεδο (layer) στοιχείου, όπως το γράφει το δέντρο. */
export const epipedoStoixeiou = f => (f && f.ly) || '—';

/**
 * 3D-HOVER-01 / ΚΑΤ-HOVER-01: «Πλάκα εξώστη · ΦΕΡΩΝ · 5ος» = όνομα / κωδικός, κατηγορία (επίπεδο του δέντρου),
 * όροφος. Το ΙΔΙΟ κείμενο στην ετικέτα του 3D (perasma.js) και της κάτοψης (perasma_katopsis.js). Κενό χωρίς στοιχείο.
 */
export function keimenoPerasmatos(f, onomaOrofou) {
  if (!f) return '';
  const ly = epipedoStoixeiou(f);
  return [etiketaMeSima(f), ly === '—' ? '' : ly, f.diastaseis || '', onomaOrofou || ''].filter(Boolean).join(' · ');
}

/** Κατάσταση γονέα από τα παιδιά του, σε τιμές aria-checked· null = δεν έχει παιδιά. */
export const tritiKatastasi = (kryfa, synolo) => (!synolo ? null : !kryfa ? 'true' : kryfa === synolo ? 'false' : 'mixed');

/** Το BCF δεν προορίζεται για λίστες πάνω από 1000 στοιχεία (Φ0, §2). */
export const ORIO_BCF = 1000;

/**
 * Τα GlobalId ενός στοιχείου ως λίστα. Στο πραγματικό μοντέλο ένα στοιχείο της προβολής μπορεί να είναι ενωμένα κομμάτια
 * με `gid` = λίστα από GlobalId· το BCF 3.0 (Components/Visibility/Exceptions) θέλει ΕΝΑ IfcGuid ανά component.
 */
export function gidLista(gid) {
  if (typeof gid === 'string') return gid ? [gid] : [];
  return Array.isArray(gid) ? gid.filter(g => typeof g === 'string' && g) : [];
}

/**
 * Ορατότητα → BCF Components / Visibility (ονόματα του BCF API: default_visibility, exceptions[].ifc_guid).
 * Προεπιλογή = αυτή που δίνει τη μικρότερη λίστα. Με olaGnosta = false (υπάρχουν στοιχεία που δεν φορτώθηκαν, άρα δεν
 * φαίνονται και δεν ξέρουμε το GlobalId τους) η προεπιλογή είναι ΠΑΝΤΑ «κρυφό»: αλλιώς θα δηλώνονταν ορατά.
 * @param stoixeia [{gid, orato}]
 * @returns {{visibility, xoris_gid, pano_apo_orio}} xoris_gid = στοιχεία χωρίς GlobalId που η λίστα ΔΕΝ μπορεί να εκφράσει
 */
export function oratotitaBcf(stoixeia, olaGnosta = true) {
  const orata = new Set(), kryfa = new Set();
  for (const s of stoixeia) for (const g of gidLista(s.gid)) (s.orato ? orata : kryfa).add(g);
  for (const g of orata) kryfa.delete(g);   // ένα στοιχείο του IFC σε πολλά κομμάτια: φαίνεται αν φαίνεται έστω ένα
  const proepilogi = olaGnosta && kryfa.size <= orata.size;
  const exceptions = [...(proepilogi ? kryfa : orata)].map(ifc_guid => ({ ifc_guid }));
  return {
    visibility: { default_visibility: proepilogi, exceptions },
    xoris_gid: stoixeia.filter(s => !gidLista(s.gid).length && s.orato !== proepilogi).length,
    pano_apo_orio: exceptions.length > ORIO_BCF,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// ΤΟΜ-01: τιμές τομής σε μέτρα, γραμμή τομής στην κάτοψη (ISO 128-3) και ΟΨΗ που μεταφέρεται (BCF 3.0 viewpoint).

const ekat = v => { const r = Math.round(v * 100) / 100; return r === 0 ? 0 : r; };   // εκατοστά, χωρίς −0
const dyo = v => Math.abs(ekat(v)).toFixed(2).replace('.', ',');

/** Στάθμη όπως στα σχέδια: «+1,20», «−0,35», «±0,00». */
export const morfiStathmis = v => (ekat(v) === 0 ? '±' : ekat(v) > 0 ? '+' : '−') + dyo(v);

/** Συντεταγμένη: «3,25», «−2,10». */
export const morfiMetron = v => (ekat(v) < 0 ? '−' : '') + dyo(v);

/** Ό,τι πληκτρολόγησε ο χρήστης → μέτρα· null αν δεν είναι αριθμός. Δέχεται «1,2», «+1.20», «−0,35 μ.», «±0,00». */
export function diavaseMetra(keimeno) {
  const t = String(keimeno ?? '').trim().replace(/\s*(μ\.?|m\.?)$/i, '').replace(/[−–]/g, '-').replace(/^±/, '').replace(',', '.');
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

/** Βήμα με τα βέλη: ±0,01 μ. (με Shift ±0,10), πάντα πάνω σε ολόκληρο εκατοστό. */
export const vimaMetron = (timi, vima) => ekat(ekat(timi) + vima);

const ANOXI_ORIOU = 5e-4;   // μισό χιλιοστό: το «3,25» που γράφτηκε από όριο 3,2504 δεν είναι «εκτός»

/** Τιμή μέσα στα όρια; Εκτός → μήνυμα για τον χρήστη, ΟΧΙ σιωπηλή αποκοπή (ΤΟΜ-01 σημ. 2). */
export function elegxosOrion(timi, min, max, morfi = morfiMetron) {
  if (timi == null || !Number.isFinite(timi)) return { ok: false, minima: 'Γράψε αριθμό σε μέτρα, π.χ. 1,20.' };
  if (timi < min - ANOXI_ORIOU || timi > max + ANOXI_ORIOU) {
    return { ok: false, minima: `Εκτός ορίων: ${morfi(timi)} μ. Η τομή μπαίνει από ${morfi(min)} έως ${morfi(max)} μ.` };
  }
  return { ok: true, timi: Math.min(max, Math.max(min, timi)) };
}

/**
 * Κούμπωμα στο εκατοστό ΜΕΣΑ στα όρια: ό,τι δείχνει το πεδίο με δύο δεκαδικά είναι ακριβώς η θέση του επιπέδου. Στα άκρα
 * στρογγυλεύει προς τα μέσα (όριο −5,137 → −5,13), ώστε να μη βγαίνει εκτός ορίων.
 */
export function stoEkatosto(timi, min, max) {
  const lo = Math.ceil(min * 100 - 1e-6) / 100, hi = Math.floor(max * 100 + 1e-6) / 100;
  if (lo > hi) return Math.min(max, Math.max(min, timi));   // διάστημα στενότερο από ένα εκατοστό
  return Math.min(hi, Math.max(lo, ekat(timi)));
}

/** Θέση πάνω σε διάστημα ↔ κλάσμα 0..1 (το slider). */
export const klasmaSeMetra = (t, min, max) => min + (max - min) * t;
export const metraSeKlasma = (m, min, max) => (max > min ? (m - min) / (max - min) : 0);

/** Γράμματα τομών (ISO 128-3: κεφαλαία· χωρίς Ι και Ο, που μοιάζουν με 1 και 0). Μετά το Ω: Α1, Β1… */
export const GRAMMATA_TOMON = [...'ΑΒΓΔΕΖΗΘΚΛΜΝΞΠΡΣΤΥΦΧΨΩ'];
export function epomenoGramma(piasmena = []) {
  const p = new Set(piasmena);
  for (let k = 0; ; k++) for (const g of GRAMMATA_TOMON) { const o = g + (k || ''); if (!p.has(o)) return o; }
}
export const onomaTomis = gramma => `${gramma}-${gramma}`;

/** Ίδια κατακόρυφη τομή: ίδιος άξονας, ίδια πλευρά, θέση με ανοχή 1 mm. */
export const idiaTomi = (a, b) => !!a && !!b && !!a.katheti && a.katheti === b.katheti && !!a.anapodi === !!b.anapodi && Math.abs(a.metra - b.metra) <= 1e-3;

/** Το γράμμα της ενεργής τομής: της αποθηκευμένης με την οποία ταυτίζεται, αλλιώς το πρώτο ελεύθερο. */
export function grammaTomis(energi, apothikevmenes = []) {
  const idia = apothikevmenes.find(t => t.gramma && idiaTomi(energi, t));
  return idia ? idia.gramma : epomenoGramma(apothikevmenes.map(t => t.gramma).filter(Boolean));
}

/**
 * Γραμμή κατακόρυφης τομής στην κάτοψη, σε συντεταγμένες κάτοψης (x, y) του έργου. oria = [x0, y0, x1, y1] της κάτοψης.
 * thea = κατεύθυνση θέασης (προς το μέρος που ΜΕΝΕΙ): τομή «x» κρατά x ≥ θέση, τομή «y» κρατά y ≤ θέση (3D: z ≥ −y)·
 * με αναστροφή, το αντίθετο.
 */
export function grammiTomis(axonas, metra, anapodi, [x0, y0, x1, y1], perithorio = 0.6) {
  const s = anapodi ? -1 : 1;
  return axonas === 'x'
    ? { a: [metra, y0 - perithorio], b: [metra, y1 + perithorio], thea: [s, 0] }
    : { a: [x0 - perithorio, metra], b: [x1 + perithorio, metra], thea: [0, -s] };
}

/** Σύστημα του 3D (Y πάνω) ↔ IFC / BCF (Z πάνω): (x, y, z) → (x, −z, y). */
const xm = v => (v === 0 ? 0 : -v);
export const seIfc = ([x, y, z]) => ({ x, y: xm(z), z: y });
export const apoIfc = ({ x, y, z }) => [x, z, xm(y)];

/** Επίπεδα τομής του viewer ({location, direction} σε άξονες 3D) → BCF ClippingPlanes (άξονες IFC). */
export const epipedaBcf = epipeda => epipeda.map(p => ({ location: seIfc(p.location), direction: seIfc(p.direction) }));

/** Κάμερα BCF → ό,τι θέλει το ploigisi.orise. Ο στόχος δεν υπάρχει στο BCF: απέχει apostasi πάνω στην κατεύθυνση. */
export function kameraApoBcf(bcf, apostasi) {
  const o = bcf?.orthogonal_camera, c = o || bcf?.perspective_camera;
  if (!c) return null;
  const thesi = apoIfc(c.camera_view_point), d = apoIfc(c.camera_direction), l = apostasi > 0 ? apostasi : 10;
  return { provoli: o ? 'orthografiki' : 'prooptiki', thesi, stoxos: thesi.map((v, i) => v + d[i] * l), ypsos: o ? o.view_to_world_scale : undefined };
}

export const EKDOSI_OPSIS = 1;
const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const simeio = p => !!p && arithmos(p.x) && arithmos(p.y) && arithmos(p.z);
const tria = a => Array.isArray(a) && a.length === 3 && a.every(arithmos);

/**
 * ΟΨΗ = αποθηκευμένη τομή / όψη με όνομα. ΜΙΑ μορφή για τις αποθηκευμένες όψεις (σημ. 17), τον σύνδεσμο (σημ. 21) και τα
 * θέματα BCF της Φ2: bcf = viewpoint του BCF 3.0 (κάμερα + clipping_planes + components.visibility, άξονες IFC)·
 * tomi / orofos / leitourgia / oria = ό,τι χρειάζεται ο viewer και το ΤΟΜ-02 (επίπεδο, όρια, όνομα, όροφος).
 * Ελέγχει ό,τι έρχεται από σύνδεσμο ή από την αποθήκη: επιστρέφει καθαρό αντίγραφο ή null.
 */
// Κατάσταση αρθρώσεων (εισιτήριο 513, βήμα 5): προαιρετικό πεδίο της όψης = [{ifc_guid, timi}], timi 0..1 (0 = κλειστό,
// 1 = τέρμα ανοιχτό, όπως τα κουμπιά). Το πεδίο ΔΕΝ ανήκει στον πυρήνα του BCF 3.0: γράφεται στο viewpoint ως δικό μας
// προαιρετικό στοιχείο και όποιος δεν το ξέρει το αγνοεί. Όψη χωρίς το πεδίο ανοίγει με όλα κλειστά, όπως πριν.
export const ORIO_ARTHROSEON = 20000;
/**
 * Καθαρίζει την κατάσταση αρθρώσεων ΑΝΑ ΕΓΓΡΑΦΗ: κρατά μόνο όσες έχουν έγκυρο IfcGuid (22 χαρακτήρες) και τιμή 0..1, με τιμή
 * > 0 (το κλειστό είναι η προεπιλογή)· σε διπλό GlobalId κερδίζει η τελευταία· έως ORIO_ARTHROSEON. Μια χαλασμένη εγγραφή
 * (ή ολόκληρο πεδίο που δεν είναι λίστα) δεν χαλά την όψη: απλώς δεν μπαίνει.
 */
export function kathariArthroseis(a) {
  if (!Array.isArray(a)) return [];
  const m = new Map();
  for (const x of a) if (einaiIfcGuid(x?.ifc_guid) && typeof x.timi === 'number' && x.timi >= 0 && x.timi <= 1) m.set(x.ifc_guid, x.timi);
  return [...m].filter(([, timi]) => timi > 0).slice(0, ORIO_ARTHROSEON).map(([ifc_guid, timi]) => ({ ifc_guid, timi }));
}

/** Γιατί δεν είναι έγκυρη μια όψη (κείμενο για τη σελίδα), ή null αν είναι. Τους ίδιους ελέγχους κάνει το egkyriOpsi. */
export function logosAkyrisOpsis(o) {
  if (!o || o.v !== EKDOSI_OPSIS) return 'άλλη έκδοση ή κενή όψη';
  if (typeof o.onoma !== 'string' || !o.onoma.trim() || o.onoma.length > 80) return 'το όνομα θέλει 1 έως 80 χαρακτήρες';
  const t = o.tomi, b = o.bcf, c = b?.orthogonal_camera || b?.perspective_camera, vis = b?.components?.visibility;
  if (!t || !c || !vis || typeof o.orofos !== 'string' || !['one', 'upto', 'all'].includes(o.leitourgia)) return 'λείπει η τομή, η κάμερα, η ορατότητα, ο όροφος ή η λειτουργία';
  if (!simeio(c.camera_view_point) || !simeio(c.camera_direction) || !simeio(c.camera_up_vector)) return 'η κάμερα δεν έχει έγκυρα σημεία';
  if (b.orthogonal_camera ? !(c.view_to_world_scale > 0) : !(c.field_of_view > 0)) return 'η κλίμακα ή το οπτικό πεδίο της κάμερας δεν είναι θετικά';
  if (!(t.katheti === null || t.katheti === 'x' || t.katheti === 'y') || (t.katheti && !arithmos(t.metra))) return 'η κατακόρυφη τομή δεν είναι έγκυρη';
  if (!(t.ypsos === null || arithmos(t.ypsos))) return 'το ύψος της οριζόντιας τομής δεν είναι αριθμός';
  if (t.kouti !== null && !(tria(t.kouti?.min) && tria(t.kouti?.max))) return 'το κουτί τομής δεν είναι έγκυρο';
  if (!Array.isArray(b.clipping_planes) || b.clipping_planes.length > 8 || !b.clipping_planes.every(p => simeio(p?.location) && simeio(p?.direction))) return 'τα επίπεδα τομής δεν είναι έγκυρα (έως 8)';
  if (typeof vis.default_visibility !== 'boolean' || !Array.isArray(vis.exceptions) || vis.exceptions.length > 20000) return 'η ορατότητα δεν είναι έγκυρη (έως 20.000 εξαιρέσεις)';
  if (!vis.exceptions.every(e => typeof e?.ifc_guid === 'string' && e.ifc_guid.length <= 64)) return 'η ορατότητα έχει εξαίρεση χωρίς ένα GlobalId (έως 64 χαρακτήρες)';
  if (!(o.oria === null || (tria(o.oria?.min) && tria(o.oria?.max))) || !(o.apostasi_stoxou > 0)) return 'τα όρια ή η απόσταση στόχου δεν είναι έγκυρα';
  return null;
}

export function egkyriOpsi(o) {
  if (logosAkyrisOpsis(o)) return null;
  const t = o.tomi, b = o.bcf, c = b.orthogonal_camera || b.perspective_camera, vis = b.components.visibility, arthroseis = kathariArthroseis(o.arthroseis);
  const xyz = p => ({ x: p.x, y: p.y, z: p.z }), koina = { camera_view_point: xyz(c.camera_view_point), camera_direction: xyz(c.camera_direction), camera_up_vector: xyz(c.camera_up_vector), aspect_ratio: arithmos(c.aspect_ratio) ? c.aspect_ratio : 1 };
  return {
    v: EKDOSI_OPSIS, onoma: o.onoma.trim(), gramma: typeof o.gramma === 'string' && o.gramma.length <= 4 ? o.gramma : null,
    orofos: o.orofos, leitourgia: o.leitourgia,
    tomi: {
      orizontia: !!t.orizontia, ypsos: t.ypsos, anapodiOrizontias: !!t.anapodiOrizontias, katheti: t.katheti, metra: t.katheti ? t.metra : null, anapodi: !!t.anapodi,
      kouti: t.kouti ? { min: [...t.kouti.min], max: [...t.kouti.max] } : null,
    },
    oria: o.oria ? { min: [...o.oria.min], max: [...o.oria.max] } : null,
    apostasi_stoxou: o.apostasi_stoxou,
    // μόνο οι ανοιχτές αρθρώσεις (timi > 0): το κλειστό είναι η προεπιλογή και δεν γράφεται
    ...(arthroseis.length ? { arthroseis } : {}),
    bcf: {
      ...(b.orthogonal_camera ? { orthogonal_camera: { ...koina, view_to_world_scale: c.view_to_world_scale } } : { perspective_camera: { ...koina, field_of_view: c.field_of_view } }),
      clipping_planes: b.clipping_planes.map(p => ({ location: xyz(p.location), direction: xyz(p.direction) })),
      components: { visibility: { default_visibility: vis.default_visibility, exceptions: vis.exceptions.map(e => ({ ifc_guid: e.ifc_guid })) } },
    },
  };
}

/** Όψη ↔ κείμενο για σύνδεσμο (?opsi=…): JSON σε base64url. Ό,τι δεν διαβάζεται ή δεν είναι έγκυρο → null. */
export function opsiSeKeimeno(opsi) {
  const u = new TextEncoder().encode(JSON.stringify(opsi));
  let s = ''; for (const b of u) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function opsiApoKeimeno(keimeno) {
  try {
    const s = atob(String(keimeno).replace(/-/g, '+').replace(/_/g, '/'));
    return egkyriOpsi(JSON.parse(new TextDecoder().decode(Uint8Array.from(s, ch => ch.charCodeAt(0)))));
  } catch { return null; }
}

/** Προτεινόμενο όνομα: «Τομή Α-Α @ x 3,25» · «Οριζόντια τομή @ +1,20» · «Όψη». */
export function protasiOnomatos(tomi, gramma) {
  if (tomi.katheti) return `Τομή ${onomaTomis(gramma)} @ ${tomi.katheti} ${morfiMetron(tomi.metra)}`;
  if (tomi.orizontia && tomi.ypsos != null) return `Οριζόντια τομή @ ${morfiStathmis(tomi.ypsos)}`;
  return 'Όψη';
}

// 3D-ΦΙΝ-01: ρόλος στρώσης από το όνομα του υλικού του IFC (extras.yliko του GLB, Κ-099), με τα προθέματα της κοινής
// βιβλιοθήκης υλικών (Κ-028 / Κ-077: ΦΕΡ_, ΤΟΙΧ_, ΜΟΝ_, ΔΑΠ_, ΛΙΘ_ …). Δίχτυ ασφαλείας για z-fighting: όταν δύο όψεις πέσουν
// στο ίδιο επίπεδο, το φινίρισμα σχεδιάζεται μπροστά από τη μόνωση και η μόνωση μπροστά από τον φέροντα. Δεν κρύβει
// πραγματικές επικαλύψεις: αυτές τις αναφέρει ο έλεγχος του μοντέλου.
const FINIRISMA = /ΧΡΩΜΑ|ΣΟΒΑ|ΠΛΑΚΑΚΙ|ΜΑΡΜΑΡ|ΕΠΙΣΤΡΩΣ|ΕΠΕΝΔΥΣ|ΕΠΙΧΡΙΣ|ΠΛΑΚΙΔ|ΓΡΑΝΙΤ|ΠΑΡΚΕ|ΜΩΣΑΙΚ|ΤΣΙΜΕΝΤΟΚΟΝΙ/;
const MONOSI = /^ΜΟΝ_|^ETICS|ΜΟΝΩΣ|ΣΤΕΓΑΝ|\bEPS\b|\bXPS\b|_EPS|_XPS|ΠΕΤΡΟΒΑΜΒ|ΥΑΛΟΒΑΜΒ|ΑΦΡΟΥΘΑΝ/;

/** 'finirisma' | 'monosi' | 'vasi' για ένα όνομα υλικού (κεφαλαία, χωρίς τόνους στη σύγκριση). */
export function rolosStrosis(yliko) {
  const y = String(yliko || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (!y) return 'vasi';
  if (/^(ΔΑΠ|ΛΙΘ)_/.test(y)) return 'finirisma';
  if (MONOSI.test(y)) return 'monosi';
  if (FINIRISMA.test(y)) return 'finirisma';
  return 'vasi';   // ΦΕΡ_, ΤΟΙΧ_ΤΟΥΒΛΟ, ΚΟΥΦ_, ΜΕΤ_ … και ό,τι άγνωστο
}

/**
 * Κλίση (polygonOffsetFactor) των όψεων. 0 = μόνο units, που είναι σταθερή μετατόπιση στο βάθος και κρατά τη σειρά των
 * συμπτωματικών στρώσεων (3D-ΦΙΝ-01: ίδια κλίση ⇒ τη σειρά τη δίνουν μόνο τα units). Με factor 1, μια λοξή όψη πήγαινε
 * πίσω ως ~1 px κλίσης βάθους, δηλαδή 4–17 εκ. σε 10–20 μ. και 80–85°, και οι ακμές στοιχείων πίσω της (π.χ. κουφώματα
 * πίσω από τοίχο) περνούσαν μπροστά. Οι ακμές της ίδιας της όψης μένουν μπροστά με τη μετατόπιση ακμών του ylika.js
 * (METATOPISI_AKMON, με ανώτατο όριο σε μ.), όπως στους μεγάλους viewers: bias στις γραμμές, όχι στις επιφάνειες.
 */
export const OFFSET_KLISIS = 0;
/** polygonOffset (factor, units) ανά ρόλο: όλα λίγο πίσω από τις ακμές (θετικά units), η βάση πιο πίσω, το φινίρισμα πιο μπροστά. */
export const OFFSET_ROLOU = Object.freeze({
  vasi: [OFFSET_KLISIS, 3], monosi: [OFFSET_KLISIS, 2], finirisma: [OFFSET_KLISIS, 1],
  epixosi: [OFFSET_KLISIS, 6], ekskafi: [OFFSET_KLISIS, 9], fysiko: [OFFSET_KLISIS, 12],
});
/**
 * Χωματουργικά: όγκοι με το ίδιο υλικό και κοινές όψεις (η εκσκαφή αρχίζει ακριβώς πάνω στο φυσικό έδαφος, η επίχωση γεμίζει την
 * εκσκαφή). Με ίδια units τρεμόπαιζαν. Σειρά από μπροστά: επίχωση, εκσκαφή, φυσικό έδαφος. Τα δίνει το επίπεδο, όχι το υλικό.
 * Απόσταση 3 units: με 1 έμεναν κηλίδες στα μεγάλα λοξά τρίγωνα του εδάφους, με 3 καμία (δοκιμή σε όλο το οικόπεδο).
 */
const ROLOI_XOMATOS = [['ΕΠΙΧΩΣΗ_', 'epixosi'], ['ΕΚΣΚΑΦΗ_', 'ekskafi'], ['ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', 'fysiko']];

/** Οι ρυθμίσεις polygonOffset ενός υλικού three.js για το υλικό και το επίπεδο του IFC. */
export function offsetStrosis(yliko, epipedo = '') {
  const xoma = ROLOI_XOMATOS.find(([p]) => String(epipedo).startsWith(p))?.[1];
  const [polygonOffsetFactor, polygonOffsetUnits] = OFFSET_ROLOU[xoma ?? rolosStrosis(yliko)];
  return { polygonOffset: true, polygonOffsetFactor, polygonOffsetUnits };
}

// 3D-ΦΙΝ-01 (μέρος 2): φινίρισμα μόνο από κοντά. Κριτήριο = μέγεθος στην οθόνη (μ. ανά pixel στο σημείο), όπως το
// «screen size» LOD των μεγάλων viewers: δουλεύει ίδια σε προοπτική και ορθογραφική και σε κάθε μέγεθος οθόνης. Με FOV 38° και
// οθόνη ~900 px, 0,015 μ./px ≈ 20 μ. απόσταση και 0,025 μ./px ≈ 33 μ.· εκεί μια στρώση 2–3 εκ. πιάνει κάτω από 2 px.
// Ανάμεσα στα δύο όρια η στρώση σβήνει σταδιακά (διάστικτη διαφάνεια, χωρίς ταξινόμηση), άρα χωρίς «πήδημα» στην εικόνα.
export const LOD_FINIRISMATOS = Object.freeze({ apo: 0.015, eos: 0.025 });

/** Πόσο φαίνεται μια στρώση φινιρίσματος (1 = πλήρως, 0 = καθόλου) σε σημείο με `mAnaPx` μέτρα ανά pixel. */
export function oratotitaFinirismatos(mAnaPx, lod = LOD_FINIRISMATOS) {
  if (!(mAnaPx > lod.apo)) return 1;
  if (mAnaPx >= lod.eos) return 0;
  const x = (mAnaPx - lod.apo) / (lod.eos - lod.apo);
  return 1 - x * x * (3 - 2 * x);   // ίδιο με το smoothstep του shader
}

/** Για την ακτίνα επιλογής: η στρώση «υπάρχει» όσο φαίνεται τουλάχιστον μισή (το μέσο της διάστικτης μετάβασης). */
export const finirismaOrato = (mAnaPx, lod = LOD_FINIRISMATOS) => oratotitaFinirismatos(mAnaPx, lod) >= 0.5;

// 3D-ΦΙΝ-01: δίχτυ ασφαλείας του «φινίρισμα μόνο από κοντά». Ένα φινίρισμα σβήνει από μακριά ΜΟΝΟ αν από κάτω/πίσω του
// υπάρχει βασικό στοιχείο (αλλιώς είναι το μόνο που ορίζει την επιφάνεια, π.χ. μπαλκόνι χωρίς πλάκα, και μένει πάντα ορατό).
/**
 * Προεπιλογές της κάλυψης φινιρίσματος (σχεδιαστικές τιμές): epikalypsi / apostasi όπως στην kalymmenaFinirismata·
 * elaxistoEmvadoOpsis: κάτω από αυτό το εμβαδό (m²) μια όψη του φινιρίσματος δεν απαιτεί κάλυψη (ψιλά τρίγωνα στις άκρες).
 */
export const PROEPILOGES_FINIRISMATOS = Object.freeze({ epikalypsi: 0.8, apostasi: 0.30, elaxistoEmvadoOpsis: 0.05 });
const ELAXISTO_EMVADO_OPSIS = PROEPILOGES_FINIRISMATOS.elaxistoEmvadoOpsis;
export const KALYPSI_FINIRISMATOS = Object.freeze({ epikalypsi: PROEPILOGES_FINIRISMATOS.epikalypsi, apostasi: PROEPILOGES_FINIRISMATOS.apostasi });

/**
 * Ποια στοιχεία-φινίρισμα καλύπτονται από βάση. `stoixeia`: [{ id, bb: [x0,y0,z0,x1,y1,z1] σε μέτρα, vasi: έχει στρώση βάσης,
 * finirisma: έχει στρώση φινιρίσματος }]. Κάθετος άξονας του φινιρίσματος = ο λεπτότερος του κουτιού· καλύπτεται όταν (α) το ίδιο
 * στοιχείο έχει στρώση βάσης (π.χ. τοίχος με σοβά) ή (β) άλλο στοιχείο με βάση καλύπτει ≥ `epikalypsi` της επιφάνειάς του στην
 * προβολή κατά τον κάθετο άξονα και απέχει κατά τον άξονα αυτόν ≤ `apostasi` μ. Υπολογίζεται μία φορά στη φόρτωση.
 * Επιστρέφει Set με τα id που επιτρέπεται να σβήνουν από μακριά.
 */
export function kalymmenaFinirismata(stoixeia, { epikalypsi, apostasi, elaxistoEmvadoOpsis = ELAXISTO_EMVADO_OPSIS } = KALYPSI_FINIRISMATOS) {
  const ok = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite) && b[3] >= b[0] && b[4] >= b[1] && b[5] >= b[2];
  const vaseis = stoixeia.filter(e => e.vasi && ok(e.bb));
  const kalymmena = new Set();
  for (const f of stoixeia) {
    if (!f.finirisma || !ok(f.bb)) continue;
    if (f.vasi) { kalymmena.add(f.id); continue; }
    const mikos = [0, 1, 2].map(i => f.bb[i + 3] - f.bb[i]);
    const n = mikos.indexOf(Math.min(...mikos)), a = (n + 1) % 3, b = (n + 2) % 3;
    const emvado = mikos[a] * mikos[b];
    // `ep` (προαιρετικό): εμβαδά όψεων [−x,+x,−y,+y,−z,+z] σε m². Με αυτό, το φινίρισμα καλύπτεται μόνο αν οι βάσεις έχουν
    // όψη προς τις ίδιες δύο κατευθύνσεις του κάθετου άξονα. Η μέτρηση κρατά ΕΠΙΤΗΔΕΣ το πρόσημο της φοράς των τριγώνων:
    // η ΠΛΑΚΑ_ΕΞΩΣΤΗ_2_04 έχει κάτω όψη στο y=2,85 αλλά με ανάποδη φορά (κάθετη +y), οπότε με FrontSide (τομές) κόβεται από
    // κάτω· την ορατή κάτω όψη έχει μόνο το χρώμα ⇒ το χρώμα δεν πρέπει να σβήνει. Το εμβαδό είναι ανά στοιχείο (όχι τοπικό).
    const apaitoun = f.ep ? [2 * n, 2 * n + 1].map(k => f.ep[k] >= elaxistoEmvadoOpsis ? epikalypsi * f.ep[k] : 0) : null;
    const exoun = [0, 0];
    let kalyptetai = false;
    for (const v of vaseis) {
      if (v.id === f.id) continue;
      const ox = Math.min(f.bb[a + 3], v.bb[a + 3]) - Math.max(f.bb[a], v.bb[a]);
      const oy = Math.min(f.bb[b + 3], v.bb[b + 3]) - Math.max(f.bb[b], v.bb[b]);
      if (!(ox > 0 && oy > 0)) continue;
      const keno = Math.max(0, f.bb[n] - v.bb[n + 3], v.bb[n] - f.bb[n + 3]);
      if (!(keno <= apostasi && (emvado <= 0 || (ox * oy) / emvado >= epikalypsi))) continue;
      if (!apaitoun) { kalyptetai = true; break; }
      for (let j = 0; j < 2; j++) exoun[j] += v.ep ? v.ep[2 * n + j] : Infinity;   // βάση χωρίς στοιχεία όψεων = όπως πριν
      if (exoun[0] >= apaitoun[0] && exoun[1] >= apaitoun[1]) { kalyptetai = true; break; }
    }
    if (kalyptetai) kalymmena.add(f.id);
  }
  return kalymmena;
}

// ΕΠΙΛ-01: φωτισμός στο πέρασμα και Tab (Revit). Το πολύ μία ακτίνα ανά PERASMA_MS όσο κινείται το ποντίκι.
export const PERASMA_MS = 50;

/** Επόμενη θέση στον κύκλο του Tab: vima = +1 (Tab) ή −1 (Shift+Tab)· −1 αν δεν υπάρχει τίποτα. */
export function kyklosTab(i, n, vima = 1) {
  if (!(n > 0)) return -1;
  return (((i < 0 ? (vima > 0 ? -1 : 0) : i) + vima) % n + n) % n;
}

/** «2 από 4»: μόνο όταν κάτω από τον δείκτη υπάρχουν πάνω από ένα στοιχεία. */
export const endeixiKyklou = (i, n) => (n > 1 && i >= 0 ? `${i + 1} από ${n}` : '');

/** Πότε επιτρέπεται η επόμενη ακτίνα (ms από τώρα· 0 = αμέσως). */
export const anamoniAktinas = (tora, teleytaia, ms = PERASMA_MS) => Math.max(0, teleytaia + ms - tora);

// ΕΠΙΛ-01, σημ. 3–5: πολλαπλή επιλογή, ανάλυση επιλογής, επιλογή όμοιων, παράθυρο.
/** Ανάλυση επιλογής (Navisworks «Selection Resolution»): τι επιλέγει ένα κλικ. Προεπιλογή: το στοιχείο. */
export const ANALYSEIS = Object.freeze(['stoixeio', 'omada', 'orofos']);
export const ONOMATA_ANALYSIS = Object.freeze({ stoixeio: 'Στοιχείο', omada: 'Ομάδα', orofos: 'Όροφος' });
export const egkyriAnalysi = t => (ANALYSEIS.includes(t) ? t : 'stoixeio');

/** Το GlobalId ενός στοιχείου (συγχωνευμένο στοιχείο: το πρώτο του), ή null. */
const gidStoixeiou = f => {
  const g = f && f.gid;
  if (typeof g === 'string') return g || null;
  return Array.isArray(g) && typeof g[0] === 'string' && g[0] ? g[0] : null;
};

/**
 * Η ομάδα ενός στοιχείου, ΜΟΝΟ από ταυτότητες IFC (ΕΠΙΛ-GID-01, απόφαση Γιώργου 22/12/2026, όπως Revit / ArchiCAD):
 * το σύνολο στο οποίο ανήκει (`goneas` = GlobalId του συνόλου, IfcRelAggregates, ΕΠΙΛ-02), αλλιώς το ίδιο το στοιχείο
 * (το GlobalId του· έτσι το ίδιο το σύνολο πάει μαζί με τα μέρη του). Ποτέ το επίπεδο (layer) ή το όνομα: το P07 έχει 572
 * στοιχεία στο επίπεδο ΚΟΥΦΩΜΑΤΑ, και το κλικ σε ένα παράθυρο χωρίς `goneas` τα έπιανε όλα του ορόφου.
 * ΟΧΙ το `p`: είναι η διαδρομή της σκηνής (kpath), όχι γονέας στο IFC. null = καμία ταυτότητα: μόνο το ίδιο.
 */
export const omadaStoixeiou = f => (f && ((typeof f.goneas === 'string' && f.goneas) || gidStoixeiou(f))) || null;

/** Ποια στοιχεία του ίδιου ορόφου επιλέγει ένα κλικ στο `id`, κατά την ανάλυση. Πρώτο πάντα το ίδιο το `id`. */
export function analysiEpilogis(feats, id, analysi) {
  const f = feats[id];
  if (!f) return [];
  const t = egkyriAnalysi(analysi);
  if (t === 'stoixeio') return [id];
  const g = omadaStoixeiou(f), ap = [id];
  if (t === 'omada' && g == null) return ap;   // χωρίς GlobalId και γονέα: μόνο το ίδιο, ποτέ «όλα όσα δεν έχουν»
  feats.forEach((s, i) => { if (i !== id && (t === 'orofos' || omadaStoixeiou(s) === g)) ap.push(i); });
  return ap;
}

const kenoPedio = v => v == null || v === '' || (Array.isArray(v) && !v.length);

/**
 * Κλειδί «ίδιου τύπου» (Revit «Select All Instances», Navisworks «Select Same Type»), από τα πεδία `typos` (όνομα τύπου)
 * και `ifc` (κλάση IFC) που γράφει στο GLB η εντολή glb-klasi του pagonis-bim (Κ-099). Προτεραιότητα:
 * 1. `typos`: ίδιο όνομα τύπου (και ίδια κλάση IFC, όταν υπάρχει: IfcColumnType ≠ IfcBeamType με ίδιο όνομα), σε κάθε επίπεδο·
 * 2. αλλιώς `ifc` + επίπεδο (`ly`): ίδια κλάση στο ίδιο επίπεδο·
 * 3. αλλιώς null: το «Όμοια» μένει ανενεργό, όπως πριν από το glb-klasi. Τίποτα δεν μαντεύεται από το όνομα.
 */
export function kleidiTypou(f) {
  if (!f) return null;
  if (!kenoPedio(f.typos)) return JSON.stringify(['typos', f.typos, kenoPedio(f.ifc) ? '' : f.ifc]);
  if (!kenoPedio(f.ifc)) return JSON.stringify(['ifc', f.ifc, epipedoStoixeiou(f)]);
  return null;
}

/** Τα στοιχεία με ίδιο κλειδί τύπου (kleidiTypou) με το `protypo` (feature)· [] αν δεν έχει ούτε `typos` ούτε `ifc`. */
export function omoiaStoixeia(feats, protypo) {
  const k = kleidiTypou(protypo);
  if (!k) return [];
  const ap = [];
  feats.forEach((s, i) => { if (kleidiTypou(s) === k) ap.push(i); });
  return ap;
}

/**
 * Νέο σύνολο επιλογής (κλειδιά, με σειρά): tropos = 'nea' (αντικατάσταση) · 'prosthesi' · 'afairesi' · 'enallagi'
 * (Ctrl+κλικ: ό,τι ήταν μέσα βγαίνει, τα άλλα μπαίνουν· αν ήταν μέσα το πρώτο, βγαίνει όλη η ομάδα του κλικ).
 */
export function syndyasmos(prin, nea, tropos = 'nea') {
  const s = tropos === 'nea' ? new Set() : new Set(prin);
  if (tropos === 'afairesi' || (tropos === 'enallagi' && nea.length && s.has(nea[0]))) nea.forEach(k => s.delete(k));
  else nea.forEach(k => s.add(k));
  return [...s];
}

/** Παράθυρο από αριστερά προς δεξιά = «window» (μόνο ό,τι είναι ολόκληρο μέσα)· από δεξιά προς αριστερά = «crossing». */
export const eidosParathyrou = (x0, x1) => (x1 >= x0 ? 'window' : 'crossing');

/** Το ορθογώνιο ανάμεσα σε δύο σημεία (x, y) → {x0, y0, x1, y1} με x0 ≤ x1, y0 ≤ y1. */
export const orthogonio = (a, b) => ({ x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) });

/** Οι 8 κορυφές ενός κουτιού bb = [minx, miny, minz, maxx, maxy, maxz]. */
export function koryfesKoutiou(bb) {
  const ap = [];
  for (const x of [bb[0], bb[3]]) for (const y of [bb[1], bb[4]]) for (const z of [bb[2], bb[5]]) ap.push([x, y, z]);
  return ap;
}

/**
 * Πιάνει το παράθυρο ένα στοιχείο; `simeia` = οι κορυφές του κουτιού του στην οθόνη ({x, y, mprosta}: mprosta = μπροστά
 * από την κάμερα). window: όλες οι κορυφές μπροστά και μέσα. crossing: το περίγραμμά τους τέμνει το παράθυρο· στοιχείο που
 * έχει κορυφές πίσω από την κάμερα (στέκεσαι μέσα του) δεν πιάνεται, όπως στο Navisworks.
 */
export function piasmenoApoParathyro(simeia, rect, eidos) {
  if (!simeia.length || !simeia.every(p => p.mprosta)) return false;
  const xs = simeia.map(p => p.x), ys = simeia.map(p => p.y);
  const b = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  if (eidos === 'window') return b.x0 >= rect.x0 && b.x1 <= rect.x1 && b.y0 >= rect.y0 && b.y1 <= rect.y1;
  return b.x0 <= rect.x1 && b.x1 >= rect.x0 && b.y0 <= rect.y1 && b.y1 >= rect.y0;
}

/**
 * ΘΕΜ-ΠΙΝΕΖΑ: πιάνει το παράθυρο της ΚΑΤΟΨΗΣ ένα στοιχείο; bb = [minx, miny, minz, maxx, maxy, maxz] του 3D
 * (x, ύψος, −y), rect = {x0, y0, x1, y1} σε συντεταγμένες κάτοψης (μ.). Η κάτοψη βλέπει από πάνω ό,τι αρχίζει κάτω από
 * το ύψος τομής (όπως apoKatopsi): στοιχείο που αρχίζει πάνω από αυτό (πρέκι, φωτιστικό οροφής) δεν πιάνεται.
 * window: ολόκληρο μέσα · crossing: τέμνει (ίδιοι κανόνες με το piasmenoApoParathyro του 3D).
 */
export function piasmenoStinKatopsi(bb, rect, eidos, ypsosTomis = Infinity) {
  if (!Array.isArray(bb) || bb.length < 6 || !bb.every(Number.isFinite) || !(bb[1] <= ypsosTomis + 1e-3)) return false;
  const b = { x0: bb[0], x1: bb[3], y0: -bb[5], y1: -bb[2] };
  if (eidos === 'window') return b.x0 >= rect.x0 && b.x1 <= rect.x1 && b.y0 >= rect.y0 && b.y1 <= rect.y1;
  return b.x0 <= rect.x1 && b.x1 >= rect.x0 && b.y0 <= rect.y1 && b.y1 >= rect.y0;
}

/** «3 επιλεγμένα» (μόνο όταν είναι πάνω από ένα). */
export const plithosEpilogis = n => (n > 1 ? `${n} επιλεγμένα` : '');

/**
 * Εμβαδά όψεων ανά στοιχείο: Map id → [−x,+x,−y,+y,−z,+z] σε m². Το εμβαδό κάθε τριγώνου προβάλλεται σε κάθε άξονα
 * (|n_i|/2, με το πρόσημο της φοράς του· κεκλιμένες όψεις μετρούν και στους δύο άξονες). Στο χώρο του κόσμου (`m` = matrixWorld.elements·
 * αν det(m)<0 η φορά αντιστρέφεται). Η φορά των τριγώνων μετρά: ανάποδη φορά = όψη προς την αντίθετη κατεύθυνση. `pos`/`fid`: attributes με getX/getY/getZ, `index`: {count,getX} ή null. Μία φορά στη φόρτωση.
 */
export function emvadaOpseon(pos, fid, index, m, ana = new Map()) {
  const nt = index ? index.count : pos.count;
  const pr = (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5])) < 0 ? -1 : 1;   // det(m)<0: καθρέφτης ⇒ αντίστροφη φορά
  const w = k => { const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
  for (let t = 0; t + 2 < nt; t += 3) {
    const ia = index ? index.getX(t) : t, A = w(ia), B = w(index ? index.getX(t + 1) : t + 1), C = w(index ? index.getX(t + 2) : t + 2);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ar = Math.hypot(...n) / 2; if (!(ar > 0)) continue;
    const id = Math.round(fid.getX(ia)), e = ana.get(id) || [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) { const ni = n[i] * pr; if (ni !== 0) e[2 * i + (ni > 0 ? 1 : 0)] += Math.abs(ni) / 2; }
    ana.set(id, e);
  }
  return ana;
}
