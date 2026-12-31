// ΤΟΜΗ-ISO-01: η κομμένη ακμή ενός στοιχείου, από τη γεωμετρία του (χωρίς three.js και χωρίς DOM, ελέγχεται στη node).
// Όπως οι μεγάλοι viewers (xeokit «capMaterial», That Open «ClipEdges / ClipStyler», Navisworks «Capping»): τομή του επιπέδου με
// τα τρίγωνα του στοιχείου → ευθύγραμμα τμήματα → βρόχοι. Με τους βρόχους:
//   · περίγραμμα: πλατιά γραμμή σε κάθε κομμένο στοιχείο, «εξαιρετικά πλατιά» αφού στο 3D δεν βάζουμε διαγράμμιση (ISO 128-23),
//     τουλάχιστον διπλάσια από τις ακμές του μοντέλου (ISO 128-24: λεπτή προς πλατιά 1:2)·
//   · γέμισμα των ανοιχτών πλεγμάτων (π.χ. πλάκα εξώστη χωρίς κάτω όψη στο GLB): όπου οι βρόχοι κλείνουν, πολύγωνο με τρύπες.
// Τα κλειστά στερεά γεμίζουν με το stencil του gemisma.js· εδώ μόνο η γεωμετρία.

import '../pinakas_sxedion.js';

/** CSS px, από τον έναν πίνακα (ADR-0037). Οι ακμές του μοντέλου είναι 1 px (ylika.js)· το περίγραμμα της τομής τουλάχιστον 2× (ISO 128-23 / -24). */
export const { akmes: PLATOS_AKMON, perigramma: PLATOS_PERIGRAMMATOS } = globalThis.PINAKAS_SXEDION.grammes.tomi_3d;
/** μ.· άκρα πιο κοντά από 0,5 mm = το ίδιο σημείο (όπως akmes.ANOXI_KOINIS_AKMIS). */
export const ANOXI_VROXOU = 0.0005;
/** μ.· στοιχείο με μικρότερη διάσταση κάτω από αυτό είναι φύλλο (π.χ. μεμβράνη), όχι όγκος: δεν «γεμίζει» το εσωτερικό του. */
export const ELAXISTO_PAXOS = 0.005;
/** μ.· σημείο σε απόσταση έως τόσο από το επίπεδο θεωρείται πάνω του. */
const EPSILON = 1e-7;

const apostasi = (thesi, i, n, c) => n.x * thesi[i * 3] + n.y * thesi[i * 3 + 1] + n.z * thesi[i * 3 + 2] + c;

/**
 * Τα τμήματα της τομής ενός επιπέδου (THREE.Plane ή {normal: {x, y, z}, constant}) με τρίγωνα.
 * thesi: x, y, z ανά σημείο (κόσμος) · trigona: 3 δείκτες σημείων ανά τρίγωνο. Επιστρέφει [x0, y0, z0, x1, y1, z1, …].
 * Κανόνας χωρίς διπλά: σημείο ΠΑΝΩ στο επίπεδο μετρά ως «θετικό». Έτσι μια ακμή που πέφτει στο επίπεδο δίνει ΕΝΑ τμήμα (από το
 * τρίγωνο της αρνητικής πλευράς), και ένα τρίγωνο μέσα στο επίπεδο κανένα: οι βρόχοι κλείνουν και όταν το επίπεδο περνά από όψη.
 * Το σημείο τομής υπολογίζεται πάντα από το αρνητικό προς το θετικό άκρο: δύο τρίγωνα που μοιράζονται ακμή δίνουν ΑΚΡΙΒΩΣ το ίδιο.
 */
export function tomiEpipedou(thesi, trigona, epipedo) {
  const n = epipedo.normal, c = epipedo.constant, out = [];
  const d = [0, 0, 0], v = [0, 0, 0], p = [];
  for (let t = 0; t + 2 < trigona.length; t += 3) {
    let arn = 0;
    for (let k = 0; k < 3; k++) {
      v[k] = trigona[t + k];
      const x = apostasi(thesi, v[k], n, c);
      d[k] = Math.abs(x) <= EPSILON ? 0 : x;
      if (d[k] < 0) arn++;
    }
    if (arn === 0 || arn === 3) continue;
    p.length = 0;
    for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      if ((d[k] < 0) === (d[k2] < 0)) continue;
      const [a, b, da, db] = d[k] < 0 ? [v[k], v[k2], d[k], d[k2]] : [v[k2], v[k], d[k2], d[k]];   // a αρνητικό, b θετικό
      const s = da / (da - db);
      for (let i = 0; i < 3; i++) p.push(thesi[a * 3 + i] + s * (thesi[b * 3 + i] - thesi[a * 3 + i]));
    }
    if (p.length !== 6) continue;
    if (Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]) < EPSILON) continue;
    out.push(...p);
  }
  return out;
}

/**
 * Τα τμήματα σε βρόχους: [{simeia: [[x, y, z], …], kleistos}]. Το κλειστό βρόχο δεν επαναλαμβάνει το πρώτο σημείο στο τέλος.
 * Χωρίς φορά: ανάποδα τρίγωνα (καθρεφτισμένα κομμάτια του IFC) δεν σπάνε τον βρόχο. Διπλά τμήματα (όψεις δύο φορές) μετρούν μία.
 */
export function syndeseVroxous(tmimata, anoxi = ANOXI_VROXOU) {
  const kombos = new Map(), simeia = [], akmes = [], idia = new Set();
  const kleidi = (x, y, z) => `${Math.round(x / anoxi)},${Math.round(y / anoxi)},${Math.round(z / anoxi)}`;
  const vres = (x, y, z) => {
    const k = kleidi(x, y, z);
    let i = kombos.get(k);
    if (i === undefined) { i = simeia.length; kombos.set(k, i); simeia.push({ p: [x, y, z], akmes: [] }); }
    return i;
  };
  for (let i = 0; i + 5 < tmimata.length; i += 6) {
    const a = vres(tmimata[i], tmimata[i + 1], tmimata[i + 2]), b = vres(tmimata[i + 3], tmimata[i + 4], tmimata[i + 5]);
    if (a === b) continue;
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (idia.has(k)) continue;
    idia.add(k);
    const e = akmes.length;
    akmes.push({ a, b, xrisi: false });
    simeia[a].akmes.push(e); simeia[b].akmes.push(e);
  }
  /** Από τον κόμβο `apo`, όσο βρίσκει αχρησιμοποίητο τμήμα ή ώσπου να φτάσει στο `stasi`. */
  const perpata = (apo, stasi) => {
    const dromos = [];
    let i = apo;
    for (;;) {
      const e = simeia[i].akmes.find(x => !akmes[x].xrisi);
      if (e === undefined) return dromos;
      akmes[e].xrisi = true;
      i = akmes[e].a === i ? akmes[e].b : akmes[e].a;
      dromos.push(i);
      if (i === stasi) return dromos;
    }
  };
  const vroxoi = [];
  for (const e of akmes) {
    if (e.xrisi) continue;
    e.xrisi = true;
    const mprosta = perpata(e.b, e.a);
    let kleistos = mprosta.at(-1) === e.a;
    let seira = [e.a, e.b, ...mprosta];
    if (kleistos) seira.pop();
    else seira = [...perpata(e.a, -1).reverse(), ...seira];
    if (!kleistos && seira.length > 3 && seira[0] === seira.at(-1)) { seira.pop(); kleistos = true; }
    const p = euthygramma(seira.map(i => simeia[i].p), kleistos, anoxi);
    vroxoi.push({ simeia: p, kleistos: kleistos && p.length >= 3 });
  }
  return vroxoi;
}

/** Απόσταση του q από την ευθεία a–b. */
function apoEftheia(q, a, b) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], m = Math.hypot(...u);
  if (m === 0) return Math.hypot(...w);
  return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / m;
}

/**
 * Χωρίς ενδιάμεσα σημεία στην ίδια ευθεία (οι διαγώνιοι των τριγώνων μιας όψης κόβουν την πλευρά σε κομμάτια): λιγότερα
 * τμήματα για το περίγραμμα και καθαρή τριγωνοποίηση του γεμίσματος. Τα άκρα ανοιχτού βρόχου μένουν.
 */
export function euthygramma(simeia, kleistos, anoxi = ANOXI_VROXOU) {
  const p = simeia.slice();
  for (let allagi = true; allagi && p.length > 2;) {
    allagi = false;
    for (let i = kleistos ? 0 : 1; i < (kleistos ? p.length : p.length - 1) && p.length > (kleistos ? 3 : 2); i++) {
      const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length];
      if (apoEftheia(p[i], a, b) <= anoxi) { p.splice(i, 1); i--; allagi = true; }
    }
  }
  return p;
}

/** Ορθοκανονική βάση (u, v) του επιπέδου με κάθετο n: για την προβολή των βρόχων στο 2D. */
export function vasiEpipedou(n) {
  const ax = Math.abs(n.x) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [n.y * ax[2] - n.z * ax[1], n.z * ax[0] - n.x * ax[2], n.x * ax[1] - n.y * ax[0]];
  const m = Math.hypot(...u); u = u.map(x => x / m);
  const v = [n.y * u[2] - n.z * u[1], n.z * u[0] - n.x * u[2], n.x * u[1] - n.y * u[0]];
  return { u, v };
}

/** Τα σημεία [x, y, z] στο 2D του επιπέδου: [[s, t], …]. */
export function provoli2d(simeia, n) {
  const { u, v } = vasiEpipedou(n);
  return simeia.map(p => [p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2]]);
}

/** Προσημασμένο εμβαδό πολυγώνου 2D (θετικό = αριστερόστροφο). */
export function emvado2d(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
  return s / 2;
}

/** Σημείο μέσα σε πολύγωνο (ζυγός / μονός αριθμός τομών). */
export function mesa2d(q, p) {
  let mesa = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) mesa = !mesa;
  }
  return mesa;
}

/**
 * Κλειστοί βρόχοι 2D → πολύγωνα με τρύπες: [{exo: i, trypes: [j, …]}]. Βάθος = σε πόσους άλλους βρόχους βρίσκεται·
 * ζυγό = περίγραμμα, μονό = τρύπα του μικρότερου βρόχου που την περιέχει (κολόνα με κενό, πλάκα με φωταγωγό).
 */
export function omadesVroxon(vroxoi2d) {
  const emv = vroxoi2d.map(p => Math.abs(emvado2d(p)));
  const periexoun = vroxoi2d.map((p, i) => vroxoi2d.map((_, j) => j).filter(j => j !== i && emv[j] > emv[i] && mesa2d(p[0], vroxoi2d[j])));
  const omades = new Map();
  vroxoi2d.forEach((_, i) => { if (periexoun[i].length % 2 === 0) omades.set(i, { exo: i, trypes: [] }); });
  vroxoi2d.forEach((_, i) => {
    if (periexoun[i].length % 2 === 0) return;
    const goneas = periexoun[i].filter(j => periexoun[j].length === periexoun[i].length - 1).sort((a, b) => emv[a] - emv[b])[0];
    omades.get(goneas)?.trypes.push(i);
  });
  return [...omades.values()];
}

/** Όγκος ή φύλλο; Από το κουτί του στοιχείου [x0, y0, z0, x1, y1, z1] (ή {min, max}). */
export function einaiOgkos(bb) {
  if (!bb) return false;
  const [a, b] = Array.isArray(bb) ? [bb.slice(0, 3), bb.slice(3)] : [[bb.min.x, bb.min.y, bb.min.z], [bb.max.x, bb.max.y, bb.max.z]];
  return Math.min(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > ELAXISTO_PAXOS;
}
