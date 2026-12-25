// ΚΙΝ-02 βήμα 2 (ADR-0014): ρολά και πατζούρια (IfcShadingDevice) κινούνται στο 3D, 0 / 50 / 100 % ή με ρυθμιστικό.
// Μία πηγή αλήθειας (Κ-099): η άρθρωση έρχεται ΜΟΝΟ από το πεδίο `arth` των features, που γράφει η εντολή `glb-arthroseis`
// του pagonis-bim (ΚΙΝ-01-Α, Pset `PAGONIS_Arthrosi`: ROLL = τύλιγμα, REVOLUTE = πατζούρι, PRISMATIC = συρόμενο).
// Χωρίς άρθρωση στο IFC τίποτα δεν κινείται· το στοιχείο μπαίνει στη λίστα `choris` με τον λόγο (τίποτα δεν μαντεύεται).
//
// Κινείται μόνο το σώμα που έχει την άρθρωση: η κουρτίνα του ρολού (χωριστό feature με δικό του GlobalId), όχι το κουτί και
// οι οδηγοί. Ρολό με ROLL πάνω στο ίδιο το IfcShadingDevice (ένα σώμα, χωρίς χωριστή κουρτίνα) ΔΕΝ κινείται: θα παραμορφώνονταν
// και οι οδηγοί. Το τύλιγμα το κάνει το arthroseis.js: η κουρτίνα ανεβαίνει και «μαζεύεται» στη γραμμή τυλίγματος (κάτω μέρος
// του κουτιού), όπως το clipping plane των viewers. Λεπτός προσαρμογέας, όπως το fylla_ifc.js· χωρίς DOM και χωρίς καθολικά:
// το requestAnimationFrame και το prefers-reduced-motion τα δίνει η σελίδα (raf, meiomeni).
//
// Κίνηση: χρονική (frame-rate independent), DIARKEIA_MS με ομαλή καμπύλη (ease-in-out)· με μειωμένη κίνηση (WCAG 2.3.3) αμέσως.

import { apoPedioArth, arxikiThesi, elegktisKinisis } from './arthroseis.js';
import { omalo } from './anoigma_fyllon.js';
import { rizaStoixeiou, synola, synoloStoixeiou } from './meri.js';

/** Προεπιλογές χρόνου της μετάβασης· αλλάζουν ανά κλήση με τις επιλογές του metavasi (ίδια ονόματα). */
export const PROEPILOGES_SKIASTRON = Object.freeze({
  diarkeia: 1500,          // ms για ολόκληρη τη διαδρομή 0→1
  kareMs: 1000 / 60,       // πρώτο βήμα μιας κίνησης
  megistoBimaMs: 100,      // καρτέλα στο παρασκήνιο: όχι άλμα στο τέλος
});
export const DIARKEIA_MS = PROEPILOGES_SKIASTRON.diarkeia;
export const THESEIS = Object.freeze([0, 0.5, 1]);    // κουμπιά 0 / 50 / 100 %
const ANOXI = 0.03;                                     // μ.: ανοχή για «η κουρτίνα είναι μέσα στο ρολό»
const KARE_MS = PROEPILOGES_SKIASTRON.kareMs, MEGISTO_BIMA_MS = PROEPILOGES_SKIASTRON.megistoBimaMs;

// IfcShadingDeviceTypeEnum (IFC 4.3): τα σκίαστρα που ανοιγοκλείνουν. Το AWNING / JALOUSIE δεν είναι ρολό ούτε πατζούρι.
const KINITOI_TYPOI = new Set(['SHUTTER', 'USERDEFINED', 'NOTDEFINED', '']);

const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const gidToy = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);
// PredefinedType από το πεδίο `ifc` («IfcShadingDevice.SHUTTER»)· η glb-arthroseis δεν γράφει operationType για σκίαστρα.
const typosToy = f => String(typeof f?.ifc === 'string' ? f.ifc.split('.')[1] || '' : '').toUpperCase();
// Ο γονέας του aggregate (IfcRelAggregates) όπως τον γράφει το GLB: όλα τα μέρη ενός ρολού έχουν τον ίδιο.
const aggregateToy = f => (typeof f?.goneas === 'string' && f.goneas ? f.goneas : null);

/** Σκίαστρο που ανοιγοκλείνει: IfcShadingDevice SHUTTER / USERDEFINED (π.χ. ROLLERSHUTTER) / χωρίς τύπο. */
export const einaiSkiastro = f => klasiToy(f) === 'IfcShadingDevice' && KINITOI_TYPOI.has(typosToy(f));

const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);
const mesa = (a, b, e = ANOXI) => a[0] >= b[0] - e && a[1] >= b[1] - e && a[2] >= b[2] - e && a[3] <= b[3] + e && a[4] <= b[4] + e && a[5] <= b[5] + e;
const parentGid = f => (Array.isArray(f?.arth) ? f.arth[0] : f?.arth)?.ParentGlobalId;

/**
 * Άρθρωση με γονέα που δεν βρέθηκε: ανήκει στα σκίαστρα; Ναι όταν είναι ROLL (ισχύει μόνο σε ρολό), όταν έχει το ίδιο
 * `goneas` με σκίαστρο, ή όταν το κουτί της είναι μέσα σε κουτί σκιάστρου. Όλες οι άλλες πάνε στα έπιπλα (epipla_ifc.js: η
 * άρνηση του ίδιου κανόνα), ώστε κάθε τέτοια άρθρωση να αναφέρεται ακριβώς μία φορά και όχι σε κάθε είδος.
 */
export function orfaniSkiastrou(f, feats) {
  const a = Array.isArray(f?.arth) ? f.arth[0] : f?.arth;
  if (String(a?.JointType || '').toUpperCase() === 'ROLL') return true;
  const agg = aggregateToy(f);
  return feats.some(s => s !== f && einaiSkiastro(s)
    && ((agg && aggregateToy(s) === agg) || (bbValid(f.bb) && bbValid(s.bb) && mesa(f.bb, s.bb))));
}

/** Από τις αρθρώσεις ενός στοιχείου: η κύρια (Mode ANOIGMA, αλλιώς η πρώτη). */
const kyria = l => l.find(a => !a.leitourgia || String(a.leitourgia).toUpperCase() === 'ANOIGMA') || l[0];

/**
 * Από τα features ενός ορόφου: τα κινητά των σκιάστρων και όσα δεν κινούνται (με λόγο).
 * Κινητό = feature με `arth` που είναι το ίδιο σκίαστρο, ή μέρος του (ParentGlobalId = GlobalId σκιάστρου, ή κουτί μέσα στο κουτί του).
 * Τα υπόλοιπα μέρη του ίδιου ρολού (ίδιο `goneas`, π.χ. κουτί και οδηγοί) μένουν ακίνητα σκόπιμα και δεν μπαίνουν στη λίστα.
 * @returns {{kinita: {index, gid, onoma, arthrosi, skiastro}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresSkiastra(feats) {
  return vresKinita(feats, {
    einai: einaiSkiastro,
    elegxos: (arthrosi, idio, pateras) => (arthrosi.typos === 'tyligma' && idio && !pateras
      ? 'ρολό χωρίς χωριστή κουρτίνα στο GLB (θα κινούνταν και το κουτί με τους οδηγούς)' : null),
    xorisArthrosi: 'χωρίς άρθρωση στο IFC (Pset PAGONIS_Arthrosi στην κουρτίνα ή στο φύλλο)',
    orfani: orfaniSkiastrou,
    anotatos: true,   // ΚΙΝ-04: κουτί / οδηγοί / κουρτίνα του ίδιου ρολού, σε κάθε βάθος
  });
}

/**
 * Γενική αναγνώριση κινητών μερών (σκίαστρα, έπιπλα): `einai(f)` = το στοιχείο-γονέας· κινητό = feature με `arth` που είναι
 * το ίδιο γονέας ή μέρος του (ParentGlobalId, ή κουτί μέσα στο κουτί του). `elegxos(arthrosi, idio, pateras)` = λόγος για να
 * ΜΗΝ κινηθεί (ή null)· `xorisArthrosi` = λόγος για γονέα χωρίς καμία άρθρωση· `dialexe(kales)` = η άρθρωση που κινείται. Το πεδίο `skiastro` = GlobalId του γονέα.
 * `orfani(f, feats)` = αυτό το είδος αναφέρει την άρθρωση που ο γονέας της (ParentGlobalId) δεν υπάρχει σε κανένα feature του
 * ορόφου. Γονέας που υπάρχει αλλά είναι άλλου είδους: δεν αναφέρεται εδώ.
 * @returns {{kinita: {index, gid, onoma, arthrosi, skiastro}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresKinita(feats, { einai, elegxos = () => null, xorisArthrosi, orfani = () => false, anotatos = false, dialexe = kyria }) {
  const skiastra = [];
  feats.forEach((f, index) => { if (einai(f)) skiastra.push({ index, gid: gidToy(f), onoma: f.n, bb: bbValid(f.bb) ? f.bb : null }); });
  const anaGid = new Map(skiastra.filter(s => s.gid).map(s => [s.gid, s]));
  const olaGid = new Set(feats.flatMap(f => f?.gid ?? []));   // κάθε GlobalId του ορόφου, όποιου είδους
  const kinita = [], choris = [], kalyftike = new Set(), kalyftikeAgg = new Set();
  // ΚΙΝ-04 (εισιτήριο 711): η ομάδα ενός στοιχείου (IfcRelAggregates, meri.js). `anotatos` (ρολά): ο ΑΝΩΤΕΡΟΣ πρόγονος σε κάθε βάθος,
  // ρολό → κουρτίνα → φυλλαράκια ⇒ το ρολό. Αλλιώς (έπιπλα, απόφαση συντονιστή): ο ΑΜΕΣΟΣ γονέας, ώστε μία πόρτα με άρθρωση
  // σε ένα ντουλάπι να μην κρύβει τα άλλα ντουλάπια της ίδιας κουζίνας. Χωρίς σύνολο: το ίδιο το στοιχείο.
  const s = synola(feats);
  const riza = index => (anotatos ? rizaStoixeiou(s, index) : synoloStoixeiou(s, index))?.kleidi ?? null;

  feats.forEach((f, index) => {
    if (!f?.arth) return;
    const gid = gidToy(f), idio = einai(f);
    // Με ParentGlobalId αποφασίζει μόνο αυτό· το κουτί (bb) μόνο όταν λείπει (αλλιώς π.χ. τζάμι μέσα στο κουτί «αρπάζεται»).
    const pg = parentGid(f);
    const pateras = pg ? anaGid.get(pg) || null : (!idio && bbValid(f.bb) ? skiastra.find(s => s.bb && mesa(f.bb, s.bb)) : null);
    if (!idio && !pateras) {                             // άλλο κινητό: όχι δουλειά αυτού του είδους
      // … εκτός αν ο γονέας δεν υπάρχει πουθενά στον όροφο (λάθος ή ξένο GlobalId): δεν χάνεται σιωπηλά
      if (pg && !olaGid.has(pg) && orfani(f, feats)) choris.push({ index, gid, onoma: f.n, logos: `ο γονέας ${pg} της άρθρωσης δεν βρέθηκε στον όροφο (ParentGlobalId στο PAGONIS_Arthrosi)` });
      return;
    }
    const skiastro = idio && !pateras ? anaGid.get(gid) || { index, gid } : pateras;
    kalyftike.add(skiastro.index);
    if (idio) kalyftike.add(index);
    for (const a of [riza(index), riza(skiastro.index)]) if (a) kalyftikeAgg.add(a);
    const lista = apoPedioArth(f);
    const kales = lista.filter(r => r.ok).map(r => r.arthrosi);
    if (!kales.length) { choris.push({ index, gid, onoma: f.n, logos: lista.find(r => !r.ok)?.logos || 'κενή άρθρωση PAGONIS_Arthrosi' }); return; }
    // `dialexe` = ποια άρθρωση κινείται (προεπιλογή: η κύρια). Καμία κατάλληλη: το στοιχείο μένει ακίνητο, χωρίς γραμμή στη λίστα
    // (π.χ. πόρτα στη λειτουργία «Ανάκλιση»: δεν της λείπει πηγή, απλώς δεν ανακλίνεται).
    const arthrosi = dialexe(kales);
    if (!arthrosi) return;
    const empodio = elegxos(arthrosi, idio, pateras);
    if (empodio) { choris.push({ index, gid, onoma: f.n, logos: empodio }); return; }
    kinita.push({ index, gid, onoma: f.n, arthrosi, skiastro: skiastro.gid });
  });

  // Χωρίς άρθρωση: ΜΙΑ γραμμή ανά ομάδα (ρολό, έπιπλο), όχι ανά φυλλαράκι / οδηγό / κουτί (ΚΙΝ-04, εισιτήριο 711).
  // Όνομα και δείκτης = της κεφαλής του συνόλου (το στοιχείο με GlobalId = κλειδί). Κεφαλή που λείπει από τον όροφο:
  // ουδέτερη ετικέτα «σύνολο <κλειδί>», gid null (κανένα ανύπαρκτο στοιχείο) και δείκτης του πρώτου μέρους, που υπάρχει.
  // `plithos` = πόσα μέρη της γραμμής· `xorisArthrosi` = η γραμμή είναι ρολό / έπιπλο χωρίς άρθρωση (σύνοψη του UI).
  const omades = new Map();
  for (const sk of skiastra) {
    const r = riza(sk.index);
    if (kalyftike.has(sk.index) || (r && kalyftikeAgg.has(r))) continue;   // κουτί / οδηγοί ρολού που κινείται: ακίνητα σκόπιμα
    const kl = r ?? sk.gid ?? `#${sk.index}`, o = omades.get(kl);
    if (o) { o.plithos += 1; continue; }
    const kef = r ? s.get(r)?.kefali ?? null : null;
    const xorisKefali = r != null && kef == null;
    omades.set(kl, { index: kef ?? sk.index, gid: xorisKefali ? null : r ?? sk.gid, onoma: xorisKefali ? `σύνολο ${r}` : kef != null ? feats[kef].n : sk.onoma,
      logos: xorisArthrosi, plithos: 1, xorisArthrosi: true });
  }
  choris.push(...omades.values());
  return { kinita, choris };
}

/**
 * Ο ελεγκτής των σκιάστρων ενός ορόφου. thesi(t): t ∈ 0..1 για όλα (0 = κλειστό, όπως στο IFC· 1 = τέρμα ανοιχτό / τυλιγμένο).
 * @param {object} o { THREE, feats, meshes, rola }: rola = οι στοίβες του ορόφου (rolo_parametriko.js, rolaOrofou), αν υπάρχουν
 */
export function skiastraIfc({ THREE, feats, meshes, rola = null }) {
  const { kinita, choris } = vresSkiastra(feats), stoives = rola?.stoives ?? [];
  // Τα φυλλαράκια που αντικατέστησε μία στοίβα δεν έχουν πια δική τους γεωμετρία: τα κινεί η στοίβα.
  const seStoiva = new Set(stoives.flatMap(s => s.kourtina));
  // Στοίβα μόνο με τυπικά φυλλαράκια: κινείται, αλλά ο λόγος γράφεται, μία φορά ανά ρολό (`stoiva`: δεν μετρά στο «Χωρίς πηγή»).
  const monoTypika = [...new Set(stoives.map(s => s.simeiosi).filter(Boolean))].map(x => ({ ...x, stoiva: true }));
  return kinitaIfc({ THREE, meshes, kinita: kinita.filter(k => !seStoiva.has(k.index)), choris: [...choris, ...(rola?.choris ?? []), ...monoTypika], stoives });
}

/** Γενικός ελεγκτής ενός ορόφου από το αποτέλεσμα του vresKinita (ίδια διεπαφή με το skiastraIfc). */
export function kinitaIfc({ THREE, meshes, kinita, choris, stoives = [] }) {
  // Οι στοίβες (InstancedMesh) κινούνται με τα αντίτυπά τους, ποτέ με τις κορυφές τους.
  const kinisi = elegktisKinisis({ THREE, meshes: (meshes || []).filter(o => !o.isInstancedMesh), kinita: kinita.map(k => ({ index: k.index, arthrosi: k.arthrosi })) });
  const mePlegma = [...kinita.filter(k => kinisi.exeiPlegma(k.index)), ...stoives];
  // Κινητό με άρθρωση αλλά χωρίς πλέγμα στο GLB: δεν χάνεται σιωπηλά, μπαίνει στη λίστα με λόγο.
  const xorisPlegma = kinita.filter(k => !kinisi.exeiPlegma(k.index))
    .map(k => ({ index: k.index, gid: k.gid, onoma: k.onoma, logos: 'άρθρωση στο IFC αλλά χωρίς πλέγμα στο GLB' }));
  let trexousa = 0;
  const theseis = new Map();   // άρθρωση → η θέση που έχει τώρα το στοιχείο της
  const thesi = (t, { akrives = true } = {}) => {
    const orio = x => Math.min(1, Math.max(0, Number(x) || 0)), timiTou = typeof t === 'function' ? a => orio(t(a)) : () => orio(t);
    kinisi.thesi(timiTou, { akrives });
    for (const s of stoives) s.elegktis.thesi(timiTou(s.arthrosi));
    for (const k of mePlegma) theseis.set(k.arthrosi, timiTou(k.arthrosi));
    const times = new Set(theseis.values());
    trexousa = times.size ? (times.size === 1 ? [...times][0] : null) : (typeof t === 'function' ? trexousa : orio(t));
    return mePlegma.map(k => ({ gid: k.gid, timi: theseis.get(k.arthrosi) }));
  };
  return {
    kinita: mePlegma,
    // Ρολό που δεν έγινε στοίβα έχει λόγο στη λίστα, αλλά μπορεί να κινείται με τα φυλλαράκια του μοντέλου: το λέει το `kineitai`.
    choris: [...choris.map(({ kourtina, ...x }) => (kourtina?.some(i => kinisi.exeiPlegma(i)) ? { ...x, kineitai: true } : x)), ...xorisPlegma],
    /** Όλα στην ίδια θέση t, ή t = συνάρτηση (arthrosi) → θέση. Επιστρέφει [{gid, timi}] όσων έχουν πλέγμα. akrives = false στα ενδιάμεσα καρέ (βλ. arthroseis.js). */
    thesi,
    /** Κάθε στοιχείο στην αποθηκευμένη κατάστασή του στο IFC (DefaultValue, ήδη 0..1 από τον έλεγχο της άρθρωσης). */
    proepilogi: () => thesi(arxikiThesi),
    /** Η κοινή θέση όλων· null όταν είναι σε διαφορετικές θέσεις. */
    timi: () => trexousa,
    /** Η θέση που έχει τώρα ένα στοιχείο (0 πριν από κάθε κίνηση). */
    timiTou: a => theseis.get(a) ?? 0,
  };
}

/**
 * Χρονική μετάβαση μιας τιμής 0..1 (καθαρή λογική, χωρίς DOM): στοχος(t) αλλάζει τον στόχο, vima(tora) προχωρά ένα καρέ.
 * Η καμπύλη είναι ease-in-out (smoothstep) πάνω στη διαδρομή από την αφετηρία ως τον στόχο.
 */
export function metavasi({ efarmose, diarkeia = DIARKEIA_MS, arxi = 0, kareMs = KARE_MS, megistoBimaMs = MEGISTO_BIMA_MS } = {}) {
  let apo = arxi, pros = arxi, proodos = 1, teleftaio = null, timi = arxi;
  const set = v => { timi = v; if (typeof efarmose === 'function') efarmose(v); return v; };
  return {
    get timi() { return timi; },
    get telikos() { return pros; },
    get kineitai() { return proodos < 1; },
    /** Νέος στόχος· ξεκινά από την τρέχουσα θέση (και στη μέση μιας κίνησης). amesa = χωρίς κίνηση. */
    stoxos(t, { amesa = false } = {}) {
      pros = Math.min(1, Math.max(0, Number(t) || 0));
      apo = timi; teleftaio = null;
      if (amesa || apo === pros) { proodos = 1; set(pros); return false; }
      proodos = 0; return true;
    },
    /** Ένα καρέ στον χρόνο `tora` (ms). true όσο κινείται. */
    vima(tora) {
      if (proodos >= 1) { teleftaio = null; return false; }
      const dt = teleftaio == null ? kareMs : Math.min(megistoBimaMs, Math.max(0, tora - teleftaio));
      teleftaio = tora;
      // η διάρκεια αφορά ολόκληρη τη διαδρομή 0→1· μισή διαδρομή = μισός χρόνος
      const mikos = Math.abs(pros - apo) || 1;
      proodos = Math.min(1, proodos + dt / (diarkeia * mikos));
      set(apo + (pros - apo) * omalo(proodos));
      return proodos < 1;
    },
  };
}

/**
 * Όλοι οι φορτωμένοι όροφοι του v3 μαζί (κουμπιά / ρυθμιστικό «Ρολά» στη σελίδα μελέτης και στο 3D του κτιρίου).
 * @param {object} o { THREE, v3, raf, meiomeni }: raf = requestAnimationFrame της σελίδας· meiomeni() = true όταν ο χρήστης
 *   ζητά μειωμένη κίνηση (prefers-reduced-motion). Χωρίς raf η αλλαγή γίνεται αμέσως.
 */
export function skiastraOrofon(o) {
  return kinitaOrofon({ ...o, ftiaxe: skiastraIfc, apoArxiki: true });
}

/**
 * Γενική εκδοχή του skiastraOrofon: `ftiaxe({THREE, feats, meshes, rola})` = ο ελεγκτής ενός ορόφου (skiastraIfc, epiplaIfc …).
 * `apoArxiki`: κάθε στοιχείο ξεκινά από την αρχική θέση του IFC (arxikiThesi) και μένει εκεί ως την πρώτη εντολή του χρήστη. Ισχύει
 * στα ρολά και στα πατζούρια· τα έπιπλα ξεκινούν κλειστά.
 * Φίλτρο: `pros(t, {filtro})` / `thesiTimi(t, {filtro})` κινούν μόνο όσα περνούν το `filtro({orofos, feats, index, gid, arthrosi, …})`·
 * τα υπόλοιπα κρατούν τον προορισμό τους. Χωρίς φίλτρο: όλα, όπως πριν.
 */
export function kinitaOrofon({ THREE, v3, raf = null, meiomeni = () => false, diarkeia = DIARKEIA_MS, ftiaxe, apoArxiki = false }) {
  let ele = new WeakMap();     // rec → ελεγκτής (ο όροφος που ξεφορτώνεται δεν κρατιέται στη μνήμη)
  const orio = t => Math.min(1, Math.max(0, Number(t) || 0));
  let entoli = apoArxiki ? null : 0;   // η τελευταία εντολή του χρήστη για όλα· null = αρχική θέση
  const stoxoi = new Map();            // άρθρωση → προορισμός από εντολή με φίλτρο (υπερισχύει της `entoli`)
  let m = null, trexei = false;        // η τρέχουσα μετάβαση (0..1 της διαδρομής), και αν περιμένει καρέ
  const proorismos = a => (stoxoi.has(a) ? stoxoi.get(a) : entoli ?? arxikiThesi(a));
  const ola = () => {
    const FL = v3?.eswteriko?.FL; if (!FL) return [];
    const out = [];
    for (const rec of FL.values()) {
      if (!rec.meshes?.length || !rec.feats?.length) continue;
      if (!ele.has(rec)) { const c = ftiaxe({ THREE, feats: rec.feats, meshes: rec.meshes, rola: rec.rola }); ele.set(rec, c); if (c.kinita.some(k => proorismos(k.arthrosi))) c.thesi(proorismos); }
      out.push([rec, ele.get(rec)]);
    }
    return out;
  };
  const stoixeia = () => ola().flatMap(([rec, c]) => c.kinita.map(k => ({ rec, c, k })));
  const perna = (filtro, rec, k) => !!filtro({ orofos: rec.id, feats: rec.feats, ...k });
  /** Η κοινή τιμή όλων των στοιχείων· null όταν διαφέρουν, `keno` όταν δεν υπάρχει κανένα. */
  const koini = (times, keno) => { const s = new Set(times); return s.size > 1 ? null : (s.size ? [...s][0] : keno); };
  const kare = tora => { if (m?.vima(tora)) raf(kare); else trexei = false; };

  /** Νέος προορισμός (αριθμός, ή null = αρχική θέση): κάθε στοιχείο ξεκινά από εκεί που βρίσκεται, και στη μέση μιας κίνησης. */
  function pigaine(nea, amesa, filtro = null) {
    if (typeof filtro === 'function') { for (const { rec, k } of stoixeia()) if (perna(filtro, rec, k)) stoxoi.set(k.arthrosi, nea); }
    else { entoli = nea; stoxoi.clear(); }
    const apo = new Map(stoixeia().map(({ c, k }) => [k.arthrosi, c.timiTou(k.arthrosi)]));
    const mikos = Math.max(0, ...[...apo].map(([a, t]) => Math.abs(proorismos(a) - t)));
    // Ενδιάμεσο καρέ (η μετάβαση κινείται ακόμη): φθηνά όρια πλέγματος· τελευταίο καρέ ή άμεση αλλαγή: ακριβή.
    // Όροφος που φορτώθηκε στη μέση της κίνησης δεν έχει αφετηρία: είναι ήδη στον προορισμό.
    const efarmose = p => {
      const thesi = a => { const t = proorismos(a), x = apo.get(a) ?? t; return p >= 1 ? t : x + (t - x) * p; };
      for (const [, c] of ola()) c.thesi(thesi, { akrives: p >= 1 });
      v3?.sxediase?.();
    };
    // Η διάρκεια αφορά ολόκληρη τη διαδρομή 0→1· μισή διαδρομή = μισός χρόνος.
    m = metavasi({ efarmose, diarkeia: diarkeia * mikos });
    if (!m.stoxos(1, { amesa: amesa || !mikos }) || trexei) return;
    trexei = true; raf(kare);
  }
  const xorisKinisi = () => typeof raf !== 'function' || !!meiomeni();   // μειωμένη κίνηση ή χωρίς raf: αμέσως
  const evros = times => (times.length ? { min: Math.min(...times), max: Math.max(...times), mesi: times.reduce((s, t) => s + t, 0) / times.length } : null);
  const arxikes = () => stoixeia().map(({ k }) => arxikiThesi(k.arthrosi));

  return {
    /** Αμέσως στη θέση t (0..1). Επιστρέφει τα GlobalId που κινήθηκαν. */
    thesiTimi(t, { filtro } = {}) {
      pigaine(orio(t), true, filtro);
      return stoixeia().map(({ k }) => k.gid);
    },
    /** Ομαλά προς τη θέση t (κουμπιά 0 / 50 / 100 %, ρυθμιστικό). */
    pros(t, { filtro } = {}) { pigaine(orio(t), xorisKinisi(), filtro); },
    /** Ομαλά πίσω στην αρχική θέση του IFC· μόνο όπου τα στοιχεία ξεκινούν από αυτήν. */
    ...(apoArxiki && {
      arxiki() { pigaine(null, xorisKinisi()); },
      stinArxiki: () => entoli === null && !stoxoi.size,
      /** Υπάρχει αρχική θέση διαφορετική από το κλειστό; Αλλιώς η επιστροφή είναι ίδια με το 0 %. */
      exeiArxiki: () => arxikes().some(t => t > 0),
    }),
    /** Νέος όροφος φορτώθηκε: παίρνει αμέσως την εντολή του χρήστη, ή χωρίς εντολή την αρχική του θέση. */
    metaXtisimo() {
      const l = ola();
      if (!m?.kineitai) for (const [, c] of l) c.thesi(proorismos);
      v3?.sxediase?.();
    },
    /** Η κοινή τρέχουσα θέση, και η κοινή θέση προορισμού· null όταν διαφέρουν από στοιχείο σε στοιχείο. */
    timi: () => koini(stoixeia().map(({ c, k }) => c.timiTou(k.arthrosi)), entoli ?? 0),
    stoxos: () => (stoxoi.size ? koini(stoixeia().map(({ k }) => proorismos(k.arthrosi)), entoli ?? 0) : entoli ?? koini(arxikes(), 0)),
    /** { min, max, mesi } των θέσεων προορισμού· null χωρίς στοιχεία. */
    evros: () => evros(stoixeia().map(({ k }) => proorismos(k.arthrosi))),
    kineitai: () => !!m?.kineitai,
    /** Στοιχεία που δεν κινούνται: { orofos, gid, onoma, logos } */
    choris: () => ola().flatMap(([rec, c]) => c.choris.map(x => ({ orofos: rec.id, ...x }))),
    plithos: () => ola().reduce((s, [, c]) => s + c.kinita.length, 0),
    /** Υπάρχει κινητό που περνά το φίλτρο; (π.χ. για να φανεί ή όχι μια επιλογή) */
    exei: filtro => stoixeia().some(({ rec, k }) => perna(filtro, rec, k)),
    /** Οι ελεγκτές φτιάχνονται ξανά στο επόμενο κάλεσμα (π.χ. άλλη λειτουργία)· οι εντολές ξεχνιούνται. Πρώτα κλείσε ό,τι κινήθηκε. */
    ksanaFtiaxe() { ele = new WeakMap(); stoxoi.clear(); entoli = apoArxiki ? null : 0; m = null; },
  };
}
