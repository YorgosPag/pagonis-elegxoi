// ΚΙΝ-01 (ADR-0014): ΕΝΑΣ μηχανισμός κίνησης για κάθε κινητό αντικείμενο του 3D (φύλλα κουφωμάτων, πόρτες, ρολά, πατζούρια,
// ντουλάπια, συρτάρια). Το μοντέλο είναι η «άρθρωση» (joint) των προτύπων ρομποτικής και γραφικών: URDF <joint>, OpenUSD
// UsdPhysics (RevoluteJoint / PrismaticJoint), SDFormat. Κάθε άρθρωση έχει:
//   typos   'peristrofi' (revolute) · 'olisthisi' (prismatic) · 'tyligma' (τύλιγμα ρολού: ολίσθηση που «χάνεται» στο κουτί)
//   axonas  { simeio:[x,y,z], katefthynsi:[x,y,z] } σε συντεταγμένες κόσμου του 3D (Y πάνω, όπως τα bb του GLB)
//   oria    { kato, pano }: rad για περιστροφή, μ. για ολίσθηση / τύλιγμα (URDF <limit lower upper>)
//   timi    0..1: 0 = κλειστό (στη θέση του IFC), 1 = τέρμα ανοιχτό. Η κανονικοποιημένη τιμή είναι IfcNormalisedRatioMeasure.
// Κ-099: οι αρθρώσεις ΠΑΡΑΓΟΝΤΑΙ από το IFC, ποτέ από χειροποίητο αρχείο. Πηγές, κατά σειρά προτεραιότητας (arthroseisStoixeiou):
//   1. πεδίο `arth` του feature, που γράφει η εξαγωγή του pagonis-bim από το Pset `PAGONIS_Arthrosi` (ADR-0014)·
//   2. OperationType του IFC (IfcDoorTypeOperationEnum / IfcWindowPanelOperationEnum) + πλαίσιο του στοιχείου (protypaApoOperationType)·
//   3. γεωμετρία μεντεσέδων (apoAxonaMentesedon), άξονας από τον πάνω και τον κάτω μεντεσέ.
// Τίποτα δεν μαντεύεται: χωρίς πηγή, το στοιχείο ΔΕΝ κινείται και αναφέρεται με τον λόγο.
// Κινούνται οι κορυφές του ΙΔΙΟΥ στοιχείου (ίδιο πλέγμα, GlobalId, επιλογή, χρώμα), πάντα από τις αρχικές θέσεις: το κλείσιμο
// επαναφέρει ακριβώς το μοντέλο, χωρίς συσσώρευση σφάλματος. Καθαρή λογική, χωρίς DOM· το THREE το δίνει ο καλών.

import { diloseElegkti } from './prosthiki_plegmaton.js';

export const TYPOI = Object.freeze(['peristrofi', 'olisthisi', 'tyligma']);
/** Ονόματα του Pset (JointType) ↔ τύποι της μονάδας. Αγγλικά, όπως τα ονόματα του URDF / OpenUSD. */
export const TYPOS_PSET = Object.freeze({ REVOLUTE: 'peristrofi', PRISMATIC: 'olisthisi', ROLL: 'tyligma' });
export const PSET_ARTHROSIS = 'PAGONIS_Arthrosi';   // όχι «Pset_»: το πρόθεμα ανήκει στα τυποποιημένα σύνολα του buildingSMART
export const GWNIA_PROEPILOGIS = 90;                // μοίρες, όταν η πηγή δεν δίνει όριο

const EPS = 1e-9;
const arithmos = x => typeof x === 'number' && Number.isFinite(x);
const dianysma = v => Array.isArray(v) && v.length === 3 && v.every(arithmos);
const metro = v => Math.hypot(v[0], v[1], v[2]);
const sfigkse = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * Έλεγχος και κανονικοποίηση μιας άρθρωσης. Επιστρέφει {ok: true, arthrosi} ή {ok: false, logos}.
 * Η κατεύθυνση γίνεται μοναδιαία· τα όρια ταξινομούνται· η τιμή κόβεται στο 0..1 (προεπιλογή 0 = κλειστό).
 */
export function elegxosArthrosis(a) {
  if (!a || typeof a !== 'object') return { ok: false, logos: 'όχι αντικείμενο' };
  if (!TYPOI.includes(a.typos)) return { ok: false, logos: `άγνωστος τύπος «${a.typos}»` };
  if (!dianysma(a.axonas?.simeio) || !dianysma(a.axonas?.katefthynsi)) return { ok: false, logos: 'λείπει ο άξονας' };
  const m = metro(a.axonas.katefthynsi);
  if (m < EPS) return { ok: false, logos: 'μηδενική κατεύθυνση άξονα' };
  if (!arithmos(a.oria?.kato) || !arithmos(a.oria?.pano)) return { ok: false, logos: 'λείπουν τα όρια' };
  if (a.typos !== 'peristrofi' && Math.min(a.oria.kato, a.oria.pano) < 0) return { ok: false, logos: 'αρνητικό όριο ολίσθησης' };
  const timi = arithmos(a.timi) ? sfigkse(a.timi, 0, 1) : 0;
  return {
    ok: true,
    arthrosi: {
      ...a,
      axonas: { simeio: [...a.axonas.simeio], katefthynsi: a.axonas.katefthynsi.map(x => x / m) },
      oria: { kato: Math.min(a.oria.kato, a.oria.pano), pano: Math.max(a.oria.kato, a.oria.pano) },
      timi,
    },
  };
}

/** Η μεταβλητή της άρθρωσης (rad ή μ.) για κανονικοποιημένη τιμή 0..1. Το 0 είναι πάντα «κλειστό», δηλαδή η θέση του IFC. */
export function metavliti(a, timi) {
  const t = sfigkse(arithmos(timi) ? timi : 0, 0, 1);
  // Το «κλειστό» είναι το όριο που είναι πιο κοντά στο 0 (URDF: η θέση αναφοράς του joint είναι q = 0).
  const { kato, pano } = a.oria;
  const kleisto = Math.abs(kato) <= Math.abs(pano) ? kato : pano, anoixto = kleisto === kato ? pano : kato;
  return kleisto + t * (anoixto - kleisto);
}

/** Περιστροφή σημείου γύρω από άξονα (Rodrigues), δεξιόστροφα ως προς την κατεύθυνση (κανόνας δεξιού χεριού). */
export function peristrofiSimeiou(p, simeio, k, rad) {
  const v = [p[0] - simeio[0], p[1] - simeio[1], p[2] - simeio[2]];
  const c = Math.cos(rad), s = Math.sin(rad), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const kxv = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map(i => simeio[i] + v[i] * c + kxv[i] * s + k[i] * kv * (1 - c));
}

/**
 * Η θέση ενός σημείου (κόσμος) του κινητού μέρους για τιμή 0..1.
 *  περιστροφή: γύρω από τον άξονα κατά q rad · ολίσθηση: κατά q μ. στην κατεύθυνση ·
 *  τύλιγμα: η κατεύθυνση δείχνει προς το κουτί και το `simeio` είναι πάνω στη γραμμή τυλίγματος· κάθε σημείο ανεβαίνει κατά q,
 *  αλλά όχι πέρα από τη γραμμή (εκεί «μπαίνει» στο κουτί). Όπως τα ρολά των Revit / ArchiCAD με παράμετρο «άνοιγμα %».
 */
export function thesiSimeiou(a, timi, p) {
  const q = metavliti(a, timi), { simeio, katefthynsi: k } = a.axonas;
  if (a.typos === 'peristrofi') return peristrofiSimeiou(p, simeio, k, q);
  if (a.typos === 'olisthisi') return [p[0] + k[0] * q, p[1] + k[1] * q, p[2] + k[2] * q];
  const apostasi = (simeio[0] - p[0]) * k[0] + (simeio[1] - p[1]) * k[1] + (simeio[2] - p[2]) * k[2];
  const d = Math.max(0, Math.min(q, apostasi));
  return [p[0] + k[0] * d, p[1] + k[1] * d, p[2] + k[2] * d];
}

/**
 * Πίνακας 4×4 (column-major, όπως THREE.Matrix4.elements) της άρθρωσης για τιμή 0..1. Μόνο για τις άκαμπτες (περιστροφή,
 * ολίσθηση)· το τύλιγμα δεν είναι άκαμπτη κίνηση → null.
 */
export function pinakas(a, timi) {
  if (a.typos === 'tyligma') return null;
  const q = metavliti(a, timi), [kx, ky, kz] = a.axonas.katefthynsi, [px, py, pz] = a.axonas.simeio;
  if (a.typos === 'olisthisi') return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, kx * q, ky * q, kz * q, 1];
  const c = Math.cos(q), s = Math.sin(q), t = 1 - c;
  const R = [
    t * kx * kx + c, t * kx * ky + s * kz, t * kx * kz - s * ky,
    t * kx * ky - s * kz, t * ky * ky + c, t * ky * kz + s * kx,
    t * kx * kz + s * ky, t * ky * kz - s * kx, t * kz * kz + c,
  ];
  // T = Tr(p) · R · Tr(−p)
  const tx = px - (R[0] * px + R[3] * py + R[6] * pz), ty = py - (R[1] * px + R[4] * py + R[7] * pz), tz = pz - (R[2] * px + R[5] * py + R[8] * pz);
  return [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, tx, ty, tz, 1];
}

/**
 * Κίνηση ΟΛΟΚΛΗΡΟΥ αντικειμένου (THREE.Object3D, π.χ. ομάδα της σελίδας μελέτης) από άκαμπτη άρθρωση στο πλαίσιο του γονέα του.
 * Κρατά τον αρχικό τοπικό μετασχηματισμό M₀ και γράφει πάντα `pinakas(a, timi) · M₀`: καμία συσσώρευση σφάλματος, και στο κλειστό
 * επιστρέφουν ακριβώς οι αρχικές τιμές. Για κορυφές ενωμένου πλέγματος (features του IFC) υπάρχει ο elegktisKinisis.
 * @returns {((timi:number)=>void)|null} null για τύλιγμα (όχι άκαμπτη κίνηση)
 */
export function kinisiAntikeimenou(o, a) {
  if (a.typos === 'tyligma') return null;
  o.updateMatrix();
  const M0 = o.matrix.clone(), thesi0 = o.position.clone(), strofi0 = o.quaternion.clone(), klimaka0 = o.scale.clone();
  return timi => {
    if (metavliti(a, timi) === 0) {
      o.position.copy(thesi0); o.quaternion.copy(strofi0); o.scale.copy(klimaka0); o.matrix.copy(M0);
    } else {
      o.matrix.fromArray(pinakas(a, timi)).multiply(M0);
      o.matrix.decompose(o.position, o.quaternion, o.scale);
    }
    o.matrixWorldNeedsUpdate = true;
  };
}

// ─── Πηγές αρθρώσεων (όλες από το IFC) ────────────────────────────────────────────────────────────────────────────────

const gidTou = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);

/**
 * Πηγή 3, άξονας από τα κέντρα του κάτω (p0) και του πάνω (p1) μεντεσέ, όπως τα βρίσκει το fylla_ifc.js.
 * Κατεύθυνση p0→p1 (προς τα πάνω)· όριο από την παράμετρο (μοίρες, προεπιλογή 90). Η φορά (+1 / −1) λέει προς ποια πλευρά.
 */
export function apoAxonaMentesedon({ p0, p1 }, { gid, moires = GWNIA_PROEPILOGIS, fora = 1 } = {}) {
  if (!dianysma(p0) || !dianysma(p1)) return { ok: false, logos: 'λείπουν οι μεντεσέδες' };
  return elegxosArthrosis({
    gid, typos: 'peristrofi', pigi: 'mentesedes',
    axonas: { simeio: [...p0], katefthynsi: [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]] },
    oria: { kato: 0, pano: (fora < 0 ? -1 : 1) * (Number(moires) || 0) * Math.PI / 180 },
  });
}

/**
 * Πηγή 1: το πεδίο `arth` του feature (λίστα αρθρώσεων σε συντεταγμένες κόσμου του 3D), όπως το γράφει η εξαγωγή από το
 * Pset `PAGONIS_Arthrosi`: [{JointType, AxisLocation:[x,y,z], AxisDirection:[x,y,z], LowerLimit, UpperLimit, DefaultValue?, Mode?}]
 * ή ήδη στο σχήμα της μονάδας ({typos, axonas, oria, timi}). Οι γωνίες του Pset είναι σε μοίρες (μονάδα έργου IfcPlaneAngleMeasure).
 */
export function apoPedioArth(f) {
  const lista = Array.isArray(f?.arth) ? f.arth : f?.arth ? [f.arth] : [];
  return lista.map((x, i) => {
    const a = x?.typos ? { ...x } : {
      typos: TYPOS_PSET[String(x?.JointType || '').toUpperCase()],
      axonas: { simeio: x?.AxisLocation, katefthynsi: x?.AxisDirection },
      oria: { kato: x?.LowerLimit, pano: x?.UpperLimit },
      timi: x?.DefaultValue,
      leitourgia: x?.Mode,
    };
    if (a.typos === 'peristrofi' && !x?.typos && arithmos(a.oria.kato) && arithmos(a.oria.pano)) {
      a.oria = { kato: a.oria.kato * Math.PI / 180, pano: a.oria.pano * Math.PI / 180 };
    }
    return elegxosArthrosis({ gid: gidTou(f), pigi: 'pset', deiktis: i, ...a });
  });
}

/** Οι κλάσεις IFC των επίπλων: ΜΙΑ λίστα για τον ελεγκτή επίπλων (epipla_ifc.js) και τον ελεγκτή φύλλων (fylla_ifc.js). */
export const KLASEIS_EPIPLON = Object.freeze(['IfcFurniture', 'IfcFurnishingElement', 'IfcSystemFurnitureElement']);

// IFC 4.3: IfcDoorTypeOperationEnum και IfcWindowPanelOperationEnum → πρότυπα αρθρώσεων στο ΤΟΠΙΚΟ πλαίσιο του φύλλου.
// Τοπικό πλαίσιο (όπως το IfcDoor / IfcWindow του προτύπου): x κατά το πλάτος (0..1), y η φορά ανοίγματος, z πάνω (0..1).
// «Αριστερό» = μεντεσέδες στην αριστερή πλευρά όταν κοιτάς προς τη θετική y (στη φορά ανοίγματος), δηλαδή στο x = 0.
// Πηγή (ADR-0014): IfcDoorTypeOperationEnum «as viewed in the direction of the positive y-axis», IfcWindowPanelOperationEnum
// «viewed from the outside»· IfcDoor: «opens always into the direction of the positive Y axis of the local placement».
// mesa: 'x0' | 'x1' (κάθετος άξονας στην πλευρά), 'z0' | 'z1' (οριζόντιος άξονας κάτω / πάνω), 'zm' (οριζόντιος στη μέση),
// 'xm' (κάθετος στη μέση) · 'olis±x' / 'olis+z' (ολίσθηση) · 'tyl+z' (τύλιγμα προς τα πάνω). Μοίρες θετικές = προς +y.
const P = (mesa, moires, leitourgia) => ({ mesa, moires, leitourgia });
export const PROTYPA_POREIAS = Object.freeze({
  // πόρτες — IfcDoorTypeOperationEnum
  SINGLE_SWING_LEFT: [P('x0', 90)],
  SINGLE_SWING_RIGHT: [P('x1', 90)],
  DOUBLE_SWING_LEFT: [P('x0', 90), P('x0', -90)],
  DOUBLE_SWING_RIGHT: [P('x1', 90), P('x1', -90)],
  DOUBLE_PANEL_SINGLE_SWING: [P('x0', 90), P('x1', 90)],
  DOUBLE_PANEL_DOUBLE_SWING: [P('x0', 90), P('x1', 90)],
  DOUBLE_PANEL_SINGLE_SWING_OPPOSITE_LEFT: [P('x0', 90), P('x1', -90)],
  DOUBLE_PANEL_SINGLE_SWING_OPPOSITE_RIGHT: [P('x0', -90), P('x1', 90)],
  DOUBLE_DOOR_SINGLE_SWING: [P('x0', 90), P('x1', 90)],
  DOUBLE_DOOR_DOUBLE_SWING: [P('x0', 90), P('x1', 90)],
  DOUBLE_DOOR_SINGLE_SWING_OPPOSITE_LEFT: [P('x0', 90), P('x1', -90)],
  DOUBLE_DOOR_SINGLE_SWING_OPPOSITE_RIGHT: [P('x0', -90), P('x1', 90)],
  SLIDING_TO_LEFT: [P('olis-x', 1)],
  SLIDING_TO_RIGHT: [P('olis+x', 1)],
  DOUBLE_PANEL_SLIDING: [P('olis-x', 0.5), P('olis+x', 0.5)],
  DOUBLE_DOOR_SLIDING: [P('olis-x', 0.5), P('olis+x', 0.5)],
  ROLLINGUP: [P('tyl+z', 1)],
  LIFTING_VERTICAL_LEFT: [P('olis+z', 1)],
  LIFTING_VERTICAL_RIGHT: [P('olis+z', 1)],
  SWING_FIXED_LEFT: [P('x0', 90)],
  SWING_FIXED_RIGHT: [P('x1', 90)],
  // παράθυρα — IfcWindowPanelOperationEnum (ένα φύλλο ανά IfcWindowPanelProperties)
  SIDEHUNGLEFTHAND: [P('x0', 90)],
  SIDEHUNGRIGHTHAND: [P('x1', 90)],
  TILTANDTURNLEFTHAND: [P('x0', 90, 'ANOIGMA'), P('z0', 12, 'ANAKLISI')],
  TILTANDTURNRIGHTHAND: [P('x1', 90, 'ANOIGMA'), P('z0', 12, 'ANAKLISI')],
  TOPHUNG: [P('z1', 30)],
  BOTTOMHUNG: [P('z0', 12)],
  PIVOTHORIZONTAL: [P('zm', 90)],
  PIVOTVERTICAL: [P('xm', 90)],
  SLIDINGHORIZONTAL: [P('olis+x', 1)],
  SLIDINGVERTICAL: [P('olis+z', 1)],
  REMOVABLECASEMENT: [],
  FIXEDCASEMENT: [],
  OTHEROPERATION: [],
  NOTDEFINED: [],
});

/**
 * ΚΟΥΦ-ΦΟΡΑ-02: προς ποια πλευρά γυρίζει ο θετικός στροφέας γύρω από τον άξονα `k`, ώστε το ελεύθερο άκρο του φύλλου
 * (μοχλός = από τον άξονα προς το φύλλο) να κινείται προς το διάνυσμα `fora`. Πρόσημο του (k × μοχλός) · fora.
 * Επιστρέφει +1 / −1, ή 0 όταν το συνημίτονο (κανονικοποιημένο) είναι κάτω από `elaxisto` (fora σχεδόν κάθετο στην κίνηση).
 * Μία συνάρτηση για όλες τις πηγές (OperationType + πλαίσιο, πεδίο fora του φύλλου)· όχι δεύτερο αντίγραφο του τύπου.
 */
export function proshmoProsFora(k, moxlos, fora, { elaxisto = 0 } = {}) {
  if (![k, moxlos, fora].every(dianysma)) return 0;
  const kxm = [k[1] * moxlos[2] - k[2] * moxlos[1], k[2] * moxlos[0] - k[0] * moxlos[2], k[0] * moxlos[1] - k[1] * moxlos[0]];
  const mikos = Math.hypot(...kxm) * Math.hypot(...fora);
  if (!(mikos > 0)) return 0;
  const syn = (kxm[0] * fora[0] + kxm[1] * fora[1] + kxm[2] * fora[2]) / mikos;
  if (Math.abs(syn) < elaxisto) return 0;
  return syn >= 0 ? 1 : -1;
}

/** Λόγος αποτυχίας: το πλαίσιο δεν ορίζει φορά περιστροφής (άξονας παράλληλος με το πλάτος / ύψος του φύλλου). */
export const LOGOS_XORIS_FORA_PLAISIOU = 'η φορά περιστροφής δεν ορίζεται: ο άξονας είναι παράλληλος με το φύλλο (εκφυλισμένο πλαίσιο)';

/**
 * Πηγή 2: OperationType του IFC + πλαίσιο του φύλλου → αρθρώσεις σε κόσμο.
 * plaisio = { arxi:[x,y,z] (κάτω-αριστερή γωνία του φύλλου, κόσμος), x:[…] (μοναδιαίο κατά το πλάτος), y:[…] (φορά ανοίγματος),
 *            z:[…] (πάνω), platos, ypsos } — τα δίνει η εξαγωγή από το ObjectPlacement και το OverallWidth / OverallHeight.
 * Επιστρέφει [{ok, arthrosi|logos}]. Άγνωστη τιμή → [{ok: false}]: δεν μαντεύεται τίποτα.
 */
export function protypaApoOperationType(operationType, plaisio, { gid, leitourgia } = {}) {
  const proto = PROTYPA_POREIAS[String(operationType || '').toUpperCase()];
  if (!proto) return [{ ok: false, logos: `άγνωστο OperationType «${operationType}»` }];
  const { arxi, x, y, z, platos, ypsos } = plaisio || {};
  if (![arxi, x, y, z].every(dianysma) || !(platos > 0) || !(ypsos > 0)) return [{ ok: false, logos: 'λείπει το πλαίσιο του φύλλου' }];
  const se = (u, v) => [0, 1, 2].map(i => arxi[i] + x[i] * u * platos + z[i] * v * ypsos);
  const arn = v => v.map(c => -c);
  return proto.filter(p => !leitourgia || !p.leitourgia || p.leitourgia === leitourgia).map(p => {
    const base = { gid, pigi: 'operationType', operationType: String(operationType).toUpperCase(), leitourgia: p.leitourgia };
    const rad = Math.abs(p.moires) * Math.PI / 180;
    if (p.mesa.startsWith('olis') || p.mesa.startsWith('tyl')) {
      const kat = p.mesa.endsWith('x') ? (p.mesa.includes('-') ? arn(x) : x) : z;
      const mikos = (p.mesa.endsWith('x') ? platos : ypsos) * p.moires;
      const typos = p.mesa.startsWith('tyl') ? 'tyligma' : 'olisthisi';
      return elegxosArthrosis({ ...base, typos, axonas: { simeio: typos === 'tyligma' ? se(0, 1) : se(0, 0), katefthynsi: kat }, oria: { kato: 0, pano: mikos } });
    }
    // Περιστροφή. Ο θετικός στροφέας (δεξιού χεριού) γύρω από τον άξονα πρέπει να φέρνει το φύλλο προς +y όταν moires > 0.
    const thesi = { x0: [0, 0], x1: [1, 0], xm: [0.5, 0], z0: [0, 0], z1: [0, 1], zm: [0, 0.5] }[p.mesa];
    const kathetos = p.mesa.startsWith('x');
    const aksonas = kathetos ? z : x;
    // Μοχλός: από τον άξονα προς το φύλλο (+x για x0, −x για x1, +z για z0, −z για z1). Η φορά ροπής είναι k × μοχλός· θέλουμε +y.
    const moxlos = { x0: x, x1: arn(x), xm: x, z0: z, z1: arn(z), zm: z }[p.mesa];
    const proY = proshmoProsFora(aksonas, moxlos, y);
    // K-099: κανένα σιωπηλό «|| 1»· εκφυλισμένο πλαίσιο (άξονας παράλληλος με τον μοχλό) → αποτυχία με λόγο.
    if (!proY) return { ok: false, logos: LOGOS_XORIS_FORA_PLAISIOU };
    return elegxosArthrosis({ ...base, typos: 'peristrofi', axonas: { simeio: se(...thesi), katefthynsi: aksonas }, oria: { kato: 0, pano: Math.sign(p.moires) * proY * rad } });
  });
}

/**
 * Όλες οι αρθρώσεις ενός feature, από την πρώτη πηγή που υπάρχει (πεδίο `arth` → OperationType + πλαίσιο).
 * Η πηγή των μεντεσέδων χρειάζεται τα γειτονικά στοιχεία, γι' αυτό τη δίνει ο καλών (apoAxonaMentesedon).
 * Επιστρέφει { arthroseis: [], choris: logos | null }.
 */
export function arthroseisStoixeiou(f, { leitourgia } = {}) {
  const apotelesma = lista => {
    const kales = lista.filter(r => r.ok).map(r => r.arthrosi).filter(a => !leitourgia || !a.leitourgia || a.leitourgia === leitourgia);
    return { arthroseis: kales, choris: kales.length ? null : (lista.find(r => !r.ok)?.logos || 'χωρίς άρθρωση') };
  };
  if (f?.arth) return apotelesma(apoPedioArth(f));
  if (f?.operationType) return apotelesma(protypaApoOperationType(f.operationType, f.plaisio, { gid: gidTou(f), leitourgia }));
  return { arthroseis: [], choris: 'χωρίς πηγή άρθρωσης στο IFC (Pset PAGONIS_Arthrosi ή OperationType)' };
}

// ─── Κίνηση πλεγμάτων ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Το αντίστροφο της thesiSimeiou για τις άκαμπτες αρθρώσεις (κόσμος): από τη θέση στην τιμή `timi` πίσω στο «κλειστό». */
function kleistoSimeio(a, timi, p) {
  const q = metavliti(a, timi), { simeio, katefthynsi: k } = a.axonas;
  if (a.typos === 'peristrofi') return peristrofiSimeiou(p, simeio, k, -q);
  if (a.typos === 'olisthisi') return [p[0] - k[0] * q, p[1] - k[1] * q, p[2] - k[2] * q];
  return null;   // τύλιγμα: δεν αντιστρέφεται (τα σημεία «μαζεύονται» στη γραμμή)
}

/**
 * Η αρχική θέση 0..1 μιας άρθρωσης: το DefaultValue του IFC, ή 0 (κλειστό) όταν λείπει. Το ένα σημείο για κάθε κινητό που
 * ξεκινά από τη θέση του μοντέλου.
 */
export const arxikiThesi = a => (arithmos(a?.timi) ? sfigkse(a.timi, 0, 1) : 0);

// Πλέγμα → συναρτήσεις που φέρνουν τα τυλιγμένα φυλλαράκια του στο κλειστό και επιστρέφουν την επαναφορά (ή null).
const TYLIGMENA = new WeakMap();
/**
 * Τρέχει το `fn` με τις κουρτίνες του πλέγματος στην κλειστή θέση και μετά τις ξαναβάζει εκεί που ήταν. Το χρειάζεται όποιος
 * ξαναφτιάχνει τη γεωμετρία (ylika.js ouraOmalis): το τύλιγμα μαζεύει τα σημεία στη γραμμή και δεν αντιστρέφεται, άρα από
 * τυλιγμένη κουρτίνα δεν ξαναβγαίνει η κλειστή.
 */
export function stoKleisto(mesh, fn) {
  const epanafora = (TYLIGMENA.get(mesh) || []).map(kleise => kleise()).filter(Boolean);
  try { return fn(); } finally { epanafora.forEach(f => f()); }
}

// Έκδοση γεωμετρίας: αυξάνει όταν ένα πλέγμα κινήθηκε πράγματι. Όποιος κρατά κάτι υπολογισμένο από τις θέσεις (ακμές, γέμισμα
// τομής, μέτρηση) κρατά μαζί και την έκδοση, και το ξαναφτιάχνει όταν άλλαξε. Η ομαλή σκίαση δεν μετρά: δεν μετακινεί τίποτα.
const ANOXI_KINISIS = 1e-5;   // τοπικές μονάδες (μ.): κάτω από αυτό είναι στρογγύλευση, όχι κίνηση
function neaEkdosi(mesh) { mesh.userData.ekdosiKinisis = (mesh.userData.ekdosiKinisis || 0) + 1; }
/** Η έκδοση ενός πλέγματος (0 = δεν κινήθηκε ποτέ). */
export const ekdosiKinisis = mesh => mesh?.userData?.ekdosiKinisis || 0;
/** Η έκδοση όλου του ορόφου: μόνο μεγαλώνει, άρα ίδια τιμή = τίποτα δεν κινήθηκε. */
export const ekdosiOrofou = rec => (rec?.meshes || []).reduce((s, o) => s + ekdosiKinisis(o), 0);

/**
 * Ο ελεγκτής κίνησης: κρατά τις αρχικές θέσεις (και κάθετους, αν υπάρχουν) των κορυφών κάθε κινητού feature και τις μετακινεί
 * για κάθε τιμή.
 * ΦΥΛ-ΣΦΑΛΜΑ-01: οι δείκτες κορυφών ισχύουν ΜΟΝΟ για το attribute `position` από το οποίο διαβάστηκαν. Η ομαλή σκίαση
 * (ylika.js ouraOmalis → omaliSkiasi, 3D-ΑΚΜ-02) ξαναφτιάχνει τη γεωμετρία ΜΕΤΑ τη φόρτωση: διπλασιάζει και αναδιατάσσει τις
 * κορυφές και βάζει κάθετους. Πριν, ο ελεγκτής έγραφε με τους παλιούς δείκτες στο νέο attribute: οι κορυφές ενός φύλλου
 * έπαιρναν θέσεις άλλων στοιχείων (τεράστια λοξά επίπεδα) και το «Κλείσιμο» δεν επανέφερε τίποτα. Τώρα κάθε πλέγμα ελέγχεται σε
 * κάθε κίνηση: αν άλλαξε το attribute, οι κορυφές ξαναδιαβάζονται από το νέο, και αν το στοιχείο ήταν ήδη ανοιχτό η «κλειστή»
 * θέση βγαίνει με την αντίστροφη κίνηση. Πρότυπο: τα three.js AnimationMixer / PropertyBinding δένουν ξανά όταν αλλάξει ο στόχος.
 * Κάθετοι: περιστρέφονται μαζί με το στοιχείο (αλλιώς η σκίαση του ανοιχτού φύλλου βγαίνει λάθος). Κβαντισμένες θέσεις
 * (Int16) των πλεγμάτων με κινητά στοιχεία γίνονται Float32: αλλιώς ένα φύλλο που ανοίγει έξω από το κουτί του πλέγματος κόβεται.
 * @param o { THREE, meshes, kinita: [{index, arthrosi}] } — index = feature id στο attribute `fid` / `_feature_id_0`.
 * Το `timi` του thesi είναι ένας αριθμός για όλα, ή συνάρτηση (arthrosi) → αριθμός όταν κάθε στοιχείο έχει δική του θέση.
 * @returns { thesi(timi, {filtro, akrives}?) → [{gid, timi}], timi(gid) → number, kinita, exeiPlegma(index) }
 */
export function elegktisKinisis({ THREE, meshes, kinita }) {
  const deiktes = new Set(kinita.map(k => k.index));
  const efarmogi = new Map();   // index → { arthrosi, t }: η κίνηση που έχουν ΤΩΡΑ οι κορυφές του (για την αντίστροφη)
  const plegmata = [];          // [{ mesh, pos, ana: Map<index, {kor, arx, kan}> }]
  const tmp = new THREE.Vector3(), M3 = new THREE.Matrix3();
  const indexTis = new Map(kinita.map(k => [k.arthrosi, k.index]));
  const fidTou = g => g?.getAttribute('fid') || g?.getAttribute('_feature_id_0');

  /** Διαβάζει (ξανά) τις κορυφές των κινητών features από το τρέχον attribute του πλέγματος. */
  function diavase(e, kleisto = false) {
    const g = e.mesh.geometry, fa = fidTou(g), nor = g?.getAttribute('normal');
    let pos = g?.getAttribute('position');
    e.pos = pos; e.ana = new Map();
    if (!fa || !pos) return;
    const anaIndex = new Map();
    for (let i = 0; i < fa.count; i++) {
      const id = Math.round(fa.getX(i)); if (!deiktes.has(id)) continue;
      if (!anaIndex.has(id)) anaIndex.set(id, []); anaIndex.get(id).push(i);
    }
    if (!anaIndex.size) return;
    if (pos.normalized && !(pos.array instanceof Float32Array)) {
      // Κβαντισμένες θέσεις (KHR_mesh_quantization, Int16 normalized): ένα φύλλο που ανοίγει έξω από το κουτί του πλέγματος
      // θα «κοβόταν» στο ±1 και δεν θα επανερχόταν. Τις κάνουμε Float32 (μόνο στα πλέγματα με κινητά στοιχεία), όπως το
      // dequantize του glTF-Transform· τα παλιά buffers της GPU ελευθερώνονται (dispose, όπως στο omaliSkiasi).
      const x = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { x[i * 3] = pos.getX(i); x[i * 3 + 1] = pos.getY(i); x[i * 3 + 2] = pos.getZ(i); }
      g.dispose(); g.setAttribute('position', (pos = e.pos = new THREE.BufferAttribute(x, 3)));
    }
    e.mesh.updateMatrixWorld(true);
    const M = e.mesh.matrixWorld, Minv = new THREE.Matrix4().copy(M).invert();
    const NM = M3.getNormalMatrix(M).clone(), NMinv = new THREE.Matrix3().getNormalMatrix(Minv);
    for (const [id, kor] of anaIndex) {
      const twra = kleisto ? null : efarmogi.get(id);   // ήδη κινημένο (π.χ. η ομαλή σκίαση έτρεξε με ανοιχτά φύλλα): πίσω στο «κλειστό»
      const pisw = twra && twra.t ? twra : null;
      const arx = new Float32Array(kor.length * 3), kan = nor ? new Float32Array(kor.length * 3) : null;
      kor.forEach((v, j) => {
        tmp.fromBufferAttribute(pos, v);
        if (pisw) {
          tmp.applyMatrix4(M);
          const w = kleistoSimeio(pisw.arthrosi, pisw.t, [tmp.x, tmp.y, tmp.z]);
          if (w) tmp.set(w[0], w[1], w[2]);
          tmp.applyMatrix4(Minv);
        }
        arx[j * 3] = tmp.x; arx[j * 3 + 1] = tmp.y; arx[j * 3 + 2] = tmp.z;
        if (!kan) return;
        tmp.fromBufferAttribute(nor, v);
        if (pisw && pisw.arthrosi.typos === 'peristrofi') {
          tmp.applyMatrix3(NM).normalize();
          const w = peristrofiSimeiou([tmp.x, tmp.y, tmp.z], [0, 0, 0], pisw.arthrosi.axonas.katefthynsi, -metavliti(pisw.arthrosi, pisw.t));
          tmp.set(w[0], w[1], w[2]).applyMatrix3(NMinv).normalize();
        }
        kan[j * 3] = tmp.x; kan[j * 3 + 1] = tmp.y; kan[j * 3 + 2] = tmp.z;
      });
      e.ana.set(id, { kor, arx, kan });
    }
  }

  /** Παίρνει πλέγματα στην κλειστή θέση του μοντέλου. */
  function pare(nea) {
    for (const mesh of nea) {
      if (!fidTou(mesh.geometry)) continue;
      const e = { mesh, pos: null, ana: new Map() };
      diavase(e, true); plegmata.push(e);
      if (kinita.some(k => k.arthrosi.typos === 'tyligma' && e.ana.has(k.index))) TYLIGMENA.set(mesh, [...(TYLIGMENA.get(mesh) || []), () => kleise(e)]);
    }
  }
  pare(meshes || []);
  /** Ξαναδιαβάζει τα πλέγματα που άλλαξαν γεωμετρία ή attribute θέσεων από την τελευταία ανάγνωση. */
  const freskare = () => { for (const e of plegmata) if (e.mesh.geometry?.getAttribute('position') !== e.pos) diavase(e); };

  const trexouses = new Map();   // gid|index → τιμή
  const kleidi = k => k.arthrosi.gid ?? `#${k.index}`;

  // akrives = false (ενδιάμεσα καρέ μιας κίνησης): το κουτί / η σφαίρα του πλέγματος μόνο μεγαλώνουν με τις κορυφές που
  // κινήθηκαν (φθηνό, ποτέ μικρότερα από το πραγματικό, άρα σωστό frustum culling)· ο πλήρης υπολογισμός σε όλο τον όροφο
  // (~60–80 ms ανά καρέ σε 1 εκατ. κορυφές) γίνεται μόνο με akrives = true (προεπιλογή, και στο τελευταίο καρέ).
  function thesi(timi, { filtro, akrives = true } = {}) {
    freskare();
    const kinithikan = [], allagmena = new Set();
    for (const k of kinita) {
      if (filtro && !filtro(k)) continue;
      const t = sfigkse(Number(typeof timi === 'function' ? timi(k.arthrosi) : timi) || 0, 0, 1);
      const q = metavliti(k.arthrosi, t), peristrofi = k.arthrosi.typos === 'peristrofi';
      for (const e of plegmata) {
        const meros = e.ana.get(k.index); if (!meros) continue;
        const { mesh, pos } = e, { kor, arx, kan } = meros;
        mesh.updateMatrixWorld(true);
        const M = mesh.matrixWorld, Minv = new THREE.Matrix4().copy(M).invert();
        let metakinithike = false;
        const kanon = pos.normalized === true, cl = a => (kanon ? Math.max(-1, Math.min(1, a)) : a);   // ασφάλεια: κανονικά Float32 πια (diavase)
        kor.forEach((v, j) => {
          tmp.set(arx[j * 3], arx[j * 3 + 1], arx[j * 3 + 2]).applyMatrix4(M);
          const w = thesiSimeiou(k.arthrosi, t, [tmp.x, tmp.y, tmp.z]);
          tmp.set(w[0], w[1], w[2]).applyMatrix4(Minv);
          if (!metakinithike) metakinithike = ['x', 'y', 'z'].some((n, i) => Math.abs(pos.getComponent(v, i) - Math.fround(tmp[n])) > ANOXI_KINISIS);
          pos.setXYZ(v, cl(tmp.x), cl(tmp.y), cl(tmp.z));
          if (!akrives) { const g = mesh.geometry; tmp.set(pos.getX(v), pos.getY(v), pos.getZ(v)); g.boundingBox?.expandByPoint(tmp); g.boundingSphere?.expandByPoint(tmp); }
        });
        pos.needsUpdate = true; allagmena.add(mesh);
        if (metakinithike) neaEkdosi(mesh);
        const nor = mesh.geometry.getAttribute('normal');
        if (kan && nor) {
          const NM = new THREE.Matrix3().getNormalMatrix(M), NMinv = new THREE.Matrix3().getNormalMatrix(Minv);
          kor.forEach((v, j) => {
            tmp.set(kan[j * 3], kan[j * 3 + 1], kan[j * 3 + 2]);
            if (peristrofi) {
              tmp.applyMatrix3(NM).normalize();
              const w = peristrofiSimeiou([tmp.x, tmp.y, tmp.z], [0, 0, 0], k.arthrosi.axonas.katefthynsi, q);
              tmp.set(w[0], w[1], w[2]).applyMatrix3(NMinv).normalize();
            }
            nor.setXYZ(v, tmp.x, tmp.y, tmp.z);
          });
          nor.needsUpdate = true;
        }
      }
      efarmogi.set(k.index, { arthrosi: k.arthrosi, t });
      trexouses.set(kleidi(k), t);
      kinithikan.push({ gid: k.arthrosi.gid, timi: t });
    }
    for (const mesh of allagmena) {
      const g = mesh.geometry;
      if (akrives || !g.boundingBox) g.computeBoundingBox();
      if (akrives || !g.boundingSphere) g.computeBoundingSphere();
    }
    return kinithikan;
  }
  /** Τα τυλιγμένα φυλλαράκια ενός πλέγματος στο κλειστό· επιστρέφει την επαναφορά, ή null αν δεν υπάρχει τυλιγμένο. */
  function kleise(e) {
    freskare();
    const tyligmena = kinita.filter(k => k.arthrosi.typos === 'tyligma' && e.ana.has(k.index) && efarmogi.get(k.index)?.t);
    if (!tyligmena.length) return null;
    const pos = e.pos, prin = pos.array.slice(), theseis = new Map(tyligmena.map(k => [k.arthrosi, efarmogi.get(k.index).t]));
    for (const k of tyligmena) {
      const { kor, arx } = e.ana.get(k.index);
      kor.forEach((v, j) => pos.setXYZ(v, arx[j * 3], arx[j * 3 + 1], arx[j * 3 + 2]));
    }
    return () => {
      if (e.mesh.geometry.getAttribute('position') === pos) { pos.array.set(prin); return; }   // ίδια γεωμετρία: καμία κίνηση
      for (const k of tyligmena) efarmogi.delete(k.index);   // το νέο attribute διαβάζεται ως κλειστό
      diavase(e);
      thesi(a => theseis.get(a), { filtro: k => theseis.has(k.arthrosi) });
    };
  }
  // Πλέγμα που έρχεται μετά (αναλυτικό κούφωμα): από την κλειστή θέση εκεί όπου είναι τώρα το στοιχείο του
  diloseElegkti(meshes || [], { diavase: pare, efarmose() { thesi(a => efarmogi.get(indexTis.get(a)).t, { filtro: k => { const x = efarmogi.get(k.index); return !!x?.t && x.arthrosi === k.arthrosi; } }); } });
  const exeiPlegma = index => { freskare(); return plegmata.some(e => e.ana.has(index)); };
  return { thesi, timi: gid => trexouses.get(gid) ?? 0, kinita, exeiPlegma };
}

// ─── Στοίβα φυλλαρακιών (παραμετρικό ρολό) ────────────────────────────────────────────────────────────────────────────
// Το ίδιο «τύλιγμα» με επαναλαμβανόμενο φυλλαράκι: αντί να μετακινούνται κορυφές, αλλάζουν το πλήθος και οι θέσεις των
// αντιτύπων ενός InstancedMesh. Όπως το Array του Blender και το επαναλαμβανόμενο curtain panel του Revit.

/**
 * Τα φυλλαράκια ενός ρολού για τιμή 0..1. Το ακάλυπτο ύψος κάτω από τη γραμμή τυλίγματος είναι `pano - q`· το πλήθος είναι
 * το πηλίκο του με το βήμα, προς τα πάνω. Το πάνω φυλλαράκι μπορεί να είναι εν μέρει μέσα στο κουτί, όπως στο πραγματικό ρολό.
 * @returns {{plithos: number, apostaseis: number[]}} apostaseis[k] = πόσα μ. κάτω από τη γραμμή είναι η κάτω ακμή του
 *   φυλλαρακιού k (0 = το κατώτερο)
 */
export function stoivaTyligmatos(a, timi, vima) {
  const { typika } = kourtinaTyligmatos(a, timi, { vima });
  return { plithos: typika.length, apostaseis: typika };
}

/**
 * Κουρτίνα από τρία είδη φυλλαρακιών, από κάτω προς τα πάνω: τερματικό (κάτω μπάρα), n τυπικά ανά `vima`, πρώτο (στον άξονα
 * τυλίγματος). `proto` και `termatiko` = τα ύψη τους· 0 = δεν υπάρχει. Το n βγαίνει μία φορά, από το ύψος της κλειστής θέσης, προς
 * τα πάνω: ό,τι περισσεύει όταν το ύψος δεν διαιρείται ακριβώς μένει μέσα στο κουτί, ποτέ κενό κάτω από αυτό. Στο άνοιγμα η
 * κουρτίνα ανεβαίνει ολόκληρη και ένα φυλλαράκι φεύγει μόλις η κάτω ακμή του φτάσει στη γραμμή: πρώτα το πρώτο, τελευταίο το τερματικό.
 * @returns {{typika: number[], proto: number[], termatiko: number[]}} πόσα μ. κάτω από τη γραμμή είναι η κάτω ακμή όσων φαίνονται
 */
export function kourtinaTyligmatos(a, timi, { vima, proto = 0, termatiko = 0 }) {
  if (a?.typos !== 'tyligma' || !arithmos(vima) || vima <= 0) return { typika: [], proto: [], termatiko: [] };
  const ano = x => Math.max(0, Math.ceil(x / vima - 1e-6));   // ανοχή: 2,2 / 0,055 = 40, όχι 41
  const ypsos = a.oria.pano - metavliti(a, timi), kleisto = a.oria.pano - metavliti(a, 0);
  const n = ano(kleisto - proto - termatiko), fainetai = d => (d > vima * 1e-6 ? [d] : []);
  return {
    typika: Array.from({ length: Math.min(n, ano(ypsos - termatiko)) }, (_, k) => ypsos - termatiko - k * vima),
    proto: proto > 0 ? fainetai(ypsos - termatiko - n * vima) : [],
    termatiko: termatiko > 0 ? fainetai(ypsos) : [],
  };
}

/**
 * Ο ελεγκτής μιας στοίβας. Το `mesh` είναι InstancedMesh με χωρητικότητα για την κλειστή θέση και γεωμετρία που έχει την κάτω
 * ακμή του φυλλαρακιού πάνω στη γραμμή τυλίγματος. Κάθε αντίτυπο παίρνει μόνο μετατόπιση: τα κάθετα και η σκίαση δεν αλλάζουν.
 * `proto` / `termatiko` = {mesh, ypsos} του πρώτου και του τερματικού φυλλαρακιού, αν τα έχει ο τύπος του ρολού.
 */
export function elegktisStoivas({ THREE, mesh, arthrosi, vima, proto = null, termatiko = null }) {
  const M = new THREE.Matrix4(), v = new THREE.Vector3(), k = arthrosi.axonas.katefthynsi;
  let trexousa = 0;
  function thesi(timi) {
    const prin = trexousa;
    trexousa = sfigkse(Number(timi) || 0, 0, 1);
    const meri = kourtinaTyligmatos(arthrosi, trexousa, { vima, proto: proto?.ypsos, termatiko: termatiko?.ypsos });
    topothetise(mesh, meri.typika, trexousa !== prin);
    if (proto) topothetise(proto.mesh, meri.proto, trexousa !== prin);
    if (termatiko) topothetise(termatiko.mesh, meri.termatiko, trexousa !== prin);
    return meri.typika.length;
  }
  function topothetise(mesh, apostaseis, kinithike) {
    if (kinithike) neaEkdosi(mesh);
    mesh.updateWorldMatrix(true, false);
    const topiko = new THREE.Matrix3().setFromMatrix4(mesh.matrixWorld).invert();   // διάνυσμα κόσμου → τοπικό
    apostaseis.forEach((d, i) => {
      v.set(-k[0] * d, -k[1] * d, -k[2] * d).applyMatrix3(topiko);
      mesh.setMatrixAt(i, M.makeTranslation(v.x, v.y, v.z));
    });
    mesh.count = apostaseis.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingBox = null; mesh.boundingSphere = null;   // ξαναϋπολογίζονται όταν χρειαστούν (κλικ, frustum)
  }
  return { thesi, timi: () => trexousa };
}
