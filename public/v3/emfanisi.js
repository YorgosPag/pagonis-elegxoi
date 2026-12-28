// Προβολή του μοντέλου (3D-ΠΡΟΒ 2), όπως τα «visual styles» των Revit / Navisworks. Πέντε τρόποι:
//   skiasi   σκίαση με ακμές (προεπιλογή)
//   grammes  κρυμμένες γραμμές: επιφάνειες στο χρώμα του χαρτιού, ακμές με μελάνι· ό,τι είναι πίσω δεν φαίνεται
//   xray     ημιδιάφανα· σε απομόνωση («Μόνο αυτό») το στοιχείο συμπαγές και τα υπόλοιπα γκρίζα ημιδιάφανα
//   syrma    συρματόπλεγμα: μόνο ακμές, και οι πίσω
//   realistiki  (3D-ΠΡΟΒ 3) χρώμα υλικού, φως περιβάλλοντος, σκιές, χωρίς ακμές· φτιάχνεται μόνο όταν διαλεχτεί (realistiki.js)
// Ακμές: οι πραγματικές του στοιχείου (akmes.js), ΕΝΑ LineSegments ανά όροφο, με την ίδια κατάσταση στοιχείων (ylika.js).
import * as THREE from 'three';
import { akmesStoixeion, enoseAkmes } from './akmes.js';
import { misoYpsos } from './kamera.js';
import { cacheKampylon, meKatastasi, simeiaKosmou, xromaAkmonAnaKoryfi } from './ylika.js';
import { idioPlegma } from './rolo_parametriko.js';
import { ekdosiKinisis, ekdosiOrofou } from './arthroseis.js';
import { realistiki } from './realistiki.js';
import { LOD_FINIRISMATOS } from './logiki.js';
import { ADIAFANEIA_TZAMIOU } from './stathera_ylikou.js';
import { SKIA_GRAMMIS, systimataPlegmaton } from './xroma_systimatos.js';

export const TROPOI = ['skiasi', 'grammes', 'xray', 'syrma', 'realistiki'];
const APALOTITA_AKMON = 0.45;   // 0 = μελάνι του θέματος, 1 = χρώμα χαρτιού· η σκιασμένη προβολή χρησιμοποιεί ενδιάμεσο γκρι
const XRAY = { epifaneia: 0.16, tzami: 0.08, tomi: 0.3, akmi: 0.45, epilogi: 0.75, fantasma: 0.13 };   // αδιαφάνειες
const SEIRA_FANTASMATON = { proto: 5, xroma: 6 };   // renderOrder: μετά τις ακμές, τα τζάμια, τους χώρους και την τομή· πριν από λαβές και σημάδια

export function emfanisi(ctx) {
  // 3D-ΗΛΙΟΣ-02: ποια προβολή φαίνεται, με μία σειρά: Ήλιος (ρεαλιστική) > προσωρινή ενός εργαλείου > Νύχτα (όχι ρεαλιστική) > του χρήστη.
  // Κανείς δεν θυμάται «την προηγούμενη»: όταν σβήσει ο Ήλιος ή η Νύχτα ή κλείσει το εργαλείο, βγαίνει μόνη της η επόμενη στη σειρά.
  let xristi = TROPOI.includes(ctx.r.emfanisi) ? ctx.r.emfanisi : TROPOI[0], prosorini = null, fotismos = 'kanoniko', tropos = xristi;
  /** Χωρίς την προσωρινή: αυτή μαθαίνει η σελίδα (γεγονός «emfanisi»: μενού, σύνδεσμος). */
  const monimi = () => (fotismos === 'ilios' ? 'realistiki' : fotismos === 'nyxta' && xristi === 'realistiki' ? 'skiasi' : xristi);
  /** Κάνει την αλλαγή f και δείχνει ό,τι ισχύει μετά. epilogi: την έκανε ο χρήστης, άρα η σελίδα τη μαθαίνει και όταν ίσχυε προσωρινή. */
  function allaxe(f, epilogi = false) {
    const prin = monimi(); f();
    const nea = (fotismos !== 'ilios' && prosorini) || monimi(), fanike = nea !== tropos;
    tropos = nea;
    if (fanike) efarmogi();
    if (monimi() !== prin || (epilogi && fanike)) ctx.ev.emit('emfanisi', monimi());
  }
  // uXarti: rgb + λειτουργία (0 = το χρώμα του υλικού, 1 = επίπεδο χρώμα, 2 = με σκίαση) · uEpilA: ελάχιστη αδιαφάνεια επιλεγμένου
  const uniforms = { uXarti: { value: new THREE.Vector4(1, 1, 1, 0) }, uEpilA: { value: 0 } };
  const uIerarxia = { value: 1 };   // 0 στο συρματόπλεγμα: όλες οι ακμές ίδιες, όπως στα CAD
  const uSystima = { value: SKIA_GRAMMIS };   // ακμές δικτύων: πόσο από το χρώμα τους (0 = μελάνι, όπως όλες)
  const uPx = { value: 1 };        // μ. ανά px σε βάθος 1 (ylika.js)
  // φινίρισμα μόνο από κοντά (3D-ΦΙΝ-01): όρια σε μ./px· «ΟΛΟ» = πάντα ορατό (r.lodFinirismatos === false ή api)
  const PANTA = new THREE.Vector2(1e9, 2e9), lod = { uPx, uLod: { value: new THREE.Vector2(LOD_FINIRISMATOS.apo, LOD_FINIRISMATOS.eos) } };
  if (ctx.r.lodFinirismatos === false) lod.uLod.value.copy(PANTA);
  const xarti = new THREE.Color(), melani = new THREE.Color(), gkri = new THREE.Color(), akmiXroma = new THREE.Color();
  let katastrafike = false, meAkmesTora = true;   // το τελευταίο efarmogi(): φαίνονται οι ακμές; (για ακμές που φτιάχνονται εκτός efarmogi, akmesOrofou)

  /**
   * Η γεωμετρία των ακμών ενός ορόφου, από τις τρέχουσες θέσεις. `kratise` = ακμές ανά πλέγμα (Map πλέγμα → {ekdosi, akmes}): όσα δεν
   * κινήθηκαν δεν ξαναϋπολογίζονται.
   */
  function geometriaAkmon(r, kratise = null) {
    const meri = r.meshes.map(o => {
      const e = kratise?.get(o), ekdosi = ekdosiKinisis(o);
      if (e?.ekdosi === ekdosi) return e.akmes;
      const s = simeiaKosmou(o), akmes = akmesStoixeion(s.thesi, s.deiktes, s.fid, undefined, o.isInstancedMesh ? undefined : cacheKampylon(o.geometry));   // κοινή ανάλυση καμπυλών με την ομαλή σκίαση
      kratise?.set(o, { ekdosi, akmes });
      return akmes;
    });
    return geometriaApo(r, enoseAkmes(meri));   // ΜΙΑ ακμή όπου δύο στοιχεία εφάπτονται (akmes.js)
  }
  function geometriaApo(r, ap) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(ap.thesi, 3));
    geo.setAttribute('fid', new THREE.BufferAttribute(ap.fid, 1));
    geo.setAttribute('fid2', new THREE.BufferAttribute(ap.fid2, 1));   // δεύτερο στοιχείο της ακμής + 1 (0 = κανένα)
    geo.setAttribute('pykn', new THREE.BufferAttribute(ap.pyknotita, 1));
    geo.setAttribute('megethos', new THREE.BufferAttribute(ap.megethos, 1));
    geo.setAttribute('k1', new THREE.BufferAttribute(ap.k1, 4, true));   // κάθετα των δύο όψεων (Int8, κανονικοποιημένα): περίγραμμα στη GPU
    geo.setAttribute('k2', new THREE.BufferAttribute(ap.k2, 4, true));
    if (r.systimata.size) geo.setAttribute('sys', xromaAkmonAnaKoryfi(ap.fid, r.systimata));
    return geo;
  }

  /** Όλες οι ακμές ενός ορόφου σε ένα αντικείμενο (μία κλήση σχεδίασης). Φτιάχνονται όταν χρειαστούν πρώτη φορά. */
  function ftiaxeAkmes(r) {
    r.ekdosiAkmon = ekdosiOrofou(r);
    r.systimata ??= systimataPlegmaton(r.meshes);   // ΟΜΑΔ-09: στοιχείο → χρώμα δικτύου· κενό στους ορόφους χωρίς δίκτυα
    valeAkmes(r, neesAkmes(r, geometriaAkmon(r)));
  }
  function neesAkmes(r, geometria) {
    const akmes = new THREE.LineSegments(geometria, meKatastasi(new THREE.LineBasicMaterial({ color: akmiXroma, transparent: true, depthWrite: false }), r.kat, ctx.xromaEpilogis, { uPx, ierarxia: uIerarxia, idAkmon: ctx.idAkmon?.akmes(r.id) ?? null, systima: r.systimata.size ? uSystima : null }));   // Ανοχή μόνο πάνω στο δικό τους στοιχείο
    akmes.renderOrder = -1;   // ημιδιάφανες, αλλά πριν από τα τζάμια
    akmes.name = `akmes-${r.id}`; akmes.raycast = () => {};
    return akmes;
  }
  function valeAkmes(r, akmes) { r.akmes = akmes; r.group.add(akmes); }
  /** Οι shaders που χρειάζεται το πρώτο καρέ με ακμές: των ακμών, και του περάσματος ταυτότητας (akmes_id.js: πλέγματα και στοίβες). */
  async function shaderAkmon(r, akmes) {
    if (!ctx.shaderEtoimoi) return;
    await ctx.shaderEtoimoi(akmes);
    const { yliko, rt } = ctx.idAkmon, aplo = r.meshes.find(o => !o.isInstancedMesh), stoiva = r.meshes.find(o => o.isInstancedMesh);
    if (aplo) await ctx.shaderEtoimoi(new THREE.Mesh(aplo.geometry, yliko), rt);
    if (stoiva) await ctx.shaderEtoimoi(new THREE.InstancedMesh(stoiva.geometry, yliko, 0), rt);
  }

  /**
   * 3D-ΕΛΑΦ-03: οι ακμές του ορόφου από την ουρά του φόντου (akmes_fonto.js): η σελίδα δεν παγώνει, και φαίνονται μόλις είναι έτοιμες. Ένα
   * αίτημα ανά όροφο. Αν στο μεταξύ κινήθηκε φύλλο ή ρολό, ξαναζητούνται. Μετά την πρώτη κίνηση ταξιδεύουν μόνο τα πλέγματα που κινήθηκαν.
   */
  function zitaAkmes(r) {
    if (r.akmesSeAnamoni) return;
    const kratise = !!r.akmes; let ekdosi = 0;
    r.systimata ??= systimataPlegmaton(r.meshes);
    let mnimes = [];   // της στιγμής του αιτήματος: ως την απάντηση ένα πλέγμα μπορεί να άλλαξε επίπεδο λεπτομέρειας, άρα και τρίγωνα
    r.akmesSeAnamoni = ctx.fonto.vale('akmes', genia => {
      ekdosi = ekdosiOrofou(r);
      if (r.akmes && r.ekdosiAkmon === ekdosi) return null;   // έγιναν ήδη στο νήμα της σελίδας (akmesTora)
      if (r.akmesStoFonto?.genia !== genia) r.akmesStoFonto = { genia, ekdoseis: new Map() };
      const { ekdoseis } = r.akmesStoFonto;
      mnimes = r.meshes.map(o => (o.isInstancedMesh ? null : cacheKampylon(o.geometry)));
      const meri = r.meshes.map(o => {
        const e = ekdosiKinisis(o);
        if (kratise && ekdoseis.get(o) === e) return null;
        if (kratise) ekdoseis.set(o, e);
        const s = simeiaKosmou(o);
        // αντίγραφα: οι πίνακες φεύγουν στον worker· η ανάλυση των καμπυλών είναι κοινή με την ομαλή σκίαση
        return { ...s, deiktes: s.deiktes.slice(), maska: o.isInstancedMesh ? undefined : cacheKampylon(o.geometry).maska?.slice() ?? cacheKampylon(o.geometry).maska };
      });
      return { orofos: r.id, meri, kratise };
    }).then(async x => {
      let nees = null;
      if (x && !r.akmes && !katastrafike && ctx.FL.get(r.id) === r) await shaderAkmon(r, nees = neesAkmes(r, geometriaApo(r, x.akmes)));
      if (x) await ctx.iremia?.();   // όχι στη μέση μιας κίνησης: το ανέβασμα στην κάρτα θα έριχνε τα καρέ
      r.akmesSeAnamoni = null;
      if (!x || katastrafike || ctx.FL.get(r.id) !== r) { nees?.geometry.dispose(); nees?.material.dispose(); return; }
      x.maskes.forEach((m, i) => { if (m !== undefined && mnimes[i] && mnimes[i].maska === undefined) mnimes[i].maska = m; });
      if (r.akmes) {   // υπήρχαν, ή τις έφτιαξε στο μεταξύ ένα στιγμιότυπο (akmesTora)
        const palia = r.akmes.geometry; r.akmes.geometry = nees?.geometry ?? geometriaApo(r, x.akmes);
        palia.dispose(); nees?.material.dispose();
      } else valeAkmes(r, nees);
      r.ekdosiAkmon = ekdosi;
      efarmogi();
      if (ekdosiOrofou(r) !== ekdosi) (ctx.otanIremei ?? (f => f()))(() => ananeosi(r));   // κινήθηκε κάτι όσο υπολογίζονταν
    }).catch(e => {
      r.akmesSeAnamoni = null; r.akmesStoFonto = null;
      if (katastrafike || ctx.FL.get(r.id) !== r) return;
      console.warn('[v3] ακμές ορόφου', r.id, e?.message || e);
      if (r.akmes) ananeosi(r, true); else ftiaxeAkmes(r);
      efarmogi();
    });
  }

  /** Μετά από κίνηση: οι ακμές στη νέα θέση, στο ίδιο αντικείμενο (υλικό και ορατότητα μένουν). true αν άλλαξαν τώρα· από το φόντο έρχονται μετά. */
  function ananeosi(r, tora = false) {
    if (!r.akmes || r.ekdosiAkmon === ekdosiOrofou(r)) return false;
    if (ctx.fonto && !tora) { zitaAkmes(r); return false; }
    r.ekdosiAkmon = ekdosiOrofou(r);
    r.akmesPlegmaton ??= new Map();   // μόνο σε όροφο όπου κινήθηκε κάτι: αλλού δεν πιάνει μνήμη
    const palia = r.akmes.geometry;
    r.akmes.geometry = geometriaAkmon(r, r.akmesPlegmaton);
    palia.dispose();
    return true;
  }

  /**
   * Τα κρυμμένα από την απομόνωση, γκρίζα: ίδια γεωμετρία, υλικό που δείχνει ΜΟΝΟ τα κρυφά στοιχεία. Δεν επιλέγονται.
   * Δύο περάσματα (proto, xroma), ώστε οι διάφανες στρώσεις να μην αθροίζονται: το πρώτο γράφει μόνο βάθος, άρα το δεύτερο βάφει
   * μόνο την κοντινότερη επιφάνεια, μία φορά. Μετά από κάθε άλλο: αλλιώς το βάθος τους θα έκρυβε το απομονωμένο.
   */
  function ftiaxeFantasmata(r) {
    // επίπεδη σκίαση, εκτός από τα πλέγματα με καμπύλες (3D-ΑΚΜ-02: ομαλή, με τα κάθετα του pyrinas.js). Ίδιο υλικό στα δύο περάσματα:
    // ίδιος shader, άρα ίδιο βάθος ως το τελευταίο bit.
    const yliko = (flatShading, vathos) => meKatastasi(new THREE.MeshLambertMaterial({ color: gkri, flatShading, side: THREE.DoubleSide, transparent: true, opacity: XRAY.fantasma, colorWrite: !vathos, depthWrite: vathos, forceSinglePass: true }), r.kat, ctx.xromaEpilogis, { monoKryfa: true });
    r.ylFantasmaton = { proto: [yliko(true, true), yliko(false, true)], xroma: [yliko(true, false), yliko(false, false)] };
    r.fantasmata = fantasmataTon(r, r.meshes);
  }
  function fantasmataTon(r, meshes) {
    return Object.keys(SEIRA_FANTASMATON).flatMap(perasma => meshes.map(o => {
      const m = idioPlegma(THREE, o, r.ylFantasmaton[perasma][o.userData.omalo ? 1 : 0]);
      m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld);
      m.renderOrder = SEIRA_FANTASMATON[perasma];
      m.raycast = () => {}; m.userData.apo = o; m.userData.perasma = perasma;
      r.group.add(m);
      return m;
    }));
  }

  function diafaneia(m, transparent, opacity, depthWrite, forceSinglePass = false) {
    if (m.transparent !== transparent) m.needsUpdate = true;
    Object.assign(m, { transparent, opacity, depthWrite, forceSinglePass });
  }

  /**
   * Πλευρά των υλικών: ΠΑΝΤΑ διπλή, εκτός από X-ray με τομή, όπου τα κλειστά στερεά δείχνουν μόνο τις μπροστινές όψεις (ένα
   * στρώμα διαφάνειας, όχι δύο). Στις αδιαφανείς προβολές ΔΕΝ γίνεται FrontSide (ΤΟΜ-ΦΟΡΑ): η εξαγωγή αφήνει καθρεφτισμένα
   * κομμάτια με ανάποδα τρίγωνα και η κοντινή όψη τους πεταγόταν (κουφώματα μέσα από τοίχο). Το γέμισμα (gemisma.js) γράφει
   * βάθος πάνω στο επίπεδο πριν από το μοντέλο, άρα το εσωτερικό ενός κομμένου στερεού κρύβεται χωρίς FrontSide.
   */
  function pleyres() {
    const monoMprosta = tropos === 'xray' && !ctx.oratotita.apomonosi && (ctx.renderer?.clippingPlanes?.length || 0) > 0;
    for (const r of ctx.FL.values()) for (const o of r.meshes) {
      const side = monoMprosta && o.userData.kleisto ? THREE.FrontSide : THREE.DoubleSide;
      if (o.material.side !== side) { o.material.side = side; o.material.needsUpdate = true; }
    }
  }

  function efarmogi() {
    const xray = tropos === 'xray', syrma = tropos === 'syrma', real = tropos === 'realistiki', apomonosi = ctx.oratotita.apomonosi, diafanes = xray && !apomonosi;
    // ακμές που λείπουν: από την ουρά του φόντου, αλλιώς εδώ (3D-ΕΛΑΦ-03)
    // Σε αργό υπολογιστή (apodosi.js) οι ακμές σβήνουν όσο κινείται η εικόνα. Οι «κρυμμένες γραμμές» δείχνουν τότε σκιασμένο
    // χαρτί, αλλιώς θα έμενε κενή οθόνη· στο συρματόπλεγμα οι ακμές μένουν, γιατί δεν υπάρχει τίποτα άλλο.
    // «Ποιότητα 3D: Ελαφριά»: ούτε στη στάση όταν φαίνεται πολύ μοντέλο· οι «κρυμμένες γραμμές» είναι οι ίδιες οι ακμές, άρα μένουν
    const xorisApoPoiotita = !syrma && !real && tropos !== 'grammes' && !!ctx.poiotita3d?.xorisAkmes();
    const meAkmes = syrma || (!real && !(ctx.elafry || ctx.xorisAkmes) && !xorisApoPoiotita);
    ctx.poiotita3d?.simeiose(xorisApoPoiotita);
    const monoOratoi = ctx.poiotita3d?.katigoria === 'elafria' ? ctx.oratoi() : null;
    let leipoun = false;   // όροφος που φαίνεται και περιμένει τις ακμές του: οι «κρυμμένες γραμμές» και το συρματόπλεγμα δείχνουν ακόμη όψεις
    if (meAkmes) for (const r of ctx.FL.values()) {
      if (!r.kat || r.akmes || (monoOratoi && !monoOratoi.includes(r.id))) continue;
      if (ctx.fonto) { zitaAkmes(r); if (r.group.visible) leipoun = true; } else ftiaxeAkmes(r);
    }
    const leitourgia = tropos !== 'grammes' ? 0 : meAkmes && !leipoun ? 1 : 2;
    // ρεαλιστική: δικό της υλικό ανά πλέγμα (realistiki.js)· στις άλλες, το υλικό της σκιασμένης. Η πλευρά (τομή) ακολουθεί.
    if (real && !ctx.realistiki) ctx.realistiki = realistiki(ctx);
    for (const r of ctx.FL.values()) {
      if (!r.kat) continue;
      for (const o of r.meshes) {
        const m = real ? ctx.realistiki.yliko(o) : o.userData.vasiko;
        if (o.material === m) continue;
        if (m.side !== o.material.side) { m.side = o.material.side; m.needsUpdate = true; }
        o.material = m;
      }
    }
    if (ctx.realistiki && (real || ctx.realistiki.energi)) ctx.realistiki.energo(real);
    uIerarxia.value = syrma ? 0 : 1;
    meAkmesTora = meAkmes;
    akmiXroma.copy(melani); if (tropos === 'skiasi' || tropos === 'xray') akmiXroma.lerp(xarti, APALOTITA_AKMON);
    const styl = tropos === 'skiasi' ? ctx.styl : null;   // Το «Σχηματικό» ορίζει ακμές και τζάμια του (styl_provolis.js)
    if (styl) akmiXroma.set(styl.akmes.xroma);   // «Σκίαση»: σκούρο γκρι, όχι μαύρο· «Γραμμές»: μελάνι, όπως στο χαρτί
    uSystima.value = ctx.styl ? 0 : syrma || tropos === 'grammes' ? 1 : SKIA_GRAMMIS;   // χωρίς χρωματιστή όψη από κάτω: ολόκληρο το χρώμα
    const x = leitourgia === 2 ? xarti.clone().lerp(melani, 0.2) : xarti;
    uniforms.uXarti.value.set(x.r, x.g, x.b, leitourgia);
    uniforms.uEpilA.value = diafanes ? XRAY.epilogi : 0;
    for (const r of ctx.FL.values()) {
      if (!r.kat) continue;
      for (const o of r.meshes) {
        const tzami = o.userData.tzami;
        o.material.visible = !(syrma && r.akmes);   // όχι o.visible: το κλικ βρίσκει τα στοιχεία και στο συρματόπλεγμα
        if (diafanes) diafaneia(o.material, true, tzami ? XRAY.tzami : XRAY.epifaneia, false, true);
        else if (tzami && tropos !== 'grammes') diafaneia(o.material, true, styl ? styl.tzami.adiafaneia : ADIAFANEIA_TZAMIOU, false);
        else diafaneia(o.material, false, 1, true);
      }
      if (r.akmes) { r.akmes.visible = meAkmes; r.akmes.material.color.copy(akmiXroma); r.akmes.material.opacity = diafanes ? XRAY.akmi : styl ? styl.akmes.adiafaneia : 1; }
      if (xray && apomonosi && !r.fantasmata) ftiaxeFantasmata(r);
      for (const m of r.fantasmata || []) {
        const d = m.userData.apo.userData;
        m.visible = xray && apomonosi && d.exeiKryfa && !(ctx.elafry && d.elafry);
      }
    }
    pleyres();
    ctx.zitaSxediasi();
  }

  function thema(x) {
    xarti.set(x.xarti || x.fonto); melani.set(x.melani); gkri.set(x.fantasma);
    for (const r of ctx.FL.values()) for (const m of new Set(r.fantasmata?.map(x => x.material))) m.color.copy(gkri);   // το χρώμα των ακμών μπαίνει στο efarmogi()
    efarmogi();
  }

  /** Σε κάθε καρέ: η κλίμακα της οθόνης, για την πυκνότητα των ακμών. */
  function prinTiSxediasi() {
    const c = ctx.camera;
    uPx.value = 2 * misoYpsos(c, c.getWorldDirection(new THREE.Vector3()).add(c.position)) / Math.max(1, ctx.canvas.clientHeight);
    ctx.realistiki?.prinTiSxediasi();
  }

  return {
    uniforms, efarmogi, thema, prinTiSxediasi, lod, pleyres, ananeosi,
    /** Μπήκαν νέα πλέγματα στον όροφο (koufomata3d.js)· υλικά, ακμές και ορατότητα τα βάζει το επόμενο efarmogi. */
    prosthetheikan(r, nea) { if (r.fantasmata) r.fantasmata.push(...fantasmataTon(r, nea)); },
    /**
     * 3D-ΟΡΟΦ-02: η γεωμετρία των ακμών του ορόφου (ΙΔΙΕΣ με της προβολής, μία φορά ανά όροφο), και για όροφο που δεν
     * φαίνεται: τα φαντάσματα (fantasmata.js) τη μοιράζονται, δεν ξαναϋπολογίζουν. null αν ο όροφος δεν έχει φορτωθεί, ή αν οι ακμές του
     * υπολογίζονται ακόμη στο φόντο (νέο καρέ μόλις έρθουν).
     */
    akmesOrofou(r) {
      if (!r?.kat) return null;
      if (!r.akmes && ctx.fonto) { zitaAkmes(r); return null; }
      if (!r.akmes) { ftiaxeAkmes(r); r.akmes.visible = meAkmesTora; r.akmes.material.opacity = this.diafanes ? XRAY.akmi : 1; }
      return r.akmes.geometry;
    },
    /** Οι ακμές όσων φαίνονται, ΤΩΡΑ, στο νήμα της σελίδας: για στιγμιότυπο, που δεν περιμένει. Έτοιμες = δεν κάνει τίποτα. */
    akmesTora() {
      if (!meAkmesTora) return;
      let nees = false;
      for (const r of ctx.FL.values()) if (r.kat && r.group.visible) { if (!r.akmes) { ftiaxeAkmes(r); nees = true; } else if (ananeosi(r, true)) nees = true; }
      if (nees) efarmogi();
    },
    /** Λύνεται όταν δεν περιμένει κανένας όροφος ακμές από το φόντο. */
    async akmesEtoimes() { for (let p; (p = [...ctx.FL.values()].map(r => r.akmesSeAnamoni).filter(Boolean)).length;) await Promise.all(p); return true; },
    katastrofi() { katastrafike = true; },
    /** Το πλέγμα `o` πήρε ομαλή σκίαση (ylika.ouraOmalis): και τα φαντάσματά του, αν υπάρχουν, με το ομαλό υλικό. */
    omalo(r, o) {
      for (const f of r.fantasmata || []) if (f.userData.apo === o) f.material = r.ylFantasmaton[f.userData.perasma][1];
    },
    /** Μ. ανά px σε ένα σημείο του κόσμου (για την ακτίνα επιλογής· ίδιο με τον shader). */
    mAnaPx(simeio) {
      const c = ctx.camera;
      return c.isPerspectiveCamera ? uPx.value * Math.max(0, simeio.clone().sub(c.position).dot(c.getWorldDirection(new THREE.Vector3()))) : uPx.value;
    },
    /** Φινίρισμα μόνο από κοντά: true (προεπιλογή) ή false = πάντα ορατό. Χωρίς όρισμα επιστρέφει την τρέχουσα. */
    lodFinirismatos(nai) {
      if (nai !== undefined) { lod.uLod.value.copy(nai ? new THREE.Vector2(LOD_FINIRISMATOS.apo, LOD_FINIRISMATOS.eos) : PANTA); ctx.zitaSxediasi(); }
      return lod.uLod.value.x < PANTA.x;
    },
    /** X-ray χωρίς απομόνωση: όλα ημιδιάφανα, και το γέμισμα της τομής (gemisma.js). */
    get diafanes() { return tropos === 'xray' && !ctx.oratotita.apomonosi; },
    get adiafaneiaTomis() { return this.diafanes ? XRAY.tomi : 1; },
    /**
     * Προβολή που διαλέγει ο χρήστης· χωρίς όρισμα, ή με άγνωστο, απλώς επιστρέφει την τρέχουσα. Κλείνει την προσωρινή, και αν δεν
     * ταιριάζει με τον Ήλιο ή τη Νύχτα τα σβήνει (το ilios_ui.js το μαθαίνει από το γεγονός). styl: από αλλαγή στυλ, που τα αφήνει.
     */
    api(t, { styl = false } = {}) {
      if (TROPOI.includes(t)) allaxe(() => {
        xristi = t; prosorini = null;
        const tairiazei = fotismos === 'ilios' ? t === 'realistiki' : fotismos !== 'nyxta' || t !== 'realistiki';
        if (!styl && !tairiazei) fotismos = 'kanoniko';
      }, true);
      return tropos;
    },
    /** 'kanoniko' | 'ilios' | 'nyxta': το λέει το ilios_ui.js όταν ανάβουν ή σβήνουν. */
    fotismos(t) { allaxe(() => { fotismos = t; }); },
    /**
     * Προβολή που τη θέλει ένα εργαλείο όσο είναι ανοιχτό (όπως το «Temporary View» του Revit)· null = έκλεισε. Χωρίς γεγονός
     * «emfanisi»: η σελίδα δεν τη γράφει στον σύνδεσμο, άρα δεν μένει μετά από ανανέωση. → true αν φαίνεται (ή φαινόταν, με null).
     */
    prosorini(t) {
      const fainotan = prosorini !== null && fotismos !== 'ilios';
      allaxe(() => { prosorini = t; });
      return t !== null || fainotan;
    },
  };
}
