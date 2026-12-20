// Επιλογή (σημ. 13): πρώτο χτύπημα = ό,τι είναι μπροστά (και γυαλί)· ξανά κλικ στο ίδιο σημείο → το επόμενο ΔΙΑΦΟΡΕΤΙΚΟ
// στοιχείο κάτω από τον δείκτη (κύκλος, όπως το Tab στο Revit), με ένδειξη «1 / 3». Με ποντίκι και Tab (perasma.js),
// το κλικ επιλέγει ό,τι φωτίζεται.
// Απομόνωση (σημ. 14, 19): «Μόνο αυτό» / «Κρύψε αυτό» / «Δείξε όλα» ανά στοιχείο (oratotita.js).
// Κάτοψη ↔ 3D κατά θέση (σημ. 30β): σημείο κάτοψης → κατακόρυφη ακτίνα από το ύψος τομής του ορόφου.
// ΕΠΙΛ-01 (#87), σημ. 3–5: ΠΟΛΛΑΠΛΗ επιλογή (σύνολο στο κανάλι «επιλογή»· το πρώτο = «τρέχον», για κάρτα, τομές, εστίαση).
//   · Ctrl / ⌘ / Shift + κλικ: προσθέτει ή βγάζει (όπως Revit / Navisworks). Κλικ στο κενό χωρίς πλήκτρο: καθαρίζει.
//   · Ανάλυση επιλογής (Navisworks «Selection Resolution»): Στοιχείο / Ομάδα (γονέας `p` ή επίπεδο) / Όροφος, για το κλικ στο 3D.
//   · Επιλογή όμοιων: ίδια κλάση IFC + ίδιος τύπος (πεδία `ifc`, `typos` του GLB, bim #130), στον όροφο ή σε όλους.
//   · Παράθυρο (window / crossing) πάνω στα κουτιά των στοιχείων (plaisio.js σχεδιάζει το ορθογώνιο).
//   Γεγονός «epilogi»: { ...το τρέχον, plithos, ola: [{orofos, id}] } ή null· όποιος διαβάζει μόνο το τρέχον δεν αλλάζει.
import * as THREE from 'three';
import {
  kyklosEpilogis, monadika, katopsiSe3d, tridiastatoSeKatopsi, kleidi, apoKleidi, analysiEpilogis, egkyriAnalysi,
  syndyasmos, omoiaStoixeia, kleidiTypou, koryfesKoutiou, piasmenoApoParathyro, gidLista,
} from './logiki.js';
import { KANALI } from './ylika.js';

const KLIK_PX = 5;

export function epilogi(ctx) {
  const { canvas, ev, signal } = ctx;
  let trexousa = null;         // {orofos, id}
  let kyklos = null;           // κατάσταση του κύκλου επιλογής (logiki.kyklosEpilogis)
  let kato = null;
  let kryfike = null;          // 3D-ΟΡΑΤ-01: το επιλεγμένο που κρύφτηκε {orofos, id}, ώσπου να ξαναδειχτεί ή να επιλεγεί άλλο
  let synolo = [];             // ΕΠΙΛ-01: κλειδιά «όροφος#id» όλων των επιλεγμένων, με σειρά· synolo[0] = trexousa
  const MNIMI = 'analysiEpilogis';
  let analysi = egkyriAnalysi(ctx.r.analysiEpilogis ?? ctx.r.mnimi?.get?.(MNIMI));

  const rec = id => ctx.FL.get(String(id));
  const kryfo = k => !!rec(k.orofos)?.kat?.get(k.id, KANALI.kryfo);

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

  /**
   * Νέο σύνολο επιλογής (κλειδιά, με σειρά). proto = το κλειδί που γίνεται «τρέχον» αν είναι μέσα (αλλιώς το πρώτο).
   * apo = '3d' | 'dentro' | 'katopsi' | 'parathyro' | 'omoia' | 'api' | 'kryfike'.
   */
  function valeSynolo(kleidia, extra = {}, proto = null) {
    if (extra.apo !== 'kryfike' && kryfike) { kryfike = null; ev.emit('kryfike', null); }
    const nea = monadika(kleidia.map(String)).filter(k => { const { orofos, id } = apoKleidi(k); return !!rec(orofos)?.feats[id] && !!rec(orofos).kat; });
    if (proto != null && nea.includes(proto)) nea.splice(nea.indexOf(proto), 1), nea.unshift(proto);
    const meni = new Set(nea);
    for (const k of synolo) if (!meni.has(k)) { const { orofos, id } = apoKleidi(k); rec(orofos)?.kat?.set(id, KANALI.epilogi, false); }
    for (const k of nea) { const { orofos, id } = apoKleidi(k); rec(orofos).kat.set(id, KANALI.epilogi, true); }
    synolo = nea;
    trexousa = nea.length ? apoKleidi(nea[0]) : null;
    const pl = trexousa && plirofories(trexousa.orofos, trexousa.id, nea.length > 1 ? { ...extra, kyklos: undefined } : extra);
    ctx.zitaSxediasi();
    ev.emit('epilogi', pl ? { ...pl, apo: extra.apo || 'api', plithos: nea.length, ola: nea.map(apoKleidi) } : null);
    return pl;
  }

  /**
   * Επιλογή στοιχείου (ή κανενός). extra.tropos = 'nea' | 'prosthesi' | 'afairesi' | 'enallagi' (logiki.syndyasmos)·
   * extra.analysi = true: το κλικ επιλέγει κατά την ανάλυση επιλογής (Στοιχείο / Ομάδα / Όροφος), χωρίς τα κρυφά.
   */
  function epilexe(orofos, id, extra = {}) {
    const { tropos = 'nea', analysi: meAnalysi = false, ...allo } = extra;
    if (orofos == null || id == null || !rec(orofos)?.kat) return tropos === 'nea' ? valeSynolo([], allo) : null;
    const r = rec(orofos), k = kleidi(r.id, id);
    const ids = meAnalysi ? analysiEpilogis(r.feats, id, analysi).filter(i => i === id || !r.kat.get(i, KANALI.kryfo)) : [id];
    const nea = syndyasmos(synolo, ids.map(i => kleidi(r.id, i)), tropos);
    return valeSynolo(nea, allo, k);
  }

  // --- κλικ στο canvas (όχι σύρσιμο: αυτό είναι περιστροφή)
  canvas.addEventListener('pointerdown', e => { kato = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (!kato || !e.isPrimary || e.button > 0 || Math.hypot(e.clientX - kato.x, e.clientY - kato.y) > KLIK_PX) return;
    kato = null;
    const tropos = e.ctrlKey || e.metaKey || e.shiftKey ? 'enallagi' : 'nea';
    // ΕΠΙΛ-01: με Tab ο θεατής διάλεξε ήδη ποιο από τα στοιχεία κάτω από τον δείκτη θέλει (perasma.js)
    const t = ctx.perasma?.gia(e.clientX, e.clientY, KLIK_PX);
    if (t) {
      kyklos = { x: e.clientX, y: e.clientY, t: performance.now(), kleidia: t.kleidia, i: t.i };   // το επόμενο κλικ συνεχίζει από εδώ
      epilexe(t.orofos, t.id, { apo: '3d', simeio: t.simeio, kyklos: { i: t.i + 1, n: t.n }, tropos, analysi: true });
      return;
    }
    const xtypimata = ctx.aktina(ctx.ndc(e.clientX, e.clientY));
    const kleidia = monadika(xtypimata.map(h => h.k));
    kyklos = kyklosEpilogis(kyklos, { x: e.clientX, y: e.clientY, t: performance.now() }, kleidia, { px: KLIK_PX });
    if (kyklos.i < 0) { if (tropos === 'nea') epilexe(null, null, { apo: '3d' }); return; }   // Ctrl+κλικ στο κενό: τίποτα
    const h = xtypimata.find(x => x.k === kyklos.kleidia[kyklos.i]);
    epilexe(h.orofos, h.id, { apo: '3d', simeio: h.simeio, kyklos: { i: kyklos.i + 1, n: kleidia.length }, tropos, analysi: true });
  }, { signal });

  // απομόνωση: την κατάσταση την κρατά το oratotita.js (η ίδια με τα κουτάκια του δέντρου)
  const deixeOla = () => ctx.oratotita.vale({}, true);
  const epilegmena = () => synolo.map(apoKleidi);
  function monoAuto() {
    if (!trexousa) return false;
    ctx.oratotita.monoAuto(synolo.length > 1 ? epilegmena() : trexousa);
    return true;
  }
  function krypse() {
    if (!trexousa) return false;
    ctx.oratotita.vale(synolo.length > 1 ? epilegmena() : { ...trexousa }, false);   // ο ακροατής παρακάτω καθαρίζει την επιλογή
    return true;
  }

  // 3D-ΟΡΑΤ-01: κρύφτηκε επιλεγμένο (από δέντρο, επίπεδο, «Κρύψε», όψη) → φεύγει από την επιλογή· αν δεν έμεινε κανένα,
  // το «kryfike» λέει ποιο ήταν το τρέχον
  ev.on('oratotita', () => {
    const kryfa = synolo.filter(k => kryfo(apoKleidi(k)));
    if (kryfa.length) {
      const k = trexousa && kryfo(trexousa) ? { ...trexousa } : null, meni = synolo.filter(x => !kryfa.includes(x));
      valeSynolo(meni, { apo: 'kryfike' });
      if (!meni.length && k) { kryfike = k; ev.emit('kryfike', { ...k, stoixeio: rec(k.orofos)?.feats[k.id] || null }); }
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

  /** Εστίαση της κάμερας σε όλα τα επιλεγμένα (με περιθώριο), από την τρέχουσα κατεύθυνση. */
  function estiasiEpilogis() {
    const b = new THREE.Box3();
    for (const { orofos, id } of epilegmena()) {
      const f = rec(orofos)?.feats[id];
      if (f?.bb) b.union(new THREE.Box3(new THREE.Vector3(...f.bb.slice(0, 3)), new THREE.Vector3(...f.bb.slice(3))));
    }
    if (b.isEmpty()) return false;
    ctx.ploigisi.estiasi('tora', true, b.expandByScalar(0.6));
    return true;
  }

  /** Ανάλυση επιλογής: χωρίς όρισμα η τρέχουσα· με όρισμα την αλλάζει, τη θυμάται (r.mnimi) και το λέει («analysi»). */
  function orisaAnalysi(t) {
    if (t === undefined) return analysi;
    analysi = egkyriAnalysi(t);
    try { ctx.r.mnimi?.set?.(MNIMI, analysi); } catch { /* η μνήμη είναι προαιρετική */ }
    ev.emit('analysi', analysi);
    return analysi;
  }

  /** Έχει το τρέχον κλάση IFC (bim #130), ώστε να βγαίνουν «όμοια»; */
  const exeiOmoia = () => !!(trexousa && kleidiTypou(rec(trexousa.orofos)?.feats[trexousa.id]));

  /**
   * Επιλογή όμοιων (Revit «Select All Instances»): ίδια κλάση IFC + ίδιος τύπος με το τρέχον, χωρίς τα κρυφά.
   * pedio = 'orofos' (ο όροφος του τρέχοντος) ή 'ola' (όσοι όροφοι φαίνονται). Επιστρέφει πόσα επιλέχθηκαν, ή null αν το
   * μοντέλο δεν έχει κλάση IFC (τίποτα δεν μαντεύεται, Κ-099).
   */
  function omoia(pedio = 'orofos', tropos = 'nea') {
    if (!exeiOmoia()) return null;
    const protypo = rec(trexousa.orofos).feats[trexousa.id], proto = kleidi(trexousa.orofos, trexousa.id);
    const orofoi = pedio === 'ola' ? ctx.oratoi().map(rec).filter(r => r?.kat) : [rec(trexousa.orofos)];
    const nea = orofoi.flatMap(r => omoiaStoixeia(r.feats, protypo).filter(i => !r.kat.get(i, KANALI.kryfo)).map(i => kleidi(r.id, i)));
    valeSynolo(syndyasmos(synolo, nea, tropos), { apo: 'omoia' }, proto);
    return synolo.length;
  }

  /**
   * Επιλογή με παράθυρο. rect = {x0, y0, x1, y1} σε clientX / clientY· eidos = 'window' (ολόκληρα μέσα) ή 'crossing'
   * (ό,τι ακουμπά). Μετρούν τα ορατά στοιχεία των ορόφων που φαίνονται, όχι ό,τι κόβουν ολόκληρο οι τομές. Επιστρέφει πόσα.
   */
  function parathyro(rect, eidos = 'window', tropos = 'nea') {
    const b = canvas.getBoundingClientRect(), cam = ctx.camera, plana = ctx.renderer?.clippingPlanes || [];
    cam.updateMatrixWorld();
    const v = new THREE.Vector3(), nea = [];
    for (const id of ctx.oratoi()) {
      const r = rec(id);
      if (!r?.kat || !r.group.visible) continue;
      r.feats.forEach((f, i) => {
        if (!f.bb || r.kat.get(i, KANALI.kryfo)) return;
        const kor = koryfesKoutiou(f.bb);
        if (plana.some(p => kor.every(c => p.distanceToPoint(v.set(...c)) < -1e-4))) return;   // ολόκληρο έξω από τομή
        const simeia = kor.map(c => {
          const mprosta = v.set(...c).applyMatrix4(cam.matrixWorldInverse).z < 0;
          v.set(...c).project(cam);
          return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height, mprosta };
        });
        if (piasmenoApoParathyro(simeia, rect, eidos)) nea.push(kleidi(r.id, i));
      });
    }
    valeSynolo(syndyasmos(synolo, nea, tropos), { apo: 'parathyro' });
    return nea.length;
  }

  return {
    katharise: () => { if (synolo.length) valeSynolo([], { apo: 'api' }); kyklos = null; },
    parathyro,
    katastrofi() {},
    get trexousa() { return trexousa; },
    api: {
      /** Επιλογή από έξω (δέντρο, πίνακας, θέμα BCF). Φορτώνει τον όροφο αν χρειάζεται. */
      async stoixeio(orofos, id, apo = 'api', tropos = 'nea') {
        await ctx.fortoseOrofo(orofos);
        return epilexe(orofos, Number(id), { apo, tropos });
      },
      /** Όλα τα επιλεγμένα [{orofos, id}]· το πρώτο είναι το τρέχον. */
      epilegmena,
      /** Επιλογή πολλών μαζί ([{orofos, id}]), π.χ. από πίνακα ή θέμα BCF· tropos όπως στο logiki.syndyasmos. */
      polla: (lista, tropos = 'nea', apo = 'api') => valeSynolo(syndyasmos(synolo, (lista || []).map(k => kleidi(k.orofos, k.id)), tropos), { apo }),
      analysi: orisaAnalysi,
      exeiOmoia, omoia, parathyro,
      /**
       * Όλα τα στοιχεία με αυτό το GlobalId του IFC (`gid` · BCF 3.0 Components = IfcGuid, Κ-099) ή αυτό το PGH_ID
       * (προσωρινός δεσμός, όσο υπάρχουν αναφορές με PGH_ID), στους φορτωμένους ορόφους.
       */
      vres(timi) {
        const ap = [];
        if (timi == null || timi === '') return ap;
        for (const r of ctx.FL.values()) r.feats.forEach((f, id) => { if (gidLista(f.gid).includes(timi) || f.ud?.PGH_ID === timi) ap.push({ orofos: r.id, id }); });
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
