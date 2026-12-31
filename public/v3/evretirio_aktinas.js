// Ευρετήριο ακτίνας (3D-ΕΛΑΦ-02, ADR-0036): «κουτί, αρχή, πλήθος» ανά στοιχείο, για ποντίκι, κλικ, αρχή περιστροφής, ροδέλα και μέτρηση.
// Κάθε πλέγμα απλώνεται σε όλο τον όροφο, άρα το κουτί του δεν κόβει τίποτα και η ακτίνα δοκίμαζε κάθε τρίγωνό του. Τα τρίγωνα
// ενός στοιχείου όμως είναι συνεχόμενα στους δείκτες: κρατάμε ένα κουτί για κάθε συνεχόμενη ομάδα και δοκιμάζουμε μόνο τις ομάδες
// που το κουτί τους το περνά η ακτίνα.
//
// Το αποτέλεσμα μένει ΑΚΡΙΒΩΣ το ίδιο: τα τρίγωνα τα δοκιμάζει ο ίδιος ο κώδικας του three.js (Mesh._computeIntersections), με τη
// σειρά που είχαν, σε κομμάτια (drawRange) αντί για όλα μαζί. Το κουτί μόνο αποκλείει, και είναι πάντα λίγο μεγαλύτερο.
// Ό,τι δεν ταιριάζει (στοίβα InstancedMesh, πολλά υλικά, morph, ξένο drawRange, άλλο three.js) πάει από τον παλιό δρόμο.
import * as THREE from 'three';

/** Τιμές (ADR-0003). */
export const PROEPILOGES_EVRETIRIOU = Object.freeze({
  anoxiKoutiou: 1e-5,        // το κουτί μεγαλώνει κατά τόσο μέρος του μεγέθους του πλέγματος: στρογγύλευση, ποτέ χαμένο τρίγωνο. Χωρίς εξωτερική πηγή
  elaxistaTrigwna: 4,        // κάτω από τόσα τρίγωνα ανά ομάδα κατά μέσο όρο το ευρετήριο δεν κερδίζει: παλιός δρόμος. Χωρίς εξωτερική πηγή
});

const palios = THREE.Mesh.prototype._computeIntersections;
const EVRETIRIA = new WeakMap();   // γεωμετρία → ευρετήριο
const ekdosi = a => (a ? (a.isInterleavedBufferAttribute ? a.data.version : a.version) : 0);

/** Ισχύει ακόμη; Η ομαλή σκίαση βάζει νέα χαρακτηριστικά και δείκτες· η κίνηση φύλλου ή ρολού ανεβάζει την έκδοση των θέσεων. */
const isxyei = (e, g) => e && e.pos === g.getAttribute('position') && e.index === g.index && e.fid === fidTou(g) && e.ekdosiPos === ekdosi(e.pos) && e.ekdosiIndex === ekdosi(e.index);
const fidTou = g => g.getAttribute('fid') || g.getAttribute('_feature_id_0');

/**
 * Το ευρετήριο μιας γεωμετρίας: {n ομάδες, arxi, plithos (σε δείκτες, όπως το drawRange), koutia: 6 ανά ομάδα, olo: όλου (τοπικές συντεταγμένες)}.
 * Στοιχείο με τρίγωνα σε δύο μέρη έχει δύο ομάδες. Χτίζεται μία φορά και ξαναχτίζεται μόνο όταν αλλάξει η γεωμετρία.
 */
export function evretirio(g, P = PROEPILOGES_EVRETIRIOU) {
  const palio = EVRETIRIA.get(g);
  if (isxyei(palio, g)) return palio;
  const pos = g.getAttribute('position'), fid = fidTou(g), index = g.index, ix = index?.array ?? null;
  const n = Math.floor((ix ? index.count : pos.count) / 3), arxi = [], koutia = [];
  // Οι θέσεις μία φορά ανά κορυφή (GLB: κβαντισμένες, διαπλεκόμενες)
  const X = new Float64Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { X[i * 3] = pos.getX(i); X[i * 3 + 1] = pos.getY(i); X[i * 3 + 2] = pos.getZ(i); }
  let trexon = NaN, b = -6, megethos = 0;
  for (let t = 0; t < n; t++) {
    const f = fid ? fid.getX(ix ? ix[t * 3] : t * 3) : 0;
    if (f !== trexon) { trexon = f; arxi.push(t * 3); b = koutia.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity) - 6; }
    for (let k = 0; k < 3; k++) {
      const v = (ix ? ix[t * 3 + k] : t * 3 + k) * 3;
      for (let a = 0; a < 3; a++) { const x = X[v + a]; if (x < koutia[b + a]) koutia[b + a] = x; if (x > koutia[b + 3 + a]) koutia[b + 3 + a] = x; }
    }
  }
  const olo = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  koutia.forEach((x, i) => { const a = i % 6; if (Math.abs(x) > megethos) megethos = Math.abs(x); olo[a] = a < 3 ? Math.min(olo[a], x) : Math.max(olo[a], x); });
  const d = megethos * P.anoxiKoutiou + 1e-12;
  const e = {
    pos, fid, index, ekdosiPos: ekdosi(pos), ekdosiIndex: ekdosi(index), n: arxi.length, trigwna: n,
    arxi: Uint32Array.from(arxi), plithos: Uint32Array.from(arxi, (x, i) => (arxi[i + 1] ?? n * 3) - x),
    koutia: Float64Array.from(koutia, (x, i) => (i % 6 < 3 ? x - d : x + d)), olo: Float64Array.from(olo, (x, i) => (i < 3 ? x - d : x + d)),
  };
  EVRETIRIA.set(g, e);
  return e;
}

/** Το ευρετήριο αν υπάρχει και ισχύει, αλλιώς null: δεν χτίζει τίποτα μέσα σε καρέ. */
export function etoimoEvretirio(g) { const e = EVRETIRIA.get(g); return isxyei(e, g) ? e : null; }

/** Οι ομάδες που το κουτί τους περνά η ακτίνα (τοπικές συντεταγμένες), με τη σειρά τους: f(αριθμός ομάδας). */
export function omadesAktinas(e, { origin, direction }, f) {
  const o = [origin.x, origin.y, origin.z], d = [direction.x, direction.y, direction.z], K = e.koutia;
  epomeni: for (let i = 0, b = 0; i < e.n; i++, b += 6) {
    let apo = 0, eos = Infinity;
    for (let a = 0; a < 3; a++) {
      if (d[a] === 0) { if (o[a] < K[b + a] || o[a] > K[b + 3 + a]) continue epomeni; continue; }
      const t1 = (K[b + a] - o[a]) / d[a], t2 = (K[b + 3 + a] - o[a]) / d[a];
      apo = Math.max(apo, Math.min(t1, t2)); eos = Math.min(eos, Math.max(t1, t2));
      if (apo > eos) continue epomeni;
    }
    f(i);
  }
}

const aplo = o => !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && !Array.isArray(o.material) && !o.geometry.morphAttributes.position;

/**
 * Βάζει το ευρετήριο σε ένα πλέγμα: από εδώ και πέρα κάθε THREE.Raycaster πάνω του δοκιμάζει μόνο τις κοντινές ομάδες.
 * metritis (προαιρετικό, για μέτρηση): {trigwna} αυξάνει όσα τρίγωνα δοκιμάστηκαν. → false αν το πλέγμα έμεινε στον παλιό δρόμο.
 */
export function valeEvretirio(o, P = PROEPILOGES_EVRETIRIOU, metritis = null) {
  if (typeof palios !== 'function' || !aplo(o)) return false;
  o._computeIntersections = function (raycaster, xtypimata, topiki) {
    const g = this.geometry, r = g.drawRange;
    if (!aplo(this) || r.start !== 0 || r.count !== Infinity) return palios.call(this, raycaster, xtypimata, topiki);
    const e = evretirio(g, P);
    if (e.trigwna < e.n * P.elaxistaTrigwna) { if (metritis) metritis.trigwna += e.trigwna; return palios.call(this, raycaster, xtypimata, topiki); }
    try {
      omadesAktinas(e, topiki, i => {
        r.start = e.arxi[i]; r.count = e.plithos[i];
        if (metritis) metritis.trigwna += r.count / 3;
        palios.call(this, raycaster, xtypimata, topiki);
      });
    } finally { r.start = 0; r.count = Infinity; }
  };
  return true;
}

/** Χτίζει τα ευρετήρια ενός ορόφου σε αδρανή διαστήματα, ένα πλέγμα τη φορά: το πρώτο κλικ δεν τα περιμένει. idle(f): πότε. */
export function proetoimaseEvretiria(plegmata, idle, zei = () => true) {
  const oura = plegmata.filter(aplo);
  const vima = () => { const o = oura.shift(); if (!o || !zei()) return; if (o.geometry.getAttribute('position')) evretirio(o.geometry); idle(vima); };
  if (oura.length) idle(vima);
}
