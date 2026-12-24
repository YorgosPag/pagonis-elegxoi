// ΜΕΤ-ΣΕΛ (pagonis-bim#305, απόφαση 5/5): το 3D της «Μετακίνησης», όπως η Move του Revit / το gizmo του Autodesk Viewer.
//   · ΦΑΝΤΑΣΜΑ του επιλεγμένου στοιχείου (τα τρίγωνα και οι πραγματικές ακμές του, ημιδιαφανή) στη νέα θέση· το στοιχείο
//     του μοντέλου ΔΕΝ κινείται (Κ-099: η σελίδα στέλνει αίτημα, δεν αλλάζει το μοντέλο).
//   · τρία ΒΕΛΑΚΙΑ X / Y / Z του IFC (κόκκινο / πράσινο / μπλε) στο κέντρο του φαντάσματος, σταθερού μήκους στην οθόνη·
//     σύρσιμο ενός βέλους = κίνηση μόνο σε εκείνον τον άξονα, με κούμπωμα σε άκρες άλλων στοιχείων (έλξη σε pixel) ή σε βήμα
//     (metakinisi.koumpoma). Το σύρσιμο ΔΕΝ περιστρέφει την κάμερα: το pointerdown πιάνεται πριν φτάσει στην πλοήγηση.
//   · ΕΝΔΕΙΞΗ απόστασης («Δ = 0,10 m») δίπλα στο φάντασμα.
// Η λογική (κούμπωμα, άξονες, κείμενα) είναι στο metakinisi.js· το πάνελ dx / dy / dz στο metakinisi_ui.js, που μιλά με
// αυτό το module μέσω { arxi, thesi, telos }.
import {
  parametroiMetakinisis, ifcSeThree, koutiIfc, koumpoma, stoxoiAxona, parametrosStonAxona, apostasiApoTmima, endeixiApostasis, strongylo,
} from './metakinisi.js';
import { geometriaStoixeiou } from './metrisi3d.js';

const MIKOS_BELOUS_PX = 70;   // σταθερό μήκος των βελών στην οθόνη (όπως τα gizmo του Revit / Blender)
// ADR-0017 (#640): tokens του koino.css, χωρίς εφεδρικά hex — το --fg δεν υπάρχει (ορφανό), γίνεται --ink· τα --bg/--line
// υπάρχουν ήδη στο koino.css, περιττό το εφεδρικό hex. Δηλωμένη αλλαγή: η γωνία 3px → --r-sm (6px).
const STYL_ETIKETAS = 'position:absolute;left:0;top:0;pointer-events:none;z-index:4;transform:translate(-50%,-140%);'
  + 'font:600 12px/1.2 system-ui,sans-serif;padding:2px 6px;border-radius:var(--r-sm);white-space:nowrap;'
  + 'color:var(--ink);background:var(--bg);border:1px solid var(--line)';

export function metakinisi3d(ctx) {
  const { THREE, canvas, scene, signal } = ctx;
  const egg = canvas.ownerDocument, goneas = canvas.parentElement;
  const raycaster = new THREE.Raycaster();
  let energo = null;   // { rec, id, kouti, kentro(three), d: [dx,dy,dz] IFC, stoxoi: [[],[],[]], P, allagi, omada, vel, vele }
  let syrsimo = null;  // { axonas, t0, d0, eidos }
  let etiketa = null;

  if (egg && goneas && !signal?.aborted) {
    etiketa = egg.createElement('div');
    etiketa.className = 'v3-metakinisi-etiketa';
    etiketa.setAttribute('style', STYL_ETIKETAS);
    etiketa.style.display = 'none';
    goneas.append(etiketa);
    signal?.addEventListener?.('abort', () => etiketa?.remove());
  }

  /** Το στοιχείο του GLB που αντιστοιχεί στο feature της σελίδας: { rec, id } (ταυτότητα αντικειμένου, αλλιώς GlobalId). */
  function vresStoixeio(f) {
    const gid = Array.isArray(f?.gid) ? f.gid[0] : f?.gid;
    let apoGid = null;
    for (const rec of ctx.FL.values()) {
      const i = rec.feats.indexOf(f);
      if (i >= 0) return { rec, id: i };
      if (!apoGid && gid) {
        const j = rec.feats.findIndex(x => (Array.isArray(x?.gid) ? x.gid.includes(gid) : x?.gid === gid));
        if (j >= 0) apoGid = { rec, id: j };
      }
    }
    return apoGid;
  }

  const xroma = c => new THREE.Color(c);
  const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);

  function ftiaxeFantasma(rec, id, P) {
    const { trigona, akmes } = geometriaStoixeiou(rec, id);
    const omada = new THREE.Group();
    omada.name = 'v3-metakinisi';
    omada.renderOrder = 10;
    if (trigona.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(trigona, 3));
      const m = new THREE.MeshBasicMaterial({
        color: xroma(P.xromata.fantasma), transparent: true, opacity: P.xromata.fantasma_adiafaneia, depthWrite: false, side: THREE.DoubleSide,
      });
      omada.add(new THREE.Mesh(g, m));
    }
    if (akmes.length) {
      const a = new Float32Array(akmes.length * 6);
      akmes.forEach(([p, q], i) => a.set([p.x, p.y, p.z, q.x, q.y, q.z], i * 6));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      omada.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: xroma(P.xromata.akmes), transparent: true, depthTest: false })));
    }
    // τα βέλη: γραμμή + κώνος ανά άξονα του IFC, σε δική τους ομάδα (κλίμακα ανά καρέ ώστε να έχουν σταθερό μήκος στην οθόνη)
    const vel = new THREE.Group();
    const dir = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(ifcSeThree);
    const vele = ['X', 'Y', 'Z'].map((ax, i) => {
      const yl = new THREE.MeshBasicMaterial({ color: xroma(P.xromata[ax]), depthTest: false, transparent: true });
      const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8), yl);
      const kon = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 12), yl);
      gr.position.set(0, 0.4, 0); kon.position.set(0, 0.9, 0);
      const b = new THREE.Group();
      b.add(gr, kon);
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3(dir[i]));
      b.renderOrder = 11;
      vel.add(b);
      return { b, yl, ax, dir: dir[i] };
    });
    scene.add(omada, vel);
    return { omada, vel, vele };
  }

  function katharise() {
    if (!energo) return;
    for (const o of [energo.omada, energo.vel]) {
      o.removeFromParent();
      o.traverse(x => { x.geometry?.dispose?.(); x.material?.dispose?.(); });
    }
    if (etiketa) etiketa.style.display = 'none';
  }

  /** Θέσεις οθόνης (px, σχετικές με τον canvas) της αρχής και του άκρου κάθε βέλους. */
  function velaOthonis() {
    const b = canvas.getBoundingClientRect();
    const proOthoni = p => { const q = p.clone().project(ctx.camera); return [(q.x + 1) / 2 * b.width + b.left, (1 - q.y) / 2 * b.height + b.top, q.z]; };
    const k = energo.vel.position, s = energo.vel.scale.x;
    return energo.vele.map(v => ({ a: proOthoni(k), b: proOthoni(k.clone().add(v3(v.dir).multiplyScalar(s))) }));
  }

  /** Θέση φαντάσματος, βελών, ετικέτας για την τρέχουσα μετατόπιση. */
  function enimerose() {
    if (!energo) return;
    const t = ifcSeThree(energo.d);
    energo.omada.position.set(t[0], t[1], t[2]);
    energo.vel.position.set(energo.kentro.x + t[0], energo.kentro.y + t[1], energo.kentro.z + t[2]);
    for (const v of energo.vele) {
      const c = syrsimo && v.ax === ['X', 'Y', 'Z'][syrsimo.axonas] ? energo.P.xromata.energos : energo.P.xromata[v.ax];
      v.yl.color.set(c);
    }
    ctx.zitaSxediasi();
  }

  // ανά καρέ: σταθερό μήκος βελών στην οθόνη + ετικέτα πάνω από το φάντασμα
  const anaKare = () => {
    if (!energo) return false;
    const mPx = ctx.emfanisi?.mAnaPx?.(energo.vel.position) ?? 0.01;
    energo.vel.scale.setScalar(Math.max(1e-3, MIKOS_BELOUS_PX * mPx));
    if (etiketa) {
      const b = canvas.getBoundingClientRect(), g = goneas.getBoundingClientRect();
      const q = energo.vel.position.clone().project(ctx.camera);
      const orato = q.z > -1 && q.z < 1;
      etiketa.style.display = orato ? '' : 'none';
      etiketa.style.left = `${(q.x + 1) / 2 * b.width + b.left - g.left}px`;
      etiketa.style.top = `${(1 - q.y) / 2 * b.height + b.top - g.top}px`;
      const d = { dx: energo.d[0], dy: energo.d[1], dz: energo.d[2] };
      etiketa.textContent = endeixiApostasis(d) + (syrsimo?.eidos === 'akmi' ? ' · ακμή' : '');
    }
    return false;
  };
  ctx.proSxediasi.push(anaKare);

  const aktina = (x, y) => { raycaster.setFromCamera(ctx.ndc(x, y), ctx.camera); return raycaster.ray; };
  const pin = v => [v.x, v.y, v.z];

  function kato(e) {
    if (!energo || !e.isPrimary || (e.pointerType !== 'touch' && e.button !== 0)) return;
    const anoxi = Math.max(energo.P.anoxi_akmon_px, 8);
    let kalytero = null;
    velaOthonis().forEach((v, i) => {
      const a = apostasiApoTmima([e.clientX, e.clientY], v.a, v.b);
      if (a <= anoxi && (!kalytero || a < kalytero.a)) kalytero = { a, i };
    });
    if (!kalytero) return;   // όχι πάνω σε βέλος: η πλοήγηση / επιλογή δουλεύει κανονικά
    const r = aktina(e.clientX, e.clientY);
    const o = pin(energo.vel.position), dir = energo.vele[kalytero.i].dir;
    const t0 = parametrosStonAxona(o, dir, pin(r.origin), pin(r.direction));
    if (t0 === null) return;
    e.stopPropagation(); e.preventDefault();
    syrsimo = { axonas: kalytero.i, t0, o, d0: energo.d[kalytero.i], eidos: null };
    egg.addEventListener('pointermove', kinisi, true);
    egg.addEventListener('pointerup', pano, true);
    egg.addEventListener('pointercancel', pano, true);
    enimerose();
  }

  function kinisi(e) {
    if (!syrsimo || !energo) return;
    e.stopPropagation();
    const r = aktina(e.clientX, e.clientY), { axonas, o } = syrsimo;
    const t = parametrosStonAxona(o, energo.vele[axonas].dir, pin(r.origin), pin(r.direction));
    if (t === null) return;
    const P = energo.P, raw = syrsimo.d0 + (t - syrsimo.t0);
    const mPx = ctx.emfanisi?.mAnaPx?.(energo.vel.position) ?? 0;
    const k = koumpoma(raw, {
      vima_m: P.vima_m, koumpoma_akmes: P.koumpoma_akmes, akres: [energo.kouti.min[axonas], energo.kouti.max[axonas]],
      stoxoi: energo.stoxoi[axonas], anoxi: P.anoxi_akmon_px * mPx,
    });
    syrsimo.eidos = k.eidos;
    if (k.t === energo.d[axonas]) return;
    energo.d[axonas] = k.t;
    enimerose();
    energo.allagi?.({ dx: energo.d[0], dy: energo.d[1], dz: energo.d[2] });
  }

  function pano(e) {
    if (!syrsimo) return;
    e.stopPropagation();
    syrsimo = null;
    egg.removeEventListener('pointermove', kinisi, true);
    egg.removeEventListener('pointerup', pano, true);
    egg.removeEventListener('pointercancel', pano, true);
    enimerose();
  }
  // capture στον γονέα: πριν από τους ακροατές του canvas (πλοήγηση, επιλογή, μέτρηση)
  goneas?.addEventListener('pointerdown', kato, { capture: true, signal });

  const api = {
    /** Αρχή μετακίνησης για το feature f. @returns true αν βρέθηκε στο 3D. */
    arxi(f, { parametroi = {}, allagi = null } = {}) {
      api.telos();
      const s = vresStoixeio(f);
      const bb = s && s.rec.feats[s.id]?.bb;
      const kouti = koutiIfc(bb);
      if (!kouti) return false;
      const P = parametroiMetakinisis(parametroi);
      const alla = [];
      for (const rec of ctx.FL.values()) rec.feats.forEach((x, i) => { if (!(rec === s.rec && i === s.id)) alla.push(koutiIfc(x?.bb)); });
      const stoxoi = P.koumpoma_akmes ? [0, 1, 2].map(a => stoxoiAxona(kouti, alla, a, P.perioxi_stoxon_m)) : [[], [], []];
      const kentro = new THREE.Vector3((bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2);
      energo = { rec: s.rec, id: s.id, kouti, kentro, d: [0, 0, 0], stoxoi, P, allagi, ...ftiaxeFantasma(s.rec, s.id, P) };
      anaKare();
      enimerose();
      return true;
    },
    /** Θέση από το πάνελ (πληκτρολόγιο): { dx, dy, dz } σε μ. */
    thesi(m) {
      if (!energo || !m) return;
      energo.d = [m.dx, m.dy, m.dz].map(v => (Number.isFinite(v) ? strongylo(v, energo.P.anoxi_thesis_m) : 0));
      enimerose();
    },
    /** Τέλος (αποστολή ή ακύρωση): φεύγουν φάντασμα, βέλη, ετικέτα. */
    telos() {
      if (syrsimo) pano({ stopPropagation() {} });
      katharise();
      energo = null;
      ctx.zitaSxediasi();
    },
    energi: () => !!energo,
    metatopisi: () => (energo ? { dx: energo.d[0], dy: energo.d[1], dz: energo.d[2] } : null),
  };

  return {
    api,
    katastrofi() {
      api.telos();
      const i = ctx.proSxediasi.indexOf(anaKare);
      if (i >= 0) ctx.proSxediasi.splice(i, 1);
      goneas?.removeEventListener('pointerdown', kato, { capture: true });
      etiketa?.remove();
    },
  };
}
