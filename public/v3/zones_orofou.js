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
// στέγες, χώροι, ανοίγματα): η ζώνη μιας πόρτας ακουμπά πάντα τον τοίχο της και το δάπεδο. Ο έλεγχος ζώνη × τοίχος θέλει
// πραγματική γεωμετρία τοίχου (όχι κουτί) και είναι χωριστό βήμα. Η ζώνη αγνοεί τον φορέα της (το κουφάρι του επίπλου,
// το κούφωμα) και τα μέρη του (χερούλια, τζάμια, ράφια): αυτά είναι μέσα στη ζώνη από κατασκευή, όχι εμπόδια.

import { apoAxonaMentesedon } from './arthroseis.js';
import { vresEpipla } from './epipla_ifc.js';
import { foraFyllou, GWNIA_ANOIGMATOS, vresArthromena, vresFylla } from './fylla_ifc.js';
import { evrimataZonon, PROEPILOGES_ZONON, vresSygkrouseisZonon, zoniApoArthrosi } from './zones_leitourgias.js';

/** Κλάσεις IFC που ορίζουν τον χώρο και δεν είναι εμπόδια ζώνης (ο τοίχος: χωριστός έλεγχος). */
export const KLASEIS_ORION = Object.freeze(['IfcWall', 'IfcWallStandardCase', 'IfcSlab', 'IfcCovering', 'IfcRoof',
  'IfcSpace', 'IfcOpeningElement', 'IfcCurtainWall', 'IfcStair', 'IfcStairFlight', 'IfcRailing', 'IfcFooting']);
const ORIA = new Set(KLASEIS_ORION);

const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);
const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const gidToy = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);
const E = 1e-6;
const mesa = (a, b) => a[0] >= b[0] - E && a[1] >= b[1] - E && a[2] >= b[2] - E && a[3] <= b[3] + E && a[4] <= b[4] + E && a[5] <= b[5] + E;

/**
 * Τα κινητά μέρη του ορόφου με άρθρωση: [{ index, gid, onoma, arthrosi, foreas }] (foreas = GlobalId του επίπλου / κουφώματος
 * ή null), και όσα δεν κινούνται με τον λόγο: [{ index, gid, onoma, logos }].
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
  return { kinita, xoris };
}

/**
 * Ζώνες και συγκρούσεις ζώνης ενός ορόφου.
 * @param feats  τα features του ορόφου ({ n, gid, ifc, bb, goneas, arth, … }), κουτιά σε μέτρα στους άξονες του GLB.
 * @returns {{ zones, sygkrouseis, evrimata, xoris }}
 *   zones: [{ id (= δείκτης feature), polygono, y, bb, agnoei }]· sygkrouseis: όπως vresSygkrouseisZonon (id = δείκτες)·
 *   evrimata: [{ eidos, kanonas, a, b, t, bb: [κουτί a, κουτί b] }] για τη λίστα και την εστίαση· xoris: χωρίς ζώνη, με λόγο.
 */
export function zonesOrofou(feats, { deigmata = PROEPILOGES_ZONON.deigmata, anoxi = PROEPILOGES_ZONON.anoxi, gwniaFyllou } = {}) {
  const F = Array.isArray(feats) ? feats : [];
  const { kinita, xoris } = kinitaOrofou(F, { gwniaFyllou });
  const kinitaIdx = new Set(kinita.map(k => k.index));
  const anaGid = new Map();
  F.forEach((f, i) => { const g = gidToy(f); if (g != null && !anaGid.has(g)) anaGid.set(g, i); });

  const zones = [];
  for (const k of kinita) {
    const f = F[k.index];
    const r = zoniApoArthrosi({ id: k.index, bb: f?.bb, arthrosi: k.arthrosi }, { deigmata });
    if (!r.ok) { xoris.push({ index: k.index, gid: k.gid, onoma: k.onoma, logos: `ζώνη: ${r.logos}` }); continue; }
    // Ο φορέας και τα μέρη του: το ίδιο το στοιχείο του φορέα, όσα δηλώνουν γονέα τον φορέα ή τον ίδιο γονέα με το κινητό,
    // όσα δηλώνουν γονέα το ίδιο το κινητό, και όσα κάθονται μέσα στο κουτί του φορέα ή του κινητού.
    const fi = k.foreas != null ? anaGid.get(k.foreas) : undefined;
    const fbb = fi != null && bbValid(F[fi]?.bb) ? F[fi].bb : null;
    const agnoei = [];
    F.forEach((s, i) => {
      if (i === k.index || !s) return;
      const g = s.goneas;
      if (i === fi || (k.foreas != null && g === k.foreas) || (f.goneas && g === f.goneas) || (k.gid != null && g === k.gid)
        || (bbValid(s.bb) && ((fbb && mesa(s.bb, fbb)) || mesa(s.bb, f.bb)))) agnoei.push(i);
    });
    zones.push({ ...r.zoni, agnoei });
  }

  const stereA = [];
  F.forEach((s, i) => { if (s && bbValid(s.bb) && !kinitaIdx.has(i) && !ORIA.has(klasiToy(s))) stereA.push({ id: i, bb: s.bb }); });
  const sygkrouseis = vresSygkrouseisZonon(zones, stereA, { anoxi });
  const onoma = i => F[i]?.n || `στοιχείο ${i}`;
  const bbZonis = i => zones.find(z => z.id === i)?.bb ?? null;
  const evrimata = evrimataZonon(sygkrouseis, onoma).map(e => ({ ...e, bb: [bbZonis(e.a), bbZonis(e.b) ?? F[e.b]?.bb ?? null] }));
  return { zones, sygkrouseis, evrimata, xoris };
}
