// Τομές (σημ. 14): οριζόντια στο ύψος τομής του ορόφου (+1,00, όπως η κάτοψη), κατακόρυφη Χ ή Υ με θέση,
// και ΚΟΥΤΙ ΤΟΜΗΣ = 6 επίπεδα με λαβές (BCF: ClippingPlanes). Γέμισμα τομής (poche, gemisma.js) μόνο όπου κόβει ενεργό επίπεδο.
// ΤΟΜ-01: ΜΙΑ κατάσταση για όλα — τιμές σε μέτρα (ύψος από τη στάθμη του ορόφου + απόλυτο, θέση Χ / Υ στο σύστημα του έργου),
// πληκτρολόγηση με έλεγχο ορίων, αναστροφή, ετικέτα πάνω στο επίπεδο, γραμμή τομής για την κάτοψη, επίπεδα σε άξονες IFC.
import * as THREE from 'three';
import { misoYpsos } from './kamera.js';
import { koutiStoixeion, seBox3 } from './koutia_thesis.js';
import { FONTO_KAMVA } from './fonto_kamva.js';
import { valeStylYpodeixis, KLASI_YPODEIXIS } from './ypodeixi.js';
import { XROMATA_LAVIDON } from './simeia_3d.js';
import { epipedaKoutiou, elegxosOrion, klasmaSeMetra, metraSeKlasma, stoEkatosto, morfiStathmis, morfiMetron, grammiTomis, epipedaBcf, debounce } from './logiki.js';
import { stathmiTomis, ypsosOrofouApoFlo } from './ypsos_orofou.js';

/** Προεπιλογές κίνησης των λαβών· αλλάζουν ανά σελίδα με το ctx.parametroi (ίδια ονόματα). */
export const PROEPILOGES_TOMON = Object.freeze({
  elaxisto: 0.1,   // μ., ελάχιστο πλάτος κουτιού
  perithorioDeixe: 0.1,   // μ., πόσο πέρα από το στοιχείο σταματά η τομή που μετακινήθηκε για να φανεί (deixe)
});
const ELAXISTO = PROEPILOGES_TOMON.elaxisto;
const ANOXI_DEIXE = 1e-3;   // μ.: μικρότερη διαφορά είναι στρογγύλευση του κουτιού, όχι κομμένο στοιχείο

const AXONES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * Νέα τιμή μιας πλευράς του κουτιού όταν σέρνεται η λαβή i στον άξονα k: δεν περνά την απέναντι πλευρά,
 * μένει πάντα τουλάχιστον `elaxisto` μ. πλάτος. Αλλάζει το kouti επί τόπου.
 */
export function syrseLavida(kouti, i, k, nea, { elaxisto = ELAXISTO } = {}) {
  if (AXONES[i][k] > 0) kouti.min.setComponent(k, Math.min(nea, kouti.max.getComponent(k) - elaxisto));
  else kouti.max.setComponent(k, Math.max(nea, kouti.min.getComponent(k) + elaxisto));
  return kouti;
}

/**
 * Ποια όψη του κουτιού κινεί η λαβή i (σειρά AXONES), σε άξονες του IFC (Z πάνω· y του IFC = −z του 3D):
 * {axonas: 'X' | 'Y' | 'Z', akro: 'min' | 'max', onoma}.
 */
export function lavidaKoutiou(i) {
  const a = AXONES[i];
  if (!a) return null;
  const k = a.findIndex(v => v !== 0), stoMin3d = a[k] > 0;   // a > 0: η λαβή κάθεται στο min του 3D
  const axonas = ['X', 'Z', 'Y'][k], akro = k === 2 ? (stoMin3d ? 'max' : 'min') : (stoMin3d ? 'min' : 'max');
  const onoma = { X: { min: 'αριστερή', max: 'δεξιά' }, Y: { min: 'μπροστινή', max: 'πίσω' }, Z: { min: 'κάτω', max: 'πάνω' } }[axonas][akro];
  return { axonas, akro, onoma };
}

export function tomes(ctx) {
  const { renderer, canvas, signal } = ctx;
  const P = { ...PROEPILOGES_TOMON, ...ctx.parametroi };
  // ΜΙΑ κατάσταση, σε ΜΕΤΡΑ (η τομή μένει στη θέση της όταν αλλάζουν τα όρια: άλλος όροφος, Μόνο / Ως εδώ / Όλο):
  // ypsos = ύψος της οριζόντιας από τη στάθμη του ορόφου (null = το ύψος τομής του ορόφου, +1,00)·
  // metra = θέση της κατακόρυφης στο σύστημα του έργου (null = η μέση των ορίων, στο εκατοστό).
  // ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721): arxiki = πρώτο άνοιγμα, χωρίς επιλογή του χρήστη ούτε σύνδεσμο ⇒ η οριζόντια ΔΕΝ κόβει (κανένα
  // επίπεδο, poche ή περίγραμμα: φαίνεται όλο το κτίριο, όπως ανοίγουν Navisworks / Autodesk Viewer / Revit 3D) και το slider
  // δείχνει το ΑΝΩΤΑΤΟ του κτιρίου. Η κοπή ξεκινά με την πρώτη επιλογή: ύψος, slider, όψη / BCF, άλλος όροφος.
  // Όχι επίπεδο ΠΑΝΩ στο ανώτατο: θα έπεφτε ακριβώς στις άνω όψεις και η κοπή / το poche δεν θα ήταν ντετερμινιστικά.
  // r.tomiArxiki = 'orofos': όπως πριν, στο ύψος τομής του ορόφου (η μελέτη διαμερίσματος, meleti3d.js).
  // 'oratoi' (3D-ΚΑΤ-03): όρια από ό,τι φαίνεται. Ένας όροφος: τα δικά του, όπως το 'orofos'. Πολλοί μαζί: από κάτω ως πάνω, και η
  // τομή ξεκινά στη μέση τους, γιατί στο ύψος του κάτω ορόφου θα έκρυβε όλο το κτίριο. Αλλαγή από έναν σε πολλούς: ξεχνά το ύψος.
  // 3D-ΟΡΟΦ-05: όροφος χωρίς δική του στάθμη τομής (στέγη) ΔΕΝ κόβεται ώσπου να το ζητήσει εκεί ο χρήστης (zitisi = ο όροφος όπου
  // το ζήτησε: κουμπί, ύψος, slider, όψη με ύψος)· αλλιώς το «+1,00» θα έκρυβε τη μισή στέγη μόλις πατηθεί ο όροφός της.
  const s = { orizontia: true, ypsos: null, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null, arxiki: true, zitisi: null, polloi: false };
  const orofosArxis = ctx.orofos;
  const zitise = () => { s.arxiki = false; s.zitisi = String(ctx.orofos); };
  const plH = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), plV = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const plB = AXONES.map(() => new THREE.Plane());
  // ΤΟΜΗ-DEB-01: το poche (gemisma.kommena) είναι ακριβό σε κάθε όροφο· σε ριπή γεγονότων υψηλής συχνότητας
  // (σύρσιμο λαβής, slider) μία ενημέρωση ανά ριπή, όχι μία ανά γεγονός. Leading + trailing: η πρώτη αλλαγή γεμίζει αμέσως
  // (όπως πριν), οι επόμενες της ριπής μαζεύονται σε μία στο τέλος. Μόνο τα συνεχή γεγονότα (efarmogi(true)) περνούν από τη
  // ριπή· κάθε μεμονωμένη εντολή (κουμπί, πεδίο, όψη) γεμίζει σύγχρονα (flush), και το τέλος του συρσίματος επίσης.
  // Τα επίπεδα κοπής (renderer.clippingPlanes) μένουν πάντα σύγχρονα.
  const gemiseTomi = debounce(energa => {
    for (const rec of ctx.FL.values()) ctx.gemisma.kommena(rec, energa);   // poche ΜΟΝΟ όπου κόβει ενεργό επίπεδο
    ctx.zitaSxediasi();
  }, 100);

  // --- επικάλυψη (ακμές + λαβές του κουτιού): δική της σκηνή, χωρίς επίπεδα τομής, πάντα μπροστά
  const epikalypsi = new THREE.Scene();
  const akmes = new THREE.Box3Helper(new THREE.Box3(), 0xff5c8a);
  akmes.material.depthTest = false; akmes.material.transparent = true;
  epikalypsi.add(akmes);
  const geoLavis = new THREE.SphereGeometry(1, 20, 14);
  // ΣΗΜΕΙΑ-HOVER-01: χρώμα της λαβής = ο άξονας του IFC που μετακινεί, ΟΠΩΣ το σύμβολο αξόνων (axones.js): X κόκκινο,
  // Y πράσινο, Z (ύψος) μπλε. Πριν, το κατακόρυφο ζεύγος ήταν πράσινο (ο Y του three.js) και διαφωνούσε με το σύμβολο.
  const labes = AXONES.map((a, i) => {
    const l = lavidaKoutiou(i);
    const m = new THREE.Mesh(geoLavis, new THREE.MeshBasicMaterial({ color: XROMATA_LAVIDON[l.axonas], depthTest: false, transparent: true, opacity: 0.95 }));
    m.userData.i = i; m.userData.lavida = l; m.renderOrder = 1000; epikalypsi.add(m); return m;
  });
  epikalypsi.visible = false;

  // --- ετικέτα πάνω στο επίπεδο (ΤΟΜ-01 σημ. 3): στην ίδια επικάλυψη ⇒ χωρίς επίπεδα τομής, χωρίς έλεγχο βάθους, πάντα μπροστά.
  // Χρώματα από το θέμα της σελίδας (μελάνι πάνω σε χαρτί): διαβάζεται σε φωτεινό και σε σκοτεινό.
  const YPSOS_YFIS = 72, GRAMMATA = '600 40px Inter, "Segoe UI", Arial, sans-serif';
  function neaEtiketa() {
    const c = canvas.ownerDocument.createElement('canvas'); c.width = 8; c.height = YPSOS_YFIS;
    const yfi = new THREE.CanvasTexture(c); yfi.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: yfi, depthTest: false, depthWrite: false, transparent: true }));
    sp.center.set(0.5, 0); sp.renderOrder = 1001; sp.visible = false; sp.userData = { c, kleidi: '', keimeno: '', analogia: 1 };
    epikalypsi.add(sp);
    return sp;
  }
  const etV = neaEtiketa();
  // ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): το ύψος της οριζόντιας τομής ΔΕΝ ζωγραφίζεται πια μέσα στο μοντέλο (έπιανε χώρο και
  // έκρυβε το κτίριο). Μικρή ένδειξη κατάστασης σε σταθερή γωνία του καμβά, κάτω αριστερά δίπλα στο σύμβολο αξόνων, όπως οι
  // ενδείξεις κατάστασης του Revit / Navisworks. ΙΔΙΑ όψη με την κοινή υπόδειξη (ypodeixi.js: σκούρο φόντο, λευκά 12px),
  // συμπαγής γιατί μένει μόνιμα. Ο κανόνας CSS είναι ο κοινός (KLASI_YPODEIXIS)· εδώ μόνο θέση και περιθώριο.
  const KLASI_YPSOUS = 'v3-tomi-ypsos';
  const etH = (() => {
    const goneas = canvas.parentElement, egg = canvas.ownerDocument, el = goneas && egg?.createElement ? egg.createElement('div') : null;
    if (el?.style) {
      valeStylYpodeixis(egg);
      el.className = `${KLASI_YPODEIXIS} ${KLASI_YPSOUS}`;
      el.setAttribute?.('role', 'status');
      el.setAttribute?.('aria-label', 'Ύψος οριζόντιας τομής');
      // πάνω από τον κοινό κανόνα (position: fixed, πάνω αριστερά): μέσα στον καμβά, κάτω αριστερά, δεξιά από το σύμβολο αξόνων (92 px)
      Object.assign(el.style, { position: 'absolute', left: '100px', bottom: '8px', top: 'auto', padding: '1px 6px', zIndex: '3', whiteSpace: 'nowrap' });
      el.hidden = true;
      goneas.append?.(el);
    }
    return { el, visible: false, keimeno: '' };
  })();
  const deixeYpsos = keimeno => {
    etH.visible = !!keimeno; etH.keimeno = keimeno || '';
    if (etH.el) { if (etH.el.textContent !== etH.keimeno) etH.el.textContent = etH.keimeno; etH.el.hidden = !keimeno; }
  };
  function grapse(sp, keimeno) {
    const x = ctx.xromata?.() || {}, melani = x.melani || '#141821', xarti = x.fonto || FONTO_KAMVA, kleidi = `${keimeno}|${melani}|${xarti}`;
    if (sp.userData.kleidi === kleidi) return;
    const c = sp.userData.c; let g = c.getContext('2d');
    g.font = GRAMMATA;
    c.width = Math.ceil((g.measureText(keimeno)?.width || keimeno.length * 22) + 36); c.height = YPSOS_YFIS;   // νέο μέγεθος = καθαρός καμβάς
    g = c.getContext('2d');
    g.fillStyle = xarti; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = melani; g.lineWidth = 4; g.strokeRect(2, 2, c.width - 4, c.height - 4);
    g.fillStyle = melani; g.font = GRAMMATA; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(keimeno, c.width / 2, c.height / 2 + 2);
    sp.material.map.dispose(); sp.material.map.needsUpdate = true;   // άλλο μέγεθος εικόνας ⇒ νέα υφή στην κάρτα γραφικών
    Object.assign(sp.userData, { kleidi, keimeno, analogia: c.width / c.height });
  }
  const megethosEtiketas = sp => { const y = Math.max(1e-3, misoYpsos(ctx.camera, sp.position) * 0.075); sp.scale.set(y * sp.userData.analogia, y, 1); };

  ctx.metaSxediasi.push(rr => {
    if (!epikalypsi.visible) return;
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position));
    if (etV.visible) megethosEtiketas(etV);
    rr.render(epikalypsi, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });
  const megethosLavis = p => Math.max(1e-3, misoYpsos(ctx.camera, p) * 0.022);

  function enimeroseKouti() {
    const { min, max } = s.kouti;
    epipedaKoutiou(min.toArray(), max.toArray()).forEach((p, i) => plB[i].set(new THREE.Vector3(...p.n), p.c));
    akmes.box.set(min, max);
    const c = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
    labes.forEach((m, i) => {
      const a = AXONES[i], k = a.findIndex(v => v !== 0);
      m.position.copy(c).setComponent(k, a[k] > 0 ? min.getComponent(k) : max.getComponent(k));
    });
  }

  /**
   * Οριζόντια τομή σε μέτρα: stathmi = η στάθμη του ορόφου (stathmes.L· αλλιώς ύψος τομής − 1,00, όπως ορίζεται το «+1,00»),
   * sxetiko = ύψος από αυτήν, apolyto = ως προς το ±0,00 του μοντέλου, min / max = τα όρια του ορόφου (σχετικά). Όροφος με κενές
   * στάθμες (στέγη): ύψος τομής από το κάτω άκρο του. null αν δεν ξέρουμε ούτε αυτό. arxiki = διαθέσιμη, αλλά δεν κόβει ακόμη.
   */
  function orizontiaMetra() {
    const fo = ctx.flo(ctx.orofos), tomi = ypsosOrofouApoFlo(fo);
    if (tomi === null) return null;
    // εισιτήριο 731: συνάρτηση ανάγνωσης, δεν αλλάζει την κατάσταση· το s.arxiki σβήνει στην efarmogi όταν αλλάζει ο όροφος
    const arxikiOrofou = s.arxiki && ctx.orofos === orofosArxis, xorisZitisi = stathmiTomis(fo) === null && s.zitisi !== String(ctx.orofos);
    const stathmi = fo.stathmes?.L ?? tomi - 1, ola = polloiMazi() ? ctx.oria() : null, min = (ola ? ola.min.y : fo.bbox?.[1] ?? stathmi) - stathmi;
    // Κ-099: το ανώτατο του κτιρίου από τα bbox του ευρετηρίου (IFC), όχι σταθερά· το slider φτάνει ως εκεί, όποιος κι αν είναι ο όροφος
    const korifi = ['orofos', 'oratoi'].includes(ctx.r?.tomiArxiki) ? null : anotato();
    const max = (ola ? ola.max.y : Math.max(fo.bbox?.[4] ?? tomi + 2, korifi ?? -Infinity)) - stathmi;
    const arxiki = xorisZitisi || (s.ypsos == null && arxikiOrofou && korifi != null);   // καμία κοπή ακόμη (efarmogi)
    const sxetiko = arxiki ? max : s.ypsos == null ? (ola ? stoEkatosto((min + max) / 2, min, max) : tomi - stathmi) : Math.min(max, Math.max(min, s.ypsos));   // άλλος όροφος, άλλα όρια
    return { sxetiko, apolyto: stathmi + sxetiko, stathmi, min, max, klasma: metraSeKlasma(sxetiko, min, max), arxiki };
  }

  /** Πολλοί όροφοι μαζί, σε σελίδα που θέλει τα όρια όσων φαίνονται. */
  const polloiMazi = () => ctx.r?.tomiArxiki === 'oratoi' && ctx.oratoiOrofoi().length > 1;

  /** Το ανώτατο σημείο όλου του κτιρίου (y του 3D), από τα bbox όλων των ορόφων του ευρετηρίου· null αν κανένας δεν έχει bbox. */
  function anotato() {
    const b = ctx.oria?.(ctx.SEIRA);
    return b && !b.isEmpty() ? b.max.y : null;
  }

  /**
   * Κατακόρυφη τομή σε μέτρα, στο σύστημα του έργου (κάτοψη x, y· y = −z του 3D): timi, min, max, p3d = η θέση στον άξονα
   * του 3D, klasma = η θέση του slider (0..1 πάνω στον άξονα του 3D).
   */
  function kathetiMetra() {
    if (!s.katheti) return null;
    const b = ctx.oria(), ax = s.katheti === 'x' ? 'x' : 'z', pr = s.katheti === 'x' ? 1 : -1;
    const akra = [pr * b.min[ax], pr * b.max[ax]], min = Math.min(...akra) + 0, max = Math.max(...akra) + 0; // + 0: ποτέ «−0» στα όρια
    const timi = s.metra == null ? stoEkatosto((min + max) / 2, min, max) : Math.min(max, Math.max(min, s.metra)), p3d = pr * timi === 0 ? 0 : pr * timi;
    return { timi, min, max, p3d, klasma: metraSeKlasma(p3d, b.min[ax], b.max[ax]), pr, a0: b.min[ax], a1: b.max[ax], oria: b };
  }

  /** syneches: γεγονός ριπής (σύρσιμο, slider) → γέμισμα μέσω debounce· αλλιώς αμέσως. */
  function efarmogi(syneches = false) {
    if (s.arxiki && ctx.orofos !== orofosArxis) s.arxiki = false;   // ο χρήστης άλλαξε όροφο: ισχύει η επιλογή του (εισιτήριο 731)
    if (polloiMazi() !== s.polloi) { s.polloi = !s.polloi; s.ypsos = null; }
    const energa = [], fo = ctx.flo(ctx.orofos), oriz = orizontiaMetra(), kath = kathetiMetra();
    etV.visible = false;
    let ypsos = '';
    if (s.orizontia && oriz && !oriz.arxiki) {   // arxiki: η κοπή ξεκινά με την πρώτη κίνηση του χρήστη
      const n = s.anapodiOrizontias ? 1 : -1;   // −1: μένει ό,τι είναι ΚΑΤΩ από το επίπεδο (όπως η κάτοψη)
      plH.normal.set(0, n, 0); plH.constant = -n * oriz.apolyto; energa.push(plH);
      ypsos = `${morfiStathmis(oriz.sxetiko)} μ. (απόλυτο ${morfiStathmis(oriz.apolyto)})`;
    }
    if (kath) {
      const p = kath.p3d, b = kath.oria;
      const n = new THREE.Vector3(s.katheti === 'x' ? 1 : 0, 0, s.katheti === 'y' ? 1 : 0).multiplyScalar(s.anapodi ? -1 : 1);
      plV.normal.copy(n); plV.constant = -n.dot(new THREE.Vector3(s.katheti === 'x' ? p : 0, 0, s.katheti === 'y' ? p : 0));
      energa.push(plV);
      const pano = s.orizontia && oriz && !oriz.arxiki && !s.anapodiOrizontias ? oriz.apolyto : b.max.y;   // η πάνω ακμή του επιπέδου που φαίνεται
      if (s.katheti === 'x') etV.position.set(p, pano, (b.min.z + b.max.z) / 2); else etV.position.set((b.min.x + b.max.x) / 2, pano, p);
      grapse(etV, `${s.katheti} = ${morfiMetron(kath.timi)} μ.`); etV.visible = true;
    }
    deixeYpsos(ypsos);   // χωρίς οριζόντια τομή: κρυφή
    if (s.kouti) { enimeroseKouti(); energa.push(...plB); }
    akmes.visible = !!s.kouti; for (const m of labes) m.visible = !!s.kouti;
    epikalypsi.visible = !!s.kouti || etV.visible;
    renderer.clippingPlanes = energa;
    gemiseTomi(energa); if (!syneches) gemiseTomi.flush();
    // Πλευρά των υλικών (ΤΟΜ-ΦΟΡΑ): διπλή και με τομή, εκτός από X-ray (emfanisi.pleyres). Πριν, με τομή τα «κλειστά» γίνονταν
    // FrontSide σε κάθε προβολή: σε καθρεφτισμένα κομμάτια με ανάποδα τρίγωνα η κοντινή όψη του τοίχου πετιόταν και φαίνονταν
    // μέσα από αυτόν τα κουφώματα που είναι πίσω του. Το γέμισμα (gemisma.js) γράφει βάθος πάνω στο επίπεδο πριν από το μοντέλο.
    ctx.emfanisi?.pleyres?.();
    ctx.zitaSxediasi();
    ctx.ev.emit('tomi', katastasi());
  }
  ctx.anaFortosi.push(() => efarmogi());

  // --- σύρσιμο λαβής: η θέση πάνω στον άξονα = το κοντινότερο σημείο του άξονα στην ακτίνα του δείκτη
  const ray = new THREE.Raycaster();
  let syrsimo = null;
  function simeioStonAxona(e, arxi, dir) {
    ray.setFromCamera(ctx.ndc(e.clientX, e.clientY), ctx.camera);
    const w0 = arxi.clone().sub(ray.ray.origin), b = dir.dot(ray.ray.direction), d = dir.dot(w0), ee = ray.ray.direction.dot(w0);
    const den = 1 - b * b;
    if (Math.abs(den) < 1e-6) return null;
    return (b * ee - d) / den;    // παράμετρος t πάνω στον άξονα (arxi + t·dir)
  }
  canvas.addEventListener('pointerdown', e => {
    if (!s.kouti || !(e.pointerType === 'touch' || e.button === 0)) return;
    ray.setFromCamera(ctx.ndc(e.clientX, e.clientY), ctx.camera);
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position) * 1.6);   // λίγο μεγαλύτερος στόχος για το δάχτυλο
    const h = ray.intersectObjects(labes, false)[0];
    for (const m of labes) m.scale.setScalar(megethosLavis(m.position));
    if (!h) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const i = h.object.userData.i, a = AXONES[i], k = a.findIndex(v => v !== 0);
    const dir = new THREE.Vector3(...a.map(Math.abs));
    syrsimo = { i, k, dir, arxi: h.object.position.clone(), t0: null, timi0: (a[k] > 0 ? s.kouti.min : s.kouti.max).getComponent(k), id: e.pointerId };
    syrsimo.t0 = simeioStonAxona(e, syrsimo.arxi, dir);
    canvas.setPointerCapture(e.pointerId);
  }, { capture: true, signal });
  canvas.addEventListener('pointermove', e => {
    if (!syrsimo || e.pointerId !== syrsimo.id) return;
    e.stopImmediatePropagation();
    const t = simeioStonAxona(e, syrsimo.arxi, syrsimo.dir);
    if (t == null || syrsimo.t0 == null) return;
    const { k, i } = syrsimo, nea = syrsimo.timi0 + (t - syrsimo.t0);
    syrseLavida(s.kouti, i, k, nea, P);
    efarmogi(true);
  }, { capture: true, signal });
  const telos = e => { if (syrsimo && e.pointerId === syrsimo.id) { e.stopImmediatePropagation(); syrsimo = null; gemiseTomi.flush(); } };
  canvas.addEventListener('pointerup', telos, { capture: true, signal });
  canvas.addEventListener('pointercancel', telos, { capture: true, signal });

  /**
   * Κατάσταση· epipeda σε μορφή BCF ClippingPlane: Location + Direction (προς το μέρος που ΔΕΝ φαίνεται), σε άξονες του 3D·
   * bcf.clipping_planes = τα ίδια σε άξονες IFC (Z πάνω), όπως η κάμερα του kamera.js. ypsos / metra = οι τιμές των πεδίων·
   * grammi = η γραμμή της κατακόρυφης τομής για την κάτοψη (logiki.grammiTomis)· etiketes = ό,τι γράφουν οι ετικέτες στο 3D.
   */
  function katastasi() {
    const pl = renderer.clippingPlanes || [], oriz = orizontiaMetra(), kath = kathetiMetra();
    const xm = v => v + 0; // «−0» → 0: η κατάσταση γίνεται JSON (όψη, σύνδεσμος) και πρέπει να ξαναδιαβάζεται ίδια
    const epipeda = pl.map(p => ({ location: p.coplanarPoint(new THREE.Vector3()).toArray().map(xm), direction: p.normal.clone().negate().toArray().map(xm) }));
    return {
      orizontia: s.orizontia, orizontiaDiathesimi: !!oriz, anapodiOrizontias: s.anapodiOrizontias,
      ypsos: oriz && { sxetiko: oriz.sxetiko, apolyto: oriz.apolyto, stathmi: oriz.stathmi, min: oriz.min, max: oriz.max, klasma: oriz.klasma, arxiki: oriz.arxiki },
      katheti: s.katheti, thesi: kath ? kath.klasma : 0.5, anapodi: s.anapodi,
      metra: kath && { timi: kath.timi, min: kath.min, max: kath.max },
      grammi: kath && grammiTomis(s.katheti, kath.timi, s.anapodi, [kath.oria.min.x, -kath.oria.max.z + 0, kath.oria.max.x, -kath.oria.min.z + 0]),
      kouti: s.kouti ? { min: s.kouti.min.toArray(), max: s.kouti.max.toArray() } : null,
      epipeda, bcf: { clipping_planes: epipedaBcf(epipeda) },
      // η οριζόντια: ένδειξη στη γωνία του καμβά (thesi null, gonia)· η κατακόρυφη: ετικέτα πάνω στο επίπεδο
      etiketes: [...(etH.visible ? [{ keimeno: etH.keimeno, thesi: null, gonia: 'kato-aristera' }] : []),
        ...(etV.visible ? [{ keimeno: etV.userData.keimeno, thesi: etV.position.toArray() }] : [])],
    };
  }

  /** Ύψος οριζόντιας σε μέτρα: από τη στάθμη του ορόφου, ή (apolyto) ως προς το ±0,00. Εκτός ορίων → {ok: false, minima}, τίποτα δεν αλλάζει. */
  function ypsos(timi, apolyto = false) {
    const o = orizontiaMetra();
    if (!o) return { ok: false, minima: 'Ο όροφος δεν έχει ύψος τομής.' };
    const d = apolyto ? o.stathmi : 0, e = elegxosOrion(timi, o.min + d, o.max + d, morfiStathmis);
    if (!e.ok) return e;
    s.ypsos = e.timi - d; zitise(); efarmogi();
    return { ok: true };
  }

  /** Θέση κατακόρυφης σε μέτρα, στο σύστημα του έργου. Εκτός ορίων → {ok: false, minima}, τίποτα δεν αλλάζει. */
  function metra(timi) {
    const k = kathetiMetra();
    if (!k) return { ok: false, minima: 'Δεν υπάρχει κατακόρυφη τομή.' };
    const e = elegxosOrion(timi, k.min, k.max);
    if (!e.ok) return e;
    s.metra = e.timi; efarmogi();
    return { ok: true };
  }

  /** Όλη η τομή μαζί, από αποθηκευμένη όψη (logiki.egkyriOpsi → tomi). Οι τιμές σε μέτρα· ό,τι πέφτει έξω από τα όρια μπαίνει στο όριο. */
  function orise(t) {
    const katheti = t.katheti === 'x' || t.katheti === 'y' ? t.katheti : null;
    Object.assign(s, { arxiki: false, orizontia: !!t.orizontia, ypsos: t.ypsos ?? null, anapodiOrizontias: !!t.anapodiOrizontias, katheti, metra: katheti && Number.isFinite(t.metra) ? t.metra : null, anapodi: !!t.anapodi });
    s.zitisi = t.orizontia && Number.isFinite(t.ypsos) ? String(ctx.orofos) : null;   // όψη με ύψος: η τομή της στέγης ζητήθηκε όταν γράφτηκε
    s.kouti = t.kouti ? { min: new THREE.Vector3(...t.kouti.min), max: new THREE.Vector3(...t.kouti.max) } : null;
    efarmogi();
  }

  // --- deixe / epistrofi: η τομή κάνει στην άκρη για το στοιχείο ενός συνδέσμου (stoxos3d.js) και μετά γυρίζει.
  // Κάθε επίπεδο χωριστά: γυρίζει μόνο όποιο έμεινε όπως το άφησε το deixe, άρα ό,τι άλλαξε στο μεταξύ ο χρήστης μένει δικό του.
  const PEDIA_TOMIS = [['orizontia', 'ypsos', 'anapodiOrizontias'], ['katheti', 'metra', 'anapodi'], ['kouti']];
  const keimenoPedion = k => JSON.stringify(k.map(x => (x?.min ? [x.min.toArray(), x.max.toArray()] : x)));
  const pare = pedia => pedia.map(k => (s[k]?.min ? { min: s[k].min.clone(), max: s[k].max.clone() } : s[k]));
  let metakinimena = [];   // [{ pedia, prin, meta }]

  function epistrofi() {
    const l = metakinimena.filter(m => keimenoPedion(pare(m.pedia)) === m.meta);
    metakinimena = [];
    for (const { pedia, prin } of l) pedia.forEach((k, i) => { s[k] = prin[i]; });
    if (l.length) efarmogi();
    return l.length > 0;
  }

  /**
   * Μετακινεί όποιο επίπεδο κόβει το κουτί `b` (THREE.Box3, άξονες 3D), όσο χρειάζεται για να φαίνεται ολόκληρο, με μικρό περιθώριο.
   * Επίπεδο που δεν φτάνει ως εκεί μέσα στα όριά του κλείνει. Επίπεδο που δεν το κόβει δεν αλλάζει. → κουνήθηκε κάτι;
   */
  function deixe(b) {
    epistrofi();
    if (b.isEmpty()) return false;
    const m = P.perithorioDeixe, prin = PEDIA_TOMIS.map(pare), oriz = orizontiaMetra(), kath = kathetiMetra();
    /** Νέα θέση ενός επιπέδου που κρατά ό,τι είναι κάτω (fora −1) ή πάνω (+1) από το p· p = δεν κόβει, null = δεν φτάνει. */
    const thesi = (p, fora, kato, pano, min, max) => {
      if (fora < 0) return pano <= p + ANOXI_DEIXE ? p : max < pano - ANOXI_DEIXE ? null : Math.min(max, pano + m);
      return kato >= p - ANOXI_DEIXE ? p : min > kato + ANOXI_DEIXE ? null : Math.max(min, kato - m);
    };
    if (s.orizontia && oriz && !oriz.arxiki) {
      const y = thesi(oriz.apolyto, s.anapodiOrizontias ? 1 : -1, b.min.y, b.max.y, oriz.stathmi + oriz.min, oriz.stathmi + oriz.max);
      if (y === null) s.orizontia = false; else if (y !== oriz.apolyto) s.ypsos = y - oriz.stathmi;
    }
    if (kath) {
      const ax = s.katheti === 'x' ? 'x' : 'z', p = thesi(kath.p3d, s.anapodi ? -1 : 1, b.min[ax], b.max[ax], kath.a0, kath.a1);
      if (p === null) s.katheti = null; else if (p !== kath.p3d) s.metra = kath.pr * p;
    }
    if (s.kouti) {
      const { min, max } = s.kouti;
      for (const k of ['x', 'y', 'z']) { if (b.min[k] < min[k]) min[k] = b.min[k] - m; if (b.max[k] > max[k]) max[k] = b.max[k] + m; }
    }
    metakinimena = PEDIA_TOMIS.map((pedia, i) => ({ pedia, prin: prin[i], meta: keimenoPedion(pare(pedia)) })).filter(x => x.meta !== keimenoPedion(x.prin));
    if (metakinimena.length) efarmogi();
    return metakinimena.length > 0;
  }

  return {
    efarmogi,
    /** Νέο θέμα (φωτεινό / σκοτεινό): οι ετικέτες ξαναγράφονται με τα νέα χρώματα. */
    thema() { if (etV.visible) grapse(etV, etV.userData.keimeno); ctx.zitaSxediasi(); },
    katastrofi() {
      gemiseTomi.cancel();
      geoLavis.dispose(); labes.forEach(m => m.material.dispose()); akmes.geometry.dispose(); akmes.material.dispose();
      etV.material.map.dispose(); etV.material.dispose(); etH.el?.remove?.();
    },
    api: {
      /** ΤΟΜΗ-DEB-01: η εκκρεμής ενημέρωση του γεμίσματος (τέλος ριπής) τώρα, π.χ. πριν από μέτρηση ή επιλογή. */
      gemismaTora() { gemiseTomi.flush(); },
      /**
       * ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721): ο χρήστης την ανάβει ⇒ τέλος το arxiki: κόβει στο ύψος τομής του ορόφου (ή στο δικό του).
       * Εισιτήριο 731: στο arxiki το κουμπί φαίνεται ΜΗ πατημένο (δεν κόβει), άρα το κλικ (χωρίς όρισμα) ανάβει την κοπή.
       * Ρητό orizontia(true) στο arxiki: η οριζόντια είναι ήδη αναμμένη, τίποτα δεν αλλάζει.
       */
      orizontia(on) {
        const klik = on === undefined, arx = klik && !!orizontiaMetra()?.arxiki;
        on = klik ? arx || !s.orizontia : !!on;
        if (on && (arx || !s.orizontia)) zitise();
        s.orizontia = on; efarmogi(); return s.orizontia;
      },
      /** 'x' | 'y' | null */
      katheti(axonas) {
        const neos = axonas === 'x' || axonas === 'y' ? axonas : null;
        if (neos !== s.katheti) s.metra = null;   // άλλος άξονας, άλλη θέση: ξεκινά από τη μέση
        s.katheti = neos; efarmogi(); return s.katheti;
      },
      /** Κλάσμα 0..1 πάνω στα όρια (άξονας του 3D), ακριβώς όπως δόθηκε. Για το slider: syre(). */
      thesi(t) { const k = kathetiMetra(); if (k) s.metra = k.pr * klasmaSeMetra(THREE.MathUtils.clamp(Number(t) || 0, 0, 1), k.a0, k.a1); efarmogi(); },
      /** Τα sliders: κλάσμα 0..1 → θέση κουμπωμένη στο εκατοστό, ώστε το πεδίο (δύο δεκαδικά) να είναι ακριβώς το επίπεδο. */
      syre(t) { const k = kathetiMetra(); if (!k) return; s.metra = stoEkatosto(k.pr * klasmaSeMetra(THREE.MathUtils.clamp(Number(t) || 0, 0, 1), k.a0, k.a1), k.min, k.max); efarmogi(true); },
      syreYpsos(t) { const o = orizontiaMetra(); if (!o) return; s.ypsos = stoEkatosto(klasmaSeMetra(THREE.MathUtils.clamp(Number(t) || 0, 0, 1), o.min, o.max), o.min, o.max); zitise(); efarmogi(true); },
      ypsos, metra, orise, deixe, epistrofi,
      /** Αναστροφή: ποια πλευρά μένει. Χωρίς όρισμα: της κατακόρυφης αν υπάρχει, αλλιώς της οριζόντιας. */
      anapodi(poia = s.katheti ? 'katheti' : 'orizontia') {
        if (poia === 'orizontia') {
          if (orizontiaMetra()?.arxiki) return;   // εισιτήριο 731: στο arxiki δεν κόβει τίποτα ⇒ καμία σιωπηλή αλλαγή
          s.anapodiOrizontias = !s.anapodiOrizontias;
        } else s.anapodi = !s.anapodi;
        efarmogi();
      },
      /**
       * Κουτί τομής: γύρω από ΟΛΗ την επιλογή (+1 μ.: Revit «Selection Box», Navisworks «Fit Selection») αν υπάρχει,
       * αλλιώς γύρω από ό,τι φαίνεται. Ή ρητά {min, max}.
       */
      kouti(on = !s.kouti, oria = null) {
        if (!on) { s.kouti = null; efarmogi(); return false; }
        let b;
        if (oria) b = new THREE.Box3(new THREE.Vector3(...oria.min), new THREE.Vector3(...oria.max));
        else {
          const ep = ctx.epilogi.api?.epilegmena?.() ?? (ctx.epilogi.trexousa ? [ctx.epilogi.trexousa] : []);
          const e = seBox3(koutiStoixeion(ep.map(({ orofos, id }) => ({ rec: ctx.rec?.(orofos) ?? ctx.FL.get(String(orofos)), id }))));
          b = !e.isEmpty() ? e.expandByScalar(1) : ctx.oria().expandByScalar(0.05);
        }
        if (b.isEmpty()) return false;
        s.kouti = { min: b.min.clone(), max: b.max.clone() };
        efarmogi();
        return true;
      },
      katastasi,
      /** ΣΗΜΕΙΑ-HOVER-01: οι ορατές λαβές του κουτιού (για hover / υπόδειξη), με userData.lavida. */
      lavides: () => (s.kouti ? labes.filter(m => m.visible) : []),
    },
  };
}
