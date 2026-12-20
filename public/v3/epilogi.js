// Επιλογή (σημ. 13): πρώτο χτύπημα = ό,τι είναι μπροστά (και γυαλί)· ξανά κλικ στο ίδιο σημείο → το επόμενο ΔΙΑΦΟΡΕΤΙΚΟ
// στοιχείο κάτω από τον δείκτη (κύκλος, όπως το Tab στο Revit), με ένδειξη «1 / 3». Με ποντίκι και Tab (perasma.js),
// το κλικ επιλέγει ό,τι φωτίζεται.
// Απομόνωση (σημ. 14, 19): «Μόνο αυτό» / «Κρύψε αυτό» / «Δείξε όλα» ανά στοιχείο (oratotita.js).
// Κάτοψη ↔ 3D κατά θέση (σημ. 30β): σημείο κάτοψης → κατακόρυφη ακτίνα από το ύψος τομής του ορόφου.
import * as THREE from 'three';
import { kyklosEpilogis, monadika, katopsiSe3d, tridiastatoSeKatopsi } from './logiki.js';
import { KANALI } from './ylika.js';

const KLIK_PX = 5;

export function epilogi(ctx) {
  const { canvas, ev, signal } = ctx;
  let trexousa = null;         // {orofos, id}
  let kyklos = null;           // κατάσταση του κύκλου επιλογής (logiki.kyklosEpilogis)
  let kato = null;
  let kryfike = null;          // 3D-ΟΡΑΤ-01: το επιλεγμένο που κρύφτηκε {orofos, id}, ώσπου να ξαναδειχτεί ή να επιλεγεί άλλο

  const rec = id => ctx.FL.get(String(id));

  function plirofories(orofos, id, extra = {}) {
    const r = rec(orofos), f = r?.feats[id];
    if (!f) return null;
    const bb = f.bb ? new THREE.Box3(new THREE.Vector3(...f.bb.slice(0, 3)), new THREE.Vector3(...f.bb.slice(3))) : null;
    const kentro = bb ? bb.getCenter(new THREE.Vector3()) : null;
    const simeio = extra.simeio || kentro;
    return {
      orofos: r.id, id, stoixeio: f,
      onomaOrofou: ctx.flo(r.id)?.onoma || r.id,
      pgh_id: f.ud?.PGH_ID || null,
      thesi: simeio ? simeio.toArray() : null,
      katopsi: simeio ? tridiastatoSeKatopsi(simeio.x, simeio.z) : null,
      ...extra, simeio: undefined,
    };
  }

  /** Επιλογή στοιχείου (ή κανενός). apo = '3d' | 'dentro' | 'katopsi' | 'api'. */
  function epilexe(orofos, id, extra = {}) {
    if (extra.apo !== 'kryfike' && kryfike) { kryfike = null; ev.emit('kryfike', null); }
    if (trexousa) rec(trexousa.orofos)?.kat?.set(trexousa.id, KANALI.epilogi, false);
    trexousa = null;
    let pl = null;
    if (orofos != null && id != null && rec(orofos)?.kat) {
      rec(orofos).kat.set(id, KANALI.epilogi, true);
      trexousa = { orofos: String(orofos), id };
      pl = plirofories(orofos, id, extra);
    }
    ctx.zitaSxediasi();
    ev.emit('epilogi', pl ? { ...pl, apo: extra.apo || 'api' } : null);
    return pl;
  }

  // --- κλικ στο canvas (όχι σύρσιμο: αυτό είναι περιστροφή)
  canvas.addEventListener('pointerdown', e => { kato = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (!kato || !e.isPrimary || e.button > 0 || Math.hypot(e.clientX - kato.x, e.clientY - kato.y) > KLIK_PX) return;
    kato = null;
    // ΕΠΙΛ-01: με Tab ο θεατής διάλεξε ήδη ποιο από τα στοιχεία κάτω από τον δείκτη θέλει (perasma.js)
    const t = ctx.perasma?.gia(e.clientX, e.clientY, KLIK_PX);
    if (t) {
      kyklos = { x: e.clientX, y: e.clientY, t: performance.now(), kleidia: t.kleidia, i: t.i };   // το επόμενο κλικ συνεχίζει από εδώ
      epilexe(t.orofos, t.id, { apo: '3d', simeio: t.simeio, kyklos: { i: t.i + 1, n: t.n } });
      return;
    }
    const xtypimata = ctx.aktina(ctx.ndc(e.clientX, e.clientY));
    const kleidia = monadika(xtypimata.map(h => h.k));
    kyklos = kyklosEpilogis(kyklos, { x: e.clientX, y: e.clientY, t: performance.now() }, kleidia, { px: KLIK_PX });
    if (kyklos.i < 0) { epilexe(null, null, { apo: '3d' }); return; }
    const h = xtypimata.find(x => x.k === kyklos.kleidia[kyklos.i]);
    epilexe(h.orofos, h.id, { apo: '3d', simeio: h.simeio, kyklos: { i: kyklos.i + 1, n: kleidia.length } });
  }, { signal });

  // απομόνωση: την κατάσταση την κρατά το oratotita.js (η ίδια με τα κουτάκια του δέντρου)
  const deixeOla = () => ctx.oratotita.vale({}, true);
  function monoAuto() {
    if (!trexousa) return false;
    ctx.oratotita.monoAuto(trexousa);
    return true;
  }
  function krypse() {
    if (!trexousa) return false;
    ctx.oratotita.vale({ ...trexousa }, false);   // ο ακροατής παρακάτω καθαρίζει την επιλογή
    return true;
  }

  // 3D-ΟΡΑΤ-01: κρύφτηκε το επιλεγμένο (από δέντρο, επίπεδο, «Κρύψε», όψη) → φεύγει από την επιλογή, και το «kryfike» το λέει
  const kryfo = k => !!rec(k.orofos)?.kat?.get(k.id, KANALI.kryfo);
  ev.on('oratotita', () => {
    if (trexousa && kryfo(trexousa)) {
      const k = { ...trexousa };
      epilexe(null, null, { apo: 'kryfike' });
      kryfike = k;
      ev.emit('kryfike', { ...k, stoixeio: rec(k.orofos)?.feats[k.id] || null });
    } else if (kryfike && !kryfo(kryfike)) { kryfike = null; ev.emit('kryfike', null); }
  });
  /** Ξαναδείχνει το στοιχείο που κρύφτηκε όσο ήταν επιλεγμένο και το επιλέγει πάλι. */
  function deixeKryfo() {
    if (!kryfike) return null;
    const k = kryfike;
    ctx.oratotita.vale(k, true);
    return epilexe(k.orofos, k.id, { apo: 'api' });
  }

  /** Σημ. 30β: σημείο της κάτοψης (x, y σε μ.) → το στοιχείο που κόβει ή βλέπει από πάνω η κάτοψη του ορόφου. */
  function apoKatopsi(x, y, orofos = ctx.orofos) {
    // Η κάτοψη δείχνει ό,τι κόβει το ύψος τομής ΚΑΙ ό,τι φαίνεται κάτω από αυτό. Η ακτίνα ξεκινά ΠΑΝΩ από τον όροφο
    // (αν ξεκινούσε στο ύψος τομής, θα ήταν ΜΕΣΑ στην κομμένη κολώνα και δεν θα τη χτυπούσε), χωρίς τα επίπεδα τομής,
    // και κρατά μόνο στοιχεία που αρχίζουν κάτω από το ύψος τομής: όχι πρέκια, φωτιστικά οροφής, ό,τι κρέμεται από πάνω.
    orofos = String(orofos);
    const fo = ctx.flo(orofos), p = katopsiSe3d(x, y), r = rec(orofos);
    if (!r) { epilexe(null, null, { apo: 'katopsi' }); return null; }
    const ypsos = fo?.stathmes?.tomi ?? Infinity;
    const korifi = r.feats.reduce((m, f) => (f.bb ? Math.max(m, f.bb[4]) : m), -Infinity) + 1;
    const ap = ctx.aktina(null, new THREE.Vector3(p.x, korifi, p.z), new THREE.Vector3(0, -1, 0), { xorisTomes: true })
      .filter(h => h.orofos === orofos && (r.feats[h.id]?.bb?.[1] ?? -Infinity) <= ypsos + 1e-3);
    const h = ap.find(a => !a.tzami) || ap[0];
    if (!h) { epilexe(null, null, { apo: 'katopsi' }); return null; }
    return epilexe(h.orofos, h.id, { apo: 'katopsi', simeio: h.simeio });
  }

  /** Εστίαση της κάμερας στο επιλεγμένο (με περιθώριο), από την τρέχουσα κατεύθυνση. */
  function estiasiEpilogis() {
    const f = trexousa && rec(trexousa.orofos)?.feats[trexousa.id];
    if (!f?.bb) return false;
    const b = new THREE.Box3(new THREE.Vector3(...f.bb.slice(0, 3)), new THREE.Vector3(...f.bb.slice(3))).expandByScalar(0.6);
    ctx.ploigisi.estiasi('tora', true, b);
    return true;
  }

  return {
    katharise: () => { if (trexousa) epilexe(null, null, { apo: 'api' }); kyklos = null; },
    katastrofi() {},
    get trexousa() { return trexousa; },
    api: {
      /** Επιλογή από έξω (δέντρο, πίνακας, θέμα BCF). Φορτώνει τον όροφο αν χρειάζεται. */
      async stoixeio(orofos, id, apo = 'api') {
        await ctx.fortoseOrofo(orofos);
        return epilexe(orofos, Number(id), { apo });
      },
      /**
       * Όλα τα στοιχεία με αυτό το GlobalId του IFC (`gid` · BCF 3.0 Components = IfcGuid, Κ-099) ή αυτό το PGH_ID
       * (προσωρινός δεσμός, όσο υπάρχουν αναφορές με PGH_ID), στους φορτωμένους ορόφους.
       */
      vres(timi) {
        const ap = [];
        if (timi == null || timi === '') return ap;
        for (const r of ctx.FL.values()) r.feats.forEach((f, id) => { if (f.gid === timi || f.ud?.PGH_ID === timi) ap.push({ orofos: r.id, id }); });
        return ap;
      },
      apoKatopsi,
      katharise: () => epilexe(null, null, { apo: 'api' }),
      trexousa: () => (trexousa ? plirofories(trexousa.orofos, trexousa.id) : null),
      monoAuto, krypse, deixeOla, deixeKryfo,
      /** Το επιλεγμένο που κρύφτηκε ({orofos, id}) ή null. */
      kryfike: () => (kryfike ? { ...kryfike } : null),
      estiasi: estiasiEpilogis,
      kryfa: () => ctx.oratotita.kryfa(),
    },
  };
}
