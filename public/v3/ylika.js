// Κατάσταση ανά στοιχείο στη GPU (σημ. 12, 14): ένα μικρό DataTexture ανά όροφο, ένα texel ανά στοιχείο
// (_feature_id_0 του GLB). Το shader το διαβάζει με texelFetch: R = κρυφό (discard), G = επιλεγμένο (φωτισμός).
// Επιλογή / απόκρυψη / απομόνωση = αλλαγή μερικών byte, ΧΩΡΙΣ νέα γεωμετρία και χωρίς σάρωση τριγώνων.
import * as THREE from 'three';

const PLATOS_MAX = 2048;
export const KANALI = { kryfo: 0, epilogi: 1 };

export class KatastasiStoixeion {
  constructor(plithos) {
    this.n = Math.max(1, plithos | 0);
    this.w = Math.min(this.n, PLATOS_MAX);
    this.h = Math.ceil(this.n / this.w);
    this.data = new Uint8Array(this.w * this.h * 4);
    this.tex = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter;
    this.tex.generateMipmaps = false;
    this.tex.needsUpdate = true;
    this.uniforms = { uKat: { value: this.tex }, uKatW: { value: this.w } };
  }

  get(id, kanali) { return id >= 0 && id < this.n ? this.data[id * 4 + kanali] > 127 : false; }

  set(id, kanali, timi) {
    if (id < 0 || id >= this.n) return;
    this.data[id * 4 + kanali] = timi ? 255 : 0;
    this.tex.needsUpdate = true;
  }

  /** Όλα τα στοιχεία σε ένα κανάλι (π.χ. «Δείξε όλα» / «Μόνο αυτό»). */
  ola(kanali, timi) {
    const v = timi ? 255 : 0;
    for (let i = 0; i < this.n; i++) this.data[i * 4 + kanali] = v;
    this.tex.needsUpdate = true;
  }

  plithosMe(kanali) {
    let s = 0;
    for (let i = 0; i < this.n; i++) if (this.data[i * 4 + kanali] > 127) s++;
    return s;
  }

  dispose() { this.tex.dispose(); }
}

const VERTEX_DIL = 'attribute float fid;\nflat varying highp int vFid;\n';
const FRAGMENT_DIL = 'uniform highp sampler2D uKat;\nuniform int uKatW;\nuniform vec3 uEpil;\nflat varying highp int vFid;\n';

/**
 * Προσθέτει την κατάσταση στοιχείων σε ένα υλικό του three.js (Lambert ή Basic). Ένα πρόγραμμα shader για όλα
 * (customProgramCacheKey)· τα uniforms ανήκουν στον όροφο. xromaEpilogis = κοινό {value: Color}.
 */
export function meKatastasi(yliko, katastasi, xromaEpilogis) {
  yliko.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, katastasi.uniforms, { uEpil: xromaEpilogis });
    sh.vertexShader = VERTEX_DIL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFid = int(fid + 0.5);');
    sh.fragmentShader = FRAGMENT_DIL + sh.fragmentShader
      .replace('void main() {', 'void main() {\n\tvec4 v3kat = texelFetch(uKat, ivec2(vFid % uKatW, vFid / uKatW), 0);\n\tif (v3kat.r > 0.5) discard;')
      .replace('#include <dithering_fragment>', '\tif (v3kat.g > 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, uEpil, 0.72);\n#include <dithering_fragment>');
  };
  yliko.customProgramCacheKey = () => `v3-stoixeia-${yliko.type}`;
  return yliko;
}

/** Ποια στοιχεία έχει ένα πλέγμα (μοναδικά, από το «fid»). */
export function stoixeiaPlegmatos(geometria) {
  const a = geometria.getAttribute('fid'), ids = new Set();
  for (let i = 0; i < a.count; i++) ids.add(Math.round(a.getX(i)));
  return [...ids];
}

/** Το GLB γράφει _FEATURE_ID_0 → στο three.js «_feature_id_0». Ψευδώνυμο «fid» (ίδιο αντικείμενο, χωρίς αντίγραφο). */
export function psevdonymoFid(geometria) {
  const a = geometria.getAttribute('_feature_id_0');
  if (a) geometria.setAttribute('fid', a);
  else geometria.setAttribute('fid', new THREE.Float32BufferAttribute(new Float32Array(geometria.getAttribute('position').count), 1));
  return a || null;
}
