// ΤΟΜΗ-ISO-01: ό,τι σχεδιάζεται ΜΕΤΑ από το μοντέλο όταν κόβεται, πάνω στο γέμισμα του gemisma.js:
//   1. περίγραμμα της κομμένης ακμής ΚΑΘΕ κομμένου στοιχείου (και των ανοιχτών), πλατιά γραμμή σταθερού πάχους στην οθόνη·
//   2. ανοιχτά πλέγματα: όπου οι βρόχοι της τομής κλείνουν, πολύγωνο στο χρώμα της τομής (xeokit capMaterial, That Open ClipStyler)·
//   3. ανοιχτά πλέγματα με όγκο: οι εσωτερικές (πίσω) όψεις τους στο χρώμα της τομής. Ποτέ «κούφιο κουτί».
// Χωρίς διαγράμμιση στο 3D (όπως το Revit· η διαγράμμιση κατά ISO μένει στα 2D). Χρώμα: της τομής (thema.poche) ή του υλικού.
// Η γεωμετρία της τομής έρχεται από το tomi_iso.js (ελέγχεται στη node)· εδώ μόνο τα αντικείμενα και τα shaders.
import * as THREE from 'three';
import { PLATOS_PERIGRAMMATOS, einaiOgkos, omadesVroxon, provoli2d, syndeseVroxous, tomiEpipedou } from './tomi_iso.js';
import { SKIA_GRAMMIS } from './xroma_systimatos.js';

const MEIXI_EPILOGIS = 0.72;   // όπως το γέμισμα του επιλεγμένου (gemisma.js)

const KATASTASI_FRAG = `
uniform highp sampler2D uKat;
uniform int uKatW;
uniform float uXorisElafria;
uniform float uSystima;
flat varying highp int vFid;
varying float vEl;
vec4 katastasi() {
\tif (vEl > 0.5 && uXorisElafria > 0.5) discard;
\tvec4 k = texelFetch(uKat, ivec2(vFid % uKatW, vFid / uKatW), 0);
\tif (k.r > 0.5) discard;   // κρυφό
\tif (k.a > 0.0647) k.a = 0.0;   // χρώμα βάσης (ylika.js, 17…32), όχι κανόνας
\treturn k;
}
// ΟΜΑΔ-09: στοιχείο δικτύου (sys = 1) στο χρώμα του, εκτός αν το βάφει κανόνας (κανάλι A) ή ισχύει το «Σχηματικό» (uSystima = 0)
bool meSystima(float sys, vec4 k) { return sys > 0.5 && uSystima > 0.5 && k.a < 0.002; }`;

// Πλατιά γραμμή: κάθε τμήμα = τετράπλευρο 4 σημείων, ανοιγμένο κάθετα στην οθόνη κατά uPlatos px (σαν το LineMaterial του three).
// Μετατόπιση 2 px προς την κάμερα, ώστε να μένει πάνω από το γέμισμα (που γράφει βάθος ΠΑΝΩ στο επίπεδο), όχι πάνω από ό,τι είναι μπροστά.
const GRAMMI_VERTEX = `
attribute vec3 a;
attribute vec3 b;
attribute float pleura;
attribute float akro;
attribute float fid;
attribute float el;
attribute vec4 sys;   // rgb γραμμικό, w = 1: στοιχείο δικτύου
uniform vec2 uRes;
uniform float uPlatos;
flat varying highp int vFid;
varying float vEl;
varying vec4 vSys;
#include <clipping_planes_pars_vertex>
void main() {
\tvFid = int(fid + 0.5); vEl = el; vSys = sys;
\tvec4 va = viewMatrix * vec4(a, 1.0), vb = viewMatrix * vec4(b, 1.0);
\tbool prooptiki = projectionMatrix[2][3] == -1.0;
\tif (prooptiki) {   // κομμάτι πίσω από την κάμερα: κόβεται στο κοντινό επίπεδο
\t\tfloat konta = -0.5 * projectionMatrix[3][2] / projectionMatrix[2][2];
\t\tif (va.z > konta && vb.z < konta) va.xyz = mix(va.xyz, vb.xyz, (konta - va.z) / (vb.z - va.z));
\t\telse if (vb.z > konta && va.z < konta) vb.xyz = mix(vb.xyz, va.xyz, (konta - vb.z) / (va.z - vb.z));
\t}
\tvec4 mvPosition = akro < 0.5 ? va : vb;
\tfloat mAnaPx = 2.0 / (projectionMatrix[1][1] * uRes.y) * (prooptiki ? -mvPosition.z : 1.0);
\tvec4 mv = mvPosition;
\tmv.xyz += (prooptiki ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * mAnaPx * 2.0;
\tvec4 ca = projectionMatrix * va, cb = projectionMatrix * vb, c = projectionMatrix * mv;
\tvec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes;
\tdir = dot(dir, dir) > 1e-12 ? normalize(dir) : vec2(1.0, 0.0);
\tvec2 kath = vec2(-dir.y, dir.x);
\tc.xy += (kath * pleura + dir * (akro * 2.0 - 1.0)) * uPlatos / uRes * c.w;
\tgl_Position = c;
\t#include <clipping_planes_vertex>
}`;
const GRAMMI_FRAGMENT = `
uniform vec3 uXroma;
varying vec4 vSys;
${KATASTASI_FRAG}
#include <clipping_planes_pars_fragment>
void main() {
\t#include <clipping_planes_fragment>
\tvec4 k = katastasi();
\tgl_FragColor = vec4(meSystima(vSys.a, k) ? vSys.rgb * ${SKIA_GRAMMIS.toFixed(2)} : uXroma, 1.0);   // ISO 128-23: η γραμμή της τομής συμπαγής και στο X-ray· ημιδιάφανο μόνο το γέμισμα
\t#include <colorspace_fragment>
}`;

// Γέμισμα (πολύγωνα των ανοιχτών, εσωτερικές όψεις): χρώμα τομής ή υλικού (xr), επιλεγμένο προς το χρώμα της επιλογής.
const GEMISMA_VERTEX = `
attribute float fid;
attribute float el;
attribute vec3 xr;
attribute float sys;
flat varying highp int vFid;
varying float vEl;
varying float vSys;
varying vec3 vXr;
#include <clipping_planes_pars_vertex>
void main() {
\tvFid = int(fid + 0.5); vEl = el; vXr = xr; vSys = sys;
\tvec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
\tgl_Position = projectionMatrix * mvPosition;
\t#include <clipping_planes_vertex>
}`;
const GEMISMA_FRAGMENT = `
uniform vec3 uPoche;
uniform vec3 uEpil;
uniform float uYliko;
uniform float uAdiafaneia;
varying float vSys;
varying vec3 vXr;
${KATASTASI_FRAG}
#include <clipping_planes_pars_fragment>
void main() {
\t#include <clipping_planes_fragment>
\tvec4 k = katastasi();
\tvec3 c = uYliko > 0.5 || meSystima(vSys, k) ? vXr : uPoche;
\tif (k.g > 0.5) c = mix(c, uEpil, ${MEIXI_EPILOGIS});
\tgl_FragColor = vec4(c, uAdiafaneia);
\t#include <colorspace_fragment>
}`;

/** Τα τμήματα [x0, y0, z0, x1, y1, z1, …] ως τετράπλευρα της πλατιάς γραμμής (attributes a, b, pleura, akro, fid, el, sys). t.xroma = [r, g, b] γραμμικό, μόνο στα δίκτυα. */
export function geometriaGrammon(tmimata) {
  const n = tmimata.reduce((s, t) => s + t.thesi.length / 6, 0);
  const a = new Float32Array(n * 12), b = new Float32Array(n * 12), pleura = new Float32Array(n * 4), akro = new Float32Array(n * 4);
  const fid = new Float32Array(n * 4), el = new Float32Array(n * 4), sys = new Uint8Array(n * 16), index = new Uint32Array(n * 6);
  let s = 0;
  for (const t of tmimata) {
    const xs = t.xroma && [...t.xroma.map(v => Math.round(v * 255)), 255];
    for (let i = 0; i + 5 < t.thesi.length; i += 6, s++) {
      for (let k = 0; k < 4; k++) {
        const j = s * 4 + k;
        for (let x = 0; x < 3; x++) { a[j * 3 + x] = t.thesi[i + x]; b[j * 3 + x] = t.thesi[i + 3 + x]; }
        pleura[j] = k % 2 ? 1 : -1; akro[j] = k < 2 ? 0 : 1; fid[j] = t.id; el[j] = t.elafry ? 1 : 0;
        if (xs) sys.set(xs, j * 4);
      }
      index.set([s * 4, s * 4 + 2, s * 4 + 1, s * 4 + 1, s * 4 + 2, s * 4 + 3], s * 6);
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [k, v, m] of [['a', a, 3], ['b', b, 3], ['pleura', pleura, 1], ['akro', akro, 1], ['fid', fid, 1], ['el', el, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(v, m));
  geo.setAttribute('sys', new THREE.BufferAttribute(sys, 4, true));
  geo.setAttribute('position', geo.getAttribute('a'));   // για το three (πλήθος σημείων)· η θέση υπολογίζεται στο shader
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/**
 * Τα κλειστά πολύγωνα (με τρύπες) της τομής ενός ανοιχτού στοιχείου στο επίπεδο, σε τρίγωνα: [x, y, z, …] (3 σημεία ανά τρίγωνο).
 * Βρόχοι που δεν κλείνουν δεν γεμίζουν (μένει το περίγραμμα και οι εσωτερικές όψεις).
 */
export function trigonaVroxon(tmimata, normal) {
  const kleistoi = syndeseVroxous(tmimata).filter(v => v.kleistos);
  if (!kleistoi.length) return [];
  const d2 = kleistoi.map(v => provoli2d(v.simeia, normal)), out = [];
  for (const { exo, trypes } of omadesVroxon(d2)) {
    const v2 = i => d2[i].map(([x, y]) => new THREE.Vector2(x, y));
    const tr = THREE.ShapeUtils.triangulateShape(v2(exo), trypes.map(v2));
    const simeia = [...kleistoi[exo].simeia, ...trypes.flatMap(i => kleistoi[i].simeia)];
    for (const t of tr) for (const i of t) out.push(...simeia[i]);
  }
  return out;
}

export function perigrammaTomis(ctx) {
  const skini = new THREE.Scene(), lista = [];
  const res = new THREE.Vector2();
  const koina = {
    uRes: { value: new THREE.Vector2(1, 1) }, uPlatos: { value: PLATOS_PERIGRAMMATOS },
    uXroma: { value: new THREE.Color('#141821') }, uPoche: { value: new THREE.Color('#5b5148') }, uEpil: ctx.xromaEpilogis,
    uYliko: { value: ctx.r?.xromaTomis === 'yliko' ? 1 : 0 }, uXorisElafria: { value: 0 }, uAdiafaneia: { value: 1 }, uSystima: { value: 1 },
  };

  function ylika(rec) {
    const u = { ...koina, uKat: rec.kat.uniforms.uKat, uKatW: rec.kat.uniforms.uKatW };
    const grammi = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GRAMMI_VERTEX, fragmentShader: GRAMMI_FRAGMENT, clipping: true, side: THREE.DoubleSide });
    const gem = side => new THREE.ShaderMaterial({
      uniforms: u, vertexShader: GEMISMA_VERTEX, fragmentShader: GEMISMA_FRAGMENT, clipping: true, side,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,   // μπροστά από τις ίδιες όψεις του μοντέλου (διπλής πλευράς)
    });
    return { grammi, gemisma: gem(THREE.DoubleSide), esoterika: gem(THREE.BackSide) };
  }

  /** Μία φορά ανά όροφο, από το gemisma.vale: g = rec.gemisma (geo σε συντεταγμένες κόσμου, trigona / anoixta ανά στοιχείο). */
  function geometriaEsoterikon(g) {
    const esoterika = new THREE.BufferGeometry();
    for (const k of ['position', 'fid', 'el', 'xr', 'sys']) if (g.geo.hasAttribute(k)) esoterika.setAttribute(k, g.geo.getAttribute(k));
    esoterika.setIndex(new THREE.BufferAttribute(new Uint32Array(g.anoixtaTrigona), 1));
    return esoterika;
  }

  function vale(rec) {
    const yl = ylika(rec), mesh = new THREE.Mesh(geometriaEsoterikon(rec.gemisma), yl.esoterika);
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 0;
    skini.add(mesh);
    rec.perigramma = { yl, esoterika: mesh, ana: [] };   // ana: ανά επίπεδο {epipedo, grammes, gemisma}
    lista.push(rec);
  }

  /** Νέα τρίγωνα στο rec.gemisma (κάτι κινήθηκε): οι εσωτερικές όψεις τα ακολουθούν· τα κομμένα τα ορίζει η kommena. */
  function freskare(rec) {
    const m = rec.perigramma.esoterika, palia = m.geometry;
    m.geometry = geometriaEsoterikon(rec.gemisma);
    palia.dispose();
  }

  function katharise(p) {
    for (const x of p.ana) for (const m of [x.grammes, x.gemisma]) if (m) { skini.remove(m); m.geometry.dispose(); }
    p.ana = [];
  }

  /**
   * Νέα τομή (gemisma.kommena): ποια στοιχεία κόβει κάθε επίπεδο, και η γεωμετρία τους. g.kommenaOla = κομμένα, και τα ανοιχτά.
   */
  function kommena(rec, epipeda) {
    const g = rec.gemisma, p = rec.perigramma;
    if (!g || !p) return;
    katharise(p);
    const thesi = g.geo.getAttribute('position').array;
    // εσωτερικές όψεις: τα κομμένα ανοιχτά με όγκο (όχι μεμβράνες: η πίσω πλευρά τους είναι απλώς η άλλη όψη· όχι κλειστά δίκτυα)
    const esIx = p.esoterika.geometry.index, esoterika = [...g.kommenaOla].filter(id => g.anoixta.has(id) && !g.systimata.get(id) && einaiOgkos(g.koutia[id]));
    let n = 0;
    for (const k of ['varia', 'elafria']) for (const id of esoterika) { const t = g.anoixta.get(id)[k]; esIx.array.set(t, n); n += t.length; }
    p.esoterika.geometry.setDrawRange(0, n);
    esIx.clearUpdateRanges(); esIx.addUpdateRange(0, n); esIx.needsUpdate = true;
    p.nEsoterika = n;

    for (const epipedo of epipeda) {
      const tmimata = [], gemisma = [];
      for (const id of g.kommenaOla) {
        const kouti = g.koutia[id];
        if (kouti && !epipedo.intersectsBox(kouti)) continue;
        const tr = g.trigona.get(id), an = g.anoixta.get(id);
        for (const k of ['varia', 'elafria']) {
          if (!tr[k].length) continue;
          const t = tomiEpipedou(thesi, tr[k], epipedo);
          if (!t.length) continue;
          tmimata.push({ id, thesi: t, elafry: k === 'elafria', xroma: g.systimata.has(id) ? g.xromata.get(id) : null });
          if (!an?.[k].length) continue;   // τα κλειστά μέρη τα γεμίζει το stencil (gemisma.js)
          const tg = trigonaVroxon(an[k].length === tr[k].length ? t : tomiEpipedou(thesi, an[k], epipedo), epipedo.normal);
          if (tg.length) gemisma.push({ id, thesi: tg, elafry: k === 'elafria' });
        }
      }
      const x = { epipedo, grammes: null, gemisma: null };
      if (tmimata.length) {
        x.grammes = new THREE.Mesh(geometriaGrammon(tmimata), p.yl.grammi);
        x.grammes.frustumCulled = false; x.grammes.renderOrder = 2; skini.add(x.grammes);
      }
      if (gemisma.length) {
        x.gemisma = new THREE.Mesh(geometriaGemismatos(gemisma, g.xromata, g.systimata), p.yl.gemisma);
        x.gemisma.frustumCulled = false; x.gemisma.renderOrder = 1; skini.add(x.gemisma);
      }
      p.ana.push(x);
    }
  }

  function geometriaGemismatos(lista2, xromata, systimata) {
    const n = lista2.reduce((s, x) => s + x.thesi.length / 3, 0);
    const pos = new Float32Array(n * 3), fid = new Float32Array(n), el = new Float32Array(n), xr = new Float32Array(n * 3), sys = new Uint8Array(n);
    let i = 0;
    for (const x of lista2) {
      const c = xromata.get(x.id) || [0.6, 0.6, 0.6];
      for (let j = 0; j < x.thesi.length; j += 3, i++) {
        pos.set(x.thesi.slice(j, j + 3), i * 3); xr.set(c, i * 3); fid[i] = x.id; el[i] = x.elafry ? 1 : 0; sys[i] = systimata.has(x.id) ? 1 : 0;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('fid', new THREE.BufferAttribute(fid, 1));
    geo.setAttribute('el', new THREE.BufferAttribute(el, 1));
    geo.setAttribute('xr', new THREE.BufferAttribute(xr, 3));
    geo.setAttribute('sys', new THREE.BufferAttribute(sys, 1));
    return geo;
  }

  const kanena = () => { for (const m of skini.children) m.visible = false; };

  /** Μετά από το μοντέλο, με τα ίδια επίπεδα (rr.clippingPlanes) και τα «εισόδου» του gemisma.js. Επιστρέφει πόσα περάσματα έκανε.
   *  monoGrammes (συρματόπλεγμα): μόνο το περίγραμμα, χωρίς γέμισμα ή εσωτερικές όψεις (το συρματόπλεγμα δεν έχει poche). */
  function sxediase(rr, epipeda, eisodou, monoGrammes = false) {
    if (!eisodou.length || !lista.length) return 0;
    rr.getDrawingBufferSize(res);
    koina.uRes.value.copy(res);
    koina.uPlatos.value = PLATOS_PERIGRAMMATOS * rr.getPixelRatio();
    koina.uXorisElafria.value = ctx.elafry ? 1 : 0;
    koina.uSystima.value = ctx.styl ? 0 : 1;
    const { diafanes = false, adiafaneiaTomis = 1 } = ctx.emfanisi || {};
    koina.uAdiafaneia.value = adiafaneiaTomis;
    for (const rec of lista) for (const m of Object.values(rec.perigramma.yl)) {
      if (m === rec.perigramma.yl.grammi) continue;
      if (m.transparent !== diafanes) { m.transparent = diafanes; m.needsUpdate = true; }
      m.depthWrite = !diafanes;
    }
    const autoClear = rr.autoClear;
    rr.autoClear = false;
    let perasmata = 0;
    // 1. εσωτερικές όψεις των ανοιχτών: κομμένες από ΟΛΑ τα επίπεδα, όπως το μοντέλο
    kanena();
    for (const rec of lista) { const e = rec.perigramma.esoterika; e.visible = !monoGrammes && rec.group.visible && rec.perigramma.nEsoterika > 0; }
    if (skini.children.some(m => m.visible)) { rr.clippingPlanes = epipeda; rr.render(skini, ctx.camera); perasmata++; }
    // 2. ανά επίπεδο εισόδου: γέμισμα των κλειστών βρόχων των ανοιχτών και περίγραμμα, κομμένα από τα ΑΛΛΑ επίπεδα
    for (const ep of eisodou) {
      kanena();
      for (const rec of lista) {
        if (!rec.group.visible) continue;
        const x = rec.perigramma.ana.find(y => y.epipedo === ep);
        if (x?.grammes) x.grammes.visible = true;
        if (x?.gemisma && !monoGrammes) x.gemisma.visible = true;
      }
      if (!skini.children.some(m => m.visible)) continue;
      rr.clippingPlanes = epipeda.filter(y => y !== ep);
      rr.render(skini, ctx.camera); perasmata++;
    }
    rr.clippingPlanes = epipeda; rr.autoClear = autoClear;
    return perasmata;
  }

  return {
    vale, freskare, kommena, sxediase,
    thema(x) { koina.uXroma.value.set(x.melani || '#141821'); koina.uPoche.value.set(x.poche); },
    /** 'poche' (ενιαίο, προεπιλογή) ή 'yliko' (χρώμα υλικού του GLB / IFC, όπως ArchiCAD Element Attributes / Solibri). */
    xromaTomis(t) { koina.uYliko.value = t === 'yliko' ? 1 : 0; },
    get skini() { return skini; },
    katastrofi() {
      for (const rec of lista) {
        katharise(rec.perigramma);
        rec.perigramma.esoterika.geometry.dispose();   // κοινά attributes με το gemisma: τα ελευθερώνει εκείνο
        for (const m of Object.values(rec.perigramma.yl)) m.dispose();
      }
      skini.clear(); lista.length = 0;
    },
  };
}
