// ΡΟΛΟ-ΠΑΡ-02: τα κουτιά των στοιχείων στην ΤΡΕΧΟΥΣΑ θέση τους, από μία πηγή για τομή, επιλογή, εστίαση και κουτί τομής.
// Το `bb` του μοντέλου (GLB) γράφεται μία φορά, για τη θέση στο IFC. Δεν αρκεί σε δύο περιπτώσεις:
//   · στοίβα ρολού (rolo_parametriko.js): το στοιχείο της μπορεί να είναι το πρώτο φυλλαράκι, με κουτί μόνο για αυτό,
//     ενώ τα υπόλοιπα φυλλαράκια δεν έχουν πια δικά τους τρίγωνα·
//   · στοιχείο που κινήθηκε (arthroseis.js, έκδοση κίνησης του πλέγματος).
// Μόνο για αυτά το κουτί βγαίνει από τα τρίγωνα που σχεδιάζονται τώρα. Για όλα τα άλλα επιστρέφεται το ίδιο το `bb`.
// Μορφή κουτιού: [minx, miny, minz, maxx, maxy, maxz], μέτρα, άξονες του 3D (Y πάνω).
import * as THREE from 'three';
import { ekdosiKinisis, ekdosiOrofou } from './arthroseis.js';
import { enosi, koutiModelou, stoivaTou } from './koutia_modelou.js';
import { simeiaKosmou } from './ylika.js';

const ANOXI_KOUTIOU = 0.001;   // μ.· μικρότερη διαφορά από το bb είναι στρογγύλευση, όχι κίνηση
const OROFOI = new WeakMap();  // rec → {kleidi, koutia}
const PLEGMATA = new WeakMap();   // πλέγμα → {ekdosi, koutia: Map id → κουτί}: μετά από κίνηση ξαναμετριέται μόνο ό,τι κινήθηκε

const idio = (a, b) => [0, 3].every(k => Math.hypot(a[k] - b[k], a[k + 1] - b[k + 1], a[k + 2] - b[k + 2]) <= ANOXI_KOUTIOU);

/** Κουτί → Box3 (κενό αν λείπει). */
export const seBox3 = b => (b ? new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])) : new THREE.Box3());

/** Τα κουτιά των στοιχείων ενός πλέγματος, από τα τρίγωνα που σχεδιάζει τώρα. */
function koutiaPlegmatos(o) {
  const ekdosi = ekdosiKinisis(o), palio = PLEGMATA.get(o);
  if (palio?.ekdosi === ekdosi) return palio.koutia;
  const { thesi, fid, deiktes } = simeiaKosmou(o), koutia = new Map();
  for (const i of deiktes) {
    let b = koutia.get(fid[i]);
    if (!b) koutia.set(fid[i], b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
    for (let k = 0; k < 3; k++) { const x = thesi[i * 3 + k]; if (x < b[k]) b[k] = x; if (x > b[k + 3]) b[k + 3] = x; }
  }
  PLEGMATA.set(o, { ekdosi, koutia });
  return koutia;
}

/**
 * Τα κουτιά όλων των στοιχείων του ορόφου τώρα (θέση = index στο feats). null = το στοιχείο δεν έχει κουτί ή δεν σχεδιάζεται
 * τίποτα από αυτό (ρολό εντελώς ανοιχτό, φυλλαράκι που το σχεδιάζει η στοίβα).
 */
export function koutiaOrofou(rec) {
  if (rec?.koutia) return rec.koutia();   // ΜΕΛ-ΕΠΙΛ-02: οι στρώσεις της μελέτης μετρούν τα δικά τους (eggrafi_stroseon.js)
  const feats = rec?.feats || [], meshes = rec?.meshes || [];
  const kleidi = [feats, feats.length, meshes.length, rec?.rola, ekdosiOrofou(rec)], palio = OROFOI.get(rec);
  if (palio && kleidi.every((x, i) => x === palio.kleidi[i])) return palio.koutia;
  const koutia = feats.map(f => f?.bb || null), ida = new Set();
  for (const s of rec?.rola?.stoives || []) for (const id of [s.index, ...s.kourtina]) ida.add(id);
  for (const o of meshes) if (o.isInstancedMesh || ekdosiKinisis(o)) for (const id of koutiaPlegmatos(o).keys()) ida.add(id);
  if (ida.size) {
    const tora = new Map();
    for (const o of meshes) for (const [id, b] of koutiaPlegmatos(o)) if (ida.has(id)) tora.set(id, enosi(tora.get(id), b));
    for (const id of ida) {
      const b = tora.get(id) || null;
      if (!b || !koutia[id] || !idio(b, koutia[id])) koutia[id] = b;
    }
  }
  if (rec) OROFOI.set(rec, { kleidi, koutia });
  return koutia;
}

/**
 * Ένα κουτί γύρω από πολλά στοιχεία [{rec, id}], στην τρέχουσα θέση τους. Φυλλαράκι που το σχεδιάζει στοίβα = η στοίβα του.
 * Αν δεν σχεδιάζεται τίποτα από όλα (μόνο ρολό εντελώς ανοιχτό), το κουτί τους στο μοντέλο: η εστίαση δεν πάει ποτέ σε κενό.
 */
export function koutiStoixeion(lista) {
  const tora = lista.reduce((b, { rec, id }) => enosi(b, koutiaOrofou(rec)[stoivaTou(rec, id)?.index ?? id] || null), null);
  return tora || lista.reduce((b, { rec, id }) => enosi(b, koutiModelou(rec, id)), null);
}
