// 3D-ΚΟΥΦ-ΦΥΛ-01 (μέρος β): τα ανοιγόμενα φύλλα του IFC (IfcMember «ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ» / «…_ΔΕΞΙ») ανοίγουν
// γύρω από τον άξονα των μεντεσέδων τους, με γωνία σε μοίρες ως παράμετρο (αργότερα θα την καθορίζει το Pset του μοντέλου).
// Μία πηγή αλήθειας (Κ-099): τα φύλλα, οι μεντεσέδες και τα GlobalId ΜΟΝΟ από τα features του IFC (το GLB)· τίποτα χειροποίητο.
//
// Άξονας: οι μεντεσέδες του IFC είναι IfcDiscreteAccessory «ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ» / «ΜΕΝΤΕΣΕΣ_ΚΑΤΩ» (ένας πάνω κι ένας κάτω ανά φύλλο).
// Ο μεντεσές ανήκει στο φύλλο όταν το κουτί του (bb) αγγίζει το κουτί του φύλλου· ο άξονας περνά από τα κέντρα του πάνω
// και του κάτω μεντεσέ. Φύλλο χωρίς δύο μεντεσέδες ΔΕΝ κινείται (ούτε μαντεύεται πλευρά): μένει στη λίστα `choris` της αναφοράς.
// Μετακινούνται οι κορυφές του ίδιου του στοιχείου (ίδιο πλέγμα, ίδιο GlobalId, ίδια επιλογή/χρώμα), από τα αρχικά τους
// (η θέση «κλειστό» φυλάσσεται μία φορά· η σκίαση είναι flat, χωρίς κάθετους) — άρα το κλείσιμο επαναφέρει ακριβώς το μοντέλο και δεν συσσωρεύεται σφάλμα.
// ΚΙΝ-02 (ADR-0014): το module είναι πλέον ΛΕΠΤΟΣ ΠΡΟΣΑΡΜΟΓΕΑΣ πάνω στο arthroseis.js (vresFylla → apoAxonaMentesedon →
// elegktisKinisis)· η περιστροφή και η κίνηση των κορυφών ζουν ΜΟΝΟ εκεί. Εδώ μένει η αναγνώριση φύλλων / μεντεσέδων από τα features.

// ΚΟΥΦ-ΦΟΡΑ-02: η φορά ανοίγματος, με σειρά προτεραιότητας (μία πηγή αλήθειας, Κ-099):
//   1. το πεδίο `fora: [x, y, z]` του feature (ρητό, από το IFC· μοναδιαίο, κόσμος, Y πάνω): το φύλλο ανοίγει προς αυτό·
//   2. η όψη των μεντεσέδων (foraApoMentesedes: γεωμετρία του IFC, σωστή και στα καθρεφτισμένα δίφυλλα)·
//   3. τίποτα από τα δύο (ή fora σχεδόν κάθετο στην κίνηση και μεντεσέδες στο μέσο του πάχους): κλειστό, στο `choris` με λόγο.
// Καμία σταθερή προεπιλογή «+1».

// ΚΙΝ-07 (εισιτήριο 723, ADR-0014): το ίδιο κουμπί κινεί και πόρτες / παράθυρα (εσωτερικές, συρόμενες, πόρτες φρεατίου
// ανελκυστήρα) και κάθε μέρος τους με άρθρωση, με τη σειρά πηγών του arthroseis.js: 1. `arth` (Pset PAGONIS_Arthrosi) ·
// 2. OperationType + πλαίσιο (protypaApoOperationType) · 3. μεντεσέδες (vresFylla). Η πρώτη πηγή που υπάρχει κερδίζει: φύλλο με
// `arth` ΔΕΝ ξανακινείται από τους μεντεσέδες. Τα σκίαστρα (κουμπί «Ρολά»), τα έπιπλα (κουμπί «Έπιπλα») και ο θάλαμος του
// ανελκυστήρα με τα μέρη του έχουν δικό τους ελεγκτή και δεν τα πιάνει αυτό το module (ποτέ δύο ελεγκτές στις ίδιες κορυφές).
// Πόρτα χωρίς καμία πηγή ⇒ λίστα «δεν κινούνται» με λόγο. Παράθυρο χωρίς πηγή (ή με PartitioningType αντί για OperationType: διάταξη φύλλων, όχι κίνηση) ΔΕΝ μπαίνει στη λίστα: τα φύλλα του
// αναφέρονται ένα ένα (vresFylla), και τα σταθερά (FIXEDCASEMENT κ.λπ.) δεν έχουν τίποτα να κινήσουν.

import { apoAxonaMentesedon, elegktisKinisis, KLASEIS_EPIPLON, PROTYPA_POREIAS, peristrofiSimeiou, protypaApoOperationType, proshmoProsFora } from './arthroseis.js';
import { einaiSkiastro, kinitaIfc, kinitaOrofon, orfaniSkiastrou, vresKinita } from './skiastra_ifc.js';
import { einaiAnelkystiras } from './anelkystiras.js';

export const GWNIA_ANOIGMATOS = 90;       // μοίρες, προεπιλογή (αργότερα: από το Pset)
/** Κάτω από αυτό το |συνημίτονο| ανάμεσα στην κίνηση του ελεύθερου άκρου και στο fora, η φορά θεωρείται άγνωστη. */
export const ELAXISTO_FORAS = 0.2;
export const LOGOS_XORIS_FORA = 'χωρίς φορά ανοίγματος (ούτε fora στο IFC ούτε πλευρά από τους μεντεσέδες)';
const ANOXI_AGGIGMATOS = 0.03;            // μ.: πόσο μπορούν να απέχουν τα κουτιά φύλλου–μεντεσέ και να θεωρούνται «δίπλα»

const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const onomaToy = f => String(f?.n || '');

/** Φύλλο: IfcMember με όνομα «ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ[_ΔΕΞΙ][_α/α]». */
export const einaiFyllo = f => klasiToy(f) === 'IfcMember' && /^ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ(_|\.|$)/.test(onomaToy(f));
/** Μεντεσές: IfcDiscreteAccessory «ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ» ή «ΜΕΝΤΕΣΕΣ_ΚΑΤΩ». */
export const einaiMentesas = f => klasiToy(f) === 'IfcDiscreteAccessory' && /^ΜΕΝΤΕΣΕΣ_(ΕΠΑΝΩ|ΚΑΤΩ)(_|\.|$)/.test(onomaToy(f));

const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);
const kentro = bb => [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2];
const aggizoun = (a, b, e = ANOXI_AGGIGMATOS) => a[0] <= b[3] + e && b[0] <= a[3] + e && a[1] <= b[4] + e && b[1] <= a[4] + e && a[2] <= b[5] + e && b[2] <= a[5] + e;

/** Υαλοπίνακας: IfcPlate (π.χ. «ΣΥΣΤΗΜΑ_ΤΖΑΜΙΩΝ»), το glazing του panel κατά το IFC4. */
export const einaiTzami = f => klasiToy(f) === 'IfcPlate';
const mesa = (a, b, e = ANOXI_AGGIGMATOS) => a[0] >= b[0] - e && a[1] >= b[1] - e && a[2] >= b[2] - e && a[3] <= b[3] + e && a[4] <= b[4] + e && a[5] <= b[5] + e;

/** Κάτω από αυτή την απόσταση (μ.) οι μεντεσέδες θεωρούνται στο μέσο του πάχους του φύλλου: δεν δείχνουν πλευρά. Χωρίς πηγή. */
const ANOXI_PLEYRAS = 0.002;

/**
 * ΚΙΝ-02 (μπαλκονόπορτες): η φορά (+1 / −1 της apoAxonaMentesedon) με την οποία το φύλλο ανοίγει ΠΡΟΣ την πλευρά των
 * μεντεσέδων του. Ο μεντεσές (το «κότσι») προεξέχει στην όψη προς την οποία ανοίγει το φύλλο· στο IFC τα δύο φύλλα ενός
 * δίφυλλου έχουν μεντεσέδες στους απέναντι ορθοστάτες και στην ΙΔΙΑ όψη, άρα έτσι ανοίγουν και τα δύο προς τα ίδια (μέσα).
 * Πριν όλα τα φύλλα γύριζαν με την ίδια φορά γύρω από τον άξονά τους: σε δίφυλλο το ένα άνοιγε μέσα και το άλλο έξω.
 * Πάχος φύλλου = η οριζόντια διάσταση του κουτιού του που είναι σαφώς μικρότερη (κούφωμα παράλληλο στους άξονες του κόσμου).
 * Το πρόσημο βγαίνει από την κοινή proshmoProsFora (arthroseis.js): άξονας d, μοχλός = από τον άξονα προς το σώμα του φύλλου,
 * «fora» = η όψη των μεντεσέδων κατά το πάχος. Χωρίς πλευρά (μεντεσέδες στο μέσο του πάχους ή λοξό κουτί) ⇒ 0: καμία εικασία,
 * το φύλλο μένει κλειστό και πάει στο choris.
 * `kouties` (προαιρετικό): τα κουτιά των δύο μεντεσέδων· με αυτά η πλευρά είναι εκείνη όπου ο μεντεσές βγαίνει ΕΞΩ
 * από την όψη του φύλλου (αυστηρό κριτήριο)· αν κανένα δεν βγαίνει (μεντεσέδες μέσα στο πάχος), όπου ο άξονας είναι έκκεντρος.
 * @returns {1|-1|0}  proshmoMentesedon
 */
export function foraApoMentesedes(bb, { p0, p1 }, kouties = []) {
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const kath = [0, 1, 2].reduce((a, i) => (Math.abs(d[i]) > Math.abs(d[a]) ? i : a), 0);
  const [a, b] = [0, 1, 2].filter(i => i !== kath);
  const ek = i => bb[i + 3] - bb[i];
  const [paxos, platos] = ek(a) <= ek(b) ? [a, b] : [b, a];
  if (!(ek(paxos) < 0.5 * ek(platos))) return 0;
  const c = kentro(bb);
  let s = (p0[paxos] + p1[paxos]) / 2 - c[paxos];              // πού βρίσκονται οι μεντεσέδες ως προς το μέσο του πάχους
  if (kouties.length) {                                       // αυστηρό κριτήριο: το κουτί του μεντεσέ βγαίνει έξω από την όψη
    const eksw = kouties.map(k => (k[paxos + 3] > bb[paxos + 3] + ANOXI_PLEYRAS ? 1 : 0) - (k[paxos] < bb[paxos] - ANOXI_PLEYRAS ? 1 : 0));
    const t = eksw.reduce((x, y) => x + y, 0);
    // ΦΥΛ-ΚΟΥΤΙΑ-01: στο GLB του έργου οι μεντεσέδες είναι ΜΕΣΑ στο πάχος (προεξέχουν μόνο κατά το πλάτος)· τότε το αυστηρό
    // κριτήριο δεν λέει τίποτα και αποφασίζει ο έκκεντρος άξονας. Στο μέσο του πάχους μένει 0 (καμία εικασία).
    if (t) s = t > 0 ? 1 : -1;
  }
  const w = Math.sign(c[platos] - (p0[platos] + p1[platos]) / 2); // από τον άξονα προς το σώμα του φύλλου
  if (Math.abs(s) < ANOXI_PLEYRAS || !w) return 0;
  const moxlos = [0, 0, 0]; moxlos[platos] = w;
  const opsi = [0, 0, 0]; opsi[paxos] = Math.sign(s);
  return proshmoProsFora(d, moxlos, opsi);
}

/**
 * Από τα features ενός ορόφου: τα φύλλα με τον άξονά τους.
 * ΦΥΛ-ΣΦΑΛΜΑ-01 (απόφαση Γιώργου 24/12): ανοίγει το ΠΡΑΓΜΑΤΙΚΟ φύλλο του κουφώματος, δηλαδή το προφίλ (IfcMember) ΜΑΖΙ με
 * τον υαλοπίνακά του: τα IfcPlate του ίδιου κουφώματος (ίδιος `goneas`) που βρίσκονται μέσα στο κουτί του φύλλου (`meli`).
 * Πριν γύριζε μόνο το ανθρακί προφίλ και το τζάμι έμενε στο τελάρο. Τίποτα δεν φτιάχνεται από κώδικα· ό,τι λείπει από το GLB μένει κλειστό. Άξονας = {p0: κάτω μεντεσές, p1: πάνω μεντεσές} (κέντρα, κόσμος).
 * @returns {{fylla: {index, gid, onoma, axonas: {p0, p1}, kentro: number[], meli: number[], mentesedes: number[], fora: number[]|null, proshmoMentesedon: 1|-1|0}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresFylla(feats) {
  const mentesedes = [];
  feats.forEach((f, index) => { if (einaiMentesas(f) && bbValid(f.bb)) mentesedes.push({ index, bb: f.bb, c: kentro(f.bb), pano: /ΕΠΑΝΩ/.test(f.n) }); });
  const tzamia = [];
  feats.forEach((f, index) => { if (einaiTzami(f) && f.goneas && bbValid(f.bb)) tzamia.push({ index, f }); });
  const tzamiaTou = fyllo => tzamia.filter(t => t.f.goneas === fyllo.goneas && mesa(t.f.bb, fyllo.bb)).map(t => t.index);
  const fylla = [], choris = [];
  feats.forEach((f, index) => {
    if (!einaiFyllo(f)) return;
    const gid = Array.isArray(f.gid) ? f.gid[0] : f.gid;
    if (!bbValid(f.bb)) { choris.push({ index, gid, onoma: f.n, logos: 'χωρίς κουτί' }); return; }
    const diplana = mentesedes.filter(m => aggizoun(f.bb, m.bb));
    const pano = diplana.filter(m => m.pano), kato = diplana.filter(m => !m.pano);
    if (pano.length !== 1 || kato.length !== 1) { choris.push({ index, gid, onoma: f.n, logos: diplana.length ? `μεντεσέδες πάνω ${pano.length}, κάτω ${kato.length}` : 'χωρίς μεντεσέδες' }); return; }
    const axonas = { p0: kato[0].c, p1: pano[0].c };
    const fora = Array.isArray(f.fora) && f.fora.length === 3 && f.fora.every(Number.isFinite) ? [...f.fora] : null;   // [x,y,z] του IFC
    fylla.push({ index, gid, onoma: f.n, axonas, kentro: kentro(f.bb), fora, meli: tzamiaTou(f), mentesedes: [kato[0].index, pano[0].index], proshmoMentesedon: foraApoMentesedes(f.bb, axonas, [kato[0].bb, pano[0].bb]) });
  });
  return { fylla, choris };
}

/**
 * Περιστροφή σημείου γύρω από άξονα (Rodrigues), δεξιόστροφα ως προς την κατεύθυνση p0→p1. Επιστρέφει νέο [x,y,z].
 */
export function peristrofi(p, axonas, rad) {
  const d = [axonas.p1[0] - axonas.p0[0], axonas.p1[1] - axonas.p0[1], axonas.p1[2] - axonas.p0[2]];
  const m = Math.hypot(...d);
  return peristrofiSimeiou(p, axonas.p0, [d[0] / m, d[1] / m, d[2] / m], rad);
}

/**
 * Πρόσημο ανοίγματος ενός φύλλου προς το `fora` [x,y,z] του IFC (κοινός τύπος του arthroseis.js): μοχλός = από τον άξονα προς το
 * κέντρο του φύλλου, κάθετα στον άξονα. → +1 / −1, ή 0 (χωρίς fora / σχεδόν κάθετο).
 */
export function proshmoFyllou({ axonas, kentro: c, fora }) {
  if (!fora || !c) return 0;
  const k = [0, 1, 2].map(i => axonas.p1[i] - axonas.p0[i]);
  const kk = k[0] * k[0] + k[1] * k[1] + k[2] * k[2];
  if (!(kk > 0)) return 0;
  const v = [0, 1, 2].map(i => c[i] - axonas.p0[i]);
  const t = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) / kk;
  const moxlos = [0, 1, 2].map(i => v[i] - t * k[i]);
  return proshmoProsFora(k, moxlos, fora, { elaxisto: ELAXISTO_FORAS });
}

/**
 * Η πηγή της φοράς ενός φύλλου (σειρά: fora του IFC → όψη μεντεσέδων). → { proshmo: 1|-1, pigiForas: 'ifc'|'mentesedes', diafonia } ή null.
 * `diafonia` = το fora του IFC και οι μεντεσέδες δείχνουν αντίθετα (κερδίζει το IFC· η fyllaIfc το γράφει στο log).
 */
export function foraFyllou(l) {
  const p = proshmoFyllou(l), m = l?.proshmoMentesedon;
  const apoMentesedes = m === 1 || m === -1 ? m : 0;
  if (p) return { proshmo: p, pigiForas: 'ifc', diafonia: !!apoMentesedes && apoMentesedes !== p };
  if (apoMentesedes) return { proshmo: apoMentesedes, pigiForas: 'mentesedes', diafonia: false };
  return null;
}

// ─── ΚΙΝ-07: πόρτες και παράθυρα με άρθρωση (πηγές 1 και 2) ───────────────────────────────────────────────────────────

const KLASEIS_KOUFOMATON = new Set(['IfcDoor', 'IfcDoorStandardCase', 'IfcWindow', 'IfcWindowStandardCase']);
/** Κούφωμα (γονέας κινητών φύλλων): IfcDoor / IfcWindow (και τα *StandardCase του IFC4). */
export const einaiKoufoma = f => KLASEIS_KOUFOMATON.has(klasiToy(f));
// η λίστα κλάσεων επίπλων είναι κοινή με το epipla_ifc.js (ζει στο arthroseis.js, που δεν εισάγει κανένα από τα δύο)
const einaiEpiploKlasi = f => KLASEIS_EPIPLON.includes(klasiToy(f));
const einaiPorta = f => /^IfcDoor/.test(klasiToy(f));
const gidToy = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);
export const LOGOS_PORTA_XORIS_PIGI = 'πόρτα χωρίς πηγή άρθρωσης στο IFC (ούτε Pset PAGONIS_Arthrosi, ούτε OperationType με πλαίσιο, ούτε μεντεσέδες)';
export const LOGOS_POLLA_FYLLA = 'το OperationType δίνει περισσότερα από ένα φύλλα αλλά το GLB έχει ένα στοιχείο: χρειάζεται χωριστό φύλλο ανά άρθρωση';
const XORIS_ARTH = '\u0000χωρίς-arth';   // εσωτερικό σημάδι του vresKinita: ο γονέας δεν έχει `arth` → δοκιμάζονται οι πηγές 2 και 3

/**
 * Από τα features ενός ορόφου: τα κινητά πορτών / παραθύρων από τις πηγές 1 (`arth`) και 2 (OperationType + πλαίσιο), και όσες
 * πόρτες δεν κινούνται (με λόγο). `fylla` = τα φύλλα των μεντεσέδων (πηγή 3) που ΘΑ κινηθούν: κούφωμα που τα περιέχει δεν αναφέρεται.
 * `leitourgia` = 'ANOIGMA' (προεπιλογή) ή 'ANAKLISI': στην ανάκλιση κινείται μόνο η άρθρωση που τη δηλώνει (Mode του `arth`, ή
 * το πρότυπο TILTANDTURN*)· όσα δεν τη δηλώνουν μένουν ακίνητα. Η λίστα `choris` έχει νόημα μόνο στο άνοιγμα.
 * @returns {{kinita: {index, gid, onoma, arthrosi, pigi}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresArthromena(feats, { fylla = [], leitourgia = 'ANOIGMA' } = {}) {
  const anaklisi = leitourgia === 'ANAKLISI';
  const tis = a => String(a?.leitourgia || '').toUpperCase() === 'ANAKLISI';
  const anelkystires = new Set(feats.filter(einaiAnelkystiras).map(gidToy).filter(Boolean));
  const epipla = feats.filter(einaiEpiploKlasi);
  const gidEpiplon = new Set(epipla.map(gidToy).filter(Boolean));
  const pgToy = f => (Array.isArray(f?.arth) ? f.arth[0] : f?.arth)?.ParentGlobalId;
  // Ό,τι ανήκει σε άλλον ελεγκτή γίνεται κενό (ίδιοι δείκτες): σκίαστρα και τα μέρη τους, θάλαμος ανελκυστήρα και τα μέρη του,
  // έπιπλα και τα μέρη τους (ντουλάπια, συρτάρια: κουμπί «Έπιπλα», epipla_ifc.js — ίδιος κανόνας γονέα με εκείνο).
  const allou = f => einaiSkiastro(f) || einaiAnelkystiras(f) || anelkystires.has(f?.goneas)
    || einaiEpiploKlasi(f) || gidEpiplon.has(pgToy(f)) || gidEpiplon.has(f?.goneas)
    || (f?.arth && !pgToy(f) && bbValid(f.bb) && epipla.some(e => bbValid(e.bb) && mesa(f.bb, e.bb)))
    || (f?.arth && !pgToy(f) && !einaiKoufoma(f) && orfaniSkiastrou(f, feats));
  const dika = feats.map(f => (allou(f) ? {} : f));
  const { kinita, choris: ch1 } = vresKinita(dika, { einai: einaiKoufoma, xorisArthrosi: XORIS_ARTH, ...(anaklisi && { dialexe: l => l.find(tis) }) });
  const out = kinita.map(k => ({ index: k.index, gid: k.gid, onoma: k.onoma, arthrosi: k.arthrosi, pigi: 'arth' }));
  const choris = ch1.filter(x => x.logos !== XORIS_ARTH);
  const kalyptetai = f => fylla.some(l => (l.goneas && l.goneas === gidToy(f)) || (bbValid(f.bb) && bbValid(l.bb) && mesa(l.bb, f.bb)));
  for (const { index } of ch1.filter(x => x.logos === XORIS_ARTH)) {
    const f = feats[index], gid = gidToy(f);
    // Κούφωμα με φύλλα-παιδιά από μεντεσέδες (πηγή 3): κινούνται τα φύλλα με τον δικό τους άξονα· το OperationType ΔΕΝ
    // εφαρμόζεται στο κούφωμα (αλλιώς το πλαίσιο κινείται με την πηγή 2 και το φύλλο ξανά με την πηγή 3: διπλή κίνηση).
    if (kalyptetai(f)) continue;
    // Παράθυρο με τιμή που δεν είναι πρότυπο κίνησης (π.χ. PartitioningType: SINGLE_PANEL, DOUBLE_PANEL_VERTICAL — περιγράφει τη
    // διάταξη των φύλλων, όχι κίνηση) = παράθυρο ΧΩΡΙΣ πηγή: δεν μπαίνει στη λίστα, τα φύλλα του αναφέρονται από τους μεντεσέδες.
    // Η πόρτα με άγνωστο OperationType μένει στη λίστα με λόγο.
    const gnostoProtypo = Object.hasOwn(PROTYPA_POREIAS, String(f.operationType || '').toUpperCase());   // όχι `in`: κανένα κλειδί του prototype
    if (f.operationType && !gnostoProtypo && !einaiPorta(f)) continue;
    if (f.operationType) {                               // πηγή 2
      const r = protypaApoOperationType(f.operationType, f.plaisio, { gid, leitourgia });
      // στην ανάκλιση μόνο τα πρότυπα που τη δηλώνουν (τα πρότυπα χωρίς λειτουργία είναι ανοίγματα)
      const kales = r.filter(x => x.ok && (!anaklisi || tis(x.arthrosi)));
      if (anaklisi) { if (kales.length === 1) out.push({ index, gid, onoma: f.n, arthrosi: kales[0].arthrosi, pigi: 'operationType' }); continue; }
      if (!r.length) continue;                           // σταθερό (FIXEDCASEMENT, NOTDEFINED …): τίποτα να κινηθεί
      if (kales.length === 1) { out.push({ index, gid, onoma: f.n, arthrosi: kales[0].arthrosi, pigi: 'operationType' }); continue; }
      choris.push({ index, gid, onoma: f.n, logos: kales.length ? LOGOS_POLLA_FYLLA : r.find(x => !x.ok).logos });
      continue;
    }
    if (!einaiPorta(f)) continue;                        // παράθυρο χωρίς πηγή: αναφέρονται τα φύλλα του (vresFylla)
    choris.push({ index, gid, onoma: f.n, logos: LOGOS_PORTA_XORIS_PIGI });
  }
  return { kinita: out, choris };
}

/** Όριο της άρθρωσης που φτιάχνει ο προσαρμογέας (μοίρες): η `thesi(moires)` δέχεται οποιαδήποτε γωνία ως το όριο. */
const ORIO_MOIRON = 180;

/**
 * Ο ελεγκτής των φύλλων ενός ορόφου (προσαρμογέας πάνω στο arthroseis.js).
 * @param {object} o  { THREE, feats, meshes }: meshes = τα πλέγματα του ορόφου (με attribute `fid` ή `_feature_id_0`).
 * @returns {{ fylla, choris, thesi(moires, {kateythynsi}?): {gid, gwnia}[], gwnia: () => number, anoikta: () => boolean }}
 *   Θετική γωνία = προς το fora του IFC ή, χωρίς αυτό, προς την όψη των μεντεσέδων (`pigiForas` σε κάθε φύλλο).
 *   `kateythynsi` (−1 / +1) είναι ΣΧΕΤΙΚΗ: αντιστρέφει τη φορά κάθε φύλλου ως προς τη δική του πηγή, όχι μια απόλυτη φορά στον κόσμο.
 */
export function fyllaIfc({ THREE, feats, meshes }) {
  const vf = vresFylla(feats);
  // ΚΙΝ-07: πρώτα οι πηγές 1–2· ό,τι κινούν δεν το ξανακινούν οι μεντεσέδες (ούτε αναφέρεται ως «χωρίς μεντεσέδες»)
  const arth = vresArthromena(feats, { fylla: vf.fylla.map(l => ({ goneas: feats[l.index]?.goneas, bb: feats[l.index]?.bb })) });
  const apoArth = new Set(arth.kinita.map(k => k.index));
  const oleta = vf.fylla.filter(l => !apoArth.has(l.index));
  const choris = [...vf.choris.filter(x => !apoArth.has(x.index)), ...arth.choris];
  const fylla = [];
  for (const l of oleta) {
    const f = foraFyllou(l);
    if (f?.diafonia) console.warn(`[fylla] ${l.onoma}: το fora του IFC και η όψη των μεντεσέδων διαφωνούν· ανοίγει προς το fora του IFC`);
    if (f) fylla.push({ ...l, ...f });
    else choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: LOGOS_XORIS_FORA });
  }
  // Δύο αρθρώσεις ανά φύλλο (φορά +1 / −1, όριο 0..ORIO_MOIRON μοίρες)· η τιμή 0..1 = |γωνία| / ORIO_MOIRON.
  const kinita = [];
  for (const l of fylla) {
    for (const fora of [1, -1]) {
      // `proshmo` = η απόλυτη φορά γύρω από τον άξονα για θετική γωνία (από το fora του IFC ή από την όψη των μεντεσέδων)
      const r = apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: ORIO_MOIRON, fora: fora * l.proshmo });
      if (r.ok) for (const index of [l.index, ...(l.meli || [])]) kinita.push({ index, fora, arthrosi: r.arthrosi });
      else if (fora === 1) choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: r.logos });
    }
  }
  const kinisi = elegktisKinisis({ THREE, meshes, kinita });
  // ΚΙΝ-07: δεύτερος ελεγκτής για τις αρθρώσεις των πηγών 1–2 (δικά τους όρια και φορά· 90° του κουμπιού = τέρμα ανοιχτό).
  // Δύο καταχωρίσεις ανά κινητό, όπως στους μεντεσέδες: fora +1 = προς τη δική του πηγή, fora −1 = αντίστροφα. Μόνο η περιστροφή
  // αντιστρέφεται (καθρέφτης των ορίων)· η ολίσθηση / το τύλιγμα δεν έχουν αρνητικό όριο και κινούνται πάντα προς τη δική τους φορά.
  const anaPrixi = a => a.typos === 'peristrofi' ? { ...a, oria: { kato: -a.oria.pano, pano: -a.oria.kato } } : a;
  const kinisiArth = elegktisKinisis({ THREE, meshes, kinita: arth.kinita.flatMap(k => [{ index: k.index, fora: 1, arthrosi: k.arthrosi }, { index: k.index, fora: -1, arthrosi: anaPrixi(k.arthrosi) }]) });
  const arthromena = arth.kinita.filter(k => kinisiArth.exeiPlegma(k.index));
  for (const k of arth.kinita) if (!kinisiArth.exeiPlegma(k.index)) choris.push({ index: k.index, gid: k.gid, onoma: k.onoma, logos: 'άρθρωση στο IFC αλλά χωρίς πλέγμα στο GLB' });
  let trexousa = 0;

  function thesi(moires, { kateythynsi = 1 } = {}) {
    const g = Number(moires) || 0;
    const fora = (g < 0 ? -1 : 1) * (kateythynsi < 0 ? -1 : 1);
    const k = kinisi.thesi(Math.min(Math.abs(g), ORIO_MOIRON) / ORIO_MOIRON, { filtro: x => x.fora === fora });
    trexousa = g;
    const eidi = new Set();   // ένα αποτέλεσμα ανά φύλλο (προφίλ + τζάμι κινούνται με την ίδια άρθρωση)
    const apoMentesedes = k.filter(x => !eidi.has(x.gid) && eidi.add(x.gid) && kinisi.exeiPlegma(kinita.find(y => y.arthrosi.gid === x.gid).index)).map(x => ({ gid: x.gid, gwnia: fora * Math.abs(g) }));
    kinisiArth.thesi(Math.min(Math.abs(g), GWNIA_ANOIGMATOS) / GWNIA_ANOIGMATOS, { filtro: x => x.fora === fora });
    // gwnia = η γωνία προς την οποία κινήθηκε πράγματι, πρόσημο = φορά: fora·|g| για τους μεντεσέδες και την περιστροφή
    // (αρνητική γωνία ή kateythynsi −1 ⇒ αρνητική· και τα δύο μαζί ⇒ θετική), ενώ ό,τι δεν αντιστρέφεται (ολίσθηση, τύλιγμα)
    // κινείται προς τη δική του φορά με |g|, ποτέ αρνητικό.
    return [...apoMentesedes, ...arthromena.map(x => ({ gid: x.gid, gwnia: x.arthrosi.typos === 'peristrofi' ? fora * Math.abs(g) : Math.abs(g) }))];
  }

  return { fylla, arthromena, choris, thesi, gwnia: () => trexousa, anoikta: () => trexousa !== 0 };
}

/**
 * Όλοι οι φορτωμένοι όροφοι του v3 μαζί (για το κουμπί «Άνοιγμα φύλλων» της σελίδας μελέτης και του 3D κτιρίου).
 * Οι ελεγκτές φτιάχνονται μία φορά ανά όροφο, όταν ο όροφος είναι έτοιμος· η `thesi(moires)` γυρίζει όλα τα φύλλα στη γωνία.
 * @param {object} o  { THREE, v3 }: v3 = το αντικείμενο του viewer (έχει eswteriko.FL).
 */
export function fyllaOrofon({ THREE, v3 }) {
  const ele = new WeakMap();   // rec → ελεγκτής (ο όροφος που ξεφορτώνεται δεν κρατιέται στη μνήμη)
  let trexousa = 0;
  const ola = () => {
    const FL = v3?.eswteriko?.FL; if (!FL) return [];
    const out = [];
    for (const rec of FL.values()) {
      if (!rec.meshes?.length || !rec.feats?.length) continue;
      if (!ele.has(rec)) { const c = fyllaIfc({ THREE, feats: rec.feats, meshes: rec.meshes }); if (trexousa) c.thesi(trexousa); ele.set(rec, c); }
      out.push([rec, ele.get(rec)]);
    }
    return out;
  };
  return {
    /** Ορίζει τη γωνία (μοίρες) και ζητά ξανασχεδίαση. Επιστρέφει τα GlobalId των φύλλων που κινήθηκαν. */
    thesi(moires, opts) {
      trexousa = Number(moires) || 0;
      const gids = [];
      for (const [, c] of ola()) for (const k of c.thesi(trexousa, opts)) gids.push(k.gid);
      v3?.sxediase?.();
      return gids;
    },
    /** Το ίδιο με τιμή 0..1 (κουμπί / ρυθμιστικό «Άνοιγμα φύλλων»): 0 = κλειστά, 1 = τέρμα ανοιχτά (GWNIA_ANOIGMATOS). */
    thesiTimi(timi, opts) { return this.thesi(GWNIA_ANOIGMATOS * Math.min(1, Math.max(0, Number(timi) || 0)), opts); },
    timi: () => trexousa / GWNIA_ANOIGMATOS,
    gwnia: () => trexousa,
    /** Φύλλα χωρίς άξονα (δεν κινούνται): { orofos, gid, onoma, logos } */
    choris: () => ola().flatMap(([rec, c]) => c.choris.map(x => ({ orofos: rec.id, ...x }))),
    plithos: () => ola().reduce((s, [, c]) => s + c.fylla.length + c.arthromena.length, 0),
  };
}

// ─── Φύλλα στο κοινό σύστημα κινήσεων (ίδιο με τα ρολά και τα έπιπλα: kinitaOrofon, kiniseis_ui.js) ─────────────────────────

/** Οι λειτουργίες της ομάδας «Φύλλα»: άνοιγμα (κάθε φύλλο με πηγή) και ανάκλιση (όσα τη δηλώνουν στο IFC). */
export const LEITOURGIES_FYLLON = Object.freeze(['ANOIGMA', 'ANAKLISI']);
const arthToy = f => (Array.isArray(f?.arth) ? f.arth : f?.arth ? [f.arth] : []);
const kefalaia = x => String(x || '').toUpperCase();

/**
 * Το κύριο φύλλο ενός κουφώματος, μόνο όταν το δηλώνουν τα δεδομένα: `kyrio: true` στο feature του φύλλου, ή `Kyrio: true` σε
 * άρθρωσή του (Pset PAGONIS_Arthrosi). Χωρίς δήλωση κανένα φύλλο δεν είναι κύριο: καμία εικασία από θέση ή πλάτος.
 */
export const dilonetaiKyrio = f => f?.kyrio === true || arthToy(f).some(a => a?.Kyrio === true);

/** Δηλώνει κάποιο στοιχείο ανάκλιση; (Mode ANAKLISI στο `arth`, ή OperationType TILTANDTURN*) */
export const exeiAnaklisi = feats => (feats || []).some(f => arthToy(f).some(a => kefalaia(a?.Mode ?? a?.leitourgia) === 'ANAKLISI')
  || kefalaia(f?.operationType).startsWith('TILTANDTURN'));

/**
 * Τα φύλλα ενός ορόφου στο σχήμα του kinitaIfc (μία άρθρωση ανά φύλλο, τιμή 0..1 = κλειστό..τέρμα).
 * Πηγές με τη σειρά: `arth` → OperationType με πλαίσιο → μεντεσέδες (άρθρωση GWNIA_ANOIGMATOS μοιρών προς τη φορά του φύλλου).
 * Φύλλο χωρίς φορά δεν ανοίγει στην τύχη: πάει στο «Χωρίς πηγή». Η λίστα `choris` είναι πάντα του ανοίγματος.
 * Κάθε κινητό έχει `kyrio` (dilonetaiKyrio).
 */
export function fyllaKinita({ THREE, feats, meshes, leitourgia = 'ANOIGMA' }) {
  const vf = vresFylla(feats);
  const fyllaMentesedon = vf.fylla.map(l => ({ goneas: feats[l.index]?.goneas, bb: feats[l.index]?.bb }));
  const anoigma = vresArthromena(feats, { fylla: fyllaMentesedon });
  const apoArth = new Set(anoigma.kinita.map(k => k.index));
  const choris = [...vf.choris.filter(x => !apoArth.has(x.index)), ...anoigma.choris];
  const anaklisi = leitourgia === 'ANAKLISI';
  const kinita = (anaklisi ? vresArthromena(feats, { fylla: fyllaMentesedon, leitourgia }) : anoigma).kinita
    .map(k => ({ ...k, kyrio: dilonetaiKyrio(feats[k.index]) }));
  for (const l of vf.fylla) {
    if (apoArth.has(l.index)) continue;
    const f = foraFyllou(l);
    if (!f) { choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: LOGOS_XORIS_FORA }); continue; }
    const r = apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: GWNIA_ANOIGMATOS, fora: f.proshmo });
    if (!r.ok) { choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: r.logos }); continue; }
    if (anaklisi) continue;   // οι μεντεσέδες δίνουν μόνο άνοιγμα
    const kyrio = dilonetaiKyrio(feats[l.index]);
    // προφίλ και τζάμι με την ίδια άρθρωση
    for (const index of [l.index, ...(l.meli || [])]) kinita.push({ index, gid: l.gid, onoma: l.onoma, arthrosi: r.arthrosi, pigi: 'mentesedes', kyrio });
  }
  const c = kinitaIfc({ THREE, meshes, kinita, choris });
  const eidi = new Set();   // ένα κινητό ανά άρθρωση (το τζάμι δεν μετρά ως χωριστό φύλλο)
  return { ...c, kinita: c.kinita.filter(k => !eidi.has(k.arthrosi) && eidi.add(k.arthrosi)) };
}

/**
 * Τα φύλλα όλων των φορτωμένων ορόφων, με τον κοινό μηχανισμό των ρολών και των επίπλων (kinitaOrofon): ομαλή κίνηση,
 * φίλτρο (`pros(t, {filtro})`), όροφος που φορτώνει αργότερα. Επιπλέον: η λειτουργία (άνοιγμα / ανάκλιση) και αν υπάρχουν
 * δηλωμένα κύρια φύλλα.
 */
export function fyllaOrofonKinisi(o) {
  let leitourgia = 'ANOIGMA';
  const c = kinitaOrofon({ ...o, ftiaxe: x => fyllaKinita({ ...x, leitourgia }) });
  return {
    ...c,
    leitourgia: () => leitourgia,
    /** Άλλη λειτουργία: πρώτα όλα κλειστά (αμέσως), μετά νέοι ελεγκτές. false αν δεν άλλαξε τίποτα. */
    allaxeLeitourgia(l) {
      if (!LEITOURGIES_FYLLON.includes(l) || l === leitourgia) return false;
      c.thesiTimi(0);
      leitourgia = l;
      c.ksanaFtiaxe();
      c.metaXtisimo();
      return true;
    },
    exeiKyria: () => c.exei(k => k.kyrio),
    exeiAnaklisi: () => [...(o.v3?.eswteriko?.FL?.values?.() ?? [])].some(rec => exeiAnaklisi(rec.feats)),
  };
}

/**
 * Φίλτρο «Επιλεγμένα»: φύλλο που είναι το ίδιο επιλεγμένο, ή που ανήκει στο επιλεγμένο κούφωμα (`goneas` = GlobalId του).
 * `epilegmena` = [{orofos, id}] (v3.epilogi.epilegmena()).
 */
export function filtroEpilegmenon(epilegmena) {
  const l = Array.isArray(epilegmena) ? epilegmena : [];
  return x => l.some(s => {
    if (s?.orofos !== x.orofos) return false;
    if (s.id === x.index) return true;
    const g = gidToy(x.feats?.[s.id]);
    return !!g && (g === x.gid || g === x.feats?.[x.index]?.goneas);
  });
}
