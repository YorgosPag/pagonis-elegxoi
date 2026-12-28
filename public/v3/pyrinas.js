// Πυρήνας του viewer 3D: σκηνή, κάμερα, φόρτωση ορόφων (GLB, έλεγχος sha256), σχεδίαση ΜΟΝΟ όταν κάτι αλλάζει.
// Ανεξάρτητο από τη σελίδα (όρος Φ1): δεν διαβάζει DOM ή καθολικές μεταβλητές. Ό,τι χρειάζεται μπαίνει από τις ρυθμίσεις.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Gegonota } from './gegonota.js';
import { kleidi, offsetStrosis, rolosStrosis, finirismaOrato, kalymmenaFinirismata, emvadaOpseon } from './logiki.js';
import { diloseGoneis } from './meri.js';
import { rolaOrofou } from './rolo_parametriko.js';
import { KatastasiStoixeion, KANALI, meKatastasi, psevdonymoFid, stoixeiaPlegmatos } from './ylika.js';
import { kameres, valeAnalogia } from './kamera.js';
import { emfanisi } from './emfanisi.js';
import { idAkmon } from './akmes_id.js';
import { einaiElafry } from './kinisi_elafria.js';
import { gemisma } from './gemisma.js';
import { ploigisi } from './ploigisi.js';
import { epilogi } from './epilogi.js';
import { eggrafiStroseon } from './eggrafi_stroseon.js';
import { seiraMeStroseis } from './epilogi_stroseon.js';
import { oratotita } from './oratotita.js';
import { antikatastasi } from './antikatastasi.js';
import { tomes } from './tomes.js';
import { stoxos3d } from './stoxos3d.js';
import { fantasmata } from './fantasmata.js';
import { opseis } from './opseis.js';
import { kyvos } from './kyvos.js';
import { axones } from './axones.js';
import { kanavos } from './kanavos.js';
import { kanonesXromatos } from './kanones_xromatos.js';
import { apodosi } from './apodosi.js';
import { PROEPILOGES_PROSTASIAS, analysiKare } from './prostasia_kinisis.js';
import { PROEPILOGES_EVRETIRIOU, proetoimaseEvretiria, valeEvretirio } from './evretirio_aktinas.js';
import { perikopiOthonis } from './perikopi_othonis.js';
import { fontoErgasion } from './akmes_fonto.js';
import { ouraOmalisFonto } from './omali_fonto.js';
import { shaderEtoimoi } from './shader_etoimoi.js';
import { realistiki } from './realistiki.js';
import { STYL, parametroiSxhmatikou, xromaSxhmatikou, emfanisiStyl, allaxeFota } from './styl_provolis.js';
import { karfitses } from './karfitses.js';
import { endeixi } from './endeixi.js';
import { perasma } from './perasma.js';
import { proepisimansi } from './proepisimansi.js';
import { plaisio } from './plaisio.js';
import { grammiEpilogis } from './grammi_epilogis.js';
import { minima3d } from './minima_3d.js';
import { parathyroApomonosis, apomonoseEpilogis } from './parathyro_apomonosis.js';
import { pliktra } from './pliktra.js';
import { apotypose, exagogiOpsis } from './exagogi_opsis.js';
import { epilogeasPoiotitas, poiotita3d } from './poiotita3d.js';
import { anthropakiUI } from './anthropaki_ui.js';
import { mikrosXartis } from './mikros_xartis.js';
import { iliosUI } from './ilios_ui.js';
import { klimaka3d } from './klimaka_3d.js';
import { seiraEpipedon, xromaEpipedou } from './taxinomisi_epipedon.js';
import { xromaSystimatos } from './xroma_systimatos.js';
import { SYNODA, egkyraSynoda, meSynoda } from './synodeutika.js';
import { oratoiTora } from './oratoi_orofoi.js';
import { dilosePaketo } from './mitroo_paketon.js';
import { metrisi3d } from './metrisi3d.js';
import { metakinisi3d } from './metakinisi3d.js';
import { koufomata3d } from './koufomata3d.js';
import { kleidiKonta } from './kleidia_montelou.js';
import { FONTO_KAMVA } from './fonto_kamva.js';
import { ADIAFANEIA_TZAMIOU, XROMA_XORIS_YLIKO } from './stathera_ylikou.js';
import { xoroi3d, KLEIDI_XORON } from './xoroi3d.js';
import { fosAeras3d } from './fos_aeras_3d.js';
import { xromataOpseon } from './xromata_opseon.js';
import { antigrafoEuretiriou, proxeiro3d } from './proxeiro_3d.js';
import { seiraFortosis } from './seira_fortosis.js';
import { seBytes, sha256hex } from './bytes_glb.js';   // ΜΕΛ-3D: κοινά με τη σελίδα μελέτης
import { deixeStoixeia } from './syndesmos_stoixeiou.js';
import { deixeAkinito, diavaseSyndesmoAkinitou } from './syndesmos_akinitou.js';
import { krataStoixeia } from './filtro_stoixeion.js';
import { TELEIOMENO, euretirioSelidas } from './selides_3d.js';

const XROMATA = { fonto: FONTO_KAMVA, poche: '#5b5148', epilogi: '#ff5c8a', tzami: '#9cc3dc', melani: '#141821', fantasma: '#8b95a1' };
const XAMENO_CONTEXT = new WeakSet();   // canvas με context χαμένο ΕΠΙΤΗΔΕΣ (forceContextLoss): κανένας νέος viewer πάνω τους
const KATASTRAFIKE = 'ο viewer καταστράφηκε πριν φορτωθεί ο όροφος';
const apothesi = riza => riza.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); o.userData.vasiko?.dispose(); o.userData.realistiko?.dispose(); if (o.isInstancedMesh) o.dispose(); } });

/**
 * Δημιουργία viewer.
 * @param {HTMLCanvasElement} canvas
 * @param {object} r ρυθμίσεις:
 *   euretirio   {orofoi:[{id, onoma, stathmes:{tomi}, bbox:[x0,y0,z0,x1,y1,z1], sha256}], layers:{όνομα: '#rgb'}}
 *   fortosi     async id => ArrayBuffer | Uint8Array | {sha, b64}   (από πού έρχεται ο όροφος: βάση, αρχείο, URL)
 *   xromata     () => {fonto, poche, epilogi, tzami, melani (ακμές), xarti (= fonto), fantasma (X-ray)}  ή αντικείμενο (χρώματα CSS)
 *   emfanisi    'skiasi' | 'grammes' | 'xray' | 'syrma' | 'realistiki' (emfanisi.js) · poiotita της ρεαλιστικής (realistiki.js)
 *   orofos, leitourgia ('one' | 'upto' | 'all'), xromatismos ('layer' | 'yliko')
 *   antistoixia (προαιρετικό): όροφοι κάτοψης ↔ 3D (syndesi_opseon.antistoixiaOrofon)· τη χρειάζονται οι καρφίτσες σημείου κάτοψης
 *   perigrammaTomis (true | false): περίγραμμα της τομής ISO 128-23 (προεπιλογή: αναμμένο)
 *   xromaTomis ('poche' | 'yliko'): χρώμα της τομής, ενιαίο (thema.poche) ή του υλικού του IFC (ΤΟΜΗ-ISO-01, gemisma.js)
 *   provoli ('orthografiki' | 'prooptiki'): η κάμερα στο άνοιγμα (V3-ΠΡΟΕΠ-01)· «Πάνω», «3D» και ο κύβος την κρατούν
 *   tomiArxiki ('anotato' | 'orofos' | 'oratoi'): η οριζόντια τομή στο άνοιγμα, στο ανώτατο του κτιρίου ή στο ύψος τομής του ορόφου (ΤΟΜ-ΜΑΧ-01, tomes.js)
 *   fortosiKonta (προαιρετικό): async id → bytes του αναλυτικού GLB κουφωμάτων ορόφου (3D-ΚΟΥΦ-02, koufomata3d.js· ο όροφος το δηλώνει με koufomata_konta.sha256). Χωρίς αυτό: fortosi('konta_<όροφος>')
 *   selida ('teleiomeno' | 'kataskevi'): ποιες ομάδες επιπέδων δείχνει (selides_3d.js)
 *   krata (προαιρετικό): (στοιχείο, θέση στο αρχείο, όροφος) → μένει; Όσα δεν μένουν φεύγουν από τον όροφο στη φόρτωση (3D-ΚΑΤ-01, filtro_stoixeion.js)
 *   xromaYlikou (προαιρετικό): (στοιχεία υλικού του GLB: layer, yliko, yliko_rgb…) → χρώμα CSS αντί για του επιπέδου, ή null (σκιασμένη προβολή, xromatismos 'layer')
 *   arxikiKateythynsi (προαιρετικό): [x, y, z] από το μοντέλο προς την κάμερα στο άνοιγμα, αντί για την ισομετρική
 *   fantasmata (true): αχνές πίσω ακμές των ορόφων από πάνω (3D-ΟΡΟΦ-01, fantasmata.js)
 *   fantasmataTropos ('panw' | 'kato' | 'off'): ποιος ΕΝΑΣ όροφος γίνεται φάντασμα (3D-ΟΡΟΦ-03)· fantasmataFortosi (false): προφόρτωσή του
 *   apothiki (null): η τοπική αποθήκη της σελίδας (getItem/setItem, συνήθως localStorage)· τη διαβάζει η κλίμακα για τη
 *     βαθμονόμηση της οθόνης (ΚΑΤ-ΚΛΙΜ, klimaka_3d.js)· χωρίς αυτή η ένδειξη μένει «≈ 1:N»
 *   pixelRatioMax (1,5), vorras_deg (0 = βορράς προς +y της κάτοψης), elafria_epipeda (ELAFRIA_EPIPEDA, kinisi_elafria.js: δεν σχεδιάζονται στην κίνηση)
 *   parametroi ({}): σχεδιαστικές τιμές των εργαλείων που αλλάζουν σε αυτή τη σελίδα (ADR-0003· PROEPILOGES_… των ploigisi.js,
 *     apodosi.js, prostasia_kinisis.js κ.λπ.), π.χ. {analysiKinisi: 0.6}
 */
// κλειδωμένος δείκτης ⇒ το σταυρόνημα μένει στο κέντρο της οθόνης, άρα η ακτίνα πάει πάντα
// από το κέντρο του καμβά (NDC (0, 0)), όχι από το clientX/clientY που μένει παγωμένο κατά το κλείδωμα.
// Εξάγεται ξεχωριστά (καθαρή συνάρτηση, χωρίς THREE/WebGL) ώστε να δοκιμάζεται χωρίς πλήρες dimiourgia().
export function ypologismosNdc(canvas, clientX, clientY) {
  if (canvas.ownerDocument?.pointerLockElement === canvas) return [0, 0];
  const b = canvas.getBoundingClientRect();
  return [((clientX - b.left) / b.width) * 2 - 1, -((clientY - b.top) / b.height) * 2 + 1];
}
export function dimiourgia(canvas, r = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('dimiourgia(canvas, …): χρειάζεται canvas');
  if (typeof r.euretirio?.proxeiro === 'function') r = { ...r, euretirio: antigrafoEuretiriou(r.euretirio) };   // το πρόχειρο (ADR-0044) προσθέτει στο δικό μας αντίγραφο
  const idx = euretirioSelidas(r.euretirio, r.selida ?? TELEIOMENO);   // 3D-ΚΑΤ-01: χωρίς ό,τι ανήκει σε άλλη σελίδα, άρα ούτε κατεβαίνει
  if (!idx || !Array.isArray(idx.orofoi) || !idx.orofoi.length) throw new TypeError('dimiourgia: λείπει το ευρετήριο ορόφων');
  if (typeof r.fortosi !== 'function') throw new TypeError('dimiourgia: λείπει η συνάρτηση φόρτωσης ορόφου (fortosi)');
  performance.mark('anoigma:το 3D άρχισε να στήνεται');
  if (XAMENO_CONTEXT.has(canvas)) throw new TypeError('dimiourgia: ο canvas έχασε το WebGL context του (καταστράφηκε viewer αφού είχε φύγει από τη σελίδα) — χρειάζεται νέος canvas');

  // ΟΜΑΔ-08: η κάρτα του στοιχείου (index.html) διαβάζει κατευθείαν το layers· έτσι δείχνει το χρώμα της λίστας και του 3D
  for (const ly of Object.keys(idx.layers ?? {})) idx.layers[ly] = xromaEpipedou(ly, idx.layers);

  const ev = new Gegonota(), ak = new AbortController();   // ak: ΕΝΑ σήμα για όλους τους ακροατές (katastrofi → abort)
  const SEIRA = idx.orofoi.map(o => String(o.id));
  const flo = id => idx.orofoi.find(o => String(o.id) === String(id));
  const xromata = () => ({ ...XROMATA, ...(typeof r.xromata === 'function' ? r.xromata() : r.xromata || {}) });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });   // πετά αν δεν υπάρχει WebGL2
  const PR_MAX = r.pixelRatioMax ?? 1.5;
  const pixelRatio = () => Math.min(globalThis.devicePixelRatio || 1, PR_MAX);
  renderer.setPixelRatio(pixelRatio());
  renderer.localClippingEnabled = false;
  const scene = new THREE.Scene(), kam = kameres();   // προεπιλογή: ορθογραφική· r.provoli = 'prooptiki' για προοπτική
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-40, 80, 60); scene.add(sun);
  const sun2 = new THREE.DirectionalLight(0xffffff, 0.5); sun2.position.set(50, 30, -40); scene.add(sun2);

  const xromaEpilogis = { value: new THREE.Color() };
  const ctx = {
    THREE, canvas, renderer, scene, kameres: kam, camera: r.provoli === 'prooptiki' ? kam.prooptiki : kam.orthografiki /* η ενεργή: την αλλάζει το ploigisi.js */, ev, r, idx, SEIRA, flo, signal: ak.signal, parametroi: r.parametroi,
    FL: new Map(),                 // id → {id, group, meshes, feats, kat, ready}
    xena: new Map(),               // ΜΕΛ-ΕΠΙΛ-02: εγγραφές άλλης πηγής (στρώσεις μελέτης, eggrafi_stroseon.js), ίδια μορφή με το FL
    rec: id => ctx.FL.get(String(id)) ?? ctx.xena.get(String(id)),
    orofos: SEIRA.includes(String(r.orofos)) ? String(r.orofos) : SEIRA[0],
    leitourgia: ['one', 'upto', 'all'].includes(r.leitourgia) ? r.leitourgia : 'upto',
    xromatismos: r.xromatismos === 'yliko' ? 'yliko' : 'layer',
    proSxediasi: [],               // () => true αν θέλει κι άλλο καρέ (απόσβεση, κίνηση)
    metaSxediasi: [],              // (renderer) => void (κύβος, κουκκίδα)
    anaFortosi: [],                // (rec) => void, όταν φορτωθεί όροφος
    mazi: [],                      // όροφοι που φαίνονται ως ένα σύνολο με «one» (επίπεδα μεζονέτας, ADR-0023)
    synoda: egkyraSynoda(r.synoda ?? idx.synoda ?? SYNODA, SEIRA),   // ΕΔΑΦ-01: πακέτα που συνοδεύουν ορόφους (έδαφος)· [] = κανένα
    xromata, xromaEpilogis, pixelRatio,
    fota: [hemi, sun, sun2],       // της σκιασμένης προβολής· στη ρεαλιστική σβήνουν (realistiki.js)
    realistiki: null,              // realistiki.js: φτιάχνεται την πρώτη φορά που διαλέγεται η προβολή
    styl: null,                    // παράμετροι του «Σχηματικού» (styl_provolis.js) όταν είναι ενεργό· null = χρώματα του IFC
  };
  Object.assign(ctx, oratoiTora(ctx, SEIRA));   // oratoiOrofoi, oratoi, meOsaAnoiksan

  // --- σχεδίαση μόνο όταν κάτι αλλάζει (παλιός υπολογιστής)· τα modules ζητούν καρέ με ctx.zitaSxediasi()
  let ekkremei = false, katastrafike = false, raf = 0, teleytaioKare = 0;
  // 3D-ΕΛΑΦ-01: ο σφυγμός (πρώτο rAF μετά από καρέ που δεν ζήτησε άλλο) λέει στο apodosi.js πόσο κράτησε το καρέ και πότε αρχίζει παύση
  let protoKare = false, rafSfygmou = 0, stiKatagrafi = false, neoMegethos = false;
  const sfygmos = t => { rafSfygmou = 0; if (!katastrafike) ctx.apodosi?.sfygmos?.(t); };
  ctx.perimeneiKare = () => ekkremei || rafSfygmou !== 0;
  // το three.js μηδενίζει το info.render σε ΚΑΘΕ render, και ένα καρέ έχει πολλά περάσματα (ταυτότητα, σκιές, τομή, μοντέλο, επικαλύψεις):
  // το μηδενίζουμε εμείς, μία φορά στην αρχή του καρέ (όπως ορίζει η τεκμηρίωσή του για πολλά περάσματα: WebGLRenderer.info.autoReset)
  renderer.info.autoReset = false;
  /** kinisi = false (στιγμιότυπο): το καρέ δεν μετρά στις επιδόσεις, αλλιώς πολλά στη σειρά θα έσβηναν τις ακμές. */
  function kare(t, kinisi = true) {
    if (neoMegethos && kinisi && !katastrafike) megethos();   // πριν από το ekkremei = false: δεν ζητά δεύτερο καρέ
    if (kinisi && !katastrafike) ctx.apodosi?.prinTiSxediasi?.();   // 3D-ΕΛΑΦ-02: ελαφριά πριν σχεδιαστεί, όχι μετά το πρώτο βαρύ καρέ
    ekkremei = false; raf = 0;
    if (katastrafike) return;
    let ksana = false;
    for (const f of ctx.proSxediasi) if (f(t)) ksana = true;
    const t0 = performance.now();
    renderer.info.reset();
    ctx.emfanisi.prinTiSxediasi();
    const olokliro = ctx.perikopse(ctx.camera);   // 3D-ΕΛΑΦ-02: χωρίς τα τρίγωνα που είναι έξω από την οθόνη
    try {
      ctx.idAkmon.sxediase(renderer);   // ποιο στοιχείο φαίνεται σε κάθε pixel, πριν από τις ακμές (akmes_id.js)
      const tomi = ctx.gemisma.sxediase(renderer);
      renderer.autoClear = !tomi;   // με τομή, η οθόνη καθαρίστηκε ήδη και έχει το γέμισμα
      renderer.render(scene, ctx.camera);
      renderer.autoClear = true;
    } finally { olokliro(); }   // ο μικρός χάρτης, οι ακμές και η τομή διαβάζουν ολόκληρη τη γεωμετρία
    if (!protoKare && kinisi && [...ctx.FL.values()].some(x => x.kat && x.group.visible)) { protoKare = true; performance.mark('anoigma:πρώτο καρέ με κτίριο'); }
    ctx.gemisma.metaModelou(renderer);   // ΤΟΜΗ-ISO-01: περίγραμμα και γέμισμα ανοιχτών, πάνω στο μοντέλο
    for (const f of ctx.metaSxediasi) f(renderer);
    const { calls, triangles } = renderer.info.render;
    ctx.info = { calls, triangles };   // ΟΛΑ τα περάσματα του καρέ
    if (kinisi) { stiKatagrafi = true; try { ctx.apodosi?.katagrafi(t, performance.now() - t0); } finally { stiKatagrafi = false; } }
    else ctx.apodosi?.diakopi?.();   // το στιγμιότυπο κράτησε την οθόνη: δεν είναι καρέ της κίνησης
    teleytaioKare = performance.now();
    if (ksana) ctx.zitaSxediasi();
    if (kinisi && !ekkremei && !rafSfygmou) rafSfygmou = requestAnimationFrame(sfygmos);
  }
  // 3D-ΑΚΜ-02: δουλειά παρασκηνίου (ομαλή σκίαση) μόνο όταν η εικόνα ηρεμεί: κανένα καρέ για HREMIA_MS. Ένα αδρανές διάστημα
  // ανάμεσα σε καρέ μιας κίνησης δεν φτάνει: ένα μεγάλο πλέγμα θα έριχνε τα καρέ (apodosi: ακμές, ποιότητα σκιών).
  const HREMIA_MS = 600, idle = globalThis.requestIdleCallback ? f => requestIdleCallback(f) : f => setTimeout(f, 0);
  const otanIremei = f => {
    const dokimi = () => { if (katastrafike) return; if (ekkremei || performance.now() - teleytaioKare < HREMIA_MS) setTimeout(dokimi, HREMIA_MS); else idle(() => (ekkremei ? dokimi() : f())); };
    dokimi();
  };
  // 3D-ΕΛΑΦ-03: ακμές και ομαλή σκίαση υπολογίζονται σε worker, αφού φορτώσουν οι όροφοι· χωρίς worker, ένα πλέγμα τη φορά στην ηρεμία
  let fortonoun = 0;
  ctx.iremia = () => new Promise(ok => { if (ctx.ploigisi?.kineitai || ctx.ploigisi?.xeirismos) otanIremei(ok); else ok(); });
  ctx.fonto = fontoErgasion({ idle: otanIremei, anamoni: () => fortonoun > 0, parametroi: r.parametroi });
  ctx.shaderEtoimoi = shaderEtoimoi({ renderer, scene, get camera() { return ctx.camera; }, parametroi: r.parametroi }, () => katastrafike);
  /** Ανάσα ανάμεσα στους ορόφους που έρχονται μαζί: ο browser προλαβαίνει να δείξει όσους ήρθαν. */
  let seira = Promise.resolve();
  const anasa = () => (seira = seira.then(() => new Promise(ok => setTimeout(ok, 0))));
  ctx.otanIremei = otanIremei;   // 3D-ΟΡΟΦ-02: προφόρτωση των ορόφων-φαντασμάτων μόνο όταν η εικόνα ηρεμεί
  // Τέλος κίνησης: τα κινητά ζητούν καρέ με την api sxediase()· όταν ηρεμήσει η εικόνα, ακμές και τομή στη νέα θέση. Ό,τι δεν
  // κινήθηκε δεν ξαναϋπολογίζεται (arthroseis.ekdosiOrofou).
  let anamoniKinisis = false;
  const metaKinisi = () => {
    if (anamoniKinisis || katastrafike) return;
    anamoniKinisis = true;
    otanIremei(() => {
      anamoniKinisis = false;
      let allaxe = false;
      for (const rec of ctx.FL.values()) if (rec.kat) { if (ctx.emfanisi.ananeosi(rec)) allaxe = true; if (ctx.gemisma.ananeosi(rec)) allaxe = true; }
      if (allaxe) ctx.zitaSxediasi();
    });
  };
  ctx.metaKinisi = metaKinisi;
  ctx.zitaSxediasi = () => { if (!ekkremei && !katastrafike) { ekkremei = true; raf = requestAnimationFrame(kare); } };

  // --- μέγεθος: ο canvas ορίζεται από τη σελίδα (CSS)· εδώ μόνο ακολουθούμε
  const { analysiKinisi } = { ...PROEPILOGES_PROSTASIAS, ...r.parametroi };
  function megethos() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    // αλλαγή μεγέθους αμέσως μετά τη σχεδίαση θα έσβηνε το καρέ πριν φανεί (κενή οθόνη ως το επόμενο): γίνεται στην αρχή του επόμενου
    if (stiKatagrafi) { neoMegethos = true; ctx.zitaSxediasi(); return; }
    neoMegethos = false;
    const analysi = analysiKare({ elafry: ctx.elafry, pixelRatio: pixelRatio(), analysiKinisi, klimaka: ctx.klimakaAnalysis, klimakaKinisis: ctx.klimakaKinisis });
    if (renderer.getPixelRatio() !== analysi || canvas.width !== Math.floor(w * analysi) || canvas.height !== Math.floor(h * analysi)) {
      renderer.setPixelRatio(analysi);
      renderer.setSize(w, h, false);
    }
    valeAnalogia(kam, w / h);
    ctx.zitaSxediasi();
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(megethos) : null;
  ro?.observe(canvas);
  ctx.megethos = megethos;

  // --- χρώματα
  function thema() {
    const x = xromata();
    renderer.setClearColor(new THREE.Color(x.fonto), 1);   // όχι scene.background: θα έσβηνε το γέμισμα τομής
    xromaEpilogis.value.set(x.epilogi);
    for (const rec of ctx.FL.values()) vapse(rec);
    ctx.realistiki?.vapse(x);
    ctx.gemisma.thema(x); ctx.emfanisi.thema(x); ctx.tomes.thema(); ctx.axones.thema(x); ctx.kanavos.thema(x); ctx.fantasmata.thema(x); ctx.mikrosXartis?.thema(x); ctx.ilios?.thema(); ctx.klimaka?.thema(x);
    ctx.zitaSxediasi();
  }
  function vapse(rec) {
    const x = xromata();
    for (const o of rec.meshes) {   // το υλικό της σκιασμένης προβολής (η ρεαλιστική έχει δικό της, με το χρώμα του υλικού)
      const e = o.userData.vasiko.userData;
      o.userData.vasiko.color.set(ctx.styl ? xromaSxhmatikou(e, o.userData.tzami, ctx.styl) : o.userData.tzami ? x.tzami
        : ctx.xromatismos === 'layer' ? r.xromaYlikou?.(e) ?? xromaEpipedou(e.layer, { [e.layer]: e.layer_rgb })
          : xromaSystimatos(e) || e.yliko_rgb || XROMA_XORIS_YLIKO);
    }
  }
  ctx.vapse = vapse;
  ctx.oratotitaEpipedon = () => ctx.oratotita.efarmogi();

  // --- φόρτωση ορόφου
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const evretiriou = { ...PROEPILOGES_EVRETIRIOU, ...r.parametroi };
  const elafryEpipedo = einaiElafry(r.elafria_epipeda);

  /** Υλικό με την κατάσταση των στοιχείων και τα στοιχεία του πλέγματος: ίδια για τον όροφο και για ό,τι έρχεται μετά (koufomata3d.js). */
  ctx.valeYliko = (o, id, kat) => {
    const e = o.material.userData || {}, tzami = !!e.tzami;
    const finirisma = !tzami && rolosStrosis(e.yliko) === 'finirisma';   // 3D-ΦΙΝ-01: φαίνεται μόνο από κοντά
    const m = meKatastasi(new THREE.MeshLambertMaterial({ flatShading: true, side: THREE.DoubleSide, transparent: tzami, opacity: tzami ? ADIAFANEIA_TZAMIOU : 1, depthWrite: !tzami, ...offsetStrosis(e.yliko) }), kat, xromaEpilogis, { emfanisi: ctx.emfanisi.uniforms, lod: finirisma ? ctx.emfanisi.lod : null });   // λίγο πίσω από τις ακμές· φινίρισμα μπροστά από μόνωση και φέροντα (3D-ΦΙΝ-01)
    m.userData = e;
    o.material.dispose();
    o.material = m;
    o.userData = { ly: e.layer, tzami, finirisma, omalo: false, kleisto: !!e.kleisto, orofos: id, elafry: elafryEpipedo(e.layer), ids: stoixeiaPlegmatos(o.geometry), vasiko: m };
    valeEvretirio(o, evretiriou);   // 3D-ΕΛΑΦ-02: η ακτίνα δοκιμάζει μόνο τα στοιχεία που περνά το κουτί τους
  };

  function fortoseOrofo(id) {
    id = String(id);
    if (ctx.FL.has(id)) return ctx.FL.get(id).ready;
    const fo = flo(id);
    if (!fo) return Promise.reject(new Error(`άγνωστος όροφος ${id}`));
    const rec = { id, group: new THREE.Group(), meshes: [], feats: [], kat: null };
    rec.group.name = `orofos-${id}`;
    ctx.FL.set(id, rec);
    fortonoun++;
    rec.ready = (async () => {
      const { u, sha } = await seBytes(await r.fortosi(id));
      const h = await sha256hex(u); if (katastrafike) throw new Error(KATASTRAFIKE);
      // έλεγχος πριν από την εμφάνιση (εγχ. 86.8): το αρχείο = το αποτύπωμά του = το ευρετήριο
      if (h && ((sha && h !== sha) || (fo.sha256 && h !== fo.sha256))) throw new Error(`ο όροφος ${id}: το αρχείο δεν ταιριάζει με το αποτύπωμά του (sha256)`);
      const g = await loader.parseAsync(u.buffer, '');
      if (katastrafike) { apothesi(g.scene); throw new Error(KATASTRAFIKE); }   // unmount όσο γινόταν η ανάλυση: τίποτα στη σκηνή
      await anasa(); if (katastrafike) { apothesi(g.scene); throw new Error(KATASTRAFIKE); }
      // Ο όροφος χτίζεται στο n και δημοσιεύεται ολόκληρος, σε ένα βήμα: κανείς δεν βλέπει στοιχεία ορόφου που δεν είναι ακόμη στη σκηνή
      const n = { feats: [], meshes: [], kat: null, rola: null, finKalymmena: null };
      n.feats = g.parser.json.meshes?.[0]?.extras?.features || [];
      if (typeof r.krata === 'function') n.feats = krataStoixeia(g.scene, n.feats, (f, i) => r.krata(f, i, id));   // 3D-ΚΑΤ-01: σελίδα που δείχνει μόνο ένα μέρος του μοντέλου
      if (ctx.synoda.some(s => s.paketo === id)) dilosePaketo(id, n.feats);   // ΙΔΙΟΤ-ΔΙΚΤ-01: οι ιδιότητές τους είναι ήδη εδώ
      diloseGoneis(n.feats, idx.goneis);   // φυλλαράκι → κουρτίνα → ρολό, για επιλογή, δέντρο, απομόνωση και κίνηση
      n.kat = new KatastasiStoixeion(n.feats.length);
      g.scene.updateMatrixWorld(true);
      const lista = [];
      g.scene.traverse(o => { if (o.isMesh) lista.push(o); });
      n.rola = rolaOrofou({ THREE, feats: n.feats, lista, skini: g.scene });   // ΡΟΛΟ-ΠΑΡ-01: φυλλαράκια → στοίβα, μόνο με παραμέτρους στο IFC
      for (const o of lista) {
        psevdonymoFid(o.geometry);
        ctx.valeYliko(o, id, n.kat);
        n.meshes.push(o);
      }
      // 3D-ΦΙΝ-01: σβήνει από μακριά μόνο το φινίρισμα που καλύπτεται από βάση· μία φορά στη φόρτωση
      const ana = new Map(), opseis = new Map();
      for (const o of n.meshes) {
        const fa = o.geometry.getAttribute('fid'); if (!fa) continue;
        if (!o.userData.tzami) emvadaOpseon(o.geometry.getAttribute('position'), fa, o.geometry.index, o.matrixWorld.elements, opseis);
      }
      for (const o of n.meshes) for (const i of o.userData.ids) {
        const x = ana.get(i) || { id: i, bb: n.feats[i]?.bb, ep: opseis.get(i), vasi: false, finirisma: false };
        if (o.userData.finirisma) x.finirisma = true; else if (!o.userData.tzami) x.vasi = true;
        ana.set(i, x);
      }
      n.finKalymmena = kalymmenaFinirismata([...ana.values()]);
      for (const o of n.meshes) {
        if (!o.userData.finirisma) continue;
        const fa = o.geometry.getAttribute('fid'), kal = new Float32Array(fa.count);
        for (let i = 0; i < fa.count; i++) kal[i] = n.finKalymmena.has(Math.round(fa.getX(i))) ? 1 : 0;
        o.geometry.setAttribute('aLodKal', new THREE.BufferAttribute(kal, 1));
      }
      await ctx.shaderEtoimoi(g.scene);
      if (katastrafike) { apothesi(g.scene); throw new Error(KATASTRAFIKE); }
      Object.assign(rec, n);
      rec.group.add(g.scene);
      scene.add(rec.group);
      vapse(rec);
      for (const f of ctx.anaFortosi) f(rec);
      // 3D-ΑΚΜ-02: ομαλή σκίαση των καμπυλών σε αδρανή διαστήματα, όχι στη φόρτωση (στο κινητό θα κρατούσε την οθόνη δευτερόλεπτα)
      // Μία σχεδίαση στο τέλος, όχι ανά πλέγμα: διαδοχικά καρέ θα μετρούσαν ως «κίνηση» (apodosi.js) και θα έσβηναν τις ακμές.
      rec.omala = ouraOmalisFonto(rec.meshes, { fonto: ctx.fonto, iremia: ctx.iremia, energo: o => ctx.emfanisi.omalo?.(rec, o) });
      rec.omala.telos.then(ok => { if (ok && rec.omala.allages) ctx.zitaSxediasi(); });   // χωρίς καμπύλες: κανένα καρέ
      rec.omala.telos.then(ok => { if (ok) proetoimaseEvretiria(rec.meshes, otanIremei, () => !katastrafike); });   // μετά την ομαλή σκίαση: αλλάζει τη γεωμετρία
      return rec;
    })();
    rec.ready.catch(() => { ctx.FL.delete(id); }).finally(() => { fortonoun--; ctx.fonto.xekina(); });
    return rec.ready;
  }
  ctx.fortoseOrofo = fortoseOrofo;
  /** Κομμάτι του προχείρου που δεν ήρθε (π.χ. το αντικατέστησε νεότερο) κλείνει το πρόχειρο, όχι το μοντέλο (ADR-0044). */
  const fortoseAntoxi = id => (ctx.proxeiro.einai(id) ? fortoseOrofo(id).catch(e => { if (!katastrafike) { console.warn('πρόχειρο 3D:', e); ctx.proxeiro.apetyxe(); } return null; }) : fortoseOrofo(id));
  ctx.katastrafike = () => katastrafike;
  /** 3D-ΚΟΥΦ-02: το αναλυτικό GLB κουφωμάτων ενός ορόφου, με τον ίδιο έλεγχο sha256 όπως ο όροφος. */
  ctx.fortoseKonta = async (id, shaEuretiriou) => {
    const { u, sha } = await seBytes(await (r.fortosiKonta ? r.fortosiKonta(id) : r.fortosi(kleidiKonta(id))));
    const h = await sha256hex(u); if (katastrafike) throw new Error(KATASTRAFIKE);
    if (h && ((sha && h !== sha) || (shaEuretiriou && h !== shaEuretiriou))) throw new Error(`κουφώματα ορόφου ${id}: το αρχείο δεν ταιριάζει με το αποτύπωμά του (sha256)`);
    return loader.parseAsync(u.buffer, '');
  };
  /**
   * 3D-ΜΕΣΑ-01: ένα GLB χώρων ('xoroi' ή 'domatia'), μόνο με sha256 ίσο με του ευρετηρίου (υποχρεωτικό). Τα bytes μένουν στη
   * μνήμη: τα διαβάζουν και το επίπεδο «Χώροι» και ο χρωματισμός φωτισμού / αερισμού (μία λήψη, όριο του Spark).
   */
  const bytesXoron = new Map();
  ctx.fortoseXorous = async (shaEuretiriou, kleidi = KLEIDI_XORON) => {
    if (!bytesXoron.has(kleidi)) bytesXoron.set(kleidi, Promise.resolve(r.fortosi(kleidi)).then(seBytes).catch(e => { bytesXoron.delete(kleidi); throw e; }));
    const { u, sha } = await bytesXoron.get(kleidi);
    const h = await sha256hex(u); if (katastrafike) throw new Error(KATASTRAFIKE);
    if (!shaEuretiriou || h !== shaEuretiriou || (sha && h !== sha)) { bytesXoron.delete(kleidi); throw new Error('χώροι: το αρχείο δεν ταιριάζει με το αποτύπωμα του ευρετηρίου (sha256)'); }
    return loader.parseAsync(u.buffer, '');
  };

  /** Το κουτί όσων φαίνονται (από το ευρετήριο: δεν χρειάζεται να έχουν φορτωθεί)· ένα συνοδό πακέτο δεν αλλάζει το κάδρο του ορόφου. */
  ctx.oria = (ids = ctx.oratoiOrofoi()) => {
    const b = new THREE.Box3();
    for (const id of ids) {
      const o = flo(id);
      if (o?.bbox) b.union(new THREE.Box3(new THREE.Vector3(...o.bbox.slice(0, 3)), new THREE.Vector3(...o.bbox.slice(3))));
    }
    return b;
  };

  /** Ακτίνα από σημείο της οθόνης (NDC) → χτυπήματα σε ορατά, μη κρυφά, μη κομμένα στοιχεία, με σειρά απόστασης. */
  const raycaster = new THREE.Raycaster();
  // xena: και τα στοιχεία των στρώσεων (ΜΕΛ-ΕΠΙΛ-02), στη σειρά απόστασης μαζί με του IFC: ό,τι είναι πίσω από τοίχο έρχεται μετά
  // xorisTomes: για την κάτοψη (σημ. 30β) — η ακτίνα ξεκινά πάνω από τον όροφο και ΔΕΝ φιλτράρεται από τα επίπεδα τομής
  // meElafria: και όσα κρύβει ΜΟΝΟ η ελαφριά εικόνα της κίνησης (ζουμ: η κάμερα δεν περνά μέσα από κούφωμα που απλώς δεν φαίνεται)
  ctx.aktina = (ndc, apo = null, kateythynsi = null, { xorisTomes = false, xena = false, meElafria = false } = {}) => {
    if (apo) raycaster.set(apo, kateythynsi); else raycaster.setFromCamera(ndc, ctx.camera);
    const objs = [];
    for (const id of ctx.oratoi()) {
      const rec = ctx.FL.get(id);
      if (rec?.kat && rec.group.visible) for (const o of rec.meshes) if (o.visible || (meElafria && ctx.elafry && o.userData.elafry && !o.userData.keno)) objs.push(o);
    }
    const plana = xorisTomes ? [] : renderer.clippingPlanes || [], { origin, direction } = raycaster.ray;
    // Γέμισμα τομής: αν η ακτίνα μπαίνει στο ορατό μέρος ήδη ΜΕΣΑ σε στερεό, το πρώτο που συναντά από αυτό είναι πίσω όψη·
    // χτύπησε δηλαδή την τομή του, στο σημείο όπου η ακτίνα περνά το επίπεδο. Οι άλλες πίσω όψεις δεν μετρούν.
    const eisodos = Math.max(0, ...plana.filter(p => p.normal.dot(direction) > 1e-9).map(p => -p.distanceToPoint(origin) / p.normal.dot(direction)));
    const kleista = plana.length ? objs.filter(o => o.material.side === THREE.FrontSide) : [];
    kleista.forEach(o => { o.material.side = THREE.DoubleSide; });
    const ola = raycaster.intersectObjects(objs, false);
    kleista.forEach(o => { o.material.side = THREE.FrontSide; });
    const ap = [], dei = new Set(), kath = new THREE.Vector3(), stinTomi = [];
    for (const h of ola) {
      if (!plana.every(p => p.distanceToPoint(h.point) >= -1e-4)) continue;
      const rec = ctx.FL.get(h.object.userData.orofos), fa = h.object.geometry.getAttribute('_feature_id_0');
      const id = fa ? Math.round(fa.getX(h.face.a)) : 0;
      if (rec.kat.get(id, KANALI.kryfo)) continue;
      // φινίρισμα που από αυτή την απόσταση δεν σχεδιάζεται (3D-ΦΙΝ-01): η ακτίνα περνά στον όγκο από πίσω, εκτός αν είναι επιλεγμένο
      if (h.object.userData.finirisma && rec.finKalymmena?.has(id) && !finirismaOrato(ctx.emfanisi.mAnaPx(h.point), lodTora()) && !rec.kat.get(id, KANALI.epilogi)) continue;
      const k = kleidi(rec.id, id), x = { orofos: rec.id, id, k, simeio: h.point.clone(), apostasi: h.distance, tzami: h.object.userData.tzami };
      const proto = !dei.has(k); dei.add(k);
      if (plana.length && kath.copy(h.face.normal).transformDirection(h.object.matrixWorld).dot(direction) > 0) {
        if (proto && rec.gemisma?.kommena.has(id)) { stinTomi.push({ ...x, simeio: direction.clone().multiplyScalar(eisodos).add(origin), apostasi: eisodos }); continue; }
        if (kleista.includes(h.object)) continue;
      }
      ap.push(x);
    }
    if (!xena || !ctx.xena.size) return [...stinTomi, ...ap];
    const ksena = [...ctx.xena.values()].flatMap(r => r.xtypimata(raycaster)).filter(h => plana.every(p => p.distanceToPoint(h.simeio) >= -1e-4));
    return seiraMeStroseis([...stinTomi, ...ap], ksena);
  };
  const lodTora = () => { const v = ctx.emfanisi.lod.uLod.value; return { apo: v.x, eos: v.y }; };
  ctx.ndc = (clientX, clientY) => new THREE.Vector2(...ypologismosNdc(canvas, clientX, clientY));

  // --- όροφοι που φαίνονται: φόρτωση ό,τι λείπει, μετά ορατότητα + τομές
  let gyros = 0;
  async function enimerosi() {
    const v = ctx.oratoi(), my = ++gyros;
    ctx.oratotita.arxika();   // ΕΔΑΦ-01: η αρχική κατάσταση ενός επιπέδου εξαρτάται από τους ορόφους που φαίνονται
    for (const rec of ctx.FL.values()) rec.group.visible = v.includes(rec.id);
    ctx.oratotita.antikatastasi();   // πακέτο που έφυγε με τον όροφο: τα στοιχεία που αντικαθιστούσε γυρίζουν αμέσως
    const leipoun = v.filter(id => !ctx.FL.has(id));
    // 3D-ΕΛΑΦ-03: κάδρο από το ευρετήριο πριν έρθει ο πρώτος όροφος: κάθε όροφος φαίνεται στη θέση του μόλις φορτωθεί
    const thesiKadrou = () => JSON.stringify([ctx.camera.position.toArray(), ctx.controls?.target?.toArray()]);
    let kadro = null;
    if (!ctx.prwtiEstiasi && !ctx.oria().isEmpty()) { ctx.prwtiEstiasi = true; ctx.ploigisi.estiasi(r.arxikiKateythynsi ?? 'iso', false); kadro = thesiKadrou(); }
    if (leipoun.length) ev.emit('katastasi', leipoun.length === 1 ? 'Φόρτωση ορόφου…' : `Φόρτωση ${leipoun.length} ορόφων…`);
    try {
      await Promise.all(seiraFortosis(v, ctx.orofos, SEIRA).map(fortoseAntoxi));
      if (leipoun.length) performance.mark(`anoigma:φορτώθηκαν όλα όσα φαίνονται (${v.length})`);
      if (my === gyros) ev.emit('katastasi', '');
    } catch (e) {
      if (katastrafike) return;
      console.error(e);
      ev.emit('katastasi', `Το μοντέλο δεν φορτώθηκε: ${e.message}`);
      ev.emit('sfalma', e);
    }
    if (my !== gyros) return;
    for (const rec of ctx.FL.values()) rec.group.visible = v.includes(rec.id);
    ctx.oratotita.antikatastasi();
    ctx.tomes.efarmogi();
    ev.emit('orofoi', { oratoi: v.filter(id => ctx.FL.has(id)), orofos: ctx.orofos, leitourgia: ctx.leitourgia });
    if (!ctx.prwtiEstiasi || kadro === thesiKadrou()) { ctx.prwtiEstiasi = true;   /* και ξανά αν δεν κουνήθηκε: ο καμβάς μπορεί να πήρε μέγεθος στο μεταξύ */ ctx.ploigisi.estiasi(r.arxikiKateythynsi ?? 'iso', false); }
    ctx.zitaSxediasi();
  }
  ctx.enimerosi = enimerosi;

  // --- τα εργαλεία (ένα module το καθένα)
  ctx.antikatastasi = antikatastasi(ctx);   // πριν από την ορατότητα: τη ρωτά σε κάθε αλλαγή
  ctx.oratotita = oratotita(ctx);
  ctx.gemisma = gemisma(ctx);
  ctx.poiotita3d = poiotita3d(ctx);   // πριν από την εμφάνιση: ορίζει αν μπαίνουν ακμές
  ctx.emfanisi = emfanisi(ctx);
  ctx.idAkmon = idAkmon({ FL: ctx.FL, SEIRA, scene, get camera() { return ctx.camera; }, lod: ctx.emfanisi.lod });   // κοινό με τη μελέτη
  ctx.perikopse = perikopiOthonis(ctx);
  ctx.ploigisi = ploigisi(ctx);
  ctx.epilogi = epilogi(ctx);
  ctx.perasma = perasma(ctx);   // ΕΠΙΛ-01: φωτισμός στο πέρασμα + Tab
  // ΣΕΛ-ΔΙΑΤ: ΕΝΑ στιγμιότυπο προ-επισήμανσης για όλες τις πηγές· καμία νέα όσο κινείται η κάμερα
  // κάθε «perasma» του 3D ακυρώνει την προ-επισήμανση (η σύνδεση με το ev μέσα στο proepisimansi.js)
  const proep = proepisimansi({ fotise: k => ctx.perasma.fotise(k), kineitai: () => !!ctx.ploigisi?.kineitai, ev });
  ctx.plaisio = plaisio(ctx);   // ΕΠΙΛ-01: επιλογή με παράθυρο (window / crossing)
  ctx.tomes = tomes(ctx);
  ctx.stoxos = stoxos3d(ctx);   // στόχος συνδέσμου: τομή που κάνει στην άκρη, εστίαση και σημάδι στη θέση που ζητήθηκε
  ctx.fantasmata = fantasmata(ctx);   // 3D-ΟΡΟΦ-01: αχνές πίσω ακμές των ορόφων από πάνω, κλικ = μετάβαση
  /** Όροφος και λειτουργία: ΕΝΑ σημείο για τη σελίδα (v3.orofos) και για το άνοιγμα όψης (opseis.js). */
  ctx.valeOrofo = (id, leitourgia) => {
    // οκνό πακέτο (ΟΜΑΔ-03) δεν είναι όροφος: στη θέση του ο όροφος που συνοδεύει, ο τωρινός αν είναι ένας από αυτούς
    const okno = ctx.synoda.find(s => s.epipeda && s.paketo === String(id));
    if (okno) id = okno.me.includes(ctx.orofos) ? ctx.orofos : okno.me[0];
    if (id != null && SEIRA.includes(String(id)) && String(id) !== ctx.orofos) { ctx.orofos = String(id); ctx.epilogi.katharise(); }
    if (leitourgia && ['one', 'upto', 'all'].includes(leitourgia)) ctx.leitourgia = leitourgia;
    return enimerosi();
  };
  ctx.opseis = opseis(ctx);
  ctx.kyvos = kyvos(ctx);
  ctx.axones = axones(ctx);
  ctx.kanavos = kanavos(ctx);   // ΣΥΓ-05: κάναβος και ετικέτες ορόφων / χώρων
  ctx.kanones = kanonesXromatos(ctx);   // ΣΥΓ-02: χρωματισμός / απόκρυψη κατά κανόνα· μετά την ορατότητα (anaFortosi)
  ctx.apodosi = apodosi(ctx);
  ctx.koufomata = koufomata3d(ctx);   // 3D-ΚΟΥΦ-02: αδρανές όσο κανένας όροφος δεν δηλώνει koufomata_konta
  ctx.endeixi = endeixi(ctx);   // 3D-ΟΡΑΤ-01: ένδειξη κρυμμένων πάνω στο 3D
  ctx.pliktra = pliktra(ctx);   // ΣΥΓ-04: Z / H / I / Shift+H / Esc / «?» όσο το 3D έχει την εστίαση· πριν από τη γραμμή (κουμπί «?»)
  // ΜΗΝ-ΑΠΟΜ-01: ΕΝΑ μήνυμα του 3D που σβήνει μόνο του (4 s / κλικ / νέα επιλογή) και ΜΙΑ «Απομόνωση» του viewer,
  // με την τρέχουσα επιλογή από όπου κι αν ήρθε (3D, δέντρο, κάτοψη)· ίδια σε κάθε σελίδα και σε κάθε προβολή (Σχηματικό, Ρεαλιστικό).
  ctx.minima = minima3d(canvas.parentElement, { ev, signal: ak.signal });
  let apom = null;
  ctx.apomonosi = () => (apom ||= parathyroApomonosis(v3, { eggrafo: canvas.ownerDocument }));   // lazy: το παράθυρο φτιάχνεται στο πρώτο άνοιγμα
  ctx.apomonose = lista => apomonoseEpilogis(Array.isArray(lista) ? lista : ctx.epilogi.api.epilegmena(), { parathyro: ctx.apomonosi, minima: ctx.minima });
  ctx.grammiEpilogis = grammiEpilogis(ctx);   // ΕΠΙΛ-01: ανάλυση επιλογής, «Παράθυρο», «Όμοια», πλήθος
  ctx.stigmiotypo = (typos = 'image/png', { klimaka = 1 } = {}) => { ctx.apodosi.plirisEikona?.(); ctx.emfanisi.akmesTora(); return apotypose(ctx, () => kare(performance.now(), false), typos, klimaka); };   // ποτέ με κρυμμένα κουφώματα
  epilogeasPoiotitas(ctx);   // «Ποιότητα» στην ίδια γραμμή
  ctx.exagogi = exagogiOpsis(ctx);   // ΣΥΓ-07: κουμπί «Εξαγωγή» (PNG / PDF)· μετά τη γραμμή
  ctx.xoroi = xoroi3d(ctx);   // 3D-ΜΕΣΑ-01: GLB χώρων lazy, κρυφό στην αρχή· αδρανές χωρίς index.xoroi
  ctx.fosAeras = fosAeras3d(ctx);   // ΦΩΣ-ΑΕΡΑΣ-01: χώροι βαμμένοι κατά φωτισμό / αερισμό, lazy· αδρανές χωρίς index.fos_aeras
  ctx.xromataOpseon = xromataOpseon(ctx);   // ΟΨ-ΧΡΩΜ-01: χρώματα όψεων κάτω από τους κανόνες· αδρανές χωρίς index.xromata_opseon
  ctx.proxeiro = proxeiro3d(ctx);   // ADR-0044: πριν από την πρώτη ενημέρωση· αδρανές χωρίς index.proxeiro
  ctx.anthropaki = anthropakiUI(ctx);   // 3D-ΜΕΣΑ-01: ανθρωπάκι «Μπες μέσα» κάτω δεξιά· τέλος με το ctx.signal
  ctx.mikrosXartis = mikrosXartis(ctx);   // ΣΥΓ-06: μικρός χάρτης κάτω αριστερά· τέλος με το ctx.signal
  ctx.ilios = iliosUI(ctx);   // ΗΛΙΟΣ-3D: «Ήλιος» / «Νύχτα» κάτω αριστερά· τέλος με το ctx.signal
  ctx.klimaka = klimaka3d(ctx);   // ΚΑΤ-ΚΛΙΜ: γραφική κλίμακα + «≈ 1:N» + ISO 5455 κάτω στο κέντρο, μόνο σε κύρια ορθογραφική όψη
  thema();

  // --- η διεπαφή προς τη σελίδα
  const v3 = {
    on: (t, f) => ev.on(t, f),
    off: (t, f) => ev.off(t, f),
    euretirio: idx,
    /** Όροφος και λειτουργία («one» / «upto» / «all»)· φορτώνει ό,τι λείπει. */
    orofos: (id, leitourgia) => ctx.valeOrofo(id, leitourgia),
    /** 3D-ΚΑΤ-02: φορτώνει έναν όροφο και όσα ανοιχτά πακέτα τον συνοδεύουν, χωρίς να αλλάξει ό,τι φαίνεται. Πετά αν αποτύχει. */
    async proetoimase(id) {
      await Promise.all(ctx.meOsaAnoiksan([String(id)]).map(async x => { const rec = await fortoseAntoxi(x); if (rec) rec.group.visible = ctx.oratoi().includes(x); }));
      ctx.oratotita.antikatastasi();
    },
    /** Όροφοι που με «one» φαίνονται ως ένα σύνολο (επίπεδα μεζονέτας, ADR-0023)· [] = κανένα. Ισχύει από το επόμενο orofos(). */
    mazi(ids = []) { ctx.mazi = ids.map(String).filter(id => SEIRA.includes(id)); return ctx.mazi.slice(); },
    get trexonOrofos() { return ctx.orofos; },
    get leitourgia() { return ctx.leitourgia; },
    oratoiOrofoi: () => ctx.oratoi().filter(id => ctx.FL.has(id)),
    stoixeia: id => ctx.rec(id)?.feats || [],
    /** Φινίρισμα μόνο από κοντά (3D-ΦΙΝ-01): true = προεπιλογή, false = πάντα ορατό. Χωρίς όρισμα: η τρέχουσα. */
    finirismaApoKonta: nai => ctx.emfanisi.lodFinirismatos(nai),
    xromatismos(k) { ctx.xromatismos = k === 'yliko' ? 'yliko' : 'layer'; for (const rec of ctx.FL.values()) vapse(rec); ctx.zitaSxediasi(); },
    /** Χρώμα της τομής (ΤΟΜΗ-ISO-01): 'poche' (ενιαίο, προεπιλογή) ή 'yliko' (του υλικού). Χωρίς όρισμα: το τρέχον. */
    perigrammaTomis(k) { const t = ctx.gemisma.perigrammaTomis(k); if (k !== undefined) ctx.zitaSxediasi(); return t; },
    xromaTomis(k) { if (k === undefined) return ctx.gemisma.xromaTomis(); const t = ctx.gemisma.xromaTomis(k); ctx.zitaSxediasi(); return t; },
    /** Επίπεδο σε ΟΛΟΥΣ τους ορόφους, και σε όσους φορτώσουν μετά. */
    epipedo(ly, orato) {
      if (ctx.xoroi.einai(ly)) return ctx.xoroi.vale(ly, orato);
      ctx.oratotita.vale({ ly }, orato);
      if (ctx.oratoi().some(id => !ctx.FL.has(id))) return enimerosi();   // ΟΜΑΔ-03: το πρώτο άνοιγμα κατεβάζει το πακέτο
    },
    /** Επίπεδο σε οκνό πακέτο των ορόφων που φαίνονται, που δεν κατέβηκε ακόμη: δεν είναι κενό, απλώς κλειστό. */
    seAnamoni: ly => meSynoda(ctx.oratoiOrofoi(), ctx.synoda.filter(s => s.epipeda?.includes(ly) && !ctx.FL.get(s.paketo)?.kat), SEIRA, () => true).length > ctx.oratoiOrofoi().length,
    /** Με τη σειρά κατασκευής (3D-ΟΜΑΔΕΣ-01: taxinomisi_epipedon.js), όχι αλφαβητικά. */
    epipedaPouXrisimopoiountai: () => seiraEpipedon([...(idx.materials || []).map(m => m.layer), ...ctx.xoroi.epipeda()]),
    /** 3D-ΜΕΣΑ-01: οι χώροι (xoroi3d.js): einai(ly) · orato(ly) · vale(ly, orato) · fortose · katastasi · featsOrofou(id). */
    xoroi: ctx.xoroi,
    /** ΦΩΣ-ΑΕΡΑΣ-01: sximata() · vale(id) → Promise<bool> · katharise() · filtro(κατάσταση) · epilexe(GlobalId, {estiase}). */
    fosAeras: ctx.fosAeras,
    /** ΟΨ-ΧΡΩΜ-01: orata(true | false) · katastasi() · etoimo (Promise). */
    xromataOpseon: ctx.xromataOpseon.api,
    /** ADR-0044: prin(true | false) · xromata(true | false) · katastasi(), ή null χωρίς πρόχειρο. */
    get proxeiro() { return ctx.proxeiro.api; },
    /** Προβολή: 'skiasi' | 'grammes' | 'xray' | 'syrma' | 'realistiki'· χωρίς όρισμα επιστρέφει την τρέχουσα. */
    emfanisi: ctx.emfanisi.api,
    /**
     * στυλ προβολής πάνω στη γεωμετρία του IFC (styl_provolis.js): 'sxhmatiko' (ανοιχτή παλέτα ανά κατηγορία, ακμές,
     * ρηχές σκιές· `p` = παράμετροι) ή 'realistiko' (χρώματα του IFC, ρεαλιστική προβολή). Χωρίς όρισμα: το τρέχον.
     * Τομές, κάμερα, ήλιος / νύχτα δουλεύουν ίδια και στα δύο: αλλάζουν μόνο χρώματα, ακμές και φώτα.
     * Ο φωτισμός έχει προτεραιότητα (emfanisi.js): ο Ήλιος ή η Νύχτα μένουν, και τα φώτα του στυλ πολλαπλασιάζουν
     * την τωρινή κατάσταση (allaxeFota)· το ilios_ui παίρνει τους λόγους με το γεγονός 'styl' για την επαναφορά της Νύχτας.
     */
    styl(onoma, p) {
      if (STYL.includes(onoma)) {
        const palioi = ctx.styl?.fota ?? null;
        ctx.styl = onoma === 'sxhmatiko' ? parametroiSxhmatikou(p) : null;
        const logoi = allaxeFota(ctx.fota, palioi, ctx.styl?.fota ?? null);
        const x = xromata();
        for (const rec of ctx.FL.values()) vapse(rec);
        ctx.realistiki?.vapse(x);
        ctx.ev.emit('styl', { onoma, logoi });
        if (ctx.emfanisi.api() === ctx.emfanisi.api(emfanisiStyl(onoma), { styl: true })) ctx.emfanisi.efarmogi();   // ίδια προβολή: ακμές και τζάμια του στυλ
        ctx.zitaSxediasi?.();
      }
      return ctx.styl ? 'sxhmatiko' : 'realistiko';
    },
    /** Ρεαλιστική προβολή: poiotita('ypsili' | 'mesaia' | 'xamili') · katastasi() → {energi, poiotita, skies, periballon, enimeroseisSkias}. */
    realistiki: {
      poiotita: p => (ctx.realistiki ??= realistiki(ctx)).api.poiotita(p),
      katastasi: () => ctx.realistiki?.api.katastasi() ?? { energi: false, poiotita: null, skies: false, periballon: false, enimeroseisSkias: 0 },
    },
    thema,
    /** ΘΕΜ-01: καρφίτσες θεμάτων στο 3D · vale(θέματα, {anoixe, akinito, katastaseis}) → πόσες φαίνονται · lista. */
    /** ΣΥΓ-01: μέτρηση (απόσταση, εμβαδό, γωνία, υψόμετρο, ελάχιστη απόσταση) με έλξη· φτιάχνεται την πρώτη φορά (metrisi3d.js). */
    get metrisi() { return (ctx.metrisi ??= metrisi3d(ctx)).api; },
    /** ΜΕΤ-ΣΕΛ: φάντασμα + βελάκια X / Y / Z της «Μετακίνησης»· φτιάχνεται την πρώτη φορά (metakinisi3d.js). */
    get metakinisi() { return (ctx.metakinisi ??= metakinisi3d(ctx)).api; },
    karfitses: {
      vale: (themata, epiloges) => (ctx.karfitses ??= karfitses(ctx)).vale(themata, epiloges),
      lista: () => ctx.karfitses?.lista() ?? [],
    },
    megethos,
    sxediase: () => { ctx.zitaSxediasi(); metaKinisi(); },
    /** ΜΕΛ-ΜΙΑ-ΠΗΓΗ: στρώσεις άλλης πηγής (π.χ. έπιπλα / Η/Μ της μελέτης) πάνω στο μοντέλο· vale(Object3D, {perigrapse}?) → αφαίρεση().
     *  ΜΕΛ-ΕΠΙΛ-02: με `perigrapse` (stoixeia_meletis.js) τα στοιχεία τους μπαίνουν στην ίδια επιλογή με του IFC. */
    stroseis: {
      vale: (o, { perigrapse = null } = {}) => {
        scene.add(o);
        const rec = perigrapse ? eggrafiStroseon(o, { perigrapse, xromaEpilogis: ctx.xromaEpilogis }) : null;
        if (rec) ctx.xena.set(rec.id, rec);
        const xorisId = ctx.idAkmon.xena(o, rec); ctx.zitaSxediasi();   // τα αδιαφανή τους κρύβουν τις ακμές του IFC
        return () => { if (rec) { ctx.epilogi.katharise(); ctx.xena.delete(rec.id); rec.apothesi(); } scene.remove(o); xorisId(); ctx.zitaSxediasi(); };
      },
    },
    kamera: ctx.ploigisi.api,
    epilogi: ctx.epilogi.api,
    /** 3D-ΔΕΝΤΡΟ-02: απαλός φωτισμός στοιχείου από έξω (δέντρο, πίνακες, κάτοψη: proepisimansi.js) · fotise({orofos, id} | {orofos, ids} | null). */
    perasma: {
      fotise: k => (k ? proep.perase(k) : proep.fyge()),
      /** ΣΕΛ-ΔΙΑΤ: το ΚΟΙΝΟ στιγμιότυπο (perase, fyge, trexon) για δέντρο, πίνακες και κάτοψη. */
      proepisimansi: proep,
    },
    /** Εργαλείο «Παράθυρο» (ΕΠΙΛ-01): true / false· χωρίς όρισμα η κατάσταση. */
    parathyro: nai => ctx.plaisio.ergaleio(nai),
    /** Εργαλείο «Ζουμ παράθυρο» (3D-ZOOM-01): true / false· χωρίς όρισμα η κατάσταση. Κλείνει μόνο του μετά το ζουμ. */
    zoomParathyro: nai => ctx.plaisio.zoom(nai),
    /** 3D-ΟΡΟΦ-01: αχνές πίσω ακμές των ορόφων από πάνω (κλικ = μετάβαση)· true / false, χωρίς όρισμα η κατάσταση. */
    fantasmata: nai => ctx.fantasmata.api(nai),
    /** 3D-ΟΡΟΦ-03: 'panw' / 'kato' / 'off'· χωρίς όρισμα ο τωρινός τρόπος. */
    fantasmataTropos: t => ctx.fantasmata.tropos(t),
    oratotita: ctx.oratotita.api,
    /** ΣΥΓ-05: κάναβος IfcGrid και ετικέτες ορόφων / χώρων· vale(index ΣΥΓ-Δ) · anoixto(nai) · xoroi(lista). */
    kanavos: ctx.kanavos.api,
    kanones: ctx.kanones.api,
    /** 3D-ΚΟΥΦ-01: κοντινή λεπτομέρεια κουφωμάτων· katastasi(όροφος) → 'adrani' | 'fortonei' | 'etoimo' | 'sfalma'. */
    koufomata: { katastasi: id => ctx.koufomata?.api.katastasi(id) ?? 'adrani' },
    tomi: ctx.tomes.api,
    /** Στόχος συνδέσμου (stoxos3d.js): deixe(κουτί IFC | null) για την τρέχουσα επιλογή · syndesmos(hash) το ίδιο με το κουτί του συνδέσμου · deixeKouti(κουτί 3D) χωρίς επιλογή · telos() · simadi. */
    stoxos: ctx.stoxos.api,
    /** Κατεβάζει και τα οκνά πακέτα (κλειστά επίπεδα, ΟΜΑΔ-03), για αναζήτηση στοιχείου σε όλο το μοντέλο. → κατέβηκε κάτι; */
    async fortoseOkna() {
      const l = ctx.synoda.filter(s => s.epipeda && !ctx.FL.get(s.paketo)?.kat);
      await Promise.all(l.map(s => fortoseOrofo(s.paketo)));
      return l.length > 0;
    },
    /** Αποθηκευμένη τομή / όψη με όνομα: pare(onoma, gramma) → όψη (BCF 3.0 + τομή + όροφος) · anoixe(opsi) → Promise. */
    opsi: ctx.opseis.api,
    kyvos: ctx.kyvos.api,
    /** ΗΛΙΟΣ-3D: tropos('kanoniko' | 'ilios' | 'nyxta') · stigmi('2026-06-21T14:00') · geo({lat, lon}) · meleti(nai) · taxytita(x) · katastasi. */
    ilios: ctx.ilios.api,
    mikrosXartis: ctx.mikrosXartis.api,
    /** 3D-ΜΕΣΑ-01 φάση 4: «Μπες μέσα» ανά ακίνητο· akinito(κωδικός, {orofos}) → Promise<bool> · vres(κωδικός) → {orofos, akinito, xoros} | null. */
    mesa: { akinito: async (kwd, r) => (await ctx.anthropaki.akinito?.(kwd, r)) ?? false, vres: kwd => ctx.anthropaki.vres?.(kwd) ?? null },
    apodosi: ctx.apodosi.api,
    /** ΜΗΝ-ΑΠΟΜ-01: apomonose(λίστα?) → πόσα άνοιξαν στο παράθυρο (χωρίς λίστα: η τρέχουσα επιλογή· 0 ⇒ δείχνει μήνυμα)·
     *  apomonosi() → το παράθυρο (anoixe / kleise / anoikto)· minima(κείμενο, {xronos}?) / krypseMinima(): μήνυμα που σβήνει μόνο του. */
    apomonose: lista => ctx.apomonose(lista),
    apomonosi: () => ctx.apomonosi(),
    minima: (t, o) => ctx.minima.deixe(t, o),
    krypseMinima: () => ctx.minima.krypse(),
    /** ΘΕΜ-01: στιγμιότυπο (data URL) με ό,τι δείχνει ο viewer· σχεδιάζει και διαβάζει στο ίδιο βήμα (χωρίς preserveDrawingBuffer). */
    stigmiotypo: ctx.stigmiotypo,
    /** ΣΥΓ-07: png(1 | 2 | 4) · pdf('A4' | 'A3') → Promise<{onoma, bytes, …}>. */
    exagogi: ctx.exagogi.api,
    /** «Ποιότητα 3D»: 'aytomata' | 'elafria' | 'kanoniki' | 'pliris'· χωρίς όρισμα { epilogi, katigoria }. */
    poiotita3d: ctx.poiotita3d.api,
    /** Για εργαλεία δοκιμής και για μελλοντικά modules (θέματα BCF): ΜΟΝΟ ανάγνωση. */
    get eswteriko() { return { scene, camera: ctx.camera, renderer, FL: ctx.FL, rec: ctx.rec, aktina: ctx.aktina, diafanes: !!ctx.emfanisi?.diafanes, kryfo: KANALI.kryfo }; },
    /** 3D-ΑΚΜ-02: Promise που λύνεται όταν οι φορτωμένοι όροφοι τελείωσαν την ομαλή σκίαση των καμπυλών (για τεστ και μετρήσεις). */
    omalaEtoima: () => Promise.all([...ctx.FL.values()].map(r => r.ready.then(() => r.omala?.telos, () => null))).then(() => ctx.emfanisi.akmesEtoimes()),
    /** 3D-ΕΛΑΦ-03: Promise που λύνεται όταν οι φορτωμένοι όροφοι έχουν τις ακμές τους (αν τις θέλει η προβολή). */
    akmesEtoimes: () => ctx.emfanisi.akmesEtoimes(),
    /** Για άμεση απελευθέρωση του context, ο canvas βγαίνει από τη σελίδα πριν από την katastrofi()· στη σελίδα ο ΙΔΙΟΣ canvas ξαναπαίρνει viewer (React StrictMode, 1 context). */
    katastrofi() {
      if (katastrafike) return; katastrafike = true;
      ak.abort(); if (raf) cancelAnimationFrame(raf); if (rafSfygmou) cancelAnimationFrame(rafSfygmou); ro?.disconnect();
      apom?.kleise(); ctx.minima.katastrofi();
      ctx.apodosi.katastrofi();                      // χρονοδιακόπτης «σταμάτησε η κίνηση», μέτρηση σε εξέλιξη
      ctx.fonto.katastrofi(); ctx.emfanisi.katastrofi();
      ctx.realistiki?.katastrofi();
      ctx.ploigisi.katastrofi(); ctx.epilogi.katastrofi(); ctx.perasma.katastrofi(); ctx.stoxos.katastrofi(); ctx.tomes.katastrofi(); ctx.fantasmata.katastrofi(); ctx.kyvos.katastrofi(); ctx.axones.katastrofi(); ctx.kanavos.katastrofi(); ctx.xromataOpseon.katastrofi(); ctx.proxeiro.katastrofi(); ctx.kanones.katastrofi(); ctx.gemisma.katastrofi(); ctx.endeixi.katastrofi(); ctx.plaisio.katastrofi(); ctx.grammiEpilogis.katastrofi(); ctx.pliktra.katastrofi(); ctx.karfitses?.katastrofi(); ctx.metrisi?.katastrofi(); ctx.metakinisi?.katastrofi(); ctx.koufomata?.katastrofi(); ctx.idAkmon.katastrofi();
      for (const rec of ctx.FL.values()) { rec.omala?.akyrosi(); apothesi(rec.group); rec.kat?.dispose(); }
      for (const rec of ctx.xena.values()) rec.apothesi();
      ctx.xena.clear(); ctx.FL.clear(); renderer.dispose();
      if (!canvas.isConnected) { renderer.forceContextLoss(); XAMENO_CONTEXT.add(canvas); }   // εκτός σελίδας → context ελεύθερο ΤΩΡΑ
      ev.katharise();
    },
  };
  // ΣΤΑΤ-01: #stoixeio=<GlobalId>,… ή #akinito=<κωδικός> → όλοι οι όροφοι, απομόνωση και εστίαση. Χωρίς τέτοιο hash δεν κάνει τίποτα.
  // Σελίδα που βρίσκει μόνη της τον όροφο (r.syndesmos = false) καλεί η ίδια το v3.syndesmos.
  v3.syndesmos = (hash, o) => (diavaseSyndesmoAkinitou(hash) === null ? deixeStoixeia : deixeAkinito)(v3, hash, {
    zei: () => !katastrafike, prosorini: t => ctx.emfanisi.prosorini(t),
    neosOrofos: o => ev.emit('fantasma', { orofos: o }),   // ίδιος δρόμος με το κλικ σε όροφο-φάντασμα: η σελίδα αλλάζει τίτλο και κάτοψη
    ...o,
  }).catch(e => console.warn('[v3] σύνδεσμος στοιχείου:', e));
  if (r.syndesmos !== false) v3.syndesmos(canvas.ownerDocument?.defaultView?.location?.hash);
  return v3;
}
