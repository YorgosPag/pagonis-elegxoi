// Υφή ανά υλικό του IFC, φτιαγμένη στον shader χωρίς αρχείο εικόνας. Πρώτη υφή: βουρτσισμένο ανοξείδωτο («inox»).
// Η επιλογή γίνεται ΜΟΝΟ από το όνομα υλικού του IFC (το γράφει ήδη κάθε πλέγμα του GLB), ποτέ από το όνομα του στοιχείου: ίδιο υλικό,
// ίδια όψη παντού, στην κύρια έκδοση και στο πρόχειρο. Άλλο πρόγραμμα shader μόνο για αυτά τα πλέγματα: τα υπόλοιπα δεν πληρώνουν τίποτα.
// Κανόνες χρήστη, χρώματα αλλαγών, «Γραμμές» και «Επίπεδα» δείχνουν καθαρό χρώμα· η επιλογή μπαίνει από πάνω (ylika.js).
import * as THREE from 'three';

/** Υλικό του IFC → υφή. Παράμετρος `yfesYlikon` της σελίδας ή `yfes_ylikon` του ευρετηρίου του έργου· τιμή null σβήνει μια γραμμή. */
export const YFES_YLIKON = Object.freeze({ ΜΕΤ_ΑΝΟΞΕΙΔΩΤΟ: 'inox', ΜΕΤ_ΑΛΟΥΜΙΝΙΟ_ΟΨΗ_INOX: 'inox', ΥΔΡ_ΣΙΦΩΝΙ_ΙΝΟΞ: 'inox' });

/**
 * periodoi: πλάτος (μ.) και ένταση κάθε σειράς γραμμών. Η καθεμία σβήνει μόνη της πριν γίνει λεπτότερη από ένα εικονοστοιχείο, άρα από μακριά
 * μένει καθαρή επιφάνεια και τίποτα δεν τρεμοπαίζει. mikosGrammis: πόσο κρατά μια γραμμή κατά το μήκος (μ.). Σχεδιαστική επιλογή.
 */
export const INOX = Object.freeze({
  periodoi: Object.freeze([[0.0015, 0.5], [0.005, 0.3], [0.018, 0.2]]), mikosGrammis: 0.15,
  omoiomorfo: 0.75,   // πόσο μένει στο δικό του χρώμα ανεξάρτητα από τη σκιά: το μέταλλο ανακλά ό,τι έχει γύρω του και δεν σκουραίνει όπως το ματ
  grammes: 0.22, anaklasi: Object.freeze([0.8, 1.3]), gyalada: 0.3, metalness: 0.85, roughness: 0.38,
});

/** Η υφή ενός υλικού ('inox') ή null. */
export function yfiYlikou(yliko, pinakas = null) {
  const x = pinakas && Object.hasOwn(pinakas, yliko) ? pinakas[yliko] : Object.hasOwn(YFES_YLIKON, yliko) ? YFES_YLIKON[yliko] : null;
  return x === 'inox' ? x : null;
}

/**
 * Κατεύθυνση του μήκους κάθε συνεκτικού κομματιού, στον κόσμο, ανά κορυφή: ο κύριος άξονας των κορυφών του. Μια θήκη έχει τις γραμμές κατά
 * μήκος της, μια όρθια κολώνα κάθετα. thesi: x, y, z ανά κορυφή (μ.) · fid: στοιχείο ανά κορυφή. Κομμάτι χωρίς μήκος (κύβος): x.
 */
export function mikosAnaKoryfi(thesi, fid, deiktes) {
  const n = fid.length, par = Int32Array.from({ length: n }, (_, i) => i), koino = new Map();
  const riza = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, enose = (a, b) => { const x = riza(a), y = riza(b); if (x !== y) par[Math.max(x, y)] = Math.min(x, y); };
  for (let i = 0; i < n; i++) {
    const k = `${fid[i]}|${Math.round(thesi[i * 3] * 2000)},${Math.round(thesi[i * 3 + 1] * 2000)},${Math.round(thesi[i * 3 + 2] * 2000)}`;
    if (koino.has(k)) enose(i, koino.get(k)); else koino.set(k, i);
  }
  for (let t = 0; t + 2 < deiktes.length; t += 3) { enose(deiktes[t], deiktes[t + 1]); enose(deiktes[t], deiktes[t + 2]); }
  const omades = new Map();
  for (let i = 0; i < n; i++) { const r = riza(i), l = omades.get(r); if (l) l.push(i); else omades.set(r, [i]); }
  const mikos = new Float32Array(n * 3);
  for (const l of omades.values()) {
    const m = [0, 0, 0], c = [0, 0, 0, 0, 0, 0];   // xx, xy, xz, yy, yz, zz
    for (const i of l) for (let k = 0; k < 3; k++) m[k] += thesi[i * 3 + k] / l.length;
    for (const i of l) { const x = thesi[i * 3] - m[0], y = thesi[i * 3 + 1] - m[1], z = thesi[i * 3 + 2] - m[2]; c[0] += x * x; c[1] += x * y; c[2] += x * z; c[3] += y * y; c[4] += y * z; c[5] += z * z; }
    // μέθοδος των δυνάμεων, από τη στήλη με το μεγαλύτερο άπλωμα
    let v = c[0] >= c[3] && c[0] >= c[5] ? [c[0], c[1], c[2]] : c[3] >= c[5] ? [c[1], c[3], c[4]] : [c[2], c[4], c[5]];
    for (let b = 0; b < 24; b++) {
      const w = [c[0] * v[0] + c[1] * v[1] + c[2] * v[2], c[1] * v[0] + c[3] * v[1] + c[4] * v[2], c[2] * v[0] + c[4] * v[1] + c[5] * v[2]], d = Math.hypot(...w);
      if (!(d > 0)) { v = [1, 0, 0]; break; }
      v = w.map(x => x / d);
    }
    for (const i of l) mikos.set(v, i * 3);
  }
  return mikos;
}

/** Βάζει στο πλέγμα το χαρακτηριστικό «mikos» που θέλει η υφή (χωρίς νέο πεδίο στο GLB). */
export function valeMikos(o) {
  const g = o.geometry, p = g.getAttribute('position'), f = g.getAttribute('fid'), n = p.count, thesi = new Float32Array(n * 3), fid = new Int32Array(n), v = new THREE.Vector3();
  o.updateWorldMatrix(true, false);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(thesi, i * 3); fid[i] = Math.round(f.getX(i)); }
  g.setAttribute('mikos', new THREE.BufferAttribute(mikosAnaKoryfi(thesi, fid, g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i)), 3));
}

const g = x => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const VERTEX_DIL = 'attribute vec3 mikos;\nflat varying vec3 vMikos;\nflat varying vec3 vPlatos;\nvarying vec3 vYfi;\n';
// οι δύο άξονες κάθετα στο μήκος είναι σταθεροί σε όλο το κομμάτι: η συντεταγμένη μένει ακριβής και μακριά από την αρχή των αξόνων
const VERTEX = `
\tvMikos = mikos;
\tvPlatos = normalize(cross(mikos, abs(mikos.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
\tvec3 yfiThesi = (modelMatrix * vec4(transformed, 1.0)).xyz;
\tvYfi = vec3(dot(yfiThesi, mikos), dot(yfiThesi, vPlatos), dot(yfiThesi, cross(mikos, vPlatos)));`;
const FRAGMENT_DIL = `uniform float uYfi;
flat varying vec3 vMikos;
flat varying vec3 vPlatos;
varying vec3 vYfi;
float yfiTyxaio(ivec2 p) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u; return float((h ^ (h >> 16u)) & 65535u) / 65535.0; }
float yfiGrammi(vec2 p) {
	vec2 k = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); ivec2 i = ivec2(k);
	return mix(mix(yfiTyxaio(i), yfiTyxaio(i + ivec2(1, 0)), f.x), mix(yfiTyxaio(i + ivec2(0, 1)), yfiTyxaio(i + ivec2(1, 1)), f.x), f.y) * 2.0 - 1.0;
}
`;
const GRAMMES = `
\tbool yfiNai = uYfi > 0.5 && uXarti.w < 0.5 && v3kat.a < 0.002 && v3vasi <= 16;
\tfloat yfi = 0.0;
\tvec3 yfiKatheto = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
\t{
\t\tfloat yfiPlatos = abs(dot(yfiKatheto, (viewMatrix * vec4(vPlatos, 0.0)).xyz)) > 0.7071 ? vYfi.z : vYfi.y;
\t\tfloat yfiPx = max(fwidth(vYfi.y), fwidth(vYfi.z));
${INOX.periodoi.map(([p, e]) => `\t\tyfi += ${g(e)} * (1.0 - smoothstep(0.25, 0.6, yfiPx / ${g(p)})) * yfiGrammi(vec2(yfiPlatos / ${g(p)}, vYfi.x / ${g(INOX.mikosGrammis)}));`).join('\n')}
\t}`;
// Σκιασμένη προβολή: ανάκλαση ουρανού και εδάφους (αλλάζει με τη γωνία θέασης) και στενή λωρίδα γυαλάδας κάθετα στις γραμμές
const SKIASI = `
\tif (yfiNai) {
\t\tvec3 yfiThea = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition), yfiMikos = normalize((viewMatrix * vec4(vMikos, 0.0)).xyz);
\t\tvec3 yfiN = faceforward(yfiKatheto, -yfiThea, yfiKatheto), yfiPano = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
\t\tyfiN = normalize(yfiN + 0.1 * yfi * cross(yfiN, yfiMikos));
\t\tfloat yfiOuranos = smoothstep(-0.7, 0.7, dot(reflect(-yfiThea, yfiN), yfiPano));
\t\tvec3 yfiMesi = normalize(yfiThea + normalize((viewMatrix * vec4(-0.37, 0.74, 0.56, 0.0)).xyz));
\t\tfloat yfiT = dot(yfiMikos, yfiMesi), yfiLorida = pow(max(0.0, 1.0 - yfiT * yfiT), 24.0) * pow(max(0.0, dot(yfiN, yfiMesi)), 6.0);
\t\toutgoingLight = mix(outgoingLight, diffuseColor.rgb, ${g(INOX.omoiomorfo)}) * (mix(${INOX.anaklasi.map(g).join(', ')}, yfiOuranos) + ${g(INOX.grammes)} * yfi) + ${g(INOX.gyalada)} * yfiLorida * (1.0 + 0.5 * yfi);
\t}
`;
const REALISTIKI = `
\tif (yfiNai) { roughnessFactor = clamp(roughnessFactor + 0.14 * yfi, 0.05, 1.0); diffuseColor.rgb *= 1.0 + ${g(INOX.grammes)} * yfi; } else roughnessFactor = 0.85;
`;

/**
 * Προσθέτει την υφή σε υλικό που έχει ήδη περάσει από το meKatastasi. energi = {value: 0 | 1}, κοινό σε όλα τα πλέγματα με υφή.
 * realistiki: το υλικό είναι PBR, και το φως το δίνει το περιβάλλον.
 */
export function meYfi(yliko, energi, { realistiki = false } = {}) {
  const prin = yliko.onBeforeCompile, kleidi = yliko.customProgramCacheKey;
  yliko.onBeforeCompile = (sh, r) => {
    prin(sh, r);
    sh.uniforms.uYfi = energi;
    sh.vertexShader = VERTEX_DIL + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>${VERTEX}`);
    sh.fragmentShader = FRAGMENT_DIL + (realistiki
      ? sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${GRAMMES}${REALISTIKI}`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tif (!yfiNai) metalnessFactor = 0.0;')
      : sh.fragmentShader.replace('#include <opaque_fragment>', `${GRAMMES}${SKIASI}#include <opaque_fragment>`));
  };
  yliko.customProgramCacheKey = () => `${kleidi()}-inox${realistiki ? '-pbr' : ''}`;
  if (realistiki) { yliko.metalness = INOX.metalness; yliko.roughness = INOX.roughness; }
  return yliko;
}
