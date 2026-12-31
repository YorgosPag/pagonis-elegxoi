// ΜΕΛ-3D, φάση 3: σύνδεση της σελίδας «Κάτοψη μελέτης» με τον viewer v3. Η σελίδα δίνει μόνο τον καμβά, τον κωδικό
// του ακινήτου (π.χ. K-QQ-2.03) και τις πηγές του μοντέλου (window.MELETI3D από το meleti-fortotis.js, ίδιες με τη σελίδα
// ελέγχων, montela_piges.js). Ο όροφος του ακινήτου βρίσκεται από το GLB των χώρων (IfcSpace με `kod` = κωδικός, πεδίο `f`
// = όροφος), με έλεγχο sha256 έναντι του ευρετηρίου· ύστερα ανοίγει ΜΟΝΟ αυτός ο όροφος με κουτί τομής (meleti3d.js).
// Κ-099: μία πηγή (το IFC)· καμία δεύτερη γεωμετρία και κανένα αντίγραφο λειτουργιών του v3 μέσα στο meleti.html.
// ΜΕΛ-ΜΙΑ-ΠΗΓΗ: ένα 3D. Έπιπλα, Η/Μ, ζώνες, φύλλα και τόξα της μελέτης μπαίνουν ως στρώσεις πάνω στο IFC
// (stroseis_meletis.js). Η εμφάνιση του σχηματικού μένει ως στυλ προβολής πάνω στο IFC (styl_provolis.js). Ορατός έλεγχος έκδοσης: sha256 του IFC της μελέτης ↔ πηγή του 3D.
import { anoixeMeleti3d } from './meleti3d.js';
import { elegxosEkdosis, plaisioMeletis, prosartise, seV3, stathmiDapedou } from './stroseis_meletis.js';
import { einaiTouAkinitou, einaiXorosTouAkinitou, vresAkinito, xorosAkinitou } from './mesa_akinito.js';
import { ktirioAkinitou } from './lista_akiniton.js';
import { einaiKlasi } from './akinito.js';
import { perigrafeasMeletis } from './stoixeia_meletis.js';
import { OROFOS_STROSEON } from './orofos_stroseon.js';
import { einaiSimeio, perigrafiSimeiou } from './simeia_3d.js';
import { deseSimeia3d } from './simeia_3d.js';
import { ntyseEtiketes } from './etiketes_ypsous.js';
import { minimaStereou, xorisEikona } from './kamera_se_stereo.js';
import { featuresGlb, seBytes, sha256hex } from './bytes_glb.js';
import { fortosiMeMnimi, KLEIDI_XORON } from './xoroi3d.js';
import { dedomena3d } from './dedomena3d.js';
import { geoApoIndex } from './ilios.js';
import { apofygiEtiketon3d, minimaExoApoKoumpia } from './epikalypseis.js';
import { estiasiEvrimatos3d } from './estiasi_evrimatos.js';
import { fantasma3d } from './fantasma_meletis.js';
import { syndesePanel } from './panel_meletis.js';
import { epipedaMeletis, idiosOrofos, KEIMENA as KEIMENA_EPIPEDON, meletesAllon, OLA, omadaEpipedon, onomaEpipedou } from './epipeda_meletis.js';
import { apodesmeyse, omadaEpipedouTou, valeEpipedaStroseon } from './epipeda_stroseon.js';
import { valeStiGonia } from './gonia_elegxon.js';
import { odigiaMiaFora } from './odigia_mia_fora.js';
import { fyllaKinitou } from './fylla_kinitou.js';

export const MINIMATA = Object.freeze({
  xorisPiges: 'Το 3D θέλει σύνδεση: δεν βρέθηκαν οι πηγές του μοντέλου.',
  xorisMontelo: 'Το έργο δεν έχει ακόμη μοντέλο 3D στη βάση.',
  xorisXorous: 'Το μοντέλο δεν έχει χώρους (IfcSpace): δεν βρίσκεται ο όροφος του ακινήτου.',
  akeraio: 'Οι χώροι του μοντέλου δεν ήρθαν ακέραιοι (sha256).',
  xorisAkinito: kwd => `Ο χώρος του ακινήτου ${kwd} δεν υπάρχει στο μοντέλο.`,
});

/** Οι χώροι του GLB χώρων ανά όροφο (πεδίο `f`): Map id → feats (με fid = θέση στο GLB, όπως το xoroi3d.js). */
export function xoroiAnaOrofo(features) {
  const m = new Map();
  (Array.isArray(features) ? features : []).forEach((ft, i) => {
    if (ft?.f == null) return;
    const id = String(ft.f);
    if (!m.has(id)) m.set(id, []);
    m.get(id).push({ ...ft, fid: i });
  });
  return m;
}

// fortosiMeMnimi: μία υλοποίηση στο xoroi3d.js· ξαναεξάγεται εδώ για τους υπάρχοντες καλούντες.
export { fortosiMeMnimi };

/**
 * Ο όροφος και οι χώροι του ακινήτου από το GLB χώρων. → {ok: true, orofos, xoroiFeats, epipeda} ή {ok: false, minima}.
 * epipeda: [{orofos, xoroiFeats}] όλων των ορόφων με χώρο του ακινήτου, με τη σειρά του ευρετηρίου (μεζονέτα, ADR-0023).
 * @param {{euretirio, fortosi, kwd, orofos?}} r  orofos: ο όροφος της μελέτης που φαίνεται· χωρίς αυτόν, ο πρώτος
 */
export async function vresOrofoAkinitou({ euretirio, fortosi, kwd, orofos = null } = {}) {
  const sha = euretirio?.xoroi?.sha256;
  if (!sha) return { ok: false, minima: MINIMATA.xorisXorous };
  const { u } = await seBytes(await fortosi(KLEIDI_XORON));
  const h = await sha256hex(u);
  if (h === null || h !== sha) return { ok: false, minima: MINIMATA.akeraio };   // κλειστό: χωρίς έλεγχο δεν δείχνει τίποτα
  const ana = xoroiAnaOrofo(featuresGlb(u));
  const seira = (euretirio.orofoi || []).map(o => String(o.id)).filter(id => ana.has(id));
  const v = vresAkinito(seira.map(id => [id, ana.get(id)]), kwd, seira.find(id => idiosOrofos(id, orofos)) ?? null);
  if (!v) return { ok: false, minima: MINIMATA.xorisAkinito(String(kwd ?? '').trim()) };
  const epipeda = seira.filter(id => xorosAkinitou(ana.get(id), kwd) !== null).map(id => ({ orofos: id, xoroiFeats: ana.get(id) }));
  return { ok: true, orofos: v.orofos, xoroiFeats: ana.get(v.orofos), epipeda };
}

/** Κλειδί του GLB των δωματίων (IfcSpace δωματίων, ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ) στο ευρετήριο και στη βάση. */
export const KLEIDI_DOMATION = 'domatia';

/**
 * Τα δωμάτια (IfcSpace) ενός ή περισσότερων ορόφων (`orofos`: όνομα ή λίστα) από το GLB δωματίων, για την ταύτιση δωματίου με δωμάτιο στο πλαίσιο της μελέτης.
 * Προαιρετικό: χωρίς GLB δωματίων στο ευρετήριο, με άλλο sha256 ή με σφάλμα φόρτωσης δίνει [] και η σελίδα κρατά την
 * ευθυγράμμιση στο ακίνητο· ποτέ δεν σταματά το 3D. → feats των ορόφων.
 * @param {{euretirio, fortosi, orofos: string | string[]}} r
 */
export async function domatiaOrofou({ euretirio, fortosi, orofos } = {}) {
  const sha = euretirio?.[KLEIDI_DOMATION]?.sha256;
  if (!sha || typeof fortosi !== 'function') return [];
  try {
    const { u } = await seBytes(await fortosi(KLEIDI_DOMATION));
    if ((await sha256hex(u)) !== sha) return [];
    const zitoumenoi = new Set([orofos].flat().map(String));
    return featuresGlb(u).filter(f => f?.f != null && zitoumenoi.has(String(f.f)));
  } catch (e) {
    console.warn(`Δωμάτια του μοντέλου: ${e?.message ?? e}`);
    return [];
  }
}

/**
 * Ανοίγει το 3D του ακινήτου στον καμβά.
 * @param {HTMLCanvasElement} canvas
 * @param {{piges: {index, pigi}, kwd: string, orofos?, perithorio?, orofi?, xromata?, dimiourgia?}} r
 * @returns {Promise<{ok: true, v3, kouti, xoroi, orofos, diakoptis, deixeEpipeda, euretirio, xoroiFeats, epipeda, domatiaFeats} | {ok: false, minima: string}>}
 */
export async function anoixeMeletiSelida(canvas, r = {}) {
  const { piges, kwd } = r;
  if (!piges || typeof piges.index !== 'function' || typeof piges.pigi !== 'function') return { ok: false, minima: MINIMATA.xorisPiges };
  try {
    const euretirio = await piges.index();
    if (!euretirio?.orofoi?.length) return { ok: false, minima: MINIMATA.xorisMontelo };
    const fortosi = fortosiMeMnimi(id => piges.pigi(id));
    const o = await vresOrofoAkinitou({ euretirio, fortosi, kwd, orofos: r.orofos });
    if (!o.ok) return o;
    let domatia = [];   // έρχονται μετά το άνοιγμα· ο viewer τα διαβάζει όταν τα χρειαστεί («Μπες μέσα»)
    const a = await anoixeMeleti3d(canvas, {
      euretirio, fortosi, orofos: o.orofos, einaiTouAkinitou: einaiXorosTouAkinitou(kwd), xoroiFeats: o.xoroiFeats, epipeda: o.epipeda,
      perithorio: r.perithorio, orofi: r.orofi, xromata: r.xromata, dimiourgia: r.dimiourgia,
      akinito: { kwd, domatia: () => domatia },
    });
    if (!a.ok) return a;
    domatia = await domatiaOrofou({ euretirio, fortosi, orofos: o.epipeda.map(e => e.orofos) });
    const epipeda = o.epipeda.map(e => ({ ...e, domatiaFeats: domatia.filter(f => String(f.f) === e.orofos) }));
    const domatiaFeats = epipeda.find(e => e.orofos === o.orofos)?.domatiaFeats ?? [];
    return { ...a, orofos: o.orofos, euretirio, xoroiFeats: o.xoroiFeats, epipeda, domatiaFeats };
  } catch (e) {
    return { ok: false, minima: `Το 3D δεν άνοιξε: ${e?.message ?? e}` };
  }
}

export const KEIMENA = Object.freeze({
  fortosi: 'Φόρτωση του 3D του ακινήτου από το μοντέλο IFC…',
  eythygrammisi: 'Οι στρώσεις της μελέτης μπήκαν με ευθυγράμμιση στο όριο του ακινήτου (θέσεις κατά προσέγγιση εκατοστών).',
  stereo: 'Η κάμερα είναι μέσα σε στοιχείο ή πολύ κοντά του.',
  geniki: 'Γενική',
  styl: Object.freeze({ sxhmatiko: 'Σχηματικό', realistiko: 'Ρεαλιστικό / IFC' }),
  provoli: Object.freeze({ prooptiki: 'Προοπτικό', orthografiki: 'Αξονομετρικό' }),
  provoliT: 'Είδος κάμερας (Revit / ArchiCAD / Solibri): Προοπτικό = όπως το μάτι, Αξονομετρικό = ορθογραφικό, χωρίς μείωση με την απόσταση. Ο στόχος και το ορατό ύψος μένουν',
  stylT: 'Στυλ προβολής του ίδιου μοντέλου IFC (όπως τα «Visual Styles»): Σχηματικό = ανοιχτή παλέτα ανά κατηγορία, Ρεαλιστικό = χρώματα υλικών του IFC',
});

/**
 * Κάτω / πάνω παρειά των δοκαριών (IfcBeam) ενός ορόφου από τα features του GLB (bb σε μ., y πάνω), σε εκ. πάνω από
 * τη στάθμη του πλαισίου της μελέτης· `kato_apol` = απόλυτη στάθμη της κάτω παρειάς (μ.). Χωρίς δοκάρια / στάθμη: null.
 */
export function dokariaOrofou(feats, stathmi) {
  const st = Number(stathmi);
  let kato = Infinity, pano = -Infinity;
  for (const f of feats || []) {
    if (!einaiKlasi(f, 'IfcBeam') || !Array.isArray(f.bb) || f.bb.length < 6) continue;
    kato = Math.min(kato, f.bb[1]); pano = Math.max(pano, f.bb[4]);
  }
  if (!Number.isFinite(kato) || stathmi == null || !Number.isFinite(st)) return null;
  return { kato_ek: Math.round((kato - st) * 100), pano_ek: Math.round((pano - st) * 100), kato_apol: kato };
}

/** Το προεπιλεγμένο στυλ προβολής στη σελίδα μελέτης (παράμετρος). */
/** ΘΕΜ-ΕΠΙΛ-01: η ομάδα στυλ μπαίνει αριστερά από τον κύβο πλοήγησης (kyvos.js: 112 px + 10 px περιθώριο πάνω δεξιά). */
export const DEXIA_STYL_PX = 132;
export const STYL_MELETIS = 'sxhmatiko';
/** Ύψος «χωρίς τομή» της σελίδας (εκ., όπως ο ολισθητής #cuth του κελύφους): από εκεί και πάνω η τομή σβήνει. */
export const XORIS_TOMI_EK = 300;

/** Κλειδί της μνήμης του στυλ (όπως το `meleti_tdock` του κελύφους). Τη μνήμη τη δίνει η σελίδα (`mnimi`): το
 *  πακέτο δεν αγγίζει καθολικά της σελίδας (ΟΡΟΣ του v3.test). */
export const MNIMI_STYL = 'meleti_styl';
/** ΠΡΟΒΟΛΗ-01: κλειδί της μνήμης του είδους κάμερας ('prooptiki' | 'orthografiki'). */
export const MNIMI_PROVOLI = 'meleti_provoli';
/** ΠΡΟΒΟΛΗ-01: προεπιλογή όταν ο χρήστης δεν έχει επιλέξει: προοπτικό στο «Ρεαλιστικό», αξονομετρικό στο «Σχηματικό». */
export const provoliProepilogis = styl => (styl === 'realistiko' ? 'prooptiki' : 'orthografiki');

/**
 * Χρώματα της ένδειξης έκδοσης (παράμετρος). ADR-0017 (εισιτήριο 658): τα ζεύγη κατάστασης του koino.css (--okb/--okc,
 * --fab/--fac, --wab/--wac), με αντίθεση ≥ 4,5:1 και στα δύο θέματα. Το πάχος 2px και τα έντονα του `alli` μένουν, ώστε η
 * κατάσταση να μη φαίνεται μόνο με χρώμα (WCAG 1.4.1).
 */
export const XROMATA_EKDOSIS = Object.freeze({
  idia: 'background:var(--okb);color:var(--okc);border:1px solid var(--okc)',
  alli: 'background:var(--fab);color:var(--fac);border:2px solid var(--fac);font-weight:600',
  agnosti: 'background:var(--wab);color:var(--wac);border:1px solid var(--wac)',
  xeiropoiiti: 'background:var(--inb);color:var(--inc);border:1px solid var(--inc)', // ΜΕΛ-ΕΚΔ-02: πληροφορία, όχι προειδοποίηση
});

/**
 * Η θέση του v3 στη σελίδα μελέτης: ένα πλαίσιο με καμβά μέσα στο `goneas` (π.χ. #stage), που ανοίγει το 3D την πρώτη
 * φορά που φαίνεται (lazy: κανένα GLB πριν πατηθεί «3D»). Το κέλυφος καλεί μόνο deixe(true|false).
 * meleti: τα δεδομένα της μελέτης (D) για τον έλεγχο έκδοσης και τις στρώσεις.
 * stroseis({THREE, v3, plaisio}) → THREE.Object3D: η ομάδα των στρώσεων της μελέτης (εκ., z = −y), που μπαίνει στη σκηνή.
 * stroseisAllou({THREE, v3, meleti, onoma}) → THREE.Object3D: οι στρώσεις της μελέτης ενός ΑΛΛΟΥ επιπέδου της μεζονέτας (ADR-0024),
 *   με δικούς τους δείκτες πληροφορίας. Κέλυφος χωρίς αυτό: έπιπλα και Η/Μ μόνο στο επίπεδο της κάτοψης, με μήνυμα.
 *   Αν δεν χτίζεται το επίπεδο της κάτοψης, το stroseis δίνει κενή ομάδα με userData.sfalma, ώστε να μπουν τα υγιή.
 * plaisio: προαιρετικό {x0, y0, ana_metro, stathmi} (αλλιώς από τη μελέτη ή με ευθυγράμμιση, stroseis_meletis.js).
 * perigrafi(i) → [τίτλος, [[κλειδί, τιμή], …]]: η πληροφορία της σελίδας (INFO[i]) για την υπόδειξη των σημείων (simeia_3d.js).
 * otanEpilogi(i): το τρέχον της επιλογής του v3 είναι στοιχείο των στρώσεων της μελέτης (userData.i)· μία επιλογή για όλα
 *   (ΜΕΛ-ΕΠΙΛ-02, eggrafi_stroseon.js), άρα έρχεται και από κλικ και από παράθυρο ή «Όμοια».
 * styl / parametroiStyl: το στυλ προβολής στην αρχή ('sxhmatiko' | 'realistiko') και οι παράμετροί του (styl_provolis.js).
 *   Η επιλογή του χρήστη μένει στη μνήμη (`mnimi`: {getItem, setItem} της σελίδας, κλειδί MNIMI_STYL) και έχει προτεραιότητα· χωρίς αυτήν, `styl` (STYL_MELETIS).
 * ΦΕΡ-ΜΕΛ-01: το κουμπί του παλιού σχηματικού (otanAntigrafo / otanSxhmatiko, αντίγραφο walls3d / beams) αποσύρθηκε (Κ-099).
 * elegxoi: προαιρετικό στοιχείο της σελίδας με τα στοιχεία ελέγχου της προβολής (στη μελέτη το #ctl3: «Τομή στο ύψος»,
 *   «Όψη τοίχου», «Ήλιος / Νύχτα»). ΕΠΙΚ-3D-01: όσο φαίνεται το 3D μπαίνει στη ροή του ΙΔΙΟΥ κοντέινερ κάτω αριστερά
 *   με τα κουμπιά του v3 (gonia_elegxon.js) και στο deixe(false) γυρίζει εκεί που ήταν· κανένα κουτί πάνω σε άλλο.
 * pinakes: προαιρετικό { stoxos, kleisimo } της σελίδας (στη μελέτη #tdockb «▤ Πίνακες» / #tclose). Στο στενό
 *   πλάτος μπαίνει ως κουμπί «Πίνακες» στη γραμμή των φύλλων (fylla_kinitou.js) και το κουμπί της σελίδας κρύβεται.
 * piges: {index, pigi} και προαιρετικά dedomena3d(diadromi) → {sha, json} | null (θέση έργου IfcSite για τον Ήλιο) και
 *   vorras(index) → μοίρες | null (βορράς του IFC), ΗΛΙΟΣ-ΜΕΛ-01 (montela_piges.js, meleti-fortotis.js), odigia: το στοιχείο της σελίδας
 *   με την οδηγία χρήσης (#hint)· ο καμβάς είναι αδιαφανής, οπότε όσο φαίνεται το 3D μπαίνει στο ίδιο κοντέινερ με τα elegxoi.
 * → { deixe(on), katastasi(), apotelesma(), ekdosi(), styl(s), tomi(h), opsi(apo, pros), ilios(tropos, stigmi), thesiErgou(), iliosKatastasi() }
 *   katastasi: 'adrano' | 'fortonei' | 'etoimo' | 'sfalma'. Οι λειτουργίες δουλεύουν ίδια και στα δύο στυλ.
 */
/** ΕΠΙΚ-ΜΕΛ-02: μετά από κάθε κίνηση της κάμερας (τέλος περιστροφής / ροδέλα / αλλαγή μεγέθους, με καθυστέρηση
 *  ETIKETES_MS), οι ετικέτες ύψους της μελέτης που επικαλύπτονται κρύβονται: μένει η πιο κοντινή (Mapbox / Revit).
 *  → συνάρτηση που αποσυνδέει. Σχεδίαση μόνο όταν χρειάζεται (καμία συνεχής επανάληψη). */
export const ETIKETES_MS = 120;
export function deseApofygiEtiketon(cv, THREE, omada, v3, { perigrafi = null, doc = null } = {}) {
  const win = cv.ownerDocument?.defaultView;
  let t = null;
  const orthogonio = () => cv.getBoundingClientRect?.() ?? { width: cv.clientWidth, height: cv.clientHeight };
  const etiketes = doc ? ntyseEtiketes({ THREE, doc, riza: omada, perigrafi, zita: kinithike => { if (kinithike || t == null) argotera(); }, katastasi: () => katastasiV3(v3, orthogonio().height) }) : null;
  const trexe = () => {
    t = null;
    const camera = v3?.eswteriko?.camera;
    const r = orthogonio();
    etiketes?.protoElegxou();
    const { krymmenes, synolo } = apofygiEtiketon3d({ THREE, camera, riza: omada, platos: r.width, ypsos: r.height, krymmeno: etiketes?.krymmeno });
    if (synolo) v3?.sxediase?.();
    return krymmenes;
  };
  const argotera = () => { clearTimeout(t); t = setTimeout(trexe, ETIKETES_MS); };
  const ac = new AbortController(), { signal } = ac;
  // στον γονέα (τα γεγονότα ανεβαίνουν από τον καμβά): κανένας ακροατής δεν μπαίνει μπροστά στους ακροατές του καμβά
  for (const ev of ['pointerup', 'wheel', 'keyup']) cv.parentElement?.addEventListener?.(ev, argotera, { signal, passive: true });
  win?.addEventListener?.('resize', argotera, { signal });
  // όσο κινείται η κάμερα η αναμονή ξαναρχίζει: ο έλεγχος (ακτίνες σε κάθε σημείο) τρέχει μόνο μετά τη στάση
  const xe = [v3?.on?.('kinisi', argotera), ...(etiketes ? ['oratotita', 'emfanisi', 'tomi'].map(g => v3?.on?.(g, argotera)) : [])];
  argotera();
  const apo = () => { ac.abort(); clearTimeout(t); for (const f of xe) if (typeof f === 'function') f(); etiketes?.katharise(); };
  /** Ετικέτα ενός μόνο σημείου (πέρασμα / επιλογή), και με κλειστή στρώση. */
  apo.deixe = (rolos, i) => { etiketes?.deixe(rolos, i); v3?.sxediase?.(); };
  return apo;
}

/** Ό,τι χρειάζονται οι έλεγχοι ορατότητας από τον v3, κάθε φορά από την αρχή (η κάμερα και οι τομές αλλάζουν). */
const katastasiV3 = (v3, ypsosPx) => {
  const { camera, renderer, aktina = null, rec = null, FL = null, diafanes = false, kryfo = 0 } = v3?.eswteriko ?? {};
  return { camera, aktina, rec, fl: FL, plana: renderer?.clippingPlanes ?? [], diafanes, kryfo, ypsosPx };
};

/** ΣΗΜΕΙΑ-ΕΤΙΚ-02: στο τέλος κάθε κίνησης, αν η κάμερα έμεινε μέσα σε συμπαγές στοιχείο, φαίνεται το κουμπί «Γενική». */
export function deseKameraSeStereo(cv, THREE, v3, doc, goneas) {
  const m = minimaStereou(doc, goneas, { keimeno: KEIMENA.stereo, koumpi: KEIMENA.geniki, geniki: () => v3.kamera?.estiasi?.() });
  let t = null;
  const elegxe = () => { t = null; const k = katastasiV3(v3); m.deixe(!!k.fl && xorisEikona({ THREE, ...k })); };
  const argotera = () => { clearTimeout(t); t = setTimeout(elegxe, ETIKETES_MS); };
  const ac = new AbortController();
  for (const ev of ['wheel', 'keyup']) cv.parentElement?.addEventListener?.(ev, argotera, { signal: ac.signal, passive: true });
  const xe = [v3.on?.('kinisi', k => { if (!k) argotera(); }), ...['kamera', 'emfanisi', 'oratotita', 'provoli', 'tomi'].map(g => v3.on?.(g, argotera))];
  return () => { ac.abort(); clearTimeout(t); for (const f of xe) if (typeof f === 'function') f(); m.katastrofi(); };
}

/** ΕΠΙΚ-3D-01: το μήνυμα της σελίδας μελέτης· κρυφό όταν είναι άδειο (καμία κενή θέση στη ροή κάτω αριστερά). */
function grapseMinima(m, t) { m.textContent = t; m.hidden = !t; }

export function plaisioMeleti3d(doc, { goneas, piges, kwd, meleti = null, stroseis = null, stroseisAllou = null, plaisio = null,
  styl = STYL_MELETIS, parametroiStyl = {}, otanEpilogi = null, perigrafi = null, mnimi = null, elegxoi = null,
  three = () => import('three'), anoixe = anoixeMeletiSelida, themata = true, themataDb = null, apothiki = null, pinakes = null } = {}) {
  const apoMnimi = (() => { try { return mnimi?.getItem?.(MNIMI_STYL) ?? null; } catch { return null; } })();
  let pl = null, kat = 'adrano', apot = null, ekd = null, thm = null, est = null, fan = null, gyrnaSelidas = [], fyl = null, pan = null, odig = null;
  /** ΕΠΙΚ-3D-01: τα στοιχεία ελέγχου της σελίδας μέσα / έξω από το κοινό κοντέινερ κάτω αριστερά. */
  const elegxoiMesa = on => {
    if (on && !gyrnaSelidas.length && pl) {
      for (const [el, thesi] of [[elegxoi, 'selida'], [piges?.odigia, 'odigia']]) if (el?.style) gyrnaSelidas.push(valeStiGonia(pl, el, thesi));
      odig ??= odigiaMiaFora(pl, piges?.odigia);
    }
    odig?.mesa(on);
    // αντίστροφα: κάθε στοιχείο θυμάται το επόμενό του, που μπορεί να βγήκε κι αυτό από τη σελίδα
    if (!on) while (gyrnaSelidas.length) gyrnaSelidas.pop()();
  };
  let stylTora = apoMnimi in KEIMENA.styl ? apoMnimi : styl in KEIMENA.styl ? styl : STYL_MELETIS;
  const koumpiaStyl = [], koumpiaProvoli = [];
  const apoMnimiProvoli = (() => { try { const x = mnimi?.getItem?.(MNIMI_PROVOLI); return x in KEIMENA.provoli ? x : null; } catch { return null; } })();
  let provoliTora = apoMnimiProvoli ?? provoliProepilogis(stylTora);
  const v3 = () => (kat === 'etoimo' ? apot?.v3 : null);
  function deixeStyl() { for (const b of koumpiaStyl) b.setAttribute('aria-pressed', String(b.dataset.styl === stylTora)); }
  function deixeProvoli() { for (const b of koumpiaProvoli) b.setAttribute('aria-pressed', String(b.dataset.provoli === provoliTora)); }
  /** ΠΡΟΒΟΛΗ-01: εναλλαγή κάμερας με το kamera.js (v3.kamera.provoli): στόχος και ορατό ύψος μένουν. */
  function vaneProvoli(p) {
    if (!(p in KEIMENA.provoli)) return provoliTora;
    const t = v3()?.kamera?.provoli?.(p);
    provoliTora = t in KEIMENA.provoli ? t : p;
    deixeProvoli();
    return provoliTora;
  }
  function epilogiProvolis(p) {
    const t = vaneProvoli(p);
    if (t === p) try { mnimi?.setItem?.(MNIMI_PROVOLI, p); } catch { /* ιδιωτική περιήγηση */ }
    return t;
  }
  function vaneStyl(s) {
    if (!(s in KEIMENA.styl)) return stylTora;
    stylTora = v3()?.styl?.(s, parametroiStyl) ?? s;
    deixeStyl();
    return stylTora;
  }
  function epilogiXristi(s) {
    const t = vaneStyl(s);
    if (t === s) try { mnimi?.setItem?.(MNIMI_STYL, s); } catch { /* ιδιωτική περιήγηση */ }
    let dikia = null; try { dikia = mnimi?.getItem?.(MNIMI_PROVOLI); } catch { /* ιδιωτική περιήγηση */ }
    if (!(dikia in KEIMENA.provoli)) vaneProvoli(provoliProepilogis(t));   // χωρίς δική του επιλογή: η προβολή ακολουθεί το στυλ
    return t;
  }
  function stise() {
    pl = doc.createElement('div');
    pl.className = 'meleti-v3'; pl.hidden = true;
    pl.style.cssText = 'position:absolute;inset:0;z-index:1';
    const c = doc.createElement('canvas');
    c.style.cssText = 'display:block;width:100%;height:100%';
    c.tabIndex = 0;   // ΘΕΜ-ΕΠΙΛ-01: ο καμβάς παίρνει εστίαση, ώστε να πιάνουν τα πλήκτρα του 3D (F, H, I, …, N = νέο θέμα)
    c.setAttribute('aria-label', `3D του ακινήτου ${String(kwd ?? '').trim()} από το μοντέλο IFC`);
    const m = doc.createElement('p');
    m.className = 'meleti-v3-minima'; m.setAttribute('role', 'status'); m.hidden = true;
    // ΕΠΙΚ-3D-01: στη ροή του κοινού κοντέινερ κάτω αριστερά (gonia_elegxon.js), όχι σε σταθερή θέση κάτω από τις μπάρες
    m.style.cssText = 'margin:0;padding:2px 8px;border-radius:var(--r-sm);background:var(--card);color:var(--ink);font-size:var(--fs-xs);line-height:1.4';
    const e = doc.createElement('p');
    e.className = 'meleti-v3-ekdosi'; e.hidden = true;
    // ΕΠΙΚ-ΜΕΛ-02: πάνω από τη γραμμή επιλογής (z 3), που κατεβαίνει κάτω της· δίπλα στα κουμπιά, όχι πάνω τους (minimaExoApoKoumpia)
    e.style.cssText = 'position:absolute;left:12px;top:12px;margin:0;max-width:70%;padding:6px 10px;border-radius:var(--r-sm);z-index:4';
    const s = doc.createElement('div');
    s.className = 'meleti-v3-styl k-seg'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', KEIMENA.stylT); s.title = KEIMENA.stylT;
    for (const k of Object.keys(KEIMENA.styl)) {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'k-seg-epilogi'; b.dataset.styl = k; b.textContent = KEIMENA.styl[k];
      b.onclick = () => epilogiXristi(k);
      koumpiaStyl.push(b); s.append(b);
    }
    // ΦΕΡ-ΜΕΛ-01 (Κ-099): κανένα κουμπί «Παλιό σχηματικό (αντίγραφο)»· τοίχοι / δοκοί / πλάκες μόνο από το IFC.
    deixeStyl();
    const q = doc.createElement('div');
    q.className = 'meleti-v3-provoli k-seg'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', KEIMENA.provoliT); q.title = KEIMENA.provoliT;
    for (const k of Object.keys(KEIMENA.provoli)) {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'k-seg-epilogi'; b.dataset.provoli = k; b.textContent = KEIMENA.provoli[k];
      b.onclick = () => epilogiProvolis(k);
      koumpiaProvoli.push(b); q.append(b);
    }
    deixeProvoli();
    // Οι δύο ομάδες σε μία στήλη: το ύψος τους (αφή, μεγάλα γράμματα) δεν τις φέρνει ποτέ τη μία πάνω στην άλλη.
    // ΘΕΜ-ΕΠΙΛ-01: αριστερά από τον κύβο πλοήγησης (kyvos.js: 112 + 10 px πάνω δεξιά), όχι πάνω του
    const o = doc.createElement('div');
    o.className = 'meleti-v3-omades';
    // Στενό κινητό ή φαρδιά γράμματα: το `left` κρατά τη στήλη μέσα στο 3D και η επιλογή που δεν χωρά κατεβαίνει κάτω από την άλλη.
    o.style.cssText = `position:absolute;left:var(--sp-1);right:${DEXIA_STYL_PX}px;top:12px;display:flex;flex-direction:column;align-items:flex-end;gap:var(--sp-2);z-index:3;pointer-events:none`;
    for (const x of [s, q]) x.style.cssText = 'max-width:100%;flex-wrap:wrap;pointer-events:auto';
    for (const b of [...koumpiaStyl, ...koumpiaProvoli]) b.style.flex = '1 0 auto';
    o.append(s, q);
    pl.append(c, m, e, o);
    goneas.append(pl);
    valeStiGonia(pl, m, 'minima');
    // στο κινητό ένα πάνελ τη φορά, ως αδιαφανές φύλλο κάτω· «▤ Πίνακες» της σελίδας μπαίνει στην ίδια γραμμή
    // το κουμπί της σελίδας το δίνει η σελίδα (επιλογή «pinakes»: { stoxos, kleisimo })· το module δεν ψάχνει στο document (ΟΡΟΣ)
    fyl = fyllaKinitou(pl, { proxy: pinakes?.stoxos ? [{ etiketa: 'Πίνακες', ...pinakes }] : [] });
    pan = syndesePanel(pl);   // όρια της ανοιχτής λίστας και ένα ζεύγος «Ήλιος / Νύχτα»
    return { c, m, e, o };
  }
  function deixeEkdosi(e, o) {
    // ADR-0026: το κτίριο του ακινήτου από το IFC (χώρος του ακινήτου), όπως στη λίστα ακινήτων
    const ktirio = ktirioAkinitou((apot.xoroiFeats ?? []).find(einaiTouAkinitou(kwd)), kwd);
    ekd = elegxosEkdosis(meleti?.paragogi, apot.euretirio, ktirio);
    e.hidden = false; e.textContent = ekd.minima;
    e.dataset.katastasi = ekd.katastasi;
    e.setAttribute('role', ekd.katastasi === 'alli' ? 'alert' : 'status');
    e.style.cssText += ';' + (XROMATA_EKDOSIS[ekd.katastasi] ?? '');
    minimaExoApoKoumpia(pl, e, o, { dexia: DEXIA_STYL_PX + 12 });
  }
  /** ADR-0023: μεζονέτα ⇒ επιλογή «Όλα τα επίπεδα» ή ένα, στη στήλη των ομάδων. ADR-0024: μαζί με τα έπιπλα και τα Η/Μ του. */
  function valeEpipeda(m, o) {
    if (!(apot.epipeda?.length > 1) || typeof apot.deixeEpipeda !== 'function') return;
    const onoma = id => onomaEpipedou(id, { epipeda: epipedaMeletis(meleti), euretirio: apot.euretirio });
    const om = omadaEpipedon(doc, {
      epiloges: [{ timi: OLA, onoma: KEIMENA_EPIPEDON.ola }, ...apot.epipeda.map(e => ({ timi: String(e.orofos), onoma: onoma(e.orofos) }))],
      trexon: OLA, titlos: KEIMENA_EPIPEDON.omada3d, klasi: 'meleti-v3-epipeda',
      otan: async t => { if (await epilogi(t)) apot.v3.kamera?.estiasi?.(); },
    });
    let trexon = OLA;
    const epilogi = async t => {
      trexon = t;
      const id = t === OLA ? null : t, a = await apot.deixeEpipeda(id);
      if (!a.ok) { grapseMinima(m, a.minima); return false; }
      om.orise(t);
      if (id != null && apot.v3.epilogi?.epilegmena?.().some(k => k.orofos === OROFOS_STROSEON)) apot.v3.epilogi.katharise();   // το επιλεγμένο μπορεί να κρύφτηκε
      apot.epipedaStroseon?.deixe(id);
      apot.v3.sxediase?.();
      return true;
    };
    /** Στοιχείο άλλου επιπέδου από αυτό που φαίνεται μόνο του: πρώτα φαίνονται όλα. */
    apot.fanerose = orofos => {
      if (trexon === OLA || idiosOrofos(trexon, orofos)) return;
      apot.epipedaStroseon?.deixe(null);
      epilogi(OLA).catch(err => console.warn('Επίπεδα:', err));
    };
    om.stoixeio.style.cssText = 'max-width:100%;flex-wrap:wrap;pointer-events:auto';
    o.append(om.stoixeio);
    const me = apot.epipedaStroseon?.orofoi ?? [apot.orofos];
    if (apot.xalasmena) grapseMinima(m, [m.textContent, KEIMENA_EPIPEDON.xalasmena(apot.xalasmena.map(x => x.onoma ?? onoma(x.orofos)))].filter(Boolean).join(' '));
    else if (typeof stroseis === 'function' && me.length < apot.epipeda.length && !m.textContent) grapseMinima(m, KEIMENA_EPIPEDON.stroseis(me.map(onoma), epipedaMeletis(meleti).length > 1));
  }
  /** Το πλαίσιο μιας μελέτης στον όροφό της: οι δικοί του χώροι και η δική του στάθμη. */
  const plaisioOrofou = (D, { orofos, xoroiFeats, domatiaFeats }, dosmeno = null) => plaisioMeletis(D, [...(xoroiFeats ?? []), ...(domatiaFeats ?? [])], {
    kwd, plaisio: dosmeno, ffl: stathmiDapedou(apot.euretirio?.orofoi?.find(o => String(o.id) === String(orofos))) });
  /** Επίπεδο που δεν χτίστηκε: τα υγιή μένουν, η σελίδα το γράφει (valeEpipeda) και η αιτία πάει στην κονσόλα. */
  const xalase = ({ orofos, onoma }, err) => { (apot.xalasmena ??= []).push({ orofos, onoma }); console.warn(`Στρώσεις του επιπέδου ${onoma ?? orofos}:`, err); };
  /** ADR-0024: οι στρώσεις των άλλων επιπέδων μέσα στην `omada`, η καθεμιά στη στάθμη της. null σε μονώροφο. */
  function valeAllaEpipeda(omada, p, THREE) {
    if (!(apot.epipeda?.length > 1)) return null;
    const alla = (typeof stroseisAllou === 'function' ? meletesAllon(meleti, apot.orofos) : []).flatMap(e => {
      const x = apot.epipeda.find(q => idiosOrofos(q.orofos, e.orofos));
      if (!x) return [];
      try {
        const q = plaisioOrofou(e.meleti, x);
        if (!q.ok) throw new Error(q.minima);
        return [{ orofos: x.orofos, onoma: e.onoma, meleti: e.meleti, plaisio: q }];
      } catch (err) { xalase({ orofos: x.orofos, onoma: e.onoma }, err); return []; }
    });
    return valeEpipedaStroseon({ omada, orofos: apot.orofos, plaisio: p, alla,
      xtise: e => stroseisAllou({ THREE, v3: apot.v3, ...e }), tis: perigrafeasMeletis, otanSfalma: xalase });
  }
  async function valeStroseis(m) {
    if (typeof stroseis !== 'function') return;
    const p = plaisioOrofou(meleti, apot, plaisio);
    if (!p.ok) { grapseMinima(m, p.minima); return; }
    const THREE = await three();
    const omada = stroseis({ THREE, v3: apot.v3, plaisio: p });
    if (!omada) return;
    const sfalma = omada.userData?.sfalma;   // το κέλυφος δεν έχτισε το επίπεδο της κάτοψης (κενή ομάδα)
    apot.epipedaStroseon = valeAllaEpipeda(omada, p, THREE);
    if (sfalma) {
      if (!(apot.epipedaStroseon?.orofoi.length > 1)) throw sfalma;
      xalase({ orofos: apot.orofos }, sfalma);
    }
    const titlos = i => { const t = typeof perigrafi === 'function' ? perigrafi(i)?.[0] : null; return t || null; };
    const kyria = sfalma ? () => ({}) : perigrafeasMeletis(meleti), perigrapse = apot.epipedaStroseon?.perigrapse(kyria) ?? kyria;
    const vgale = prosartise(apot.v3, omada, p, { perigrapse: ({ i, o, ...x }) => (einaiSimeio(o)
      ? (t => ({ n: titlos(i) || t, typos: t }))(perigrafiSimeiou(o).titlos) : perigrapse({ ...x, o, titlos: titlos(i) })) });
    apot.vgaleStroseis = () => { vgale(); apodesmeyse(omada); };
    apot.plaisio = p; apot.stroseis = omada; apot.THREE = THREE;
    const cv = apot.v3.eswteriko?.renderer?.domElement;
    apot.xeEpilogi = apot.v3.on?.('epilogi', e => {
      const i = e?.orofos === OROFOS_STROSEON ? e.stoixeio?.i : null;
      apot.xeEtiketes?.deixe('epilogi', i);   // άλλη επιλογή ή καμία: φεύγει και η ετικέτα του προηγούμενου σημείου
      if (i == null) return;
      fan?.api.katharise();   // νέο κλικ σε έπιπλο: τέλος του «Δείξε στο 3D»
      if (typeof otanEpilogi === 'function') otanEpilogi(i);
    });
    if (cv) apot.xeEtiketes = deseApofygiEtiketon(cv, THREE, omada, apot.v3, { perigrafi, doc });
    if (cv) apot.xeStereo = deseKameraSeStereo(cv, THREE, apot.v3, doc, pl);
    // ΣΗΜΕΙΑ-HOVER-01: λαβές του κουτιού τομής και σημεία Η/Μ: υπόδειξη στο πέρασμα + υπόμνημα χρωμάτων
    if (cv) apot.simeia = deseSimeia3d(cv, { perigrafi, sxediase: () => apot.v3.sxediase?.(), otanPerasma: i => apot.xeEtiketes?.deixe('perasma', i),
      pare: () => ({ THREE, camera: apot.v3.eswteriko?.camera, riza: omada, lavides: apot.v3.tomi?.lavides?.() ?? [] }) });
    if (p.pigi === 'eythygrammisi') grapseMinima(m, KEIMENA.eythygrammisi);
  }
  /** ΜΕΛ-ΘΕΜ-01: πάνελ θεμάτων του ακινήτου, με το ΙΔΙΟ module θεμάτων του κτιρίου (themata_meleti.js).
   *  ΘΕΜ-ΕΠΙΛ-01: το «+ Νέο θέμα» ΔΕΝ μπαίνει πια ανάμεσα στα κουμπιά στυλ (έμοιαζε με «θέμα εμφάνισης»)· είναι στην κεφαλή του
   *  πάνελ, δίπλα στην επιλογή, στο δεξί κλικ και στο πλήκτρο N.
   *  Σφάλμα εδώ δεν σταματά το 3D. Η κοινή βάση έρχεται από τον φορτωτή της σελίδας (window.MELETI_THEMATA_DB) ή από την επιλογή. */
  function valeThemata() {
    if (!apot?.v3?.epilogi || !apot.v3.opsi) return;
    import('./themata_meleti.js').then(M => {
      thm = M.themataMeletis(doc, { goneas: pl, v3: apot.v3, kwd, styl: () => stylTora, xoroi: apot.epipeda?.length > 1 ? apot.epipeda.flatMap(e => e.xoroiFeats) : apot.xoroiFeats,
        vasi: themataDb ?? doc.defaultView?.MELETI_THEMATA_DB ?? null, ergo: doc.defaultView?.MELETI_ERGO ?? '',
        apothiki: apothiki ?? mnimi });
    }).catch(err => console.warn('Θέματα μελέτης:', err));
  }
  /** ΗΛΙΟΣ-ΜΕΛ-01: ο τελευταίος Ήλιος / Νύχτα που ζήτησε η σελίδα· ξαναμπαίνει μόλις έρθει η θέση του έργου. */
  let zitoumeno = null, thesiErgou = null;
  function efarmoseIlio() {
    const i = v3()?.ilios; if (!i || !zitoumeno) return null;
    if (zitoumeno.stigmi) i.stigmi(zitoumeno.stigmi);
    return i.tropos(zitoumeno.tropos);
  }
  /**
   * ΗΛΙΟΣ-ΜΕΛ-01: θέση έργου (IfcSite) και βορράς για τον Ήλιο, από το index των δεδομένων 3D του IFC (Κ-099), με τον
   * ΚΟΙΝΟ φορτωτή (dedomena3d.js, έλεγχος sha256) όπως η σελίδα ελέγχων. Πριν από αυτό η μελέτη δεν έδινε ποτέ θέση στον v3
   * (το «dedomena3d» το στέλνει μόνο το kanavos.vale της σελίδας ελέγχων) και ο Ήλιος δεν άναβε, σιωπηλά.
   * Χωρίς θέση: geo(null) → ο Ήλιος δείχνει μήνυμα (ilios_ui.js), ποτέ σιωπηλή αποτυχία.
   */
  async function valeThesiErgou(v) {
    const i = v?.ilios; if (!i) return;
    let ix = null;
    if (typeof piges?.dedomena3d === 'function') {
      ix = await dedomena3d({ fortosi: d => piges.dedomena3d(d),
        sfalma: (p, msg) => { if (!/δεν υπάρχει στη βάση/.test(msg)) console.warn(`Δεδομένα 3D (${p}): ${msg}`); } }).index();
    }
    const deg = ix && typeof piges.vorras === 'function' ? piges.vorras(ix) : null;
    if (deg != null && Number.isFinite(Number(deg))) v.kyvos?.vorras?.(Number(deg));
    if (typeof i.geo === 'function') i.geo(geoApoIndex(ix));
    if (zitoumeno?.tropos === 'ilios') efarmoseIlio();
  }
  async function ksekina(c, m, e, o) {
    kat = 'fortonei'; grapseMinima(m, KEIMENA.fortosi);
    apot = await anoixe(c, { piges, kwd, orofos: meleti?.paragogi?.orofos ?? null });
    if (!apot.ok) { kat = 'sfalma'; grapseMinima(m, apot.minima); return apot; }
    kat = 'etoimo'; grapseMinima(m, '');
    apot.v3?.kamera?.perithoria?.(() => pan?.perithoria() ?? null);
    pan?.exeiIlio(!!apot.v3?.ilios);
    vaneStyl(stylTora);
    vaneProvoli(provoliTora);
    apot.v3?.on?.('provoli', p => { if (p in KEIMENA.provoli) { provoliTora = p; deixeProvoli(); } });
    if (meleti) deixeEkdosi(e, o);
    if (themata) valeThemata();
    thesiErgou = valeThesiErgou(apot.v3).catch(err => console.warn('Θέση έργου (Ήλιος):', err));
    try { await valeStroseis(m); } catch (err) { grapseMinima(m, `Οι στρώσεις της μελέτης δεν μπήκαν: ${err?.message ?? err}`); }
    valeEpipeda(m, o);
    return apot;
  }
  return {
    deixe(on) {
      if (!on) { if (pl) pl.hidden = true; elegxoiMesa(false); return null; }
      if (!pl) { const { c, m, e, o } = stise(); pl.hidden = false; elegxoiMesa(true); return ksekina(c, m, e, o); }
      pl.hidden = false; elegxoiMesa(true);
      return null;
    },
    katastasi: () => kat,
    apotelesma: () => apot,
    /** Τα φύλλα του στενού πλάτους (fylla_kinitou.js)· null πριν ανοίξει το 3D. */
    fylla: () => fyl,
    /** Τα θέματα του ακινήτου (κοινό module θεμάτων)· null πριν ανοίξει. */
    themata: () => thm,
    ekdosi: () => ekd,
    /** Στυλ προβολής ('sxhmatiko' | 'realistiko')· χωρίς όρισμα το τρέχον. */
    styl: s => (s === undefined ? stylTora : epilogiXristi(s)),
    /** Είδος κάμερας ('prooptiki' | 'orthografiki')· χωρίς όρισμα το τρέχον. */
    provoli: p => (p === undefined ? provoliTora : epilogiProvolis(p)),
    /** «Τομή στο ύψος»: h σε εκ. πάνω από το δάπεδο του ορόφου (ολισθητής του κελύφους)· h ≥ XORIS_TOMI_EK = χωρίς τομή. */
    tomi(h) {
      const t = v3()?.tomi; if (!t) return false;
      if (!(Number(h) < XORIS_TOMI_EK)) { t.orizontia(false); return true; }
      t.orizontia(true);
      return t.ypsos(Number(h) / (apot.plaisio?.k ?? 100)).ok !== false;
    },
    /** «Όψη τοίχου»: κάμερα από `apo` προς `pros`, σημεία της μελέτης [x, y, h] σε εκ. (z = −y), μέσω του πλαισίου. */
    opsi(apo, pros) {
      const v = v3(), p = apot?.plaisio; if (!v?.kamera || !p) return false;
      v.kamera.orise({ thesi: seV3(p, ...apo), stoxos: seV3(p, ...pros), provoli: 'prooptiki' });
      return true;
    },
    /** ΣΥΓΚΡ-01: εύρημα του «Έλεγχος επίπλωσης» στο 3D (estiasi_evrimatos.js): κάμερα στο σημείο, τα στοιχεία
     *  με χρώμα Α / Β, δείκτης στο σημείο. evrima(null) καθαρίζει. false αν το 3D ή οι στρώσεις δεν είναι έτοιμα. */
    evrima(f) {
      const v = v3();
      if (!v || !apot?.stroseis || !apot.THREE) return false;
      est ??= estiasiEvrimatos3d({ THREE: apot.THREE, v3: v, plaisio: apot.plaisio, omada: apot.stroseis });
      if (!f) { est.katharise(); return true; }
      apot.fanerose?.(apot.orofos);
      return est.deixe(f);
    },
    /** ADR-0024: η σελίδα θα δείξει κάτι του επιπέδου της κάτοψης· αν είναι κρυφό, φαίνονται πάλι όλα τα επίπεδα. */
    fanerose() { apot?.fanerose?.(apot.orofos); },
    /** ΜΕΛ-ΕΠΙΛ-02: «Δείξε στο 3D» στοιχείου της στήλης (fantasma_meletis.js): έντονο, τα άλλα ημιδιάφανα, το IFC σε
     *  X-ray, κάμερα πάνω του. s = {i, titlos(j), geo: {bb, y0, y1, pad, mt, gids, ylika}}· fantasma(null) επαναφέρει. Esc επαναφέρει.
     *  otanKatharistei() = η σελίδα κρύβει το κουμπί επιστροφής. → πόσα μέρη τονίστηκαν (0 = μόνο εστίαση), null αν
     *  δεν δείχνεται τίποτα, false αν το 3D ή οι στρώσεις δεν είναι έτοιμα. */
    fantasma(s, { otanKatharistei = null } = {}) {
      if (!s) { fan?.api.katharise(); return true; }
      const v = v3();
      if (!v || !apot?.stroseis || !apot.THREE) return false;
      if (fan?.omada !== apot.stroseis) {
        fan?.api.katastrofi();
        fan = { omada: apot.stroseis, otan: null, api: fantasma3d({ THREE: apot.THREE, v3: v, plaisio: apot.plaisio, orofos: apot.orofos, omada: apot.stroseis, doc, otanKatharistei: () => fan?.otan?.() }) };
      }
      fan.otan = otanKatharistei;
      let epipedo = null;   // το στοιχείο της στήλης είναι του επιπέδου της κάτοψης, το επιλεγμένο στο 3D μπορεί και άλλου
      if (apot.fanerose) apot.stroseis.traverse(o => { if (o.userData?.i === s.i) epipedo ??= omadaEpipedouTou(o); });
      apot.fanerose?.(epipedo?.userData.epipedoMeletis ?? apot.orofos);
      if (v.epilogi?.epilegmena?.().some(k => k.orofos === OROFOS_STROSEON)) v.epilogi.katharise();   // δείχνεται το στοιχείο της στήλης, όχι το επιλεγμένο
      return fan.api.deixe(s);
    },
    /** «Γενική» της «Όψης τοίχου»: εστίαση στον όροφο που φαίνεται (v3.kamera.estiasi). */
    geniki() { const k = v3()?.kamera; if (!k) return false; k.estiasi(); return true; },
    /** Δοκάρια του ορόφου του ακινήτου από το IFC (dokariaOrofou), για τα κείμενα της σελίδας· null πριν ανοίξει. */
    dokaria() {
      const v = v3(), p = apot?.plaisio; if (!v?.stoixeia || !p) return null;
      return dokariaOrofou(v.stoixeia(apot.orofos), p.stathmi);
    },
    /** «Ήλιος» / «Νύχτα»: 'kanoniko' | 'ilios' | 'nyxta' του v3 (ilios_ui.js), με προαιρετική στιγμή 'YYYY-MM-DDTHH:MM'. */
    ilios(tropos, stigmi) {
      zitoumeno = { tropos, stigmi };
      return efarmoseIlio();
    },
    /** ΗΛΙΟΣ-ΜΕΛ-01: Promise που λύνεται όταν διαβαστεί η θέση του έργου (για τα τεστ / τη σελίδα)· null πριν ανοίξει. */
    thesiErgou: () => thesiErgou,
    /** ΗΛΙΟΣ-ΜΕΛ-01: η κατάσταση του Ήλιου του v3 ({tropos, stigmi, geo, az, el, minima, …}), για την ένδειξη του κελύφους
     *  (#sunv)· null πριν ανοίξει. */
    iliosKatastasi: () => v3()?.ilios?.katastasi?.() ?? null,
  };
}
