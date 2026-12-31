// 3D-ΚΟΥΦ-02: τα αναλυτικά GLB κουφωμάτων που δηλώνει το ευρετήριο ανά όροφο (orofoi[].koufomata_konta = {arxeio, sha256, bytes}).
// Δεν περνούν από τον εμπλουτισμό (glb-klasi, glb-arthroseis): η σελίδα διαβάζει από αυτά μόνο γεωμετρία και GlobalId, όλα τα άλλα
// τα έχει το στοιχείο του ορόφου. Μένουν έξω από τον φάκελο που παίρνουν οι εντολές και ξαναμπαίνουν, ίδια byte προς byte, στο τέλος.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INDEX_MONTELOU } from './koina.mjs';

const ARXEIO = /^montelo_3d_[A-Za-z0-9_-]{1,40}\.glb$/;

/** Τα ονόματα που δηλώνει το ευρετήριο του φακέλου και υπάρχουν σε αυτόν. Χαλασμένο ευρετήριο: κανένα, το πιάνει ο έλεγχος του ανεβάσματος. */
export function arxeiaKonta(fakelos) {
  let ix;
  try { ix = JSON.parse(readFileSync(join(fakelos, INDEX_MONTELOU), 'utf8').replace(/^\uFEFF/, '')); } catch { return []; }
  const orofoi = Array.isArray(ix?.orofoi) ? ix.orofoi : [], tonOrofon = new Set(orofoi.map(o => `montelo_3d_${o?.id}.glb`));
  return [...new Set(orofoi.map(o => String(o?.koufomata_konta?.arxeio ?? '')))].filter(a => ARXEIO.test(a) && !tonOrofon.has(a) && existsSync(join(fakelos, a)));
}

/** Τα αναλυτικά του αρχικού φακέλου δίπλα στα εμπλουτισμένα GLB κάθε σταδίου. */
export function meKonta(fakelos, { stadia, minymata }) {
  const arxeia = arxeiaKonta(fakelos);
  for (const s of stadia) if (s.fakelos !== fakelos) for (const a of arxeia) copyFileSync(join(fakelos, a), join(s.fakelos, a));
  return { stadia, minymata };
}
