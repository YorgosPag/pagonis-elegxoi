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

/** Τα κάθετα που μένουν όταν ακυρωθούν τα αντίθετα ζεύγη (εσωτερική ραφή δύο κουτιών). */
function menounKatheta(katheta) {
  const menoun = [];
  for (const k of katheta) {
    const i = menoun.findIndex(m => dot(m, k) < ANTITHETA);
    if (i < 0) menoun.push(k); else menoun.splice(i, 1);
  }
  return menoun;
}

/**
 * Τα δύο κάθετα διανύσματα που ορίζουν το «περίγραμμα» μιας ακμής: οι δύο όψεις που τη μοιράζονται. Αν υπάρχει μία μόνο
 * (άκρο φύλλου, ή φύλλο με δύο όψεις) η ακμή είναι πάντα περίγραμμα: δεύτερο κάθετο [0, 0, 0].
 */
export function katheta2(katheta) {
  const m = menounKatheta(katheta);
  if (m.length < 2) return [(m[0] || katheta[0]).slice(), [0, 0, 0]];
  let j = 1; for (let i = 2; i < m.length; i++) if (dot(m[i], m[0]) < dot(m[j], m[0])) j = i;   // η πιο διαφορετική από την πρώτη
  return [m[0].slice(), m[j].slice()];
}

/**
 * Φαίνεται η ακμή ως περίγραμμα από τη διεύθυνση `pros` (προς την κάμερα); Όταν οι δύο όψεις της κοιτούν η μία προς και η άλλη
 * από την κάμερα. Ίδιος τύπος με το shader (ylika.js): το τεστ τον ελέγχει εδώ, το shader τον εφαρμόζει στη GPU.
 */
export function einaiPerigramma(k1, k2, pros) {
  if (!k2[0] && !k2[1] && !k2[2]) return true;
  return dot(k1, pros) * dot(k2, pros) <= 0;
}

/**
 * Είναι ακμή, με αυτά τα κάθετα διανύσματα των τριγώνων που την αγγίζουν; Δύο αντίθετα = εσωτερική ραφή δύο κουτιών, δεν μετρούν.
 * Αν δεν μένει τίποτα: άκρο φύλλου με δύο όψεις και χωρίς πάχος (ένας άξονας) → ναι, γωνία ανάμεσα σε κουτιά → όχι.
 */
export function einaiAkmi(katheta, orio) {
  const menoun = menounKatheta(katheta);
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

// Ίδια ευθεία = σχεδόν ίδια διεύθυνση και απόσταση ≤ 0,2 mm. Τα κουτιά (spatial hashing) βρίσκουν μόνο τους υποψήφιους· ελέγχονται
// και τα γειτονικά κουτιά όταν η τιμή πέφτει κοντά στο όριο (αλλιώς δύο κομμάτια της ίδιας ραφής, με διαφορά float, χωρίζονταν σε
// δύο ευθείες και η ραφή φαινόταν σαν ακμή: 3D-ΑΚΜΕΣ-01).
const VIMA_D = 0.01, ANOXI_D = 0.002, GONIA_EFTHEIAS = 1e-3;   // διεύθυνση: κουτιά 0,01, ίδια όταν διαφέρει < 1 mrad
const VIMA_O = 0.002, ANOXI_O = 0.0002;                         // θέση της ευθείας (μ.): κουτιά 2 mm, ίδια όταν απέχει ≤ 0,2 mm

/**
 * Βρίσκει στο `kouti` την πρώτη καταχώρηση που ταιριάζει με κάποιο από τα `x` (ψάχνει και τα γειτονικά κουτιά όταν η τιμή πέφτει
 * κοντά στο όριο)· αλλιώς τη βάζει στο κουτί του πρώτου.
 */
function vresHVale(kouti, arxi, x, vima, anoxi, tairiazei, nea) {
  const ep = anoxi / vima;
  let proto = null;
  for (const v of x) {
    const c0 = Math.floor(v[0] / vima), c1 = Math.floor(v[1] / vima), c2 = Math.floor(v[2] / vima), kl = `${arxi}${c0},${c1},${c2}`;
    if (proto === null) proto = kl;
    for (const y of kouti.get(kl) || []) if (tairiazei(y)) return y;
    const g = [c0, c1, c2].map((c, i) => { const r = v[i] / vima - c; return r < ep ? [c, c - 1] : r > 1 - ep ? [c, c + 1] : [c]; });
    if (g[0].length + g[1].length + g[2].length === 3) continue;   // μακριά από κάθε όριο: μόνο το δικό του κουτί
    for (const i of g[0]) for (const j of g[1]) for (const k of g[2]) {
      if (i === c0 && j === c1 && k === c2) continue;
      for (const y of kouti.get(`${arxi}${i},${j},${k}`) || []) if (tairiazei(y)) return y;
    }
  }
  const y = nea(), l = kouti.get(proto); if (l) l.push(y); else kouti.set(proto, [y]);
  return y;
}

/**
 * Οι πλευρές μαζεμένες ανά ευθεία: στοιχείο και διεύθυνση → ευθεία → [{t0, t1, k}], με t = θέση πάνω στην ευθεία. Όλες οι ευθείες
 * μιας διεύθυνσης έχουν το ίδιο διάνυσμα D (της πρώτης πλευράς): έτσι η θέση o και το t μετρούν το ίδιο για κάθε κομμάτι.
 */
function anaEftheia(plevres, thesi, fid) {
  const dieythynseis = new Map(), syn = Math.cos(GONIA_EFTHEIAS);
  for (const { a, b, k } of plevres) {
    const p = [thesi[a * 3], thesi[a * 3 + 1], thesi[a * 3 + 2]], q = [thesi[b * 3], thesi[b * 3 + 1], thesi[b * 3 + 2]];
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), kyrio = d.findIndex(x => Math.abs(x) > l * 0.5);
    const s = d[kyrio] < 0 ? -1 / l : 1 / l;   // πρόσημο: ο κύριος άξονας θετικός (μοναδιαίο ⇒ ένας άξονας ≥ 0,577)
    d[0] *= s; d[1] *= s; d[2] *= s;           // κοντά στο 0,5 δύο άξονες διεκδικούν: γι' αυτό ψάχνεται και το −d
    const omada = vresHVale(dieythynseis, `${fid[a]}|`, [d, d.map(x => -x)], VIMA_D, ANOXI_D, x => Math.abs(dot(x.D, d)) >= syn,
      () => ({ D: d, eftheies: new Map(), lista: [] }));
    const D = omada.D, tp = dot(p, D), tq = dot(q, D), o = [p[0] - tp * D[0], p[1] - tp * D[1], p[2] - tp * D[2]];
    const e = vresHVale(omada.eftheies, '', [o], VIMA_O, ANOXI_O, x => Math.hypot(x.o[0] - o[0], x.o[1] - o[1], x.o[2] - o[2]) <= ANOXI_O,
      () => { const n = { f: fid[a], d: D, o, tmimata: [], akmes: [] }; omada.lista.push(n); return n; });
    e.tmimata.push({ t0: Math.min(tp, tq), t1: Math.max(tp, tq), k });
  }
  return [...dieythynseis.values()].flat().map(x => x.lista);
}

/** Σε κάθε διάστημα της ευθείας μαζεύονται τα τρίγωνα που το αγγίζουν· διαδοχικά διαστήματα που είναι ακμή ενώνονται. */
function akmesEftheias(e, orio) {
  if (e.tmimata.length === 1) { const { t0, t1, k } = e.tmimata[0]; return einaiAkmi(k, orio) ? [[t0, t1, ...katheta2(k)]] : []; }
  const oria = e.tmimata.flatMap(x => [x.t0, x.t1]).sort((x, y) => x - y).filter((x, i, o) => !i || x - o[i - 1] > 1 / AKRIVEIA), ap = [];
  for (let i = 0; i + 1 < oria.length; i++) {
    const m = (oria[i] + oria[i + 1]) / 2, k = [];
    for (const x of e.tmimata) if (x.t0 < m && m < x.t1) k.push(...x.k);
    if (!k.length || !einaiAkmi(k, orio)) continue;
    if (ap.length && ap[ap.length - 1][1] === oria[i]) ap[ap.length - 1][1] = oria[i + 1]; else ap.push([oria[i], oria[i + 1], ...katheta2(k)]);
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

/** Μέγεθος κάθε στοιχείου (μ., διαγώνιος του κουτιού του), για να σβήνουν οι εσωτερικές ακμές των μικρών στην οθόνη. */
function megethosAnaStoixeio(thesi, fid) {
  const o = new Map();
  for (let i = 0; i < fid.length; i++) {
    let b = o.get(fid[i]); if (!b) o.set(fid[i], b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
    for (let k = 0; k < 3; k++) { const x = thesi[i * 3 + k]; if (x < b[k]) b[k] = x; if (x > b[k + 3]) b[k + 3] = x; }
  }
  for (const [f, b] of o) o.set(f, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]));
  return o;
}

const SYMPAN = 127;   // τα κάθετα αποθηκεύονται ως Int8 (κανονικοποιημένα στο shader): 4 byte ανά κορυφή, όχι 12
const ka4 = (k, p) => { for (let j = 0; j < 3; j++) p.push(Math.round(k[j] * SYMPAN)); p.push(0); };

/**
 * @param thesi   Float32Array: x, y, z ανά σημείο (μ.)
 * @param deiktes 3 δείκτες ανά τρίγωνο
 * @param fid     αριθμός στοιχείου ανά σημείο
 * @returns {{thesi: Float32Array, fid: Float32Array, pyknotita: Float32Array, megethos: Float32Array, k1: Int8Array, k2: Int8Array}}
 *   2 σημεία ανά ακμή· k1 / k2 = τα κάθετα των δύο όψεων (4 Int8 ανά σημείο, /127), megethos = μέγεθος στοιχείου (μ.)
 */
export function akmesStoixeion(thesi, deiktes, fid, gonia = GONIA_AKMIS) {
  const orio = Math.cos(gonia * Math.PI / 180), ap = { thesi: [], fid: [], pyknotita: [], megethos: [], k1: [], k2: [] }, meg = megethosAnaStoixeio(thesi, fid);
  for (const eftheies of anaEftheia(plevresTrigonon(thesi, deiktes, fid, orio), thesi, fid)) {
    for (const e of eftheies) e.akmes = akmesEftheias(e, orio);
    pyknotita(eftheies);
    for (const { f, d, o, akmes, pyknotita: p } of eftheies) for (const [t0, t1, n1, n2] of akmes) {
      for (const t of [t0, t1]) { ap.thesi.push(o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]); ka4(n1, ap.k1); ka4(n2, ap.k2); }
      ap.fid.push(f, f); ap.pyknotita.push(p, p); ap.megethos.push(meg.get(f), meg.get(f));
    }
  }
  return { thesi: Float32Array.from(ap.thesi), fid: Float32Array.from(ap.fid), pyknotita: Float32Array.from(ap.pyknotita),
    megethos: Float32Array.from(ap.megethos), k1: Int8Array.from(ap.k1), k2: Int8Array.from(ap.k2) };
}

const sygkrine = (a, b) => { for (let k = 0; k < 3; k++) if (a[k] !== b[k]) return a[k] - b[k]; return 0; };
export const ANOXI_KOINIS_AKMIS = 0.0005;   // μ.· δύο ακμές με άκρα πιο κοντά από 0,5 mm είναι η ίδια ακμή

/**
 * Ενώνει τις ακμές πολλών πλεγμάτων (αποτελέσματα του akmesStoixeion) σε ένα σύνολο, και κρατά ΜΙΑ ακμή εκεί που δύο διαφορετικά
 * στοιχεία έχουν την ίδια (εφάπτονται): αλλιώς, με antialiasing, δύο γραμμές στο ίδιο σημείο φαίνονται διπλάσιες.
 * Η ακμή κρατά και τα δύο στοιχεία (fid, fid2 + 1· 0 = κανένα): κρύβεται μόνο όταν είναι κρυμμένα ΚΑΙ τα δύο, και δείχνεται
 * επιλεγμένη όταν είναι επιλεγμένο ΟΠΟΙΟΔΗΠΟΤΕ (ylika.js). Ίδια ακμή του ΙΔΙΟΥ στοιχείου από δύο πλέγματα ενώνεται επίσης.
 * Δεν ενώνονται ακμές που ταιριάζουν μόνο εν μέρει (άλλο μήκος): μένουν και οι δύο.
 */
export function enoseAkmes(meri) {
  // Σημεία: spatial hashing. Κουτιά 4 × ανοχή· ένα σημείο ελέγχει και τα γειτονικά κουτιά μόνο στους άξονες όπου απέχει από το όριο
  // < ανοχή (αλλιώς δύο σημεία 0,1 mm εκατέρωθεν του ορίου δεν θα ταίριαζαν). Κάθε σημείο παίρνει το id του πρώτου σημείου που
  // καταχωρήθηκε σε απόσταση ≤ ανοχής. Αριθμητικά κλειδιά (σύγκρουση κλειδιού = απλώς περισσότεροι υποψήφιοι, ελέγχονται με την απόσταση).
  const KOUTI = ANOXI_KOINIS_AKMIS * 4, kouti = new Map(), px = [], py = [], pz = [], t2 = ANOXI_KOINIS_AKMIS * ANOXI_KOINIS_AKMIS;
  const klidi = (i, j, k) => (i * 73856093) ^ (j * 19349663) ^ (k * 83492791);
  const id = (x, y, z) => {
    const fx = x / KOUTI, fy = y / KOUTI, fz = z / KOUTI, cx = Math.floor(fx), cy = Math.floor(fy), cz = Math.floor(fz);
    const ex = ANOXI_KOINIS_AKMIS / KOUTI;
    const x0 = fx - cx < ex ? -1 : 0, x1 = cx + 1 - fx < ex ? 1 : 0, y0 = fy - cy < ex ? -1 : 0, y1 = cy + 1 - fy < ex ? 1 : 0, z0 = fz - cz < ex ? -1 : 0, z1 = cz + 1 - fz < ex ? 1 : 0;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) {
      const l = kouti.get(klidi(cx + i, cy + j, cz + k)); if (!l) continue;
      for (const s of l) if ((px[s] - x) ** 2 + (py[s] - y) ** 2 + (pz[s] - z) ** 2 <= t2) return s;
    }
    const s = px.push(x) - 1; py.push(y); pz.push(z);
    const kl = klidi(cx, cy, cz), l = kouti.get(kl); if (l) l.push(s); else kouti.set(kl, [s]);
    return s;
  };
  const fanera = new Map(), ap = [];
  for (const m of meri) for (let e = 0; e < m.fid.length; e += 2) {
    const a = id(m.thesi[e * 3], m.thesi[e * 3 + 1], m.thesi[e * 3 + 2]), b = id(m.thesi[e * 3 + 3], m.thesi[e * 3 + 4], m.thesi[e * 3 + 5]);
    const kleidi = a <= b ? `${a},${b}` : `${b},${a}`;
    const idio = fanera.get(kleidi);
    // Η ενωμένη ακμή κρατά τα k1/k2 του ΠΡΩΤΟΥ στοιχείου και το ΜΕΓΑΛΥΤΕΡΟ megethos (η εσωτερική ακμή δεν σβήνει νωρίτερα).
    if (idio) { if (idio.fid !== m.fid[e] && idio.fid2 === -1) idio.fid2 = m.fid[e]; idio.pykn = Math.min(idio.pykn, m.pyknotita[e]); idio.meg = Math.max(idio.meg, m.megethos[e]); continue; }
    const nea = { m, e, fid: m.fid[e], fid2: -1, pykn: m.pyknotita[e], meg: m.megethos[e] };
    fanera.set(kleidi, nea); ap.push(nea);
  }
  const n = ap.length, ex = { thesi: new Float32Array(n * 6), fid: new Float32Array(n * 2), fid2: new Float32Array(n * 2), pyknotita: new Float32Array(n * 2),
    megethos: new Float32Array(n * 2), k1: new Int8Array(n * 8), k2: new Int8Array(n * 8) };
  ap.forEach(({ m, e, fid, fid2, pykn, meg }, i) => {
    ex.thesi.set(m.thesi.subarray(e * 3, e * 3 + 6), i * 6);
    ex.k1.set(m.k1.subarray(e * 4, e * 4 + 8), i * 8); ex.k2.set(m.k2.subarray(e * 4, e * 4 + 8), i * 8);
    for (let j = 0; j < 2; j++) { ex.fid[i * 2 + j] = fid; ex.fid2[i * 2 + j] = fid2 + 1; ex.pyknotita[i * 2 + j] = pykn; ex.megethos[i * 2 + j] = meg; }
  });
  return ex;
}
