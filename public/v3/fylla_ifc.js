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

// ΚΟΥΦ-ΦΟΡΑ-02 (#686): το φύλλο ανοίγει προς το πεδίο `fora: [x, y, z]` του feature (μοναδιαίο, κόσμος, Y πάνω), από το IFC.
// Νέο GLB (το `pedia` του montelo_3d_index.json έχει «fora»): φύλλο χωρίς fora, ή με fora σχεδόν κάθετο στην κίνηση, μένει
// κλειστό και μπαίνει στο `choris`. Παλιό GLB (χωρίς «fora» στο pedia): η σημερινή φορά +1, με ένδειξη «χωρίς πηγή».

import { apoAxonaMentesedon, elegktisKinisis, peristrofiSimeiou, proshmoProsFora } from './arthroseis.js';

export const GWNIA_ANOIGMATOS = 90;       // μοίρες, προεπιλογή (στο #477: από το Pset)
/** Κάτω από αυτό το |συνημίτονο| ανάμεσα στην κίνηση του ελεύθερου άκρου και στο fora, η φορά θεωρείται άγνωστη. */
export const ELAXISTO_FORAS = 0.2;
export const LOGOS_XORIS_FORA = 'χωρίς φορά ανοίγματος στο IFC';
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

/**
 * Από τα features ενός ορόφου: τα φύλλα με τον άξονά τους.
 * ΦΥΛ-ΣΦΑΛΜΑ-01 (#550, απόφαση Γιώργου 24/12): ανοίγει το ΠΡΑΓΜΑΤΙΚΟ φύλλο του κουφώματος, δηλαδή το προφίλ (IfcMember) ΜΑΖΙ με
 * τον υαλοπίνακά του: τα IfcPlate του ίδιου κουφώματος (ίδιος `goneas`) που βρίσκονται μέσα στο κουτί του φύλλου (`meli`).
 * Πριν γύριζε μόνο το ανθρακί προφίλ και το τζάμι έμενε στο τελάρο. Τίποτα δεν φτιάχνεται από κώδικα· ό,τι λείπει από το GLB μένει κλειστό. Άξονας = {p0: κάτω μεντεσές, p1: πάνω μεντεσές} (κέντρα, κόσμος).
 * @returns {{fylla: {index, gid, onoma, axonas: {p0, p1}, meli: number[]}[], choris: {index, gid, onoma, logos}[]}}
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
    const fora = Array.isArray(f.fora) && f.fora.length === 3 && f.fora.every(Number.isFinite) ? [...f.fora] : null;
    fylla.push({ index, gid, onoma: f.n, axonas: { p0: kato[0].c, p1: pano[0].c }, kentro: kentro(f.bb), fora, meli: tzamiaTou(f) });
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

/** Έχει το ευρετήριο του μοντέλου (montelo_3d_index.json) το πεδίο «fora»; Δέχεται λίστα ονομάτων ή αντικείμενο. */
export const exeiPedioFora = pedia => (Array.isArray(pedia) ? pedia.includes('fora') : !!pedia && typeof pedia === 'object' && 'fora' in pedia);

/**
 * Πρόσημο ανοίγματος ενός φύλλου προς το `fora` του (κοινός τύπος του arthroseis.js): μοχλός = από τον άξονα προς το κέντρο
 * του φύλλου, κάθετα στον άξονα. → +1 / −1, ή 0 (χωρίς fora / σχεδόν κάθετο).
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

/** Όριο της άρθρωσης που φτιάχνει ο προσαρμογέας (μοίρες): η `thesi(moires)` δέχεται οποιαδήποτε γωνία ως το όριο. */
const ORIO_MOIRON = 180;

/**
 * Ο ελεγκτής των φύλλων ενός ορόφου (προσαρμογέας πάνω στο arthroseis.js).
 * @param {object} o  { THREE, feats, meshes, meFora }: meshes = τα πλέγματα του ορόφου (με attribute `fid` ή `_feature_id_0`)·
 *   meFora = το GLB είναι νέο (το pedia του ευρετηρίου έχει «fora»): η φορά βγαίνει ΜΟΝΟ από το fora κάθε φύλλου.
 * @returns {{ fylla, choris, foraXorisPigi: boolean, thesi(moires, {kateythynsi}?): {gid, gwnia}[], gwnia: () => number, anoikta: () => boolean }}
 *   Θετική γωνία = προς το fora (νέο GLB) ή η σημερινή φορά +1 (παλιό GLB, foraXorisPigi: true).
 */
export function fyllaIfc({ THREE, feats, meshes, meFora = false }) {
  const { fylla: oleta, choris } = vresFylla(feats);
  const fylla = [];
  for (const l of oleta) {
    if (!meFora) { fylla.push({ ...l, proshmo: 1 }); continue; }
    const proshmo = proshmoFyllou(l);
    if (proshmo) fylla.push({ ...l, proshmo });
    else choris.push({ index: l.index, gid: l.gid, onoma: l.onoma, logos: LOGOS_XORIS_FORA });
  }
  // Δύο αρθρώσεις ανά φύλλο (φορά +1 / −1, όριο 0..ORIO_MOIRON μοίρες)· η τιμή 0..1 = |γωνία| / ORIO_MOIRON.
  const kinita = [];
  for (const l of fylla) {
    for (const fora of [1, -1]) {
      const r = apoAxonaMentesedon(l.axonas, { gid: l.gid, moires: ORIO_MOIRON, fora: fora * l.proshmo });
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

  return { fylla, choris, foraXorisPigi: !meFora, thesi, gwnia: () => trexousa, anoikta: () => trexousa !== 0 };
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
      if (!ele.has(rec)) { const c = fyllaIfc({ THREE, feats: rec.feats, meshes: rec.meshes, meFora: exeiPedioFora(v3?.euretirio?.pedia) }); if (trexousa) c.thesi(trexousa); ele.set(rec, c); }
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
    /** Παλιό GLB (χωρίς «fora» στο pedia): η φορά των φύλλων είναι η σταθερή +1, όχι από το IFC. */
    foraXorisPigi: () => !exeiPedioFora(v3?.euretirio?.pedia),
    plithos: () => ola().reduce((s, [, c]) => s + c.fylla.length, 0),
  };
}
