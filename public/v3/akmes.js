// Πραγματικές ακμές στοιχείων (3D-ΠΡΟΒ 2), χωρίς three.js και χωρίς DOM. Όχι οι πλευρές όλων των τριγώνων, μόνο όσες χωρίζουν
// όψεις με γωνία πάνω από το όριο, ή είναι άκρο ανοιχτού κελύφους. Κάθε στοιχείο χωριστά: δύο στοιχεία που εφάπτονται κρατούν
// και τα δύο τις ακμές τους (το EdgesGeometry του three.js θα τις ένωνε). Μέσα στο ΙΔΙΟ στοιχείο οι ραφές δεν είναι ακμές:
// ένα δάπεδο του IFC είναι δεκάδες κουτιά κολλητά το ένα στο άλλο, με πλευρές που πατούν μόνο εν μέρει η μία στην άλλη.

export const GONIA_AKMIS = 20;    // μοίρες· κάτω από αυτήν οι όψεις θεωρούνται μία καμπύλη επιφάνεια
export const PYKNOTITA_MAX = 0.5; // μ.· πιο αραιές παράλληλες ακμές δεν ξεθωριάζουν ποτέ
const AKRIVEIA = 1e4;             // σημεία πιο κοντά από ~0,1 mm = το ίδιο σημείο
const ANTITHETA = -0.999;

/** Ίδιο σημείο του ίδιου στοιχείου → ένας αριθμός (πίνακας κατακερματισμού με ανοιχτή διεύθυνση: χωρίς κείμενα, για ταχύτητα). */
function enoseSimeia(thesi, fid) {
  const n = fid.length, q = new Int32Array(n * 3), ena = new Int32Array(n);
  let m = 16; while (m < n * 2) m *= 2;
  const pinakas = new Int32Array(m).fill(-1);
  for (let i = 0; i < n * 3; i++) q[i] = Math.round(thesi[i] * AKRIVEIA);
  for (let i = 0; i < n; i++) {
    const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2], f = fid[i];
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(f, 2654435761);
    h = (h ^ (h >>> 15)) & (m - 1);
    for (;;) {
      const j = pinakas[h];
      if (j < 0) { pinakas[h] = i; ena[i] = i; break; }
      if (q[j * 3] === x && q[j * 3 + 1] === y && q[j * 3 + 2] === z && fid[j] === f) { ena[i] = j; break; }
      h = (h + 1) & (m - 1);
    }
  }
  return ena;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Είναι ακμή, με αυτά τα κάθετα διανύσματα των τριγώνων που την αγγίζουν; Δύο αντίθετα = εσωτερική ραφή δύο κουτιών, δεν μετρούν.
 * Αν δεν μένει τίποτα: άκρο φύλλου με δύο όψεις και χωρίς πάχος (ένας άξονας) → ναι, γωνία ανάμεσα σε κουτιά → όχι.
 */
export function einaiAkmi(katheta, orio) {
  const menoun = [];
  for (const k of katheta) {
    const i = menoun.findIndex(m => dot(m, k) < ANTITHETA);
    if (i < 0) menoun.push(k); else menoun.splice(i, 1);
  }
  if (!menoun.length) return katheta.every(k => Math.abs(dot(k, katheta[0])) > -ANTITHETA);
  return menoun.length === 1 || menoun.some(m => dot(m, menoun[0]) < orio);
}

/** Οι πλευρές των τριγώνων, με τα κάθετα διανύσματα όσων τριγώνων τις έχουν· χωρίς τις προφανείς (δύο συνεπίπεδα τρίγωνα). */
function plevresTrigonon(thesi, deiktes, fid, orio) {
  const n = fid.length, ena = enoseSimeia(thesi, fid), ana = new Map();
  for (let t = 0; t + 2 < deiktes.length; t += 3) {
    const v = [ena[deiktes[t]], ena[deiktes[t + 1]], ena[deiktes[t + 2]]];
    if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue;
    const p = v[0] * 3, r = v[1] * 3, s = v[2] * 3;
    const ux = thesi[r] - thesi[p], uy = thesi[r + 1] - thesi[p + 1], uz = thesi[r + 2] - thesi[p + 2];
    const wx = thesi[s] - thesi[p], wy = thesi[s + 1] - thesi[p + 1], wz = thesi[s + 2] - thesi[p + 2];
    const k = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(...k);
    if (l < 1e-12) continue;   // εκφυλισμένο τρίγωνο
    k[0] /= l; k[1] /= l; k[2] /= l;
    for (let j = 0; j < 3; j++) {
      const a = v[j], b = v[(j + 1) % 3], kl = a < b ? a * n + b : b * n + a, e = ana.get(kl);
      if (e) e.k.push(k); else ana.set(kl, { a, b, k: [k] });
    }
  }
  return [...ana.values()].filter(e => e.k.length !== 2 || dot(e.k[0], e.k[1]) < orio);
}

/** Οι πλευρές μαζεμένες ανά ευθεία: στοιχείο → διεύθυνση → ευθεία → [{t0, t1, k}], με t = θέση πάνω στην ευθεία. */
function anaEftheia(plevres, thesi, fid) {
  const kvanto = x => Math.floor((x + 0.000237) * 1000), ana = new Map();   // μετατόπιση: οι διαστάσεις πέφτουν σε 0,5 mm, όχι στο όριο
  for (const { a, b, k } of plevres) {
    const p = [thesi[a * 3], thesi[a * 3 + 1], thesi[a * 3 + 2]], d = [thesi[b * 3] - p[0], thesi[b * 3 + 1] - p[1], thesi[b * 3 + 2] - p[2]];
    const l = Math.hypot(...d), kyrio = d.findIndex(x => Math.abs(x) > l * 1e-3), s = d[kyrio] < 0 ? -1 / l : 1 / l;
    d[0] *= s; d[1] *= s; d[2] *= s;
    const t = dot(p, d), o = [p[0] - t * d[0], p[1] - t * d[1], p[2] - t * d[2]], tb = t + (s < 0 ? -l : l);
    const kd = `${fid[a]}|${kvanto(d[0])},${kvanto(d[1])},${kvanto(d[2])}`, ko = `${kvanto(o[0])},${kvanto(o[1])},${kvanto(o[2])}`;
    let dieythynsi = ana.get(kd); if (!dieythynsi) ana.set(kd, dieythynsi = new Map());
    let e = dieythynsi.get(ko); if (!e) dieythynsi.set(ko, e = { f: fid[a], d, o, tmimata: [], akmes: [] });
    e.tmimata.push({ t0: Math.min(t, tb), t1: Math.max(t, tb), k });
  }
  return ana;
}

/** Σε κάθε διάστημα της ευθείας μαζεύονται τα τρίγωνα που το αγγίζουν· διαδοχικά διαστήματα που είναι ακμή ενώνονται. */
function akmesEftheias(e, orio) {
  if (e.tmimata.length === 1) { const { t0, t1, k } = e.tmimata[0]; return einaiAkmi(k, orio) ? [[t0, t1]] : []; }
  const oria = e.tmimata.flatMap(x => [x.t0, x.t1]).sort((x, y) => x - y).filter((x, i, o) => !i || x - o[i - 1] > 1 / AKRIVEIA), ap = [];
  for (let i = 0; i + 1 < oria.length; i++) {
    const m = (oria[i] + oria[i + 1]) / 2, k = [];
    for (const x of e.tmimata) if (x.t0 < m && m < x.t1) k.push(...x.k);
    if (!k.length || !einaiAkmi(k, orio)) continue;
    if (ap.length && ap[ap.length - 1][1] === oria[i]) ap[ap.length - 1][1] = oria[i + 1]; else ap.push([oria[i], oria[i + 1]]);
  }
  return ap;
}

/**
 * Πόσο πυκνές είναι οι ακμές γύρω από μια ευθεία: απόσταση (μ.) από τη ΔΕΥΤΕΡΗ πιο κοντινή παράλληλη του ίδιου στοιχείου
 * (η πρώτη είναι συνήθως το πάχος του: μια λεπτή πλάκα δεν είναι πυκνή, μια σειρά από κάγκελα είναι).
 */
function pyknotita(eftheies) {
  const l = eftheies.filter(e => e.akmes.length), ax = [0, 1, 2].map(a => Math.max(...l.map(e => e.o[a])) - Math.min(...l.map(e => e.o[a])));
  const a = ax.indexOf(Math.max(...ax));
  l.sort((x, y) => x.o[a] - y.o[a]);
  l.forEach((e, i) => {
    let d1 = PYKNOTITA_MAX, d2 = PYKNOTITA_MAX;
    for (const vima of [-1, 1]) for (let j = i + vima; j >= 0 && j < l.length; j += vima) {
      if (Math.abs(l[j].o[a] - e.o[a]) >= d2) break;
      const d = Math.hypot(l[j].o[0] - e.o[0], l[j].o[1] - e.o[1], l[j].o[2] - e.o[2]);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    e.pyknotita = d2;
  });
}

/**
 * @param thesi   Float32Array: x, y, z ανά σημείο (μ.)
 * @param deiktes 3 δείκτες ανά τρίγωνο
 * @param fid     αριθμός στοιχείου ανά σημείο
 * @returns {{thesi: Float32Array, fid: Float32Array, pyknotita: Float32Array}} 2 σημεία ανά ακμή
 */
export function akmesStoixeion(thesi, deiktes, fid, gonia = GONIA_AKMIS) {
  const orio = Math.cos(gonia * Math.PI / 180), ap = { thesi: [], fid: [], pyknotita: [] };
  for (const dieythynsi of anaEftheia(plevresTrigonon(thesi, deiktes, fid, orio), thesi, fid).values()) {
    const eftheies = [...dieythynsi.values()];
    for (const e of eftheies) e.akmes = akmesEftheias(e, orio);
    pyknotita(eftheies);
    for (const { f, d, o, akmes, pyknotita: p } of eftheies) for (const [t0, t1] of akmes) {
      for (const t of [t0, t1]) ap.thesi.push(o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]);
      ap.fid.push(f, f); ap.pyknotita.push(p, p);
    }
  }
  return { thesi: Float32Array.from(ap.thesi), fid: Float32Array.from(ap.fid), pyknotita: Float32Array.from(ap.pyknotita) };
}
