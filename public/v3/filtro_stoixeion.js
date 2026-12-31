// 3D-ΚΑΤ-01 (ADR-0038): μένουν στον όροφο μόνο τα στοιχεία που θέλει η σελίδα. Τα άλλα φεύγουν από τη γεωμετρία πριν φτάσει στην κάρτα
// γραφικών, δεν κρύβονται: ούτε ακμές, ούτε τομές, ούτε επιλογή, ούτε «Δείξε όλα» τα ξαναφέρνει. Το αρχείο του ορόφου είναι ένα για
// όλες τις σελίδες, άρα κατεβαίνει ολόκληρο (και ελέγχεται ολόκληρο, sha256)· αυτό εδώ γλιτώνει μνήμη και σχεδίαση, όχι λήψη.
import * as THREE from 'three';
import { efarmoseOmali, eisodosOmalis } from './omali_efarmogi.js';
import { psevdonymoFid } from './ylika.js';

/**
 * skini: η σκηνή του GLB, πριν στηθούν τα υλικά του v3 · feats: τα στοιχεία του · krata(στοιχείο, θέση) → μένει;
 * → τα στοιχεία που μένουν, με νέα αρίθμηση ίδια με το «fid» της γεωμετρίας.
 */
export function krataStoixeia(skini, feats, krata) {
  const nea = [], neoId = new Int32Array(feats.length).fill(-1);
  feats.forEach((f, i) => { if (krata(f, i)) { neoId[i] = nea.length; nea.push(f); } });
  if (nea.length === feats.length) return feats;
  const plegmata = [];
  skini.traverse(o => { if (o.isMesh) plegmata.push(o); });
  for (const o of plegmata) {
    const g = o.geometry;
    psevdonymoFid(g);
    const { fid, deiktes } = eisodosOmalis(g), nea = new Int32Array(fid.length).fill(-1), pigi = [], ix = [];
    for (let i = 0; i < deiktes.length; i += 3) {
      if (!(neoId[fid[deiktes[i]]] >= 0)) continue;
      for (let j = i; j < i + 3; j++) { const v = deiktes[j]; if (nea[v] < 0) { nea[v] = pigi.length; pigi.push(v); } ix.push(nea[v]); }
    }
    if (!ix.length) { o.removeFromParent(); g.dispose(); o.material.dispose(); continue; }
    if (ix.length === deiktes.length) { valeFid(g, fid, neoId, null); continue; }
    efarmoseOmali(g, { pigi, deiktes: Uint32Array.from(ix), kanonika: new Int8Array(0) });   // αντιγραφή κορυφών, ίδια με της ομαλής σκίασης
    g.deleteAttribute('normal');
    valeFid(g, fid, neoId, pigi);
  }
  return nea;
}

function valeFid(g, fid, neoId, pigi) {
  const x = new Float32Array(pigi ? pigi.length : fid.length);
  for (let i = 0; i < x.length; i++) x[i] = neoId[fid[pigi ? pigi[i] : i]];
  g.deleteAttribute('fid');   // το ξαναβάζει ο πυρήνας, ψευδώνυμο του επόμενου
  g.setAttribute('_feature_id_0', new THREE.BufferAttribute(x, 1));
}
