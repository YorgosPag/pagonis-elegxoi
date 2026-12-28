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
  paxosSimadiou: 0.004,    // πάχος του περιγράμματος, κλάσμα του μισού ύψους της οθόνης
});
// Λευκό γύρω από μπλε: ξεχωρίζει πάνω στο ροζ της επιλογής, σε φωτεινό και σε σκοτεινό φόντο.
const XROMA = 0x0b57d0, FOTOSTEFANO = 0xffffff, DIAFANEIA = 0.3;
const ELAXISTO = 1e-3;

/** Οι 12 ακμές ενός κουτιού: [άξονας κατά μήκος, πλευρά (0 | 1) στους δύο άλλους]. */
const AKMES = [0, 1, 2].flatMap(k => [0, 1].flatMap(a => [0, 1].map(b => [k, a, b])));

function simadi(ctx, P) {
  const skini = new THREE.Scene(), kyvos = new THREE.BoxGeometry(1, 1, 1);
  const yliko = (color, opacity) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, depthWrite: false });
  const ylika = [yliko(XROMA, DIAFANEIA), yliko(FOTOSTEFANO, 1), yliko(XROMA, 1)];
  const neo = (m, seira) => { const o = new THREE.Mesh(kyvos, m); o.renderOrder = seira; skini.add(o); return o; };
  const gemisma = neo(ylika[0], 0), ravdoi = [[ylika[1], 2.2, 1], [ylika[2], 1, 2]].flatMap(([m, fores, seira]) => AKMES.map(akmi => ({ o: neo(m, seira), akmi, fores })));
  let kouti = null;
  ctx.metaSxediasi.push(rr => {
    if (!kouti) return;
    const kentro = kouti.getCenter(new THREE.Vector3()), t = Math.max(1e-4, misoYpsos(ctx.camera, kentro) * P.paxosSimadiou);
    for (const { o, akmi: [k, a, b], fores } of ravdoi) {   // σταθερό πάχος στην οθόνη, όπως οι λαβές της τομής
      const [i, j] = [0, 1, 2].filter(x => x !== k), paxos = t * fores;
      o.position.copy(kentro).setComponent(i, (a ? kouti.max : kouti.min).getComponent(i)).setComponent(j, (b ? kouti.max : kouti.min).getComponent(j));
      o.scale.setScalar(paxos).setComponent(k, kouti.max.getComponent(k) - kouti.min.getComponent(k) + paxos);
    }
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;   // ούτε η τομή ούτε ό,τι είναι μπροστά το κρύβει
    rr.render(skini, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });
  return {
    vale(b) {
      kouti = b;
      if (b) { b.getCenter(gemisma.position); b.getSize(gemisma.scale).clampScalar(ELAXISTO, Infinity); }
      ctx.zitaSxediasi();
    },
    get kouti() { return kouti && [...kouti.min.toArray(), ...kouti.max.toArray()]; },
    katastrofi() { kouti = null; kyvos.dispose(); for (const m of ylika) m.dispose(); },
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
