// ΖΩΝΕΣ-ΛΕΙΤ-01: οι ζώνες λειτουργίας ΕΝΟΣ ΟΡΟΦΟΥ του 3D του κτιρίου και ο έλεγχος «σύγκρουσης ζώνης» πάνω τους.
// Προσαρμογέας ανάμεσα στα features του GLB και στον πυρήνα zones_leitourgias.js (ίδιος πυρήνας για κτίριο και μελέτη).
//
// Μία πηγή αλήθειας (Κ-099): κάθε ζώνη βγαίνει από άρθρωση του IFC, όπως ακριβώς την κινεί το 3D:
//   · πόρτες ντουλαπιών / συσκευών και συρτάρια: vresEpipla (epipla_ifc.js, Pset PAGONIS_Arthrosi)·
//   · πόρτες / παράθυρα με `arth` ή OperationType: vresArthromena (fylla_ifc.js)·
//   · φύλλα με μεντεσέδες: vresFylla + apoAxonaMentesedon, με τη φορά του IFC ή των μεντεσέδων (foraFyllou).
// Τίποτα δεν μαντεύεται: ό,τι δεν έχει άρθρωση δεν έχει ζώνη και μένει στο `xoris` με τον λόγο.
//
// Στερεά του ελέγχου ζώνη × στερεό: ό,τι άλλο έχει κουτί, ΕΚΤΟΣ από τα στοιχεία-όρια του χώρου (τοίχοι, πλάκες, επενδύσεις,
// στέγες, χώροι, ανοίγματα): η ζώνη μιας πόρτας ακουμπά πάντα τον τοίχο της και το δάπεδο. Η ζώνη αγνοεί τον φορέα της
// (το κουφάρι του επίπλου, το κούφωμα) και τα μέρη του (χερούλια, τζάμια, ράφια): αυτά είναι μέσα στη ζώνη από κατασκευή.
//
// Ζώνη × τοίχος (κανόνας ζώνη×τοίχος): ο τοίχος μετρά με το κουτί του ΜΟΝΟ όταν το κουτί είναι ο ίδιος ο τοίχος, δηλαδή
// ευθύγραμμος τοίχος στους άξονες: το λεπτό του μέγεθος σε κάτοψη ως `megistoPachosToixou`. Λοξός, καμπύλος ή σε σχήμα Γ
// τοίχος έχει κουτί πολύ μεγαλύτερο από τον εαυτό του: δεν κρίνεται και μπαίνει στο `paraleifthikan` με τον λόγο (κανένα
// ψεύτικο εύρημα). Η ζώνη αγνοεί τον τοίχο-φορέα: τον τοίχο που το κινητό ή ο φορέας του διαπερνά (η πόρτα μέσα στο
// άνοιγμά της)· το έπιπλο που απλώς ακουμπά τον τοίχο δεν τον διαπερνά, άρα ο τοίχος του μετρά.
//
// ΖΩΝΕΣ-ΛΕΙΤ-02: η ζώνη αγνοεί και τους δύο μεντεσέδες του ΔΙΚΟΥ της φύλλου (vresFylla.mentesedes)· οι μεντεσέδες άλλου μένουν
// εμπόδιο. Στοιχείο που το κουτί του περιέχει ήδη μέρος του κλειστού φύλλου (π.χ. σενάζ γύρω από το άνοιγμα) κρίνεται με τα
// πραγματικά του τρίγωνα, γιατί το κουτί γεμίζει και το κενό. Χωρίς τρίγωνα δεν κρίνεται και μπαίνει στο `paraleifthikan`.

import { apoAxonaMentesedon } from './arthroseis.js';
import { vresEpipla } from './epipla_ifc.js';
import { foraFyllou, GWNIA_ANOIGMATOS, vresArthromena, vresFylla } from './fylla_ifc.js';
import { evrimataZonon, KANONAS_ZONI_TOIXOS, KANONAS_ZONI_ZONI, PROEPILOGES_ZONON, tomiMeTrigona, vresSygkrouseisZonon, zoniApoArthrosi } from './zones_leitourgias.js';

/** Παράμετροι του ορόφου με προεπιλογή (μέτρα). */
export const PROEPILOGES_OROFOU = Object.freeze({
  megistoPachosToixou: 0.6, // μ.· τοίχος με λεπτό μέγεθος κουτιού σε κάτοψη πάνω από αυτό = όχι ευθύγραμμος στους άξονες
  pisoMeridio: 0.5,         // ελάχιστο μερίδιο επικάλυψης (0–1) ανά άξονα της όψης για να μετρά ένα στοιχείο «πίσω» από το κινητό
});
/** Κλάσεις IFC που κρίνονται ως τοίχοι στον έλεγχο ζώνη × τοίχος. */
export const KLASEIS_TOIXON = Object.freeze(['IfcWall', 'IfcWallStandardCase']);
/** Κάγκελα: πραγματικό εμπόδιο για παράθυρα / μπαλκονόπορτες· κρίνονται όπως οι τοίχοι (κουτί μόνο αν είναι ευθύγραμμα). */
export const KLASEIS_KAGKELON = Object.freeze(['IfcRailing']);
const TOIXOI = new Set(KLASEIS_TOIXON), KAGKELA = new Set(KLASEIS_KAGKELON);

/** Κλάσεις IFC που ορίζουν τον χώρο και δεν είναι στερεά ζώνης (οι τοίχοι κρίνονται χωριστά: KLASEIS_TOIXON). */
export const KLASEIS_ORION = Object.freeze(['IfcWall', 'IfcWallStandardCase', 'IfcSlab', 'IfcCovering', 'IfcRoof',
  'IfcSpace', 'IfcOpeningElement', 'IfcCurtainWall', 'IfcStair', 'IfcStairFlight', 'IfcFooting']);
const ORIA = new Set(KLASEIS_ORION);

const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);
const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const gidToy = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);
const E = 1e-6;
const diaperna = (a, b, anoxi) => [0, 1, 2].every(k => Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k]) > anoxi);
// Το s κάθεται «πίσω» από το κλειστό κινητό: σε κάθε άξονα της όψης (ο οριζόντιος της όψης και το ύψος) η επικάλυψη είναι
// τουλάχιστον `meridio` (προεπιλογή το μισό) του μικρότερου από τα δύο (π.χ. ράφι πιο κοντό από την πόρτα). Έτσι η ζώνη αγνοεί το κουφάρι και τα ράφια του δικού της ντουλαπιού, όχι όμως το διπλανό ψηλό ντουλάπι της
// ίδιας σειράς κουζίνας (ίδιος γονέας / μέσα στο κουτί του συνόλου), που μπορεί να είναι πραγματικό εμπόδιο.
function pisoApo(k, s, meridioElax = PROEPILOGES_OROFOU.pisoMeridio) {
  const o = (k[3] - k[0]) <= (k[5] - k[2]) ? 2 : 0; // οριζόντιος άξονας της όψης (ο φαρδύς)
  const meridio = a => { const m = Math.min(k[a + 3] - k[a], s[a + 3] - s[a]); return m > E ? (Math.min(k[a + 3], s[a + 3]) - Math.max(k[a], s[a])) / m : 0; };
  return meridio(o) >= meridioElax && meridio(1) >= meridioElax;
}
const mesa = (a, b) => a[0] >= b[0] - E && a[1] >= b[1] - E && a[2] >= b[2] - E && a[3] <= b[3] + E && a[4] <= b[4] + E && a[5] <= b[5] + E;

/**
 * Τα κινητά μέρη του ορόφου με άρθρωση: [{ index, gid, onoma, arthrosi, foreas }] (foreas = GlobalId του επίπλου / κουφώματος
 * ή null), και όσα δεν κινούνται με τον λόγο: [{ index, gid, onoma, logos }].
 * mentesedes: Map δείκτης φύλλου → οι δείκτες των δικών του μεντεσέδων με τον ίδιο γονέα.
 */
export function kinitaOrofou(feats, { gwniaFyllou = GWNIA_ANOIGMATOS } = {}) {
  const kinita = [], xoris = [], ida = new Set();
  const vale = (k, foreas) => { if (ida.has(k.index)) return; ida.add(k.index); kinita.push({ index: k.index, gid: k.gid, onoma: k.onoma, arthrosi: k.arthrosi, foreas }); };

  const ep = vresEpipla(feats);
  for (const k of ep.kinita) vale(k, k.skiastro ?? null);
  xoris.push(...ep.choris);

  const vf = vresFylla(feats);
  const ar = vresArthromena(feats, { fylla: vf.fylla.map(l => ({ goneas: feats[l.index]?.goneas, bb: feats[l.index]?.bb })) });
  for (const k of ar.kinita) vale(k, gidToy(feats[k.index]) === k.gid && !feats[k.index]?.goneas ? null : feats[k.index]?.goneas ?? null);
  xoris.push(...ar.choris);

  for (const l of vf.fylla) {
    if (ida.has(l.index)) continue;
    const f = foraFyllou(l);
    if (!f) { xoris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: 'χωρίς φορά ανοίγματος: η ζώνη δεν ορίζεται' }); continue; }
    const r = apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: gwniaFyllou, fora: f.proshmo });
    if (r.ok) vale({ index: l.index, gid: l.gid, onoma: l.onoma, arthrosi: r.arthrosi }, feats[l.index]?.goneas ?? null);
    else xoris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: r.logos });
  }
  xoris.push(...vf.choris.filter(x => !ida.has(x.index)));
  const goneas = i => feats[i]?.goneas ?? null;
  const mentesedes = new Map(vf.fylla.map(l => [l.index, l.mentesedes.filter(m => goneas(m) === goneas(l.index))]));
  return { kinita, xoris, mentesedes };
}

/**
 * Ζώνες και συγκρούσεις ζώνης ενός ορόφου.
 * @param feats  τα features του ορόφου ({ n, gid, ifc, bb, goneas, arth, … }), κουτιά σε μέτρα στους άξονες του GLB.
 * @param trigona  προαιρετικά, (δείκτες[]) → Map δείκτης → τρίγωνα στον κόσμο (όπως τα θέλει το tomiMeTrigona). Καλείται το πολύ μία
 *   φορά και μόνο για τα στοιχεία που το κουτί τους περιέχει μέρος του κλειστού φύλλου.
 * @returns {{ zones, sygkrouseis, evrimata, xoris, paraleifthikan }}
 *   zones: [{ id (= δείκτης feature), polygono, y, bb, agnoei }]· sygkrouseis: όπως vresSygkrouseisZonon (id = δείκτες)·
 *   evrimata: [{ eidos, kanonas, a, b, t, bb: [κουτί a, κουτί b] }] για τη λίστα και την εστίαση· xoris: χωρίς ζώνη, με λόγο·
 *   paraleifthikan: τοίχοι που δεν κρίθηκαν (όχι ευθύγραμμοι στους άξονες) και στοιχεία γύρω από κλειστό φύλλο χωρίς τρίγωνα
 *   (αυτά έχουν και `zoni` = ο δείκτης του φύλλου), με λόγο.
 */
export function zonesOrofou(feats, { deigmata = PROEPILOGES_ZONON.deigmata, anoxi = PROEPILOGES_ZONON.anoxi, gwniaFyllou, trigona,
  megistoPachosToixou = PROEPILOGES_OROFOU.megistoPachosToixou, pisoMeridio = PROEPILOGES_OROFOU.pisoMeridio } = {}) {
  const F = Array.isArray(feats) ? feats : [];
  const { kinita, xoris, mentesedes } = kinitaOrofou(F, { gwniaFyllou });
  const kinitaIdx = new Set(kinita.map(k => k.index));
  const anaGid = new Map();
  F.forEach((f, i) => { const g = gidToy(f); if (g != null && !anaGid.has(g)) anaGid.set(g, i); });

  // Τοίχοι και κάγκελα: ευθύγραμμα στους άξονες μετρούν· τα άλλα παραλείπονται με λόγο.
  const toixoi = [], paraleifthikan = [];
  F.forEach((s, i) => {
    const kl = klasiToy(s);
    if (!s || !(TOIXOI.has(kl) || KAGKELA.has(kl)) || !bbValid(s.bb)) return;
    const pachos = Math.min(s.bb[3] - s.bb[0], s.bb[5] - s.bb[2]);
    if (pachos <= megistoPachosToixou) toixoi.push(i);
    else paraleifthikan.push({ index: i, gid: gidToy(s), onoma: s.n || `στοιχείο ${i}`,
      logos: `${TOIXOI.has(kl) ? 'τοίχος' : 'κάγκελο'} όχι ευθύγραμμος στους άξονες (κουτί ${pachos.toFixed(2)} μ. > ${megistoPachosToixou} μ.): ο έλεγχος ζώνη × τοίχος παραλείφθηκε` });
  });

  const oloiMentesedes = new Set([...mentesedes.values()].flat());   // μεντεσές άλλου φύλλου μένει εμπόδιο, και με κοινό γονέα
  const zones = [];
  for (const k of kinita) {
    const f = F[k.index];
    const r = zoniApoArthrosi({ id: k.index, bb: f?.bb, arthrosi: k.arthrosi }, { deigmata });
    if (!r.ok) { xoris.push({ index: k.index, gid: k.gid, onoma: k.onoma, logos: `ζώνη: ${r.logos}` }); continue; }
    // Ο φορέας και τα μέρη του: το ίδιο το στοιχείο του φορέα, όσα δηλώνουν γονέα το ίδιο το κινητό, όσα κάθονται μέσα στο
    // κουτί του κινητού· και όσα δηλώνουν γονέα τον φορέα ή τον ίδιο γονέα με το κινητό ή κάθονται μέσα στο κουτί του φορέα,
    // ΜΟΝΟ αν είναι πίσω από το κλειστό κινητό (pisoApo: ένα σύνολο, π.χ. σειρά κουζίνας, δεν καταπίνει τα διπλανά του).
    const fi = k.foreas != null ? anaGid.get(k.foreas) : undefined;
    const fbb = fi != null && bbValid(F[fi]?.bb) ? F[fi].bb : null;
    const agnoei = [], dikoiTou = new Set(mentesedes.get(k.index));
    F.forEach((s, i) => {
      if (i === k.index || !s) return;
      const g = s.goneas;
      const syggeniko = (k.foreas != null && g === k.foreas) || (f.goneas && g === f.goneas) || (fbb && bbValid(s.bb) && mesa(s.bb, fbb));
      if (i === fi || dikoiTou.has(i) || (k.gid != null && g === k.gid) || (bbValid(s.bb) && mesa(s.bb, f.bb))
        || (syggeniko && !oloiMentesedes.has(i) && bbValid(s.bb) && bbValid(f.bb) && pisoApo(f.bb, s.bb, pisoMeridio))) agnoei.push(i);
    });
    // ο τοίχος-φορέας: όποιον διαπερνά το κινητό ή ο φορέας του
    for (const t of toixoi) if (!agnoei.includes(t) && (diaperna(F[t].bb, f.bb, anoxi) || (fbb && diaperna(F[t].bb, fbb, anoxi)))) agnoei.push(t);
    zones.push({ ...r.zoni, agnoei });
  }

  const stereA = [];
  F.forEach((s, i) => { if (s && bbValid(s.bb) && !kinitaIdx.has(i) && !ORIA.has(klasiToy(s)) && !TOIXOI.has(klasiToy(s)) && !KAGKELA.has(klasiToy(s))) stereA.push({ id: i, bb: s.bb }); });
  for (const t of toixoi) if (!kinitaIdx.has(t)) stereA.push({ id: t, bb: F[t].bb, ...(TOIXOI.has(klasiToy(F[t])) ? { kanonas: KANONAS_ZONI_TOIXOS } : {}) });
  const onoma = i => F[i]?.n || `στοιχείο ${i}`;
  const vrethikan = vresSygkrouseisZonon(zones, stereA, { anoxi });
  const gyro = new Set(vrethikan.filter(s => s.kanonas !== KANONAS_ZONI_ZONI && diaperna(F[s.me].bb, F[s.zoni].bb, anoxi)));
  const T = gyro.size && trigona ? trigona([...new Set([...gyro].map(s => s.me))]) : null;
  const sygkrouseis = vrethikan.flatMap(s => {
    if (!gyro.has(s)) return [s];
    const t = T?.get(s.me);
    if (!t?.length) {
      paraleifthikan.push({ index: s.me, zoni: s.zoni, gid: gidToy(F[s.me]), onoma: onoma(s.me),
        logos: `το κουτί του περιέχει το κλειστό «${onoma(s.zoni)}» και δεν υπάρχουν τα τρίγωνά του: δεν κρίθηκε` });
      return [];
    }
    const tomi = tomiMeTrigona(zones.find(z => z.id === s.zoni), t, { anoxi });
    return tomi ? [{ ...s, ...tomi }] : [];
  });
  const bbZonis = i => zones.find(z => z.id === i)?.bb ?? null;
  const evrimata = evrimataZonon(sygkrouseis, onoma).map(e => ({ ...e, bb: [bbZonis(e.a), bbZonis(e.b) ?? F[e.b]?.bb ?? null] }));
  return { zones, sygkrouseis, evrimata, xoris, paraleifthikan };
}
