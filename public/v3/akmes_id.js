// Ακμές με ανοχή βάθους ΜΟΝΟ πάνω στο δικό τους στοιχείο (ΑΚΜΕΣ-ID-01): buffer ταυτότητας στοιχείων (ID buffer).
//
// Το πρόβλημα: η ακμή μετατοπίζεται προς την κάμερα (ylika.METATOPISI_AKMON) για να μη σβήνει διάστικτα πάνω στη λοξή όψη
// της. Η ίδια ανοχή όμως ίσχυε και απέναντι σε ΞΕΝΑ στοιχεία: ό,τι βρισκόταν μπροστά από ένα κούφωμα πιο κοντά από τη
// μετατόπιση (φιλαράκια ρολού, ποδιά, γωνία τοίχου) δεν έκρυβε τις ακμές του. Με σταθερές offset το
// πρόβλημα μόνο μετακινούνταν: μία ανοχή βάθους δεν ξεχωρίζει «δική μου όψη» από «ξένη όψη 2 εκ. μπροστά μου».
//
// Η λύση (πρακτική των viewers BIM: ID target του Autodesk Forge/LMV, pick buffer του xeokit): πριν από την κανονική σχεδίαση,
// ένα πέρασμα γράφει σε κάθε pixel ΠΟΙΟ στοιχείο φαίνεται (όροφος + _feature_id_0) και το βάθος του (DepthTexture). Ο fragment
// shader της ακμής διαβάζει το pixel του:
//   · αν στη γειτονιά 3×3 φαίνεται το ΔΙΚΟ της στοιχείο (fid ή fid2, ίδιος όροφος): κρατά την ανοχή (η μετατόπιση ισχύει)·
//     η γειτονιά καλύπτει τη ραστεροποίηση της γραμμής, που ανάβει pixel ως ½ px μακριά της (OpenGL ES 3.0 §3.5.1, diamond-exit)
//   · αλλιώς: ΑΥΣΤΗΡΟ depth test με το ΑΜΕΤΑΤΟΠΙΣΤΟ βάθος της ακμής· ανοχή μόνο η κβάντιση του buffer βάθους (ISOPALO_VATHOUS),
//     όχι απόσταση σε μέτρα. Ξένη όψη έστω και 2 εκ. μπροστά από την ακμή, σε οποιαδήποτε γωνία, την κρύβει.
// ΕΝΑ module για το 3D του κτιρίου και τη μελέτη (και οι δύο σελίδες φτιάχνουν τον viewer με το pyrinas.js).
import * as THREE from 'three';
import { LOD_FRAGMENT } from './ylika.js';

/** Η στρώση (THREE.Layers) των πλεγμάτων που γράφουν στο ID buffer· η κανονική σχεδίαση βλέπει μόνο τη στρώση 0. */
export const STROSI_ID = 30;
/** Ανοχή ισοπαλίας στο βάθος παραθύρου [0, 1]: 4 βήματα κβάντισης του DEPTH_COMPONENT24 (2^-24 το καθένα), όχι μέτρα. */
export const ISOPALO_VATHOUS = 4 / 2 ** 24;
/** Γειτονιά (σε px) όπου αναζητείται το δικό της στοιχείο: ±1 px = μισό pixel ραστεροποίησης γραμμής + μισό της όψης. */
export const GEITONIA_PX = 1;

/** fid (≥ 0) και αριθμός ορόφου (1…255) → 4 byte RGBA του ID buffer· 0,0,0,0 = κανένα στοιχείο (φόντο). */
export function kodikos(fid, orofos) {
  const k = fid + 1;
  return [k & 255, (k >> 8) & 255, (k >> 16) & 255, orofos & 255];
}
/** Το αντίστροφο του kodikos: {fid (−1 = κανένα), orofos}. */
export function apokodikopoiisi([r, g, b, a]) {
  return { fid: r + (g << 8) + (b << 16) - 1, orofos: a };
}
/** Βάθος παραθύρου (όπως gl_FragCoord.z, depthRange [0, 1]) από συντεταγμένες αποκοπής z, w. */
export const vathosParathyrou = (z, w) => 0.5 * z / w + 0.5;

/**
 * Η ΙΔΙΑ απόφαση με τον shader (για τα τεστ και για ό,τι τη χρειαστεί στη CPU).
 * @param {{fid:number, fid2:number, orofos:number}} akmi  fid2 = −1 όταν η ακμή ανήκει σε ένα στοιχείο
 * @param {Array<{fid:number, orofos:number}>} geitonia  τα στοιχεία των pixel της γειτονιάς 3×3 (από το ID buffer)
 * @param {number} vathosOpsis  το βάθος του ID buffer στο pixel (1 = φόντο)
 * @param {number} vathosAkmis  το βάθος της ακμής ΧΩΡΙΣ μετατόπιση
 * @returns {boolean}  true = η ακμή σχεδιάζεται (και περνά από το κανονικό depth test με τη μετατόπισή της)
 */
export function akmiOrati(akmi, geitonia, vathosOpsis, vathosAkmis) {
  const diko = geitonia.some(p => p.fid >= 0 && p.orofos === akmi.orofos && (p.fid === akmi.fid || p.fid === akmi.fid2));
  return diko || !(vathosOpsis < vathosAkmis - ISOPALO_VATHOUS);
}

const g = x => Number.isInteger(x) ? x.toFixed(1) : String(x);

// --- οι προσθήκες στον shader της ακμής (ylika.meKatastasi, επιλογή idAkmon)
export const AKMES_ID_VERTEX_DIL = 'varying vec2 vAkmiZw;\n';
/** Μπαίνει ΠΡΙΝ από τη μετατόπιση της ακμής: το βάθος της στη θέση της, όχι στη μετατοπισμένη. */
export const AKMES_ID_VERTEX = '\n\tvAkmiZw = gl_Position.zw;';
export const AKMES_ID_FRAGMENT_DIL = 'uniform highp sampler2D uIdTex;\nuniform highp sampler2D uIdVathos;\nuniform float uIdEnergo;\nuniform float uIdOrofos;\nvarying vec2 vAkmiZw;\n';
export const AKMES_ID_FRAGMENT = `
\tif (uIdEnergo > 0.5) {
\t\tivec2 idP = ivec2(gl_FragCoord.xy), idMax = textureSize(uIdTex, 0) - 1;
\t\tint idOr = int(uIdOrofos + 0.5);
\t\tbool idDiko = false;
\t\tfor (int dy = -${GEITONIA_PX}; dy <= ${GEITONIA_PX}; dy++) for (int dx = -${GEITONIA_PX}; dx <= ${GEITONIA_PX}; dx++) {
\t\t\tvec4 c = texelFetch(uIdTex, clamp(idP + ivec2(dx, dy), ivec2(0), idMax), 0);
\t\t\tint k = int(c.r * 255.0 + 0.5) + (int(c.g * 255.0 + 0.5) << 8) + (int(c.b * 255.0 + 0.5) << 16) - 1;
\t\t\tif (k >= 0 && int(c.a * 255.0 + 0.5) == idOr && (k == vFid || k == vFid2)) idDiko = true;
\t\t}
\t\tif (!idDiko && texelFetch(uIdVathos, clamp(idP, ivec2(0), idMax), 0).r < 0.5 * vAkmiZw.x / vAkmiZw.y + 0.5 - ${g(ISOPALO_VATHOUS)}) discard;
\t}`;

// --- το πέρασμα ταυτότητας: όροφος + fid ανά pixel, με τα ίδια κρυφά, την ίδια τομή και το ίδιο LOD φινιρίσματος
const ID_VERTEX = `#include <common>
#include <clipping_planes_pars_vertex>
attribute float fid;
attribute float aLodKal;
uniform float uStathero;
flat varying highp int vFid;
varying float vLodW;
void main() {
#include <begin_vertex>
#include <project_vertex>
#include <clipping_planes_vertex>
\tvFid = uStathero >= 0.0 ? int(uStathero + 0.5) : int(fid + 0.5);
\tvLodW = gl_Position.w * aLodKal;
}`;
const idFragment = () => `#include <clipping_planes_pars_fragment>
uniform highp sampler2D uKat;
uniform int uKatW;
uniform float uOrofos;
uniform float uMeLod;
uniform float uPx;
uniform vec2 uLod;
flat varying highp int vFid;
varying float vLodW;
void main() {
#include <clipping_planes_fragment>
\tvec4 v3kat = texelFetch(uKat, ivec2(vFid % uKatW, vFid / uKatW), 0);
\tif (v3kat.r > 0.5) discard;
\tif (uMeLod > 0.5) {${LOD_FRAGMENT}
\t}
\tint k = vFid + 1;
\tgl_FragColor = vec4(float(k & 255), float((k >> 8) & 255), float((k >> 16) & 255), uOrofos) / 255.0;
}`;

/** Σχετική διαφορά κάτω από την οποία δύο τιμές του αποτυπώματος είναι ίδιες: 60 φορές κάτω από την ακρίβεια float32 της κάρτας γραφικών. */
export const ANOXI_APOTYPOMATOS = 1e-9;

/** Γράφει στο ID buffer; μόνο αδιαφανή, ορατά υλικά που γράφουν βάθος (όχι τζάμια, X-ray, συρματόπλεγμα). */
export const grafeiId = m => !!m && m.visible !== false && !m.transparent && m.depthWrite !== false && m.colorWrite !== false;

/**
 * Το ID buffer του viewer. ctx: {FL, SEIRA, scene, camera, lod?: {uPx, uLod}}.
 * Τα πλέγματα των ορόφων (rec.meshes) μπαίνουν μόνα τους· άλλα (κοντινά κουφώματα) δηλώνουν userData {orofos, idStathero}
 * και ενεργοποιούν τη στρώση STROSI_ID. Ομάδες άλλης πηγής (στρώσεις της μελέτης, pyrinas stroseis.vale) δηλώνονται με
 * xena(ομάδα): τα αδιαφανή πλέγματά τους γράφουν «ξένο στοιχείο» (όροφος 0), ώστε καμία ακμή του IFC να μην περνά μέσα τους.
 */
export function idAkmon(ctx) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);   // DEPTH_COMPONENT24, όπως ο buffer βάθους του καμβά
  const energo = { value: 0 };
  const koina = { uIdTex: { value: rt.texture }, uIdVathos: { value: rt.depthTexture }, uIdEnergo: energo };
  const lod = ctx.lod || { uPx: { value: 1 }, uLod: { value: new THREE.Vector2(1e9, 2e9) } };
  const yliko = new THREE.ShaderMaterial({
    vertexShader: ID_VERTEX, fragmentShader: idFragment(), clipping: true, side: THREE.DoubleSide,
    uniforms: { uKat: { value: null }, uKatW: { value: 1 }, uOrofos: { value: 0 }, uStathero: { value: -1 }, uMeLod: { value: 0 }, uPx: lod.uPx, uLod: lod.uLod },
  });
  const arithmos = id => ctx.SEIRA.indexOf(String(id)) + 1;   // 1…255· 0 = φόντο ή ξένο στοιχείο
  const xenes = new Map(), xenaPlegmata = new WeakMap();   // ομάδα / πλέγμα → εγγραφή στρώσεων (eggrafi_stroseon.js) ή null
  const xorisKat = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);   // κανένα κρυφό
  xorisKat.needsUpdate = true;
  // ανά αντικείμενο: η κατάσταση του ορόφου του, ο αριθμός του και τα polygonOffset του υλικού του (ίδια σειρά με την οθόνη)
  yliko.onBeforeRender = (_r, _s, _c, _g, o) => {
    const u = yliko.uniforms, m = o.material, xeno = xenaPlegmata.has(o);
    const rec = xeno ? xenaPlegmata.get(o) : ctx.FL.get(String(o.userData.orofos));
    u.uKat.value = rec?.kat?.tex ?? xorisKat; u.uKatW.value = rec?.kat?.w ?? 1;
    u.uOrofos.value = xeno ? 0 : arithmos(o.userData.orofos);
    u.uStathero.value = xeno ? rec?.idTou(o) ?? 0 : Number.isInteger(o.userData.idStathero) ? o.userData.idStathero : -1;
    u.uMeLod.value = !xeno && o.userData.finirisma ? 1 : 0;
    yliko.polygonOffset = !!m?.polygonOffset; yliko.polygonOffsetFactor = m?.polygonOffsetFactor ?? 0; yliko.polygonOffsetUnits = m?.polygonOffsetUnits ?? 0;
    yliko.uniformsNeedUpdate = true;
  };
  const megethos = new THREE.Vector2(), prinXroma = new THREE.Color();
  // 3D-ΕΛΑΦ-02: το ID buffer ισχύει ως έχει όσο δεν άλλαξε τίποτε από όσα γράφει. Φωτισμένο στοιχείο ή χρώμα με ακίνητη κάμερα: κανένα πέρασμα
  let teleytaio = null, kamvas = null;
  const xexase = () => { teleytaio = null; };   // το context χάθηκε και ξαναγύρισε: ο buffer είναι άδειος
  const ekdosi = a => (a ? (a.isInterleavedBufferAttribute ? a.data.version : a.version) : 0);
  const arithmoi = new WeakMap(); let epomenos = 0;   // το three.js δεν δίνει αριθμό στα χαρακτηριστικά· νέο χαρακτηριστικό = νέος αριθμός
  const arithmosTou = a => { if (!a) return 0; if (!arithmoi.has(a)) arithmoi.set(a, ++epomenos); return arithmoi.get(a); };
  // Το OrbitControls ξαναϋπολογίζει τη θέση σε κάθε καρέ: ακίνητη κάμερα αλλάζει στο τελευταίο ψηφίο (~1e-15). Η σύγκριση γίνεται πάντα με
  // ό,τι ΣΧΕΔΙΑΣΤΗΚΕ, άρα μικρές διαφορές δεν μαζεύονται. Οι εκδόσεις είναι ακέραιες: διαφέρουν κατά 1 τουλάχιστον.
  const idio = (a, b) => a === b || Math.abs(a - b) <= ANOXI_APOTYPOMATOS * Math.max(1, Math.abs(a), Math.abs(b));
  /** Ό,τι καθορίζει το περιεχόμενο του buffer, σε αριθμούς. NaN (κατάσταση χωρίς έκδοση) = ποτέ ίδιο. */
  function apotypoma(renderer) {
    const kam = ctx.camera, k = [kam.id, megethos.x, megethos.y, lod.uPx.value, lod.uLod.value.x, lod.uLod.value.y];
    kam.updateMatrixWorld(); ctx.scene.updateMatrixWorld();
    k.push(...kam.matrixWorld.elements, ...kam.projectionMatrix.elements);
    for (const p of renderer.clippingPlanes || []) k.push(p.normal.x, p.normal.y, p.normal.z, p.constant);
    for (const rec of [...ctx.FL.values(), ...xenes.values()]) if (rec?.kat) k.push(rec.kat.tex.id, rec.kat.ekdosiKryfon ?? NaN, rec.kat.ekdosiEpilogis ?? NaN);
    ctx.scene.traverseVisible(o => {
      if (!o.isMesh || !(o.layers.mask & (1 << STROSI_ID))) return;
      const g = o.geometry, pos = g.getAttribute('position'), lodKal = g.getAttribute('aLodKal'), m = o.material;
      k.push(o.id, g.id, arithmosTou(pos), ekdosi(pos), arithmosTou(g.index), ekdosi(g.index), arithmosTou(lodKal), ekdosi(lodKal), o.isInstancedMesh ? o.count : 0, ekdosi(o.instanceMatrix), m.polygonOffset ? 1 : 0, m.polygonOffsetFactor, m.polygonOffsetUnits, ...o.matrixWorld.elements);
    });
    return k;
  }

  return {
    rt, yliko, energo,
    /** Τα uniforms της ακμής ενός ορόφου (για ylika.meKatastasi, επιλογή idAkmon). */
    akmes(orofos) {
      return { uniforms: { ...koina, uIdOrofos: { value: arithmos(orofos) } }, vertexDil: AKMES_ID_VERTEX_DIL, vertex: AKMES_ID_VERTEX, fragmentDil: AKMES_ID_FRAGMENT_DIL, fragment: AKMES_ID_FRAGMENT };
    },
    /**
     * Πριν από την κανονική σχεδίαση: το πέρασμα ταυτότητας, όταν φαίνονται ακμές. Επιστρέφει true αν ο buffer ισχύει
     * (σχεδιάστηκε τώρα, ή δεν άλλαξε τίποτε από την τελευταία φορά).
     * Η κατάσταση του renderer (στόχος, χρώμα, autoClear, overrideMaterial, στρώσεις κάμερας) επιστρέφει όπως ήταν.
     */
    sxediase(renderer) {
      let akmes = false;
      for (const rec of ctx.FL.values()) {
        if (rec.akmes?.visible && rec.group?.visible !== false) akmes = true;
        for (const o of rec.meshes || []) if (grafeiId(o.material)) o.layers.enable(STROSI_ID); else o.layers.disable(STROSI_ID);
      }
      for (const [omada, eggrafi] of xenes) omada.traverse(o => {
        if (!o.isMesh) return;
        xenaPlegmata.set(o, eggrafi);
        if (grafeiId(o.material)) o.layers.enable(STROSI_ID); else o.layers.disable(STROSI_ID);
      });
      energo.value = akmes ? 1 : 0;
      if (!akmes) return false;
      renderer.getDrawingBufferSize(megethos);
      if (rt.width !== megethos.x || rt.height !== megethos.y) rt.setSize(megethos.x, megethos.y);
      if (!kamvas && renderer.domElement?.addEventListener) { kamvas = renderer.domElement; kamvas.addEventListener('webglcontextrestored', xexase); }
      const neo = apotypoma(renderer);
      if (teleytaio?.length === neo.length && neo.every((x, i) => idio(x, teleytaio[i]))) return true;
      teleytaio = null;
      const kam = ctx.camera, scene = ctx.scene;
      const prin = { rt: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), auto: renderer.autoClear, override: scene.overrideMaterial, maska: kam.layers.mask, fonto: scene.background };
      renderer.getClearColor(prinXroma);
      try {
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
        scene.overrideMaterial = yliko; scene.background = null; kam.layers.set(STROSI_ID);
        renderer.render(scene, kam);
      } finally {
        kam.layers.mask = prin.maska; scene.overrideMaterial = prin.override; scene.background = prin.fonto;
        renderer.autoClear = prin.auto; renderer.setClearColor(prinXroma, prin.alpha); renderer.setRenderTarget(prin.rt);
      }
      teleytaio = neo;
      return true;
    },
    /** Ομάδα άλλης πηγής (π.χ. στρώσεις της μελέτης): τα αδιαφανή πλέγματά της κρύβουν αυστηρά τις ακμές του IFC. → αφαίρεση(). */
    xena(omada, eggrafi = null) {
      xenes.set(omada, eggrafi);
      return () => { xenes.delete(omada); omada.traverse(o => { if (o.isMesh) o.layers.disable(STROSI_ID); }); };
    },
    katastrofi() { kamvas?.removeEventListener('webglcontextrestored', xexase); rt.depthTexture.dispose(); rt.dispose(); yliko.dispose(); xorisKat.dispose(); xenes.clear(); },
  };
}
