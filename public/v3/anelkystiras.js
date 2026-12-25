// ΚΙΝ-03 (εισιτήριο 710, ADR-0014): ο θάλαμος του ανελκυστήρα κινείται στο 3D και σταματά ΑΚΡΙΒΩΣ σε κάθε όροφο.
// Μία πηγή αλήθειας (Κ-099): ανελκυστήρας = IfcTransportElement με PredefinedType ELEVATOR (IFC 4.3
// IfcTransportElementTypeEnum) και άρθρωση PRISMATIC σε κατακόρυφο άξονα στο Pset `PAGONIS_Arthrosi`, όπως τη γράφει η
// εντολή `glb-arthroseis` του pagonis-bim στο πεδίο `arth` του feature. Στάσεις, κατά σειρά προτεραιότητας:
//   1. `Stops` της άρθρωσης (στάθμες κόσμου του 3D, Y πάνω, μ.), αν τις γράφει η εξαγωγή·
//   2. οι στάθμες των ορόφων του ευρετηρίου (IfcBuildingStorey: FFL, αλλιώς L) μέσα στα όρια της άρθρωσης. Η τομή της κάτοψης
//      δεν είναι στάθμη δαπέδου: όροφος χωρίς FFL / L δεν δίνει στάση (Κ-099, τίποτα δεν μαντεύεται).
// Χωρίς άρθρωση στο IFC τίποτα δεν κινείται· ο ανελκυστήρας μπαίνει στη λίστα `choris` με τον λόγο (τίποτα δεν μαντεύεται).
//
// Η θέση του IFC είναι q = 0 (ο θάλαμος όπως χτίστηκε)· η στάση αναφοράς είναι η στάθμη που είναι πιο κοντά στο δάπεδο του
// θαλάμου (κάτω άκρο του bb). Κάθε στάση i απέχει q_i = (στάθμη_i − στάθμη_αναφοράς) / k_y κατά τον άξονα. Κινούνται ο
// θάλαμος και τα μέρη του (features με `goneas` = GlobalId του θαλάμου, IfcRelAggregates), ποτέ το φρέαρ.
// Κίνηση: ομαλή καμπύλη (smoothstep, μονότονη ⇒ καμία υπέρβαση) που τελειώνει ακριβώς στη στάθμη· με μειωμένη κίνηση
// (prefers-reduced-motion, WCAG 2.3.3) αμέσως. Καθαρή λογική, χωρίς DOM και χωρίς καθολικά: raf / meiomeni από τη σελίδα.
// Πρότυπο: ο «elevator controller» των προσομοιωτών (στάσεις = επίπεδα, κίνηση από στάση σε στάση) πάνω στο PrismaticJoint
// του URDF / OpenUSD, όπως όλες οι κινήσεις του ADR-0014.

import { apoPedioArth, elegktisKinisis, metavliti } from './arthroseis.js';
import { metavasi } from './skiastra_ifc.js';

export const MS_ANA_OROFO = 2500;          // διάρκεια ανά όροφο διαδρομής (ms)
/** Χρόνοι (ADR-01 σημ. 5): επιλογή msAnaOrofo· η σταθερά πάνω = ψευδώνυμο. */
export const PROEPILOGES_ANELKYSTIRA = Object.freeze({ msAnaOrofo: MS_ANA_OROFO });
const ANOXI_STASIS = 0.02;                 // μ.: δύο στάθμες πιο κοντά από αυτό είναι η ίδια στάση
const ANOXI_ORION = 0.01;                  // μ.: ανοχή στα όρια της άρθρωσης
const ANOXI_KATAKORYFOU = 1e-3;            // |k_y| ≥ 1 − ε ⇒ κατακόρυφος άξονας

const arithmos = x => typeof x === 'number' && Number.isFinite(x);
const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const typosToy = f => String(typeof f?.ifc === 'string' ? f.ifc.split('.')[1] || '' : '').toUpperCase();
const gidToy = f => (Array.isArray(f?.gid) ? f.gid[0] : f?.gid);
const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);

export const XORIS_ARTHROSI = 'χωρίς άρθρωση στο IFC (Pset PAGONIS_Arthrosi, PRISMATIC σε κατακόρυφο άξονα, στον θάλαμο)';
export const IFC_EKTOS_ORION = 'η θέση του IFC έξω από τα όρια της άρθρωσης (LowerLimit ≤ 0 ≤ UpperLimit)';

/** Ανελκυστήρας: IfcTransportElement.ELEVATOR (όχι κυλιόμενη σκάλα, γερανός κ.λπ.). */
export const einaiAnelkystiras = f => klasiToy(f) === 'IfcTransportElement' && typosToy(f) === 'ELEVATOR';

/** Η άρθρωση είναι ολίσθηση σε κατακόρυφο άξονα (±Y του 3D). */
export const katakoryfi = a => a?.typos === 'olisthisi' && Math.abs(a.axonas.katefthynsi[1]) >= 1 - ANOXI_KATAKORYFOU;

/** Στάθμη δαπέδου ενός ορόφου του ευρετηρίου: FFL, αλλιώς L, αλλιώς null (ποτέ από την τομή της κάτοψης, Κ-099). */
export function stathmiOrofou(o) {
  const s = o?.stathmes || {};
  if (arithmos(s.FFL)) return s.FFL;
  return arithmos(s.L) ? s.L : null;
}

/** Υποψήφιες στάσεις από τους ορόφους του ευρετηρίου: [{ypsos, orofos, onoma}], μία ανά στάθμη. */
export function stathmesOrofon(orofoi) {
  const out = [];
  for (const o of orofoi || []) {
    const ypsos = stathmiOrofou(o);
    if (ypsos == null || out.some(x => Math.abs(x.ypsos - ypsos) < ANOXI_STASIS)) continue;
    out.push({ ypsos, orofos: String(o.id), onoma: o.onoma ?? String(o.id) });
  }
  return out;
}

/**
 * Οι `Stops` της άρθρωσης (αν τις γράφει η εξαγωγή): [{ypsos, orofos, onoma}], ονόματα από τον όροφο της ίδιας στάθμης.
 * Χωρίς `Stops` ή με κενό πίνακα null ⇒ στάσεις από τους ορόφους.
 */
export function staseisApoArth(raw, orofoi = []) {
  const l = Array.isArray(raw?.Stops) ? raw.Stops : null;
  if (!l?.length) return null;
  const ono = stathmesOrofon(orofoi);
  return l.filter(arithmos).map(ypsos => {
    const o = ono.find(x => Math.abs(x.ypsos - ypsos) < ANOXI_STASIS);
    return { ypsos, orofos: o?.orofos ?? null, onoma: o?.onoma ?? `${ypsos.toFixed(2)} μ.` };
  });
}

/**
 * Οι στάσεις ενός θαλάμου (καθαρή λογική). Επιστρέφει [{t, q, ypsos, orofos, onoma}] ταξινομημένες από κάτω προς τα πάνω,
 * μόνο όσες είναι μέσα στα όρια της άρθρωσης. t = κανονικοποιημένη τιμή της άρθρωσης (0..1) που φέρνει τον θάλαμο ακριβώς στη
 * στάθμη· q = μετατόπιση από τη θέση του IFC κατά τον άξονα (μ.).
 * @param o { arthrosi (ελεγμένη, κατακόρυφη ολίσθηση), vasi (στάθμη δαπέδου του θαλάμου όπως χτίστηκε), ypopsifies }
 */
export function staseisAnelkystira({ arthrosi, vasi, ypopsifies }) {
  const l = (ypopsifies || []).filter(x => arithmos(x?.ypsos));
  if (!l.length || !arithmos(vasi) || !katakoryfi(arthrosi)) return [];
  const ky = arthrosi.axonas.katefthynsi[1];
  const anafora = l.reduce((a, x) => (Math.abs(x.ypsos - vasi) < Math.abs(a.ypsos - vasi) ? x : a));
  const kleisto = metavliti(arthrosi, 0), anoixto = metavliti(arthrosi, 1), evros = anoixto - kleisto;
  const { kato, pano } = arthrosi.oria;
  const out = [];
  for (const x of l) {
    const q = (x.ypsos - anafora.ypsos) / ky;
    if (q < kato - ANOXI_ORION || q > pano + ANOXI_ORION) continue;
    if (out.some(s => Math.abs(s.ypsos - x.ypsos) < ANOXI_STASIS)) continue;
    const t = Math.abs(evros) < 1e-12 ? 0 : Math.min(1, Math.max(0, (q - kleisto) / evros));
    out.push({ t, q, ypsos: x.ypsos, orofos: x.orofos ?? null, onoma: x.onoma ?? null });
  }
  return out.sort((a, b) => a.ypsos - b.ypsos);
}

/** Η τιμή t της θέσης του IFC (q = 0): εκεί είναι ο θάλαμος όταν φορτώνει. */
export const timiIfc = a => { const k = metavliti(a, 0), e = metavliti(a, 1) - k; return Math.abs(e) < 1e-12 ? 0 : Math.min(1, Math.max(0, -k / e)); };

/**
 * Από τα features ενός ορόφου: οι θάλαμοι που κινούνται και όσοι ανελκυστήρες δεν κινούνται (με λόγο).
 * @returns {{anelkystires: {index, gid, onoma, arthrosi, vasi, meri: number[], raw}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresAnelkystires(feats) {
  const anelkystires = [], choris = [];
  (feats || []).forEach((f, index) => {
    if (!einaiAnelkystiras(f)) return;
    const gid = gidToy(f), onoma = f.n;
    if (!f.arth) { choris.push({ index, gid, onoma, logos: XORIS_ARTHROSI }); return; }
    const lista = apoPedioArth(f), kales = lista.filter(r => r.ok).map(r => r.arthrosi);
    if (!kales.length) { choris.push({ index, gid, onoma, logos: lista.find(r => !r.ok)?.logos || 'κενή άρθρωση PAGONIS_Arthrosi' }); return; }
    const arthrosi = kales.find(katakoryfi);
    if (!arthrosi) { choris.push({ index, gid, onoma, logos: 'η άρθρωση δεν είναι ολίσθηση σε κατακόρυφο άξονα (PRISMATIC, AxisDirection ±Y)' }); return; }
    if (!bbValid(f.bb)) { choris.push({ index, gid, onoma, logos: 'χωρίς όρια (bb) στο GLB: άγνωστη στάθμη του θαλάμου' }); return; }
    // ο θάλαμος φαίνεται εκεί που χτίστηκε (q = 0): αν αυτό είναι έξω από τα όρια, η τρέχουσα στάση θα ήταν λάθος και η
    // πρώτη κίνηση θα έκανε άλμα στο όριο ⇒ καμία κίνηση, με λόγο
    if (arthrosi.oria.kato > ANOXI_ORION || arthrosi.oria.pano < -ANOXI_ORION) { choris.push({ index, gid, onoma, logos: IFC_EKTOS_ORION }); return; }
    const rawLista = Array.isArray(f.arth) ? f.arth : [f.arth];
    const meri = gid ? feats.flatMap((g, i) => (i !== index && g?.goneas === gid ? [i] : [])) : [];
    anelkystires.push({ index, gid, onoma, arthrosi, vasi: f.bb[1], meri, raw: rawLista[arthrosi.deiktis ?? 0] });
  });
  return { anelkystires, choris };
}

/**
 * Όλοι οι ανελκυστήρες των φορτωμένων ορόφων του v3 (κουμπιά «όροφος ▲ / ▼» και επιλογή στάσης στη σελίδα).
 * Κάθε θάλαμος έχει τη δική του μετάβαση· τα κουμπιά κινούν τον επιλεγμένο (προεπιλογή: τον πρώτο).
 * @param o { THREE, v3, raf, meiomeni, msAnaOrofo }: raf = requestAnimationFrame της σελίδας· meiomeni() = true με
 *   prefers-reduced-motion. Χωρίς raf η αλλαγή γίνεται αμέσως.
 */
export function anelkystiresOrofon({ THREE, v3, raf = null, meiomeni = () => false, msAnaOrofo = MS_ANA_OROFO }) {
  const ele = new WeakMap();      // rec → { kinisi, thalamoi: [...], choris }
  const katastasi = new Map();    // gid θαλάμου → { m (μετάβαση), staseis, ... }: επιβιώνει όταν ο όροφος ξαναφορτώνει
  let epilegmenos = null, trexei = false, telos = false;

  const ftiaxe = rec => {
    const { anelkystires, choris } = vresAnelkystires(rec.feats);
    // θάλαμος χωρίς GlobalId: δικό του κλειδί (όροφος + δείκτης), αλλιώς όλοι οι τέτοιοι θα μοιράζονταν μία θέση
    for (const a of anelkystires) a.gid ||= `χωρίς-gid:${rec.id}:${a.index}`;
    const orofoi = v3?.euretirio?.orofoi || [];
    const kinita = anelkystires.flatMap(a => [a.index, ...a.meri].map(index => ({ index, arthrosi: { ...a.arthrosi, gid: a.gid } })));
    const kinisi = elegktisKinisis({ THREE, meshes: rec.meshes, kinita });
    const thalamoi = [], xoris = [...choris];
    for (const a of anelkystires) {
      if (!kinisi.exeiPlegma(a.index)) { xoris.push({ index: a.index, gid: a.gid, onoma: a.onoma, logos: 'άρθρωση στο IFC αλλά χωρίς πλέγμα στο GLB' }); continue; }
      const ypopsifies = staseisApoArth(a.raw, orofoi) || stathmesOrofon(orofoi);
      const staseis = staseisAnelkystira({ arthrosi: a.arthrosi, vasi: a.vasi, ypopsifies });
      if (staseis.length < 2) { xoris.push({ index: a.index, gid: a.gid, onoma: a.onoma, logos: 'λιγότερες από δύο στάσεις μέσα στα όρια της άρθρωσης' }); continue; }
      const filtro = k => k.arthrosi.gid === a.gid;
      let k = katastasi.get(a.gid);
      if (!k) {
        const efarmose = t => {
          const akrives = !k.m.kineitai;
          for (const [id, x] of k.kiniseis) {   // όροφος που έφυγε ή ξαναφορτώθηκε: το παλιό του πλέγμα δεν ξαναγράφεται
            if (v3?.eswteriko?.FL?.get(id) === x.rec) x.kinisi.thesi(t, { filtro, akrives }); else k.kiniseis.delete(id);
          }
          v3?.sxediase?.();
        };
        k = { gid: a.gid, onoma: a.onoma, orofos: rec.id, arthrosi: a.arthrosi, staseis, kiniseis: new Map() };   // όροφος → { rec, kinisi }
        k.m = metavasi({ efarmose, diarkeia: msAnaOrofo * Math.max(1, staseis.length - 1), arxi: timiIfc(a.arthrosi) });
        katastasi.set(a.gid, k);
      }
      k.kiniseis.set(rec.id, { rec, kinisi });   // ξαναφορτωμένος όροφος: ο νέος ελεγκτής αντικαθιστά τον παλιό
      if (k.m.timi !== timiIfc(a.arthrosi)) kinisi.thesi(k.m.timi, { filtro });   // ξαναφορτωμένος όροφος: στη θέση που ήταν
      thalamoi.push(k);
    }
    return { thalamoi, choris: xoris };
  };
  const ola = () => {
    const FL = v3?.eswteriko?.FL; if (!FL || telos) return [];
    const out = [];
    for (const rec of FL.values()) {
      if (!rec.meshes?.length || !rec.feats?.length) continue;
      if (!ele.has(rec)) ele.set(rec, ftiaxe(rec));
      out.push([rec, ele.get(rec)]);
    }
    return out;
  };
  const thalamoi = () => ola().flatMap(([, c]) => c.thalamoi);
  const energos = () => { const l = thalamoi(); return l.find(k => k.gid === epilegmenos) || l[0] || null; };
  /** Ο δείκτης της στάσης όπου είναι (ή πηγαίνει) ο θάλαμος· null όταν είναι ανάμεσα χωρίς στόχο στάση. */
  const deiktisStoxou = k => { const i = k.staseis.findIndex(s => Math.abs(s.t - k.m.telikos) < 1e-9); return i < 0 ? null : i; };
  const kineitaiKapoios = () => [...katastasi.values()].some(k => k.m.kineitai);
  const kare = tora => {
    let pali = false;
    for (const k of katastasi.values()) if (k.m.vima(tora)) pali = true;
    if (pali) raf(kare); else trexei = false;
  };

  /** Ο επιλεγμένος θάλαμος στη στάση i (0 = η χαμηλότερη). Ομαλά· με μειωμένη κίνηση ή χωρίς raf αμέσως. */
  function stasi(i) {
    const k = energos(); if (!k) return null;
    const s = k.staseis[Math.max(0, Math.min(k.staseis.length - 1, Math.round(Number(i) || 0)))];
    const amesa = typeof raf !== 'function' || !!meiomeni();
    if (k.m.stoxos(s.t, { amesa }) && !trexei) { trexei = true; raf(kare); }
    return s;
  }
  /** Από τη στάση-στόχο (ή την πιο κοντινή) μία πάνω (+1) ή κάτω (−1). */
  function vima(fora) {
    const k = energos(); if (!k) return null;
    let i = deiktisStoxou(k);
    if (i == null) {   // ανάμεσα σε στάσεις: η επόμενη προς τη φορά ΣΤΟ ΥΨΟΣ (οι στάσεις κατά ύψος· με άξονα προς τα κάτω το t μικραίνει προς τα πάνω)
      const t = k.m.timi, l = k.staseis, pros = l[l.length - 1].t >= l[0].t ? 1 : -1;
      i = fora > 0 ? l.findIndex(s => (s.t - t) * pros > 0) : l.map(s => (s.t - t) * pros < 0).lastIndexOf(true);
      return i < 0 ? null : stasi(i);
    }
    return stasi(i + (fora > 0 ? 1 : -1));
  }

  return {
    /** [{gid, onoma, orofos, staseis:[{onoma, ypsos, orofos}], stasi: δείκτης στόχου | null}] */
    anelkystires: () => thalamoi().map(k => ({ gid: k.gid, onoma: k.onoma, orofos: k.orofos,
      staseis: k.staseis.map(({ onoma, ypsos, orofos }) => ({ onoma, ypsos, orofos })), stasi: deiktisStoxou(k) })),
    /** Επιλογή θαλάμου· null ⇒ ο πρώτος. Άγνωστο gid ⇒ η επιλογή δεν αλλάζει. Επιστρέφει τον επιλεγμένο. */
    epilexe(gid) {
      if (gid == null || thalamoi().some(k => k.gid === gid)) epilegmenos = gid ?? null;
      return energos()?.gid ?? null;
    },
    epilegmenos: () => energos()?.gid ?? null,
    stasi,
    pano: () => vima(+1),
    kato: () => vima(-1),
    /** Ο δείκτης της στάσης-στόχου του επιλεγμένου (null χωρίς θάλαμο ή ανάμεσα). */
    trexousaStasi: () => { const k = energos(); return k ? deiktisStoxou(k) : null; },
    /** Η μετατόπιση του επιλεγμένου από τη θέση του IFC (μ.) αυτή τη στιγμή. */
    metatopisi: () => { const k = energos(); return k ? metavliti(k.arthrosi, k.m.timi) : null; },
    kineitai: kineitaiKapoios,
    /** Νέος όροφος φορτώθηκε: οι νέοι θάλαμοι μπαίνουν, οι ξαναφορτωμένοι παίρνουν τη θέση τους. */
    metaXtisimo() { if (telos) return; ola(); v3?.sxediase?.(); },
    /** Ανελκυστήρες που δεν κινούνται: { orofos, gid, onoma, logos } */
    choris: () => ola().flatMap(([rec, c]) => c.choris.map(x => ({ orofos: rec.id, ...x }))),
    plithos: () => thalamoi().length,
    /** Τέλος: η κίνηση σταματά όπου είναι και τίποτα δεν αγγίζει πια τα πλέγματα (κλείσιμο του 3D). */
    katastrofi() { telos = true; trexei = false; katastasi.clear(); },
  };
}
