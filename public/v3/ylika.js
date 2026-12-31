// Κατάσταση ανά στοιχείο στη GPU (σημ. 12, 14): ένα μικρό DataTexture ανά όροφο, ένα texel ανά στοιχείο
// (_feature_id_0 του GLB). Το shader το διαβάζει με texelFetch: R = κρυφό (discard), G = επιλεγμένο (φωτισμός),
// B = κάτω από τον δείκτη (απαλός φωτισμός πριν από το κλικ, ΕΠΙΛ-01), A = χρώμα κανόνα (ΣΥΓ-02: 0 = κανένα, 1…16 = θέση
// στην παλέτα uPaleta του ορόφου· Navisworks Appearance Profiler / Revit View Filters· 17…32 = χρώμα βάσης, παλέτα uVasi, ΟΨ-ΧΡΩΜ-01).
// Επιλογή / απόκρυψη / απομόνωση = αλλαγή μερικών byte, ΧΩΡΙΣ νέα γεωμετρία και χωρίς σάρωση τριγώνων.
import * as THREE from 'three';
import { kanonikaKampylon } from './akmes.js';
import { stoKleisto } from './arthroseis.js';
import { efarmoseOmali, eisodosOmalis } from './omali_efarmogi.js';
import { PERIGRAMMA_ALLAGIS, XROMATA_ALLAGON } from './xromata_allagon.js';

const PLATOS_MAX = 2048;
export const KANALI = { kryfo: 0, epilogi: 1, perasma: 2, xroma: 3 };
/** Πόσα χρώματα κανόνων χωρά η παλέτα του shader (ΣΥΓ-02· kanones_xromatos.js). */
export const PALETA_KANONON = 16;
const PALETA_VASIS = 16;   // χρώματα βάσης (xromata_opseon.js)
const ME_ZONES = 64;   // βάση με ζώνες σε μέρος όψης (zones_opseon.js): bit πάνω από κάθε άλλη θέση του καναλιού A
const PRIN_APO_ALLAGES = PALETA_KANONON + PALETA_VASIS;   // 33… = χρώμα αλλαγής του προχείρου (proxeiro_3d.js), πάνω από τη βάση και κάτω από τον κανόνα
/** Χρώμα του φωτισμού στο πέρασμα (άλλο από της επιλογής, και πιο απαλό: μείξη 0,35 αντί 0,72). */
export const XROMA_PERASMATOS = { value: new THREE.Color('#38b6ff') };

// Οι ζώνες ενός ορόφου: μία γραμμή ανά ζώνη, 3 texel: [min, στοιχείο] [max, θέση στην uVasi] [κάθετος, 0]
function yfiZonon(data, h) {
  const t = new THREE.DataTexture(data, 3, h, THREE.RGBAFormat, THREE.FloatType);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
const XORIS_ZONES = yfiZonon(new Float32Array(12), 1);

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
    this.uniforms = { uKat: { value: this.tex }, uKatW: { value: this.w }, uPaleta: { value: Array.from({ length: PALETA_KANONON }, () => new THREE.Color()) }, uVasi: { value: Array.from({ length: PALETA_VASIS }, () => new THREE.Color()) }, uVasiOn: { value: 0 }, uZones: { value: XORIS_ZONES }, uZonesN: { value: 0 } };
    this.allagi = null;   // στοιχείο → θέση στα XROMATA_ALLAGON, ή κανένα (null)
    this.zones = null;   // στοιχεία με ζώνες (Set), ή κανένα (null)
    this.vasi = null;   // στοιχείο → θέση στην uVasi, ή κανένα (null)
    this.ekdosiKryfon = 0;   // αλλάζει μόνο με τα κρυφά (σκιές, realistiki.js)· όχι με επιλογή ή πέρασμα του ποντικιού
    this.antik = null;   // στοιχείο που αντικαθιστά πακέτο (antikatastasi.js) → κρυφό κατά την επιλογή του χρήστη· null = κανένα
  }

  get(id, kanali) { return id >= 0 && id < this.n ? this.data[id * 4 + kanali] > 127 : false; }

  /** timi: true / false, ή ένταση 0…1 (ΣΕΛ-ΔΙΑΤ: ελαφριά προ-επισήμανση σε πολλά στοιχεία μαζί, π.χ. 0.5). */
  set(id, kanali, timi) {
    if (id < 0 || id >= this.n) return;
    if (kanali === KANALI.kryfo && this.antik?.has(id)) { this.antik.set(id, !!timi); return; }   // μένει κρυφό· ισχύει όταν φύγει το πακέτο
    const v = typeof timi === 'number' && timi > 0 && timi < 1 ? Math.round(timi * 255) : (timi ? 255 : 0);
    if (this.data[id * 4 + kanali] === v) return;
    this.data[id * 4 + kanali] = v;
    if (kanali === KANALI.kryfo) this.ekdosiKryfon++;
    this.tex.needsUpdate = true;
  }

  /** Χρώμα κανόνα (ΣΥΓ-02): 0 = κανένα, 1…PALETA_KANONON = θέση στην παλέτα. Μόνο το κανάλι A· τα κρυφά δεν αλλάζουν. */
  xroma(id) { const v = id >= 0 && id < this.n ? this.data[id * 4 + KANALI.xroma] : 0; return v > PALETA_KANONON ? 0 : v; }
  valeXroma(id, thesi) {
    if (id < 0 || id >= this.n) return;
    const v = Number.isInteger(thesi) && thesi > 0 && thesi <= PALETA_KANONON ? thesi : this.allagi?.[id] ? PRIN_APO_ALLAGES + this.allagi[id] : this.vasi?.[id] ? PALETA_KANONON + this.vasi[id] : 0;   // χωρίς κανόνα: το χρώμα βάσης
    if (this.data[id * 4 + KANALI.xroma] === v) return;
    this.data[id * 4 + KANALI.xroma] = v;
    this.tex.needsUpdate = true;
  }

  /** Χρώμα βάσης (ΟΨ-ΧΡΩΜ-01): 0 = κανένα, 1…16 = θέση στην uVasi. Κάτω από τον κανόνα: όσο το στοιχείο έχει κανόνα, δεν φαίνεται. */
  valeVasi(id, thesi) {
    if (id < 0 || id >= this.n) return;
    (this.vasi ??= new Uint8Array(this.n))[id] = (Number.isInteger(thesi) && thesi > 0 && thesi <= PALETA_VASIS ? thesi : 0) | (this.zones?.has(id) ? ME_ZONES : 0);
    this.valeXroma(id, this.xroma(id));
  }

  /** Ζώνες χρώματος σε μέρος όψης, πάνω από τη βάση και κάτω από τον κανόνα: [{id, thesi: 1…16, min, max, n}] (zones_opseon.js). Αντικαθιστά όλες. */
  valeZones(lista) {
    const l = lista.filter(z => z.id >= 0 && z.id < this.n && Number.isInteger(z.thesi) && z.thesi > 0 && z.thesi <= PALETA_VASIS).slice(0, PLATOS_MAX), prin = this.zones ?? new Set();
    if (!l.length && !prin.size) return;
    if (this.uniforms.uZones.value !== XORIS_ZONES) this.uniforms.uZones.value.dispose();
    this.zones = new Set(l.map(z => z.id));
    this.uniforms.uZones.value = l.length ? yfiZonon(Float32Array.from(l.flatMap(z => [...z.min, z.id, ...z.max, z.thesi, ...z.n, 0])), l.length) : XORIS_ZONES;
    this.uniforms.uZonesN.value = l.length;
    for (const id of new Set([...prin, ...this.zones])) this.valeVasi(id, (this.vasi?.[id] ?? 0) & ~ME_ZONES);
  }

  /** Χρώμα αλλαγής (ADR-0044): 0 = κανένα, 1…4 = θέση στα XROMATA_ALLAGON. */
  valeAllagi(id, thesi) {
    if (id < 0 || id >= this.n) return;
    (this.allagi ??= new Uint8Array(this.n))[id] = Number.isInteger(thesi) && thesi > 0 && thesi <= XROMATA_ALLAGON.length ? thesi : 0;
    this.valeXroma(id, this.xroma(id));
  }

  /** Όλα τα στοιχεία σε ένα κανάλι (π.χ. «Δείξε όλα» / «Μόνο αυτό»). */
  ola(kanali, timi) {
    const v = timi ? 255 : 0;
    if (kanali === KANALI.kryfo) this.ekdosiKryfon++;
    const antik = kanali === KANALI.kryfo ? this.antik : null;
    for (let i = 0; i < this.n; i++) if (antik?.has(i)) antik.set(i, !!timi); else this.data[i * 4 + kanali] = v;
    this.tex.needsUpdate = true;
  }

  /** Τα στοιχεία (θέσεις) που δείχνει τώρα πακέτο στη θέση τους: κρυφά, χωρίς να χαθεί η επιλογή του χρήστη. → άλλαξε κάτι; */
  antikatastasi(ids) {
    const nea = new Map(ids.filter(i => i >= 0 && i < this.n).map(i => [i, this.kryfoXristi(i)])), palia = this.antik ?? new Map();
    if (nea.size === palia.size && [...nea.keys()].every(i => palia.has(i))) return false;
    this.antik = null;
    for (const [i, kryfo] of palia) if (!nea.has(i)) this.set(i, KANALI.kryfo, kryfo);
    for (const i of nea.keys()) this.set(i, KANALI.kryfo, true);
    if (nea.size) this.antik = nea;
    return true;
  }
  antikathistatai(id) { return !!this.antik?.has(id); }
  /** Κρυφό κατά την επιλογή του χρήστη, χωρίς ό,τι κρύβει πακέτο. */
  kryfoXristi(id) { return this.antik?.get(id) ?? this.get(id, KANALI.kryfo); }
  /** Φαίνεται έστω ένα από τα `plithos` πρώτα στοιχεία; */
  exeiOrato(plithos) {
    for (let i = 0; i < plithos; i++) if (!this.get(i, KANALI.kryfo)) return true;
    return false;
  }

  plithosMe(kanali) {
    let s = 0;
    for (let i = 0; i < this.n; i++) if (this.data[i * 4 + kanali] > 127) s++;
    return s;
  }

  dispose() { this.tex.dispose(); if (this.uniforms.uZones.value !== XORIS_ZONES) this.uniforms.uZones.value.dispose(); }
}

/** Στοίβα (InstancedMesh) → ένα απλό πλέγμα με τα αντίτυπα που φαίνονται τώρα, ένα ένα. Κάθε άλλο πλέγμα γυρίζει ως έχει. */
export function aploPlegma(o) {
  if (!o.isInstancedMesh) return o;
  const g = o.geometry, pos = g.getAttribute('position'), fa = g.getAttribute('fid') || g.getAttribute('_feature_id_0'), n = pos.count;
  const ix = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i), M = new THREE.Matrix4(), v = new THREE.Vector3();
  const P = new Float32Array(n * 3 * o.count), F = new Float32Array(n * o.count), I = new Uint32Array(ix.length * o.count);
  for (let k = 0; k < o.count; k++) {
    o.getMatrixAt(k, M);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M).toArray(P, (k * n + i) * 3); F[k * n + i] = fa.getX(i); }
    for (let i = 0; i < ix.length; i++) I[k * ix.length + i] = k * n + ix[i];
  }
  const e = new THREE.BufferGeometry();
  e.setAttribute('position', new THREE.BufferAttribute(P, 3));
  e.setAttribute('fid', new THREE.BufferAttribute(F, 1));
  e.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(e, o.material);
  o.updateWorldMatrix(true, false);
  m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld = o.matrixWorld;
  return m;
}

/** Τα σημεία ενός πλέγματος ορόφου στον κόσμο (μ.): {thesi: x, y, z ανά σημείο · fid ανά σημείο · deiktes 3 ανά τρίγωνο}. */
export function simeiaKosmou(pigi) {
  const o = aploPlegma(pigi);
  const p = o.geometry.getAttribute('position'), f = o.geometry.getAttribute('fid'), e = o.matrixWorld.elements, n = p.count;
  const thesi = new Float32Array(n * 3), fid = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (let k = 0; k < 3; k++) thesi[i * 3 + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k];
    fid[i] = Math.round(f.getX(i));
  }
  return { thesi, fid, deiktes: o.geometry.index ? o.geometry.index.array : Uint32Array.from({ length: n }, (_, i) => i) };
}

const ALLAGES = { value: XROMATA_ALLAGON.map(x => new THREE.Color(x)) };   // κοινό σε όλους τους ορόφους
const PERIGRAMMA = { value: new THREE.Color(PERIGRAMMA_ALLAGIS) };
const VERTEX_DIL = 'attribute float fid;\nflat varying highp int vFid;\n';
const ZONES_VERTEX_DIL = 'varying highp vec3 vThesiKosmou;\n';
const ZONES_VERTEX = '\n\tvec4 v3thesi = vec4(transformed, 1.0);\n\t#ifdef USE_INSTANCING\n\t\tv3thesi = instanceMatrix * v3thesi;\n\t#endif\n\tvThesiKosmou = (modelMatrix * v3thesi).xyz;';
const ZONES_FRAGMENT_DIL = 'uniform highp sampler2D uZones;\nuniform int uZonesN;\nvarying highp vec3 vThesiKosmou;\n';
const FRAGMENT_DIL = `uniform highp sampler2D uKat;\nuniform int uKatW;\nuniform vec3 uPaleta[${PALETA_KANONON}];\nuniform vec3 uVasi[${PALETA_VASIS}];\nuniform float uVasiOn;\nuniform vec3 uAllages[${XROMATA_ALLAGON.length}];\nuniform vec3 uEpil;\nuniform vec3 uPer;\nuniform vec4 uXarti;\nuniform float uEpilA;\nflat varying highp int vFid;\n`;
// ΣΥΓ-02: χρώμα κανόνα (κανάλι A, θέση 1…16 στην παλέτα) στη θέση του χρώματος του επιπέδου / υλικού. Όχι στις ακμές (μένουν
// μελάνι) ούτε στο X-ray των κρυφών· στις «Γραμμές» το στοιχείο με κανόνα μένει χρωματιστό αντί για χαρτί (όπως το Navisworks).
const XROMA_KANONA = `\n\tif (v3vasi > 0 && uVasiOn > 0.5 && uXarti.w < 0.5 && v3vasi <= ${PALETA_VASIS}) diffuseColor.rgb = uVasi[v3vasi - 1];
\tif (v3zones && uVasiOn > 0.5 && uXarti.w < 0.5) for (int i = 0; i < uZonesN; i++) {
\t\thighp vec4 z0 = texelFetch(uZones, ivec2(0, i), 0), z1 = texelFetch(uZones, ivec2(1, i), 0), zn = texelFetch(uZones, ivec2(2, i), 0);
\t\tif (int(z0.w + 0.5) != vFid || any(lessThan(vThesiKosmou, z0.xyz)) || any(greaterThan(vThesiKosmou, z1.xyz))) continue;
\t\tif (dot(zn.xyz, zn.xyz) > 0.5 && abs(dot(v3kathetos, zn.xyz)) < 0.7 * length(v3kathetos)) continue;
\t\tdiffuseColor.rgb = uVasi[int(z1.w + 0.5) - 1];
\t}
\tif (v3vasi > ${PALETA_VASIS}) diffuseColor.rgb = uAllages[v3vasi - ${PALETA_VASIS + 1}];\n\tint v3xr = int(v3kat.a * 255.0 + 0.5);\n\tif (v3xr > 0) diffuseColor.rgb = uPaleta[v3xr - 1];`;

// ΟΨ-ΧΡΩΜ-01: το χρώμα βάσης φεύγει από το κανάλι A μόλις διαβαστεί. Για ό,τι ρωτά «έχει κανόνα;» (γραμμές, δίκτυα) δεν είναι κανόνας.
const ORIO_VASIS = '0.0647';   // ανάμεσα στο 16/255 και στο 17/255
const XROMA_VASIS = `\n\tint v3vasi = 0;\n\tbool v3zones = false;\n\tif (v3kat.a > ${ORIO_VASIS}) { v3vasi = int(v3kat.a * 255.0 + 0.5) - ${PALETA_KANONON}; v3kat.a = 0.0; }\n\tif (v3vasi >= ${ME_ZONES}) { v3vasi -= ${ME_ZONES}; v3zones = true; }`;

// ακμές (emfanisi.js, 3D-ΑΚΜ-01). Ιεραρχία πάχους (ISO 128-20: φαρδιά προς στενή 2:1) με ένταση, γιατί το WebGL ζωγραφίζει γραμμές 1 px:
//   · περίγραμμα (οι δύο όψεις της ακμής κοιτούν η μία προς και η άλλη από την κάμερα, ή άκρο φύλλου): πλήρης αδιαφάνεια
//   · εσωτερική ακμή: ΜΙΣΗ αδιαφάνεια, και σβήνει ως το 0 όταν το στοιχείο της πιάνει λίγα pixel
// Και τα δύο ξεθωριάζουν όταν οι παράλληλες γραμμές πυκνώνουν κάτω από ~3 px (pykn = απόστασή τους σε μ., uPx = μ. ανά px σε βάθος 1·
// στην ορθογραφική w = 1), αλλιώς κάγκελα και σχάρες γίνονται συμπαγές μελάνι από μακριά· το περίγραμμα όχι κάτω από «elaxisto».
export const AKMES = { esoteriki: 0.5, elaxisto: 0.2, megethosPx: [6, 24] };
const g = x => Number.isInteger(x) ? x.toFixed(1) : String(x);
// Μετατόπιση ακμών προς την κάμερα (αντί για polygonOffset factor στις όψεις, logiki.OFFSET_KLISIS): μια γραμμή πάνω σε όψη
// ραστεροποιείται ως ~px pixel μακριά από το κέντρο του pixel της όψης, άρα θέλει «px · μ.ανά px · εφ(γωνίας όψης)» για να μη
// σβήνει διάστικτα. Το όριο κόβει τη λοξή περίπτωση: max(«megisti» μ., «megistiPx» px), ώστε από μακριά (πολλά εκ. ανά px,
// π.χ. 4 προβολές) οι ακμές να μη χάνονται στις όψεις τους· ακμή στοιχείου πιο πίσω από το όριο δεν περνά ποτέ από όψη.
// η μετατόπιση είναι ανοχή ΜΟΝΟ πάνω στο δικό τους στοιχείο· πάνω σε ξένο ισχύει αυστηρό depth test (akmes_id.js, ID buffer).
export const METATOPISI_AKMON = { px: 1, megisti: 0.01, megistiPx: 2 };
/** Η ίδια μετατόπιση με το shader (μ.): c = |συνημίτονο| της πιο λοξής ορατής όψης της ακμής, mAnaPx = μ. ανά px στο σημείο. */
export function metatopisiAkmis(c, mAnaPx) {
  const cc = Math.max(Math.abs(c), 1e-3);
  return Math.min(Math.max(METATOPISI_AKMON.megisti, METATOPISI_AKMON.megistiPx * mAnaPx), METATOPISI_AKMON.px * mAnaPx * Math.sqrt(Math.max(0, 1 - cc * cc)) / cc);
}
const AKMES_VERTEX_DIL = 'attribute float pykn;\nattribute float fid2;\nattribute float megethos;\nattribute vec4 k1;\nattribute vec4 k2;\nuniform float uPx;\nuniform float uIerarxia;\nvarying float vAkmi;\nflat varying highp int vFid2;\n';
const AKMES_VERTEX = `
\tvFid2 = int(fid2 + 0.5) - 1;
\tvec3 akmiThesi = (modelMatrix * vec4(transformed, 1.0)).xyz;
\tvec3 akmiPros = projectionMatrix[3][3] > 0.5 ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - akmiThesi);
\tbool akmiPerigramma = dot(k2.xyz, k2.xyz) < 0.5 || dot(k1.xyz, akmiPros) * dot(k2.xyz, akmiPros) <= 0.0;
\tfloat akmiPyknotita = clamp(pykn / (uPx * gl_Position.w * 3.0), 0.0, 1.0);
\tfloat akmiMegethos = smoothstep(${g(AKMES.megethosPx[0])}, ${g(AKMES.megethosPx[1])}, megethos / (uPx * gl_Position.w));
\tvAkmi = (akmiPerigramma || uIerarxia < 0.5) ?  max(akmiPyknotita, ${g(AKMES.elaxisto)}) : ${g(AKMES.esoteriki)} * akmiPyknotita * akmiMegethos;
\tfloat akmiC1 = dot(k1.xyz, k1.xyz) < 0.5 ? 1.0 : dot(normalize(k1.xyz), akmiPros), akmiC = abs(akmiC1);   // χωρίς κάθετο: καμία μετατόπιση
\tif (dot(k2.xyz, k2.xyz) >= 0.5) { float akmiC2 = dot(normalize(k2.xyz), akmiPros); akmiC = abs(akmiC1 > 0.0 && akmiC2 > 0.0 ? min(akmiC1, akmiC2) : max(akmiC1, akmiC2)); }
\takmiC = max(akmiC, 0.001);
\tfloat akmiMetat = min(max(${g(METATOPISI_AKMON.megisti)}, ${g(METATOPISI_AKMON.megistiPx)} * uPx * gl_Position.w), ${g(METATOPISI_AKMON.px)} * uPx * gl_Position.w * sqrt(max(0.0, 1.0 - akmiC * akmiC)) / akmiC);
\tvec4 akmiMv = mvPosition;
\takmiMv.xyz += (projectionMatrix[3][3] > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(-mvPosition.xyz)) * akmiMetat;
\tgl_Position = projectionMatrix * akmiMv;`;
const AKMES_FRAGMENT_DIL = 'uniform vec3 uPerigramma;\nvarying float vAkmi;\nflat varying highp int vFid2;\n';
// δεύτερο στοιχείο της ακμής (κοινό όριο δύο στοιχείων): κρύβεται μόνο όταν κρύβονται και τα δύο, επιλέγεται όταν επιλέγεται οποιοδήποτε
const AKMES_FID2 = '\n\tif (vFid2 >= 0) { vec4 k2 = texelFetch(uKat, ivec2(vFid2 % uKatW, vFid2 / uKatW), 0); if (k2.r < 0.5 && (v3kat.r > 0.5 || k2.g > v3kat.g)) v3kat = k2; }';

// ΟΜΑΔ-09: ακμές δικτύων στο χρώμα του συστήματός τους, ανά κορυφή (sys: rgb γραμμικό, w = 1 έχει χρώμα), ώστε ο όροφος να μένει σε ΜΙΑ
// κλήση σχεδίασης. uSystima = πολλαπλασιαστής φωτός· 0 = όλες οι ακμές μελάνι. Στοιχείο με χρώμα κανόνα (κανάλι A) κρατά το μελάνι.
const SYSTIMA_VERTEX_DIL = 'attribute vec4 sys;\nvarying vec4 vSys;\n';
const SYSTIMA_FRAGMENT_DIL = 'uniform float uSystima;\nvarying vec4 vSys;\n';
const SYSTIMA_FRAGMENT = '\n\tif (vSys.a > 0.5 && uSystima > 0.0 && v3kat.a < 0.002) diffuseColor.rgb = vSys.rgb * uSystima;';

const XORIS_IERARXIA = { value: 1 };   // 1 = περίγραμμα / εσωτερικές ακμές, 0 = όλες ίδιες (συρματόπλεγμα)
const XORIS_EMFANISI = { uXarti: { value: new THREE.Vector4(0, 0, 0, 0) }, uEpilA: { value: 0 } };

/**
 * Προσθέτει την κατάσταση στοιχείων σε ένα υλικό του three.js (Lambert ή Basic). Ένα πρόγραμμα shader για όλα
 * (customProgramCacheKey)· τα uniforms ανήκουν στον όροφο. xromaEpilogis = κοινό {value: Color}.
 * emfanisi = {uXarti, uEpilA} του emfanisi.js (μόνο οι επιφάνειες) · monoKryfa: δείχνει μόνο τα κρυφά (X-ray σε απομόνωση)
 * · monoEpilegmena = {value: 0 | 1}: μόνο το επιλεγμένο (gemisma.js) · uPx = {value}: ακμές που ξεθωριάζουν όταν πυκνώνουν · ierarxia = {value: 0 | 1}
 * · systima = {value}: ακμές δικτύων στο χρώμα τους, θέλει το χαρακτηριστικό «sys» (xromaAkmonAnaKoryfi)
 * · idAkmon = akmes_id.idAkmon(ctx).akmes(orofos): μόνο στις ακμές· η μετατόπισή τους ισχύει μόνο πάνω στο δικό τους στοιχείο.
 */
export function meKatastasi(yliko, katastasi, xromaEpilogis, { emfanisi = XORIS_EMFANISI, monoKryfa = false, monoEpilegmena = null, uPx = null, ierarxia = XORIS_IERARXIA, idAkmon = null, systima = null } = {}) {
  if (systima && !uPx) throw new Error('meKatastasi: το χρώμα δικτύου ανά κορυφή (systima) αφορά μόνο ακμές (uPx)');
  if (idAkmon && !uPx) throw new Error('meKatastasi: το ID buffer (idAkmon) αφορά μόνο ακμές (uPx)');
  const id = idAkmon || { uniforms: null, vertexDil: '', vertex: '', fragmentDil: '', fragment: '' };
  const meXroma = !uPx && !monoKryfa;
  yliko.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, katastasi.uniforms, { uAllages: ALLAGES, uEpil: xromaEpilogis, uPer: XROMA_PERASMATOS }, emfanisi, monoEpilegmena && { uMono: monoEpilegmena }, uPx && { uPx, uIerarxia: ierarxia, uPerigramma: PERIGRAMMA }, systima && { uSystima: systima }, id.uniforms);
    sh.vertexShader = VERTEX_DIL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFid = int(fid + 0.5);');
    if (uPx) sh.vertexShader = AKMES_VERTEX_DIL + id.vertexDil + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>${id.vertex}${AKMES_VERTEX}`);   // το βάθος της ακμής ΠΡΙΝ από τη μετατόπιση
    if (meXroma) sh.vertexShader = ZONES_VERTEX_DIL + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>${ZONES_VERTEX}`);
    if (systima) sh.vertexShader = SYSTIMA_VERTEX_DIL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSys = sys;');
    sh.fragmentShader = FRAGMENT_DIL + (meXroma ? ZONES_FRAGMENT_DIL : '') + (monoEpilegmena ? 'uniform float uMono;\n' : '') + (uPx ? AKMES_FRAGMENT_DIL + id.fragmentDil : '') + (systima ? SYSTIMA_FRAGMENT_DIL : '') + sh.fragmentShader
      .replace('void main() {', `void main() {\n\tvec4 v3kat = texelFetch(uKat, ivec2(vFid % uKatW, vFid / uKatW), 0);${uPx ? AKMES_FID2 : ''}${XROMA_VASIS}${meXroma ? '\n\thighp vec3 v3kathetos = cross(dFdx(vThesiKosmou), dFdy(vThesiKosmou));' : ''}\n\tif (v3kat.r ${monoKryfa ? '<' : '>'} 0.5) discard;${monoEpilegmena ? '\n\tif (uMono > 0.5 && v3kat.g < 0.5) discard;' : ''}${id.fragment}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tif (uXarti.w > 0.5) diffuseColor.rgb = uXarti.rgb;' + (systima ? SYSTIMA_FRAGMENT : '') + (uPx ? `\n\tdiffuseColor.a *= vAkmi;\n\tif (v3vasi > ${PALETA_VASIS}) diffuseColor = vec4(uPerigramma, min(1.0, diffuseColor.a * 2.0));` : '') + (meXroma ? XROMA_KANONA : ''))
      .replace('#include <opaque_fragment>', `\tif (${meXroma ? `v3vasi <= ${PALETA_VASIS} && ` : ''}uXarti.w > 0.5 && uXarti.w < 1.5${meXroma ? ' && v3kat.a < 0.002' : ''}) outgoingLight = uXarti.rgb;\n#include <opaque_fragment>`)
      .replace('#include <premultiplied_alpha_fragment>', '\tif (v3kat.g > 0.5) gl_FragColor = vec4(mix(gl_FragColor.rgb, uEpil, 0.72), max(gl_FragColor.a, uEpilA));\n\telse if (v3kat.b > 0.1) gl_FragColor.rgb = mix(gl_FragColor.rgb, uPer, 0.35 * v3kat.b);\n#include <premultiplied_alpha_fragment>');
  };
  yliko.customProgramCacheKey = () => `v3-stoixeia-${yliko.type}${monoKryfa ? '-kryfa' : ''}${monoEpilegmena ? '-mono' : ''}${uPx ? '-akmes2' : ''}${idAkmon ? '-id' : ''}${systima ? '-sys' : ''}`;
  return yliko;
}

/** Χρώμα δικτύου ανά κορυφή ακμής: fid ανά κορυφή, systimata = Map(στοιχείο → χρώμα) → «sys» (rgb γραμμικό, w = 1 μόνο όπου υπάρχει χρώμα). */
export function xromaAkmonAnaKoryfi(fid, systimata) {
  const sys = new Uint8Array(fid.length * 4), c = new THREE.Color(), ana = new Map([...systimata].map(([id, x]) => [id, [...c.set(x).toArray().map(v => Math.round(v * 255)), 255]]));
  for (let i = 0; i < fid.length; i++) { const x = ana.get(Math.round(fid[i])); if (x) sys.set(x, i * 4); }
  return new THREE.BufferAttribute(sys, 4, true);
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

/** Η κοινή ανάλυση καμπυλών του πλέγματος (μάσκα των βημάτων καμπύλης, akmes.js): ακμές και ομαλή σκίαση την υπολογίζουν μία φορά. */
export const cacheKampylon = geometria => (geometria.userData.kampyles ??= {});

/**
 * Ομαλή σκίαση στις καμπύλες του πλέγματος (3D-ΑΚΜ-02): κάθετα ανά κορυφή από το akmes.js (Int8, normalized), και οι
 * κορυφές στις ακμές διπλασιάζονται (κάθε χαρακτηριστικό αντιγράφεται με τον τύπο του· ψευδώνυμα όπως «fid» μένουν το ίδιο
 * αντικείμενο). Πλέγμα χωρίς καμπύλες: δεν αλλάζει τίποτα, επιστρέφει false και μένει η επίπεδη σκίαση (flatShading).
 * Χρειάζεται το «fid» (psevdonymoFid πρώτα). Τα παλιά buffers της GPU ελευθερώνονται (dispose· το three.js ανεβάζει τα νέα).
 */
export function omaliSkiasi(geometria) {
  const cache = cacheKampylon(geometria);
  if (cache.maska === null) return false;
  const { thesi, fid, deiktes } = eisodosOmalis(geometria), ap = kanonikaKampylon(thesi, deiktes, fid, cache);
  if (!ap) return false;
  efarmoseOmali(geometria, ap);
  return true;
}

// χωρίς timeout: όσο κινείται η εικόνα δεν υπάρχει αδράνεια, και ένα πλέγμα στη μέση της κίνησης θα έριχνε τα καρέ
const idleProepilogi = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f) : setTimeout(f, 0));

/**
 * Η ομαλή σκίαση ΜΕΤΑ τη φόρτωση (3D-ΑΚΜ-02): το μοντέλο φαίνεται αμέσως με επίπεδη σκίαση, και ένα πλέγμα ανά αδρανές διάστημα
 * (requestIdleCallback, αλλιώς setTimeout) περνά από το omaliSkiasi. Όταν βγει καμπύλο: userData.omalo, flatShading = false στο
 * βασικό και στο ρεαλιστικό υλικό (αν υπάρχει), και `energo(o)` για τα υπόλοιπα (φαντάσματα, νέα σχεδίαση).
 * @returns {{telos: Promise<boolean>, akyrosi(): void, allages: number}}  telos: true όταν τελείωσαν όλα, false αν ακυρώθηκε·
 *   allages = πόσα πλέγματα πήραν ομαλή σκίαση
 */
export function ouraOmalis(plegmata, { idle = idleProepilogi, energo = () => {} } = {}) {
  const oura = plegmata.slice();
  let akyro = false, allages = 0, teleiose;
  const telos = new Promise(r => { teleiose = r; });
  const vima = () => {
    if (akyro) return teleiose(false);
    const o = oura.shift();
    if (!o) return teleiose(true);
    if (stoKleisto(o, () => omaliSkiasi(o.geometry))) {   // κουρτίνα που ξεκίνησε τυλιγμένη: από την κλειστή της μορφή
      o.userData.omalo = true;
      for (const m of [o.userData.vasiko, o.userData.realistiko]) if (m) { m.flatShading = false; m.needsUpdate = true; }
      allages++; energo(o);
    }
    idle(vima);
  };
  idle(vima);
  return { telos, akyrosi() { akyro = true; }, get allages() { return allages; } };
}
