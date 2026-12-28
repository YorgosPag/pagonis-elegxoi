// Ο στόχος ενός συνδέσμου προς το 3D: ό,τι ζήτησε ο σύνδεσμος φαίνεται ολόκληρο και στο κέντρο.
//   · Τομή που το κόβει μετακινείται όσο χρειάζεται (tomes.js, deixe) και γυρίζει μόλις κλείσει η απομόνωση ή η επιλογή.
//   · Με θέση (thesi_syndesmou.js) η κάμερα πηγαίνει εκεί και όχι σε όλο το στοιχείο, και η θέση παίρνει περίγραμμα.
// Θέση που δεν ακουμπά το στοιχείο (άλλη έκδοση του μοντέλου, λάθος στο φύλλο) δεν σημαδεύεται: λάθος σημάδι είναι χειρότερο από κανένα.
import * as THREE from 'three';
import { misoYpsos } from './kamera.js';
import { seBox3 } from './koutia_thesis.js';
import { seAxones3d, thesiTouHash } from './thesi_syndesmou.js';

/** Σχεδιαστικές τιμές (ADR-0003), σε μέτρα· αλλάζουν ανά σελίδα με το ctx.parametroi (ίδια ονόματα). */
export const PROEPILOGES_STOXOU = Object.freeze({
  perithorioStoxou: 0.6,   // αέρας γύρω από τη θέση στην εστίαση, ίδιος με την εστίαση της επιλογής
  misoSimeiou: 0.15,       // μισή πλευρά του κουτιού όταν δόθηκε μόνο σημείο
  anoxiStoxou: 0.1,        // πόσο έξω από το στοιχείο γίνεται δεκτή μια θέση
  klasmaSimadiou: 0.004,   // πάχος του περιγράμματος, κλάσμα του μισού ύψους της οθόνης
});
// sRGB όπως γράφεται στην οθόνη. Λευκό γύρω από μπλε: ξεχωρίζει πάνω στο ροζ της επιλογής, σε φωτεινό και σε σκοτεινό φόντο.
const XROMA = 0x0b57d0, FOTOSTEFANO = 0xffffff, DIAFANEIA = 0.3;
const ELAXISTO = 1e-3;

// Οι κορυφές μπαίνουν κατευθείαν στη θέση τους στο μοντέλο· το πάχος το προσθέτει ο shader, ώστε να μένει σταθερό στην οθόνη.
const VERTEX = 'attribute vec3 fora; uniform float paxos; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + fora * paxos, 1.0); }';
const FRAGMENT = 'uniform vec3 xroma; uniform float adiafaneia; void main() { gl_FragColor = vec4(xroma, adiafaneia); }';
const PLEYRES = [0, 1, 2].flatMap(k => [0, 1].flatMap(m => {   // 12 τρίγωνα ενός κουτιού με κορυφές 0…7 (bit k = πλευρά στον άξονα k)
  const [a, b] = [1, 2].map(x => 1 << ((k + x) % 3)), o = m << k;
  return [o, o + a, o + a + b, o, o + a + b, o + b];
}));

/** Κουτιά [[min], [max]] → ένα πλέγμα· fora: προς τα πού απλώνει το πάχος κάθε κορυφής. */
function plegma(koutia, apoloma) {
  const thesi = [], fora = [], deiktes = [];
  for (const b of koutia) {
    const arxi = thesi.length / 3;
    for (let v = 0; v < 8; v++) for (let k = 0; k < 3; k++) { const m = (v >> k) & 1; thesi.push(b[m][k]); fora.push(apoloma ? 2 * m - 1 : 0); }
    deiktes.push(...PLEYRES.map(i => arxi + i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(thesi, 3));
  g.setAttribute('fora', new THREE.Float32BufferAttribute(fora, 3));
  g.setIndex(deiktes);
  return g;
}
/** Οι 12 ακμές ενός κουτιού ως κουτιά χωρίς πάχος. */
const akmes = b => [0, 1, 2].flatMap(k => [0, 1].flatMap(i => [0, 1].map(j => [0, 1].map(m => {
  const p = [0, 0, 0], [x, y] = [(k + 1) % 3, (k + 2) % 3];
  p[k] = b[m][k]; p[x] = b[i][x]; p[y] = b[j][y];
  return p;
}))));

function simadi(ctx, P) {
  const skini = new THREE.Scene();
  const neo = (xroma, adiafaneia, seira) => {
    const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { xroma: { value: new THREE.Color().setHex(xroma, THREE.LinearSRGBColorSpace) }, adiafaneia: { value: adiafaneia }, paxos: { value: 0 } },
    }));
    o.renderOrder = seira; o.frustumCulled = false;
    skini.add(o);
    return o;
  };
  const gemisma = neo(XROMA, DIAFANEIA, 0), fotostefano = neo(FOTOSTEFANO, 1, 1), grammi = neo(XROMA, 1, 2);
  let kouti = null;
  ctx.metaSxediasi.push(rr => {
    if (!kouti) return;
    const t = Math.max(1e-4, misoYpsos(ctx.camera, kouti.getCenter(new THREE.Vector3())) * P.klasmaSimadiou) / 2;
    grammi.material.uniforms.paxos.value = t;   // σταθερό πάχος στην οθόνη, όπως οι λαβές της τομής
    fotostefano.material.uniforms.paxos.value = t * 2.2;
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;   // ούτε η τομή ούτε ό,τι είναι μπροστά το κρύβει
    rr.render(skini, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });
  const geometria = (o, g) => { o.geometry.dispose(); o.geometry = g; };
  return {
    vale(b) {
      kouti = b;
      if (b) {
        const akra = [b.min.toArray(), b.max.toArray()], l = akmes(akra);
        geometria(gemisma, plegma([akra], false)); geometria(fotostefano, plegma(l, true)); geometria(grammi, plegma(l, true));
      }
      ctx.zitaSxediasi();
    },
    get kouti() { return kouti && [...kouti.min.toArray(), ...kouti.max.toArray()]; },
    katastrofi() { kouti = null; for (const o of [gemisma, fotostefano, grammi]) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

export function stoxos3d(ctx) {
  const P = { ...PROEPILOGES_STOXOU, ...ctx.parametroi }, S = simadi(ctx, P);
  let energos = null;   // null | 'epilogi' | 'apomonosi': τι κρατά τον στόχο
  function telos() {
    if (!energos) return;
    energos = null;
    S.vale(null);
    ctx.tomes.api.epistrofi();
  }
  const estiase = b => ctx.ploigisi.estiasi('tora', true, b.clone().expandByScalar(P.perithorioStoxou));
  const off = [
    ctx.ev.on('oratotita', o => { if (!o?.mono) telos(); }),   // «Δείξε όλα»
    ctx.ev.on('epilogi', p => { if (!p && energos === 'epilogi') telos(); }),
  ];

  /**
   * Δείχνει την τρέχουσα επιλογή, ή τη `thesi` της (κουτί σε άξονες IFC, thesi_syndesmou.js).
   * → null χωρίς επιλογή στο μοντέλο, αλλιώς { simadi: σημαδεύτηκε, ektos: δόθηκε θέση που δεν ακουμπά το στοιχείο }.
   */
  function deixe(thesi = null) {
    const olo = seBox3(ctx.epilogi.api.kouti());
    if (olo.isEmpty()) return null;
    telos();
    let b = null;
    if (thesi) {
      b = seBox3(seAxones3d(thesi));
      if (b.getSize(new THREE.Vector3()).lengthSq() < ELAXISTO ** 2) b.expandByScalar(P.misoSimeiou);
    }
    const mesa = !!b && olo.clone().expandByScalar(P.anoxiStoxou).intersectsBox(b);
    energos = 'epilogi';
    ctx.tomes.api.deixe(mesa ? olo.clone().union(b) : olo);
    if (mesa) { S.vale(b); estiase(b); } else ctx.epilogi.api.estiasi();
    return { simadi: mesa, ektos: !!b && !mesa };
  }

  /** Το ίδιο για κουτί του 3D χωρίς επιλογή (ιδιοκτησία, syndesmos_akinitou.js): μένει ως το «Δείξε όλα». simadi: και περίγραμμα. */
  function deixeKouti(kouti, { simadi: me = false } = {}) {
    const b = seBox3(kouti);
    telos();
    energos = 'apomonosi';
    ctx.tomes.api.deixe(b);
    if (me) S.vale(b);
    estiase(b);
  }

  return { api: { deixe, deixeKouti, syndesmos: hash => deixe(thesiTouHash(hash)), telos, get simadi() { return S.kouti; } }, katastrofi() { off.forEach(f => f()); S.katastrofi(); } };
}
