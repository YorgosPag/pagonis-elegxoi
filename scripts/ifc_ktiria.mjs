// Σε ποιο κτίριο (IfcBuilding) ανήκει κάθε στοιχείο, από τη χωρική δομή του IFC (ISO 16739): IfcRelContainedInSpatialStructure και
// IfcRelAggregates / IfcRelNests ως το IfcBuilding. Ποτέ από το όνομα του στοιχείου. Μπαίνει στο ευρετήριο του μοντέλου στο ανέβασμα
// (montela.mjs), γιατί τα GLB δεν το γράφουν και μένουν όπως είναι (3D-ΚΑΤ-01, ADR-0038).
import { ontotites } from './ifc_xoroi.mjs';

const SXESEIS = new Set(['IFCBUILDING', 'IFCRELCONTAINEDINSPATIALSTRUCTURE', 'IFCRELAGGREGATES', 'IFCRELNESTS']);
const VIMATA = 30;

/** @param {Buffer} bytes IFC2X3 ή IFC4 → Map(GlobalId στοιχείου → όνομα του IfcBuilding)· στοιχείο εκτός κτιρίου (οικόπεδο) λείπει. */
export function ktiriaIfc(bytes) {
  const s = bytes.toString('latin1');
  if (!s.trimStart().startsWith('ISO-10303-21')) throw new Error('δεν είναι αρχείο IFC (ISO 10303-21)');
  const e = ontotites(s, (_, typos) => SXESEIS.has(typos)), ktirio = new Map(), pano = new Map();
  for (const [id, { typos, o }] of e) {
    if (typos === 'IFCBUILDING') { const n = String(o[2]?.k ?? '').trim(); if (n) ktirio.set(id, n); }
    else if (typos === 'IFCRELCONTAINEDINSPATIALSTRUCTURE') for (const p of o[4]) pano.set(p.r, o[5]?.r);
    else for (const p of o[5]) if (!pano.has(p.r)) pano.set(p.r, o[4]?.r);
  }
  const tou = new Map();
  for (const id of pano.keys()) {
    for (let g = id, n = 0; g !== undefined && n < VIMATA; g = pano.get(g), n++) if (ktirio.has(g)) { tou.set(id, ktirio.get(g)); break; }
  }
  const ap = new Map();
  for (const [id, { o }] of ontotites(s, num => tou.has(num))) if (o[0]?.k) ap.set(o[0].k, tou.get(id));
  return ap;
}

/** Τα στοιχεία (features) ενός GLB ορόφου, με τη σειρά τους· [] όταν δεν είναι GLB ή δεν έχει. */
export function stoixeiaGlb(b) {
  if (b.length < 20 || b.toString('latin1', 0, 4) !== 'glTF') return [];
  return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))).meshes?.[0]?.extras?.features ?? [];
}

/**
 * Το κτίριο κάθε στοιχείου ενός ορόφου, με τη σειρά των features: [[κτίριο ή null, πόσα στη σειρά], …]. Τα στοιχεία έρχονται ανά κτίριο,
 * άρα λίγα ζεύγη. null = κανένα στοιχείο δεν βρέθηκε στο IFC (π.χ. πακέτο που δεν βγήκε από αυτό).
 */
export function seiresKtirion(feats, ktiria) {
  const l = [];
  for (const f of feats) {
    const k = ktiria.get(f?.gid) ?? null;
    if (l.length && l.at(-1)[0] === k) l.at(-1)[1]++; else l.push([k, 1]);
  }
  return l.some(([k]) => k !== null) ? l : null;
}
