// 3D-ΚΟΥΦ-ΦΥΛ-01 (#492 β, βάση του #477): τα ανοιγόμενα φύλλα του IFC (IfcMember «ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ» / «…_ΔΕΞΙ») ανοίγουν
// γύρω από τον άξονα των μεντεσέδων τους, με γωνία σε μοίρες ως παράμετρο (στο #477 θα την καθορίζει το Pset του μοντέλου).
// Μία πηγή αλήθειας (Κ-099): τα φύλλα, οι μεντεσέδες και τα GlobalId ΜΟΝΟ από τα features του IFC (το GLB)· τίποτα χειροποίητο.
//
// Άξονας: οι μεντεσέδες του IFC είναι IfcDiscreteAccessory «ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ» / «ΜΕΝΤΕΣΕΣ_ΚΑΤΩ» (ένας πάνω κι ένας κάτω ανά φύλλο).
// Ο μεντεσές ανήκει στο φύλλο όταν το κουτί του (bb) αγγίζει το κουτί του φύλλου· ο άξονας περνά από τα κέντρα του πάνω
// και του κάτω μεντεσέ. Φύλλο χωρίς δύο μεντεσέδες ΔΕΝ κινείται (ούτε μαντεύεται πλευρά): μένει στη λίστα `choris` της αναφοράς.
// Μετακινούνται οι κορυφές του ίδιου του στοιχείου (ίδιο πλέγμα, ίδιο GlobalId, ίδια επιλογή/χρώμα), από τα αρχικά τους
// (η θέση «κλειστό» φυλάσσεται μία φορά· η σκίαση είναι flat, χωρίς κάθετους) — άρα το κλείσιμο επαναφέρει ακριβώς το μοντέλο και δεν συσσωρεύεται σφάλμα.
// ΚΙΝ-02 (#528, ADR-0014): το module είναι πλέον ΛΕΠΤΟΣ ΠΡΟΣΑΡΜΟΓΕΑΣ πάνω στο arthroseis.js (vresFylla → apoAxonaMentesedon →
// elegktisKinisis)· η περιστροφή και η κίνηση των κορυφών ζουν ΜΟΝΟ εκεί. Εδώ μένει η αναγνώριση φύλλων / μεντεσέδων από τα features.

import { apoAxonaMentesedon, elegktisKinisis, peristrofiSimeiou } from './arthroseis.js';

export const GWNIA_ANOIGMATOS = 90;       // μοίρες, προεπιλογή (στο #477: από το Pset)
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
 * ΚΙΝ-02 (#528, μπαλκονόπορτες): η φορά (+1 / −1 της apoAxonaMentesedon) με την οποία το φύλλο ανοίγει ΠΡΟΣ την πλευρά των
 * μεντεσέδων του. Ο μεντεσές (το «κότσι») προεξέχει στην όψη προς την οποία ανοίγει το φύλλο· στο IFC τα δύο φύλλα ενός
 * δίφυλλου έχουν μεντεσέδες στους απέναντι ορθοστάτες και στην ΙΔΙΑ όψη, άρα έτσι ανοίγουν και τα δύο προς τα ίδια (μέσα).
 * Πριν όλα τα φύλλα γύριζαν με την ίδια φορά γύρω από τον άξονά τους: σε δίφυλλο το ένα άνοιγε μέσα και το άλλο έξω.
 * Πάχος φύλλου = η οριζόντια διάσταση του κουτιού του που είναι σαφώς μικρότερη (κούφωμα παράλληλο στους άξονες του κόσμου).
 * Χωρίς πλευρά από τους μεντεσέδες (στο μέσο του πάχους ή λοξό κουτί) ΔΕΝ μαντεύεται: επιστρέφει `null` και το φύλλο μένει κλειστό (Κ-099).
 * `kouties` (προαιρετικό): τα κουτιά των δύο μεντεσέδων· με αυτά η πλευρά είναι εκείνη όπου ο μεντεσές βγαίνει ΕΞΩ από την όψη του φύλλου.
 * Το πρόσημο `kateythynsi` (σχετική φορά ±1) του `fyllaIfc` προστίθεται πάνω σε αυτή τη φορά.
 * @returns {{fora: 1|-1, pleura: 'mentesedes'}|null}
 */
export function foraApoMentesedes(bb, { p0, p1 }, kouties = []) {
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const kath = [0, 1, 2].reduce((a, i) => (Math.abs(d[i]) > Math.abs(d[a]) ? i : a), 0);
  const [a, b] = [0, 1, 2].filter(i => i !== kath);
  const ek = i => bb[i + 3] - bb[i];
  const [paxos, platos] = ek(a) <= ek(b) ? [a, b] : [b, a];
  if (!(ek(paxos) < 0.5 * ek(platos))) return null;
  const c = kentro(bb);
  let s = (p0[paxos] + p1[paxos]) / 2 - c[paxos];              // πού βρίσκονται οι μεντεσέδες ως προς το μέσο του πάχους
  if (kouties.length) {                                       // αυστηρό κριτήριο: το κουτί του μεντεσέ βγαίνει έξω από την όψη
    const eksw = kouties.map(k => (k[paxos + 3] > bb[paxos + 3] + ANOXI_PLEYRAS ? 1 : 0) - (k[paxos] < bb[paxos] - ANOXI_PLEYRAS ? 1 : 0));
    const t = eksw.reduce((x, y) => x + y, 0);
    s = t > 0 ? 1 : t < 0 ? -1 : 0;
  }
  const w = Math.sign(c[platos] - (p0[platos] + p1[platos]) / 2); // από τον άξονα προς το σώμα του φύλλου
  if (Math.abs(s) < (kouties.length ? 0.5 : ANOXI_PLEYRAS) || !w) return null;
  const wv = [0, 0, 0]; wv[platos] = w;
  const n = [d[1] * wv[2] - d[2] * wv[1], d[2] * wv[0] - d[0] * wv[2], d[0] * wv[1] - d[1] * wv[0]];   // d × w: πού πάει η ελεύθερη ακμή με +γωνία
  return { fora: n[paxos] * s > 0 ? 1 : -1, pleura: 'mentesedes' };
}

/**
 * Από τα features ενός ορόφου: τα φύλλα με τον άξονά τους.
 * ΦΥΛ-ΣΦΑΛΜΑ-01 (#550, απόφαση Γιώργου 24/12): ανοίγει το ΠΡΑΓΜΑΤΙΚΟ φύλλο του κουφώματος, δηλαδή το προφίλ (IfcMember) ΜΑΖΙ με
 * τον υαλοπίνακά του: τα IfcPlate του ίδιου κουφώματος (ίδιος `goneas`) που βρίσκονται μέσα στο κουτί του φύλλου (`meli`).
 * Πριν γύριζε μόνο το ανθρακί προφίλ και το τζάμι έμενε στο τελάρο. Τίποτα δεν φτιάχνεται από κώδικα· ό,τι λείπει από το GLB μένει κλειστό. Άξονας = {p0: κάτω μεντεσές, p1: πάνω μεντεσές} (κέντρα, κόσμος).
 * @returns {{fylla: {index, gid, onoma, axonas: {p0, p1}, meli: number[], fora: 1|-1, pleura: string}[], choris: {index, gid, onoma, logos}[]}}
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
    const pleura = foraApoMentesedes(f.bb, axonas, [kato[0].bb, pano[0].bb]);
    if (!pleura) { choris.push({ index, gid, onoma: f.n, logos: 'χωρίς πλευρά μεντεσέδων' }); return; }
    fylla.push({ index, gid, onoma: f.n, axonas, meli: tzamiaTou(f), ...pleura });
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

/** Όριο της άρθρωσης που φτιάχνει ο προσαρμογέας (μοίρες): η `thesi(moires)` δέχεται οποιαδήποτε γωνία ως το όριο. */
const ORIO_MOIRON = 180;

/**
 * Ο ελεγκτής των φύλλων ενός ορόφου (προσαρμογέας πάνω στο arthroseis.js).
 * @param {object} o  { THREE, feats, meshes }: meshes = τα πλέγματα του ορόφου (με attribute `fid` ή `_feature_id_0`).
 * @returns {{ fylla, choris, thesi(moires, {kateythynsi}?): {gid, gwnia}[], gwnia: () => number, anoikta: () => boolean }}
 */
export function fyllaIfc({ THREE, feats, meshes }) {
  const { fylla, choris } = vresFylla(feats);
  // Δύο αρθρώσεις ανά φύλλο (φορά +1 / −1, όριο 0..ORIO_MOIRON μοίρες)· η τιμή 0..1 = |γωνία| / ORIO_MOIRON.
  const kinita = [];
  for (const l of fylla) {
    for (const fora of [1, -1]) {
      // `fora` = σχετική (+1 = προς την πλευρά των μεντεσέδων)· η απόλυτη φορά γύρω από τον άξονα βγαίνει από το φύλλο
      const r = apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: ORIO_MOIRON, fora: fora * (l.fora || 1) });
      if (r.ok) for (const index of [l.index, ...(l.meli || [])]) kinita.push({ index, fora, arthrosi: r.arthrosi });
      else if (fora === 1) choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: r.logos });
    }
  }
  const kinisi = elegktisKinisis({ THREE, meshes, kinita });
  let trexousa = 0;

  function thesi(moires, { kateythynsi = 1 } = {}) {
    const g = Number(moires) || 0;
    const fora = (g < 0 ? -1 : 1) * (kateythynsi < 0 ? -1 : 1);
    const k = kinisi.thesi(Math.min(Math.abs(g), ORIO_MOIRON) / ORIO_MOIRON, { filtro: x => x.fora === fora });
    trexousa = g;
    const eidi = new Set();   // ένα αποτέλεσμα ανά φύλλο (προφίλ + τζάμι κινούνται με την ίδια άρθρωση)
    return k.filter(x => !eidi.has(x.gid) && eidi.add(x.gid) && kinisi.exeiPlegma(kinita.find(y => y.arthrosi.gid === x.gid).index)).map(x => ({ gid: x.gid, gwnia: g }));
  }

  return { fylla, choris, thesi, gwnia: () => trexousa, anoikta: () => trexousa !== 0 };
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
    plithos: () => ola().reduce((s, [, c]) => s + c.fylla.length, 0),
  };
}
