// Πού άλλαξε κάθε στοιχείο του προχείρου (ADR-0044). Το αλλαγμένο στοιχείο βάφεται απαλό, και από πάνω μπαίνουν οι επιφάνειες που γράφει
// το πακέτο: έντονο κίτρινο όπου η επιφάνεια είναι νέα, διάφανο κόκκινο όπου έφυγε. Με περίγραμμα, ώστε το σημείο να μη λέγεται μόνο με χρώμα.
import * as THREE from 'three';
import { gidLista } from './logiki.js';
import { ADIAFANEIA_EFYGE, XROMATA_SIMEIOU } from './xromata_simeiou.js';

const ANA_TRIGONO = 9;

/** Οι ακμές στο όριο των τριγώνων, ανά στοιχείο: όσες ανήκουν σε ένα μόνο τρίγωνο. [x, y, z, x, y, z, …] */
export function perigrammaSimeiou(thesi) {
  const akmes = new Map(), k = i => `${Math.round(thesi[i] * 1e4)},${Math.round(thesi[i + 1] * 1e4)},${Math.round(thesi[i + 2] * 1e4)}`;
  for (let t = 0; t + 8 < thesi.length; t += ANA_TRIGONO) for (const [a, b] of [[t, t + 3], [t + 3, t + 6], [t + 6, t]]) {
    const x = k(a), y = k(b), kl = x < y ? `${x}|${y}` : `${y}|${x}`, e = akmes.get(kl);
    if (e) e.n++; else akmes.set(kl, { n: 1, a, b });
  }
  return [...akmes.values()].filter(e => e.n === 1).flatMap(({ a, b }) => [...thesi.subarray(a, a + 3), ...thesi.subarray(b, b + 3)]);
}

/** Υλικό που ακολουθεί την κατάσταση του στοιχείου του: κρυφό ή με κανόνα του χρήστη δεν φαίνεται, επιλεγμένο παίρνει το χρώμα της επιλογής. */
function meStoixeio(yliko, kat, xromaEpilogis, grammi) {
  yliko.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uKat: kat.uniforms.uKat, uKatW: kat.uniforms.uKatW, uEpil: xromaEpilogis });
    sh.vertexShader = `attribute float fid;\nflat varying highp int vFid;\n${sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFid = int(fid + 0.5);')
      // το περίγραμμα 1 εκ. προς την κάμερα, για να μένει πάνω από την επιφάνειά του
      .replace('#include <project_vertex>', `#include <project_vertex>${grammi ? '\n\tvec3 pros = projectionMatrix[2][3] == -1.0 ? normalize(-mvPosition.xyz) : vec3(0.0, 0.0, 1.0);\n\tgl_Position = projectionMatrix * vec4(mvPosition.xyz + pros * 0.01, 1.0);' : ''}`)}`;
    sh.fragmentShader = `uniform highp sampler2D uKat;\nuniform int uKatW;\nuniform vec3 uEpil;\nflat varying highp int vFid;\n${sh.fragmentShader
      .replace('void main() {', 'void main() {\n\tvec4 v3kat = texelFetch(uKat, ivec2(vFid % uKatW, vFid / uKatW), 0);\n\tif (v3kat.r > 0.5 || (v3kat.a > 0.002 && v3kat.a < 0.0647)) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tif (v3kat.g > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, uEpil, 0.72);')}`;
  };
  yliko.customProgramCacheKey = () => `v3-simeio-${yliko.type}${grammi ? '-grammi' : ''}`;
  return yliko;
}

/** ctx του πυρήνα, simeia: gid → σημείο → { vale(rec, eidi), deixe(rec, nai), katastrofi() } */
export function simeia3d(ctx, simeia) {
  const omades = new Map();   // όροφος → {omada, rec}
  const geometria = (lista, sys) => {
    const n = lista.reduce((s, x) => s + x.thesi.length, 0), thesi = new Float32Array(n), fid = new Float32Array(n / 3), g = new THREE.BufferGeometry();
    let i = 0;
    for (const x of lista) { thesi.set(x.thesi, i); fid.fill(x.id, i / 3, (i + x.thesi.length) / 3); i += x.thesi.length; }
    g.setAttribute('position', new THREE.BufferAttribute(thesi, 3)); g.setAttribute('fid', new THREE.BufferAttribute(fid, 1));
    if (sys) g.computeVertexNormals();
    return g;
  };

  function svise(id) {
    const x = omades.get(id);
    if (!x) return;
    x.omada.removeFromParent();
    for (const o of x.omada.children) { o.geometry.dispose(); o.material.dispose(); }
    omades.delete(id);
  }

  /** Τα σημεία των στοιχείων ενός ορόφου. eidi: ['neo', 'efyge'] στο πρόχειρο, ['efyge'] στην εγκεκριμένη έκδοση. */
  function vale(rec, eidi) {
    svise(rec.id);
    if (!rec.group?.add || !rec.kat) return;
    const omada = new THREE.Group();
    for (const eidos of eidi) {
      const lista = rec.feats.flatMap((f, id) => gidLista(f?.gid).flatMap(g => { const thesi = f.arth ? null : simeia.get(g)?.[eidos]; return thesi ? [{ id, thesi }] : []; }));
      if (!lista.length) continue;
      const diafano = eidos === 'efyge', epifaneia = new THREE.Mesh(geometria(lista, true), meStoixeio(new THREE.MeshLambertMaterial({
        color: XROMATA_SIMEIOU[eidos], side: THREE.DoubleSide, transparent: diafano, opacity: diafano ? ADIAFANEIA_EFYGE : 1, depthWrite: !diafano,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,   // μπροστά από την ίδια επιφάνεια του στοιχείου
      }), rec.kat, ctx.xromaEpilogis, false));
      const grammes = new THREE.LineSegments(geometria(lista.map(x => ({ id: x.id, thesi: perigrammaSimeiou(x.thesi) })), false),
        meStoixeio(new THREE.LineBasicMaterial({ color: XROMATA_SIMEIOU.perigramma }), rec.kat, ctx.xromaEpilogis, true));
      for (const o of [epifaneia, grammes]) { o.renderOrder = diafano ? 3 : 2; o.raycast = () => {}; omada.add(o); }
    }
    if (!omada.children.length) return;
    rec.group.add(omada); omades.set(rec.id, { omada, rec });
  }

  return {
    vale,
    exei: id => omades.has(id),
    deixe(id, nai) { const x = omades.get(id); if (x) x.omada.visible = nai; },
    katastrofi() { for (const id of [...omades.keys()]) svise(id); },
  };
}
