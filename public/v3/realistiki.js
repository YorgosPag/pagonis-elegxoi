// Ρεαλιστική προβολή (3D-ΠΡΟΒ 3), όπως το «Realistic» του Revit / το «Full Render» του Navisworks: υλικά PBR με το χρώμα του
// ΥΛΙΚΟΥ από το IFC (yliko_rgb, η ίδια πηγή που διαβάζει κάθε εξαγωγή του IFC), φως περιβάλλοντος και σκιές σε πραγματικό χρόνο.
// Κατά απαίτηση: τίποτα από αυτά δεν φτιάχνεται πριν διαλεχτεί η προβολή. Το φως περιβάλλοντος παράγεται εδώ (ουρανός / έδαφος
// με κλίση χρώματος → PMREM του three.js): ΚΑΝΕΝΑ αρχείο δεν κατεβαίνει, άρα 0 byte από το όριο μεταφοράς του Spark.
// Υφές: όχι ακόμη· τα GLB δεν έχουν UV και οι υφές δεν έχουν καταγεγραμμένη άδεια (αναφορά 3D-ΠΡΟΒ-3).
//
// Σκιές: ΜΙΑ κατευθυντική πηγή (ο ήλιος της σκηνής). Ο χάρτης σκιάς ξαναϋπολογίζεται ΜΟΝΟ όταν αλλάξει κάτι που τον επηρεάζει
// (όροφοι, κρυφά στοιχεία, τομές, ποιότητα), όχι όταν κινείται η κάμερα. Τα κρυφά στοιχεία και ό,τι κόβει μια τομή δεν ρίχνουν σκιά.
// Προσαρμοστική ποιότητα: αρχική κατά συσκευή (μνήμη, κάρτα γραφικών) και αυτόματη πτώση όταν η κίνηση πέσει κάτω από 30 καρέ/″.
import * as THREE from 'three';
import { LOGISMIKO } from './grafika_logismikou.js';
import { meKatastasi } from './ylika.js';
import { xromaSxhmatikou } from './styl_provolis.js';
import { ADIAFANEIA_TZAMIOU, XROMA_XORIS_YLIKO } from './stathera_ylikou.js';
import { adiafaneiaFyllou } from './fylla_yalopinaka.js';
import { xromaSystimatos } from './xroma_systimatos.js';
import { meYfi } from './yfes_ylikon.js';

export const POIOTITES = ['ypsili', 'mesaia', 'xamili'];
/** Αδιαφάνεια του τζαμιού στη ρεαλιστική, όταν δεν την ορίζει στυλ προβολής (για συμβατότητα: η τιμή ζει στο stathera_ylikou.js). */
export { ADIAFANEIA_TZAMIOU };
/** skia: πλευρά του χάρτη σκιάς σε px (0 = χωρίς σκιές) · malaki: μαλακές άκρες (PCF soft). */
export const RYTHMISEIS = { ypsili: { skia: 2048, malaki: true }, mesaia: { skia: 1024, malaki: false }, xamili: { skia: 0, malaki: false } };
export const ORIO_FPS = 30;
const MAX_TOMES = 8;                                   // κουτί τομής (6) + οριζόντια + κατακόρυφη
const ILIOS = new THREE.Vector3(-40, 80, 60).normalize();   // προεπιλογή: ίδια κατεύθυνση με τον ήλιο της σκιασμένης προβολής (pyrinas.js)
// ΗΛΙΟΣ-3D: ο «Ήλιος» του viewer (ilios_ui.js, θέση από το ilios.js) την αλλάζει με το oriseIlio· χωρίς αυτόν, η προεπιλογή.
export const ILIOS_PROEPILOGI = Object.freeze({ entasi: 2.2, periballon: 0.9 });

/** Αρχική ποιότητα κατά συσκευή: απόδοση με λογισμικό ή ≤ 2 GB → χαμηλή · ≤ 4 GB → μεσαία · αλλιώς υψηλή. */
export function arxikiPoiotita({ mnimi, gpu } = {}) {
  if (LOGISMIKO.test(gpu || '')) return 'xamili';
  if (Number.isFinite(mnimi) && mnimi <= 2) return 'xamili';
  if (Number.isFinite(mnimi) && mnimi <= 4) return 'mesaia';
  return 'ypsili';
}

/**
 * Αυτόματη πτώση: κάθε μέτρηση της κίνησης (γεγονός «apodosi», παράθυρο 1,5″) κάτω από ORIO_FPS κατεβάζει ένα επίπεδο,
 * το πολύ μία φορά ανά `anamoni` ms (ο νέος χάρτης σκιάς χρειάζεται λίγα καρέ για να φανεί στη μέτρηση). Ποτέ αυτόματη άνοδος:
 * όπως οι «αργοί» όροφοι του apodosi.js, ό,τι αποδείχτηκε αργό μένει ελαφρύ ώσπου να το αλλάξει ο θεατής.
 */
export function prosarmogiPoiotitas(arxiki, { anamoni = 2000 } = {}) {
  let p = POIOTITES.includes(arxiki) ? arxiki : POIOTITES[0], teleytaia = -Infinity;
  return {
    get poiotita() { return p; },
    orise(x) { if (POIOTITES.includes(x)) p = x; return p; },
    /** st = {fps, kare}, t = ms· επιστρέφει τη νέα ποιότητα αν άλλαξε, αλλιώς null. */
    metrisi(st, t) {
      if (!st || !(st.kare >= 20) || !(st.fps < ORIO_FPS) || t - teleytaia < anamoni) return null;
      const i = POIOTITES.indexOf(p);
      if (i >= POIOTITES.length - 1) return null;
      teleytaia = t; p = POIOTITES[i + 1];
      return p;
    },
  };
}

/** Ουρανός / ορίζοντας / έδαφος με κλίση χρώματος και ένας φωτεινός δίσκος προς τον ήλιο: σκηνή για το PMREM (δική μας, χωρίς αρχείο). */
export function skiniPeriballontos() {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24), p = geo.getAttribute('position'), xr = new Float32Array(p.count * 3);
  const ouranos = new THREE.Color(0.62, 0.74, 0.92), orizontas = new THREE.Color(0.96, 0.95, 0.92), edafos = new THREE.Color(0.34, 0.32, 0.29), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 50;
    if (y >= 0) c.copy(orizontas).lerp(ouranos, Math.pow(y, 0.6)); else c.copy(orizontas).lerp(edafos, Math.min(1, -y * 4));
    c.toArray(xr, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(xr, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const diskos = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.7, 5.2) }));
  diskos.position.copy(ILIOS).multiplyScalar(40);
  s.add(diskos);
  return s;
}

/**
 * Το υλικό σκιάς ενός ορόφου: βάθος, με την κατάσταση στοιχείων (κρυφά → discard) και τα επίπεδα τομής (ό,τι κόβεται δεν ρίχνει
 * σκιά). Τα επίπεδα του renderer (clippingPlanes) ΔΕΝ εφαρμόζονται στο πέρασμα σκιάς του three.js, γι' αυτό μπαίνουν εδώ, σε κόσμο.
 */
export function ylikoSkias(kat, xromaEpilogis, uTomes) {
  const m = meKatastasi(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), kat, xromaEpilogis);
  const prin = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prin(sh, r);
    Object.assign(sh.uniforms, uTomes);
    sh.vertexShader = 'varying vec3 vV3Kosmos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvV3Kosmos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef USE_INSTANCING\n\tvV3Kosmos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    sh.fragmentShader = `uniform vec4 uTomes[${MAX_TOMES}];\nuniform int uNTomes;\nvarying vec3 vV3Kosmos;\n` + sh.fragmentShader.replace('void main() {',
      `void main() {\n\tfor (int i = 0; i < ${MAX_TOMES}; i++) { if (i >= uNTomes) break; if (dot(vV3Kosmos, uTomes[i].xyz) + uTomes[i].w < 0.0) discard; }`);
  };
  const kleidi = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${kleidi()}-skia`;
  return m;
}

/** Τα ενεργά επίπεδα τομής → uniform (normal, constant)· κρατείται ό,τι ισχύει στο three.js: distanceToPoint ≥ 0. */
export function grapseTomes(plana, uTomes) {
  const n = Math.min(MAX_TOMES, plana.length);
  for (let i = 0; i < MAX_TOMES; i++) {
    const p = plana[i];
    if (i < n) uTomes.uTomes.value[i].set(p.normal.x, p.normal.y, p.normal.z, p.constant); else uTomes.uTomes.value[i].set(0, 0, 0, 0);
  }
  uTomes.uNTomes.value = n;
  return n;
}

export function realistiki(ctx) {
  const { renderer, scene } = ctx;
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const prosarmogi = prosarmogiPoiotitas(ctx.r.poiotita || ctx.poiotita3d?.realistiki || arxikiPoiotita({ mnimi: globalThis.navigator?.deviceMemory, gpu }));
  const uTomes = { uTomes: { value: Array.from({ length: MAX_TOMES }, () => new THREE.Vector4()) }, uNTomes: { value: 0 } };
  const ylikaOrofon = new Map();   // rec → υλικό σκιάς
  let energi = false, periballon = null, ypografi = '', enimeroseisSkias = 0;
  const kat = ILIOS.clone();   // κατεύθυνση ΠΡΟΣ τον ήλιο
  let entasiPeriballontos = ILIOS_PROEPILOGI.periballon;

  const ilios = new THREE.DirectionalLight(0xffffff, ILIOS_PROEPILOGI.entasi);
  ilios.name = 'realistiki-ilios';
  Object.assign(ilios.shadow, { bias: -0.0004 });
  ilios.visible = false;
  scene.add(ilios, ilios.target);

  /** Αδιαφάνεια του τζαμιού: του στυλ «Σχηματικό» (styl_provolis.js) ή η προεπιλογή. */
  const adiafaneiaTzamiou = o => adiafaneiaFyllou(ctx.styl?.tzami.adiafaneia ?? ADIAFANEIA_TZAMIOU, o.userData.fylla);

  const xromaYlikou = e => xromaSystimatos(e) || e.yliko_rgb || e.layer_rgb || XROMA_XORIS_YLIKO;

  /** Υλικό PBR ενός πλέγματος, φτιαγμένο την πρώτη φορά που χρειάζεται. Χρώμα = υλικό του IFC· τζάμι = το χρώμα του θέματος. */
  function yliko(o) {
    if (o.userData.realistiko) return o.userData.realistiko;
    const vasi = o.userData.vasiko, e = vasi.userData, tzami = !!o.userData.tzami;
    const m = meKatastasi(new THREE.MeshStandardMaterial({
      flatShading: !o.userData.omalo, side: vasi.side, roughness: tzami ? 0.08 : 0.85, metalness: 0,
      transparent: tzami, opacity: tzami ? adiafaneiaTzamiou(o) : 1, depthWrite: !tzami, polygonOffset: true, polygonOffsetFactor: vasi.polygonOffsetFactor, polygonOffsetUnits: vasi.polygonOffsetUnits,   // ίδιος ρόλος στρώσης με τη σκιασμένη (3D-ΦΙΝ-01)
    }), ctx.FL.get(o.userData.orofos).kat, ctx.xromaEpilogis, { emfanisi: ctx.emfanisi.uniforms });
    if (o.userData.yfi) meYfi(m, ctx.yfes.realistiki, { realistiki: true });
    m.userData = e;
    m.color.set(ctx.styl ? xromaSxhmatikou(e, tzami, ctx.styl) : tzami ? ctx.xromata().tzami : xromaYlikou(e));   // και ο ήλιος κρατά το στυλ
    o.userData.realistiko = m;
    return m;
  }

  function skiaOrofou(rec) {
    if (!ylikaOrofon.has(rec)) ylikaOrofon.set(rec, ylikoSkias(rec.kat, ctx.xromaEpilogis, uTomes));
    return ylikaOrofon.get(rec);
  }

  function ftiaxePeriballon() {
    const pm = new THREE.PMREMGenerator(renderer), plana = renderer.clippingPlanes, s = skiniPeriballontos();
    renderer.clippingPlanes = [];   // οι τομές θα έκοβαν και τον ουρανό
    try { periballon = pm.fromScene(s, 0.04); } finally {
      renderer.clippingPlanes = plana; pm.dispose();
      s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
  }

  function valePoiotita() {
    const r = RYTHMISEIS[prosarmogi.poiotita], skies = energi && r.skia > 0;
    const typos = r.malaki ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.enabled !== skies || (skies && renderer.shadowMap.type !== typos)) {
      renderer.shadowMap.enabled = skies; renderer.shadowMap.type = typos;
      for (const rec of ctx.FL.values()) for (const o of rec.meshes) if (o.userData.realistiko) o.userData.realistiko.needsUpdate = true;
      ypografi = '';   // ξανά χάρτης σκιάς στο επόμενο καρέ
    }
    renderer.shadowMap.autoUpdate = false;
    ilios.castShadow = skies && ilios.intensity > 0;   // ήλιος κάτω από τον ορίζοντα: καμία σκιά
    if (skies && ilios.shadow.mapSize.x !== r.skia) { ilios.shadow.mapSize.set(r.skia, r.skia); ilios.shadow.map?.dispose(); ilios.shadow.map = null; ypografi = ''; }
  }

  /** Ο ήλιος και η κάμερα σκιάς αγκαλιάζουν όσους ορόφους φαίνονται. */
  function prosarmoseIlio() {
    const b = ctx.oria();
    if (b.isEmpty()) return;
    const k = b.getCenter(new THREE.Vector3()), R = Math.max(1, b.getSize(new THREE.Vector3()).length() / 2);
    ilios.target.position.copy(k);
    ilios.position.copy(kat).multiplyScalar(2 * R).add(k);
    Object.assign(ilios.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.1, far: 4 * R });
    ilios.shadow.camera.updateProjectionMatrix();
    ilios.target.updateMatrixWorld(); ilios.updateMatrixWorld();
  }

  /** Σε κάθε καρέ, φθηνά: αλλαγή σε ορόφους / κρυφά / τομές ⇒ νέος χάρτης σκιάς. Η κάμερα δεν μετρά. */
  function prinTiSxediasi() {
    if (!energi || !ilios.castShadow) return;
    const plana = renderer.clippingPlanes || [];
    let y = `${prosarmogi.poiotita}|${kat.x},${kat.y},${kat.z}|${plana.map(p => `${p.normal.x},${p.normal.y},${p.normal.z},${p.constant}`).join(';')}`;
    for (const rec of ctx.FL.values()) if (rec.kat) y += `|${rec.id}:${rec.group.visible ? 1 : 0}:${rec.kat.ekdosiKryfon}`;   // όχι tex.version: η επιλογή και το πέρασμα δεν αλλάζουν σκιές
    if (y === ypografi) return;
    ypografi = y;
    grapseTomes(plana, uTomes);
    prosarmoseIlio();
    renderer.shadowMap.needsUpdate = true;
    enimeroseisSkias++;
  }

  /** Μπαίνει / βγαίνει η προβολή: φώτα, περιβάλλον, σκιές, υλικά. Τα υλικά τα αλλάζει το emfanisi.js. */
  function energo(on) {
    if (on && !periballon) ftiaxePeriballon();
    energi = on;
    scene.environment = on ? periballon.texture : null;
    scene.environmentIntensity = entasiPeriballontos;
    ilios.visible = on;
    for (const f of ctx.fota || []) f.visible = !on;
    for (const rec of ctx.FL.values()) {
      if (!rec.kat) continue;
      const skia = on ? skiaOrofou(rec) : undefined;
      for (const o of rec.meshes) { o.castShadow = on && !o.userData.tzami; o.receiveShadow = on; o.customDepthMaterial = skia; }
    }
    valePoiotita();
  }

  function vapse(x) {
    for (const rec of ctx.FL.values()) for (const o of rec.meshes) {
      const m = o.userData.realistiko;
      if (!m) continue;
      m.color.set(ctx.styl ? xromaSxhmatikou(m.userData, o.userData.tzami, ctx.styl) : o.userData.tzami ? x.tzami : xromaYlikou(m.userData));
      if (o.userData.tzami) m.opacity = adiafaneiaTzamiou(o);
    }
  }

  // αυτόματη πτώση ποιότητας: από τις μετρήσεις της κίνησης (apodosi.js)
  ctx.ev.on('apodosi', st => {
    if (!energi || ctx.poiotita3d?.katigoria === 'pliris') return;
    // χωρίς τα μεμονωμένα κολλήματα: η ποιότητα δεν ανεβαίνει ποτέ ξανά μόνη της, άρα δεν πρέπει να την κατεβάσουν (3D-ΕΛΑΦ-01)
    const p = prosarmogi.metrisi({ ...st, fps: st.fps_xoris_kollima ?? st.fps }, performance.now());
    if (p) { valePoiotita(); ctx.ev.emit('poiotita', { poiotita: p, aytomata: true }); ctx.zitaSxediasi(); }
  });

  /**
   * ΗΛΙΟΣ-3D: κατεύθυνση {x, y, z} προς τον ήλιο (ilios.js → kateythynsiSkinis), ένταση και φως περιβάλλοντος·
   * null = η προεπιλογή. Ένταση 0 (κάτω από τον ορίζοντα) ⇒ καμία σκιά.
   */
  function oriseIlio(k) {
    if (k && [k.x, k.y, k.z].every(Number.isFinite)) kat.set(k.x, k.y, k.z).normalize(); else kat.copy(ILIOS);
    ilios.intensity = Number.isFinite(k?.entasi) ? Math.max(0, k.entasi) : ILIOS_PROEPILOGI.entasi;
    entasiPeriballontos = Number.isFinite(k?.periballon) ? Math.max(0, k.periballon) : ILIOS_PROEPILOGI.periballon;
    if (energi) scene.environmentIntensity = entasiPeriballontos;
    valePoiotita();
    ypografi = '';   // νέος χάρτης σκιάς στο επόμενο καρέ
    ctx.zitaSxediasi?.();
  }

  return {
    yliko, energo, vapse, prinTiSxediasi, oriseIlio,
    /** Η τωρινή κατεύθυνση προς τον ήλιο και η ένταση (για τεστ και για την ένδειξη). */
    ilios: () => ({ x: kat.x, y: kat.y, z: kat.z, entasi: ilios.intensity, skies: !!(energi && ilios.castShadow) }),
    get energi() { return energi; },
    katastrofi() {
      energo(false);
      periballon?.dispose(); periballon = null;
      for (const m of ylikaOrofon.values()) m.dispose();
      ilios.shadow.map?.dispose(); ilios.dispose(); scene.remove(ilios, ilios.target);
    },
    api: {
      /** Ποιότητα της ρεαλιστικής: 'ypsili' | 'mesaia' | 'xamili'· χωρίς όρισμα επιστρέφει την τρέχουσα. */
      poiotita(p) {
        if (p !== undefined && POIOTITES.includes(p) && p !== prosarmogi.poiotita) {
          prosarmogi.orise(p); valePoiotita(); ctx.ev.emit('poiotita', { poiotita: p, aytomata: false }); ctx.zitaSxediasi();
        }
        return prosarmogi.poiotita;
      },
      katastasi: () => ({ energi, poiotita: prosarmogi.poiotita, skies: !!(energi && ilios.castShadow), periballon: !!periballon, enimeroseisSkias, gpu }),
    },
  };
}
