// ΠΛΟΗΓ-ΑΚΙΝ-01: η λίστα ακινήτων του έργου για τον επιλογέα της σελίδας μελέτης, ΜΟΝΟ από το IFC (Κ-099).
// Πηγή: το GLB των χώρων (κλειδί «xoroi» στη βάση /montela, εξαγωγή του pagonis-bim από το IFC, με sha256 στο ευρετήριο).
// Ακίνητο = ζώνη (`zoni`, IfcZone του ακινήτου, Κ-085) με είδος «ΑΚΙΝΗΤΟ» (ή χωρίς είδος): ένα ανά ζώνη, όπως το `akinita`
// του ευρετηρίου. Τα δωμάτια («K-QQ-1.01-03») και οι ημιυπαίθριοι («K-QQ-1.01 ΗΜ-1») ανήκουν στη ζώνη του ακινήτου τους.
// Όροφος = πεδίο `f` του GLB, με τη σειρά του ευρετηρίου (euretirio.orofoi). Κτίριο = πεδίο `ktirio` αν το δίνει η εξαγωγή,
// αλλιώς το πρώτο τμήμα του κωδικού IFC («K-QQ-1.01» → «K»). Καμία χειροποίητη λίστα, καμία αντιστοίχιση με θέση.
// Καθαρή λογική, χωρίς DOM και χωρίς καθολικά της σελίδας: δοκιμάζεται στο node.
import { KODIKOS_AKINITOU } from './kodikos_akinitou.js';
import { featuresGlb, seBytes, sha256hex } from './bytes_glb.js';
import { einaiIfcSpace } from './mesa.js';
import { KLEIDI_XORON } from './xoroi3d.js';
import { PARAM_EPIPEDO, PARAM_KARTELA } from './epipeda_meletis.js';

const kodikos = k => (k == null ? '' : String(k).trim());
const SYGKRISI = new Intl.Collator('el', { numeric: true, sensitivity: 'base' });

/** Η ετικέτα ενός ορόφου του ευρετηρίου: το όνομά του από το IFC αν υπάρχει, αλλιώς «Όροφος <id>». */
export function etiketaOrofou(o, id = o?.id) {
  const onoma = [o?.onoma, o?.n, o?.name].map(kodikos).find(Boolean);
  return onoma || `Όροφος ${kodikos(id)}`;
}

/** Το κτίριο ενός χώρου: πεδίο `ktirio` της εξαγωγής, αλλιώς το πρώτο τμήμα του κωδικού (πριν από την πρώτη «-»). */
export function ktirioXorou(f) {
  const k = kodikos(f?.ktirio);
  if (k) return k;
  const kod = kodikos(f?.kod);
  return kod.includes('-') ? kod.slice(0, kod.indexOf('-')) : '';
}

/** Το κτίριο ενός ακινήτου: από τον χώρο του στο IFC (ktirioXorou), αλλιώς από τον κωδικό του. '' όταν δεν προκύπτει. */
export const ktirioAkinitou = (xoros, kwd) => ktirioXorou(xoros) || ktirioXorou({ kod: kwd });

/** Είναι ο χώρος το ίδιο το ακίνητο; IfcSpace με κωδικό, ίσο με τη ζώνη του. */
export const einaiXorosAkinitou = f => einaiIfcSpace(f) && kodikos(f?.kod) !== '' && kodikos(f?.zoni) === kodikos(f?.kod);

/**
 * Ο χώρος ανήκει σε ακίνητο; IfcSpace με ζώνη (`zoni`, IfcZone του ακινήτου) έγκυρου κωδικού (KODIKOS_AKINITOU) και
 * είδους ζώνης «ΑΚΙΝΗΤΟ». Η ανοχή χωρίς είδος είναι μόνο για παλιά GLB χωρίς το πεδίο `zoni_eidos`· ο
 * exporter (montelo_3d_glb.py:331 του pagonis-bim) δεν έχει αυτή την ανοχή, μετράει μόνο `zoni_eidos == 'ΑΚΙΝΗΤΟ'`.
 */
export const xorosZonisAkinitou = f => {
  const z = kodikos(f?.zoni);
  return einaiIfcSpace(f) && z !== '' && KODIKOS_AKINITOU.test(z) && (f?.zoni_eidos == null || f.zoni_eidos === 'ΑΚΙΝΗΤΟ');
};

/**
 * Τα ακίνητα από τα features του GLB χώρων: ένα ανά ζώνη (Κ-099: ίδιο πλήθος με το `akinita` του ευρετηρίου).
 * Κτίριο, όνομα: από τον χώρο με kod === zoni (το ίδιο το ακίνητο)· χωρίς τέτοιο χώρο (ζώνη μόνο με δωμάτια)
 * το κτίριο έρχεται από τον πρώτο χώρο της ζώνης και το όνομα μένει κενό (φαίνεται μόνο ο κωδικός).
 * `orofoi`: όλοι οι όροφοι όλων των χώρων της ζώνης, ώστε μια μεζονέτα μόνο με δωμάτια να μην χάνει όροφο.
 * euretirio (προαιρετικό): μόνο οι όροφοι του ευρετηρίου, με τη σειρά του.
 * → [{kwd, onoma, ktirio, orofos, etiketaOrofou, orofoi}] ταξινομημένα: κτίριο, όροφος, κωδικός (αριθμητικά).
 * Μεζονέτα (ίδιος κωδικός σε δύο ορόφους): μία εγγραφή, στον χαμηλότερο όροφο, με όλους τους ορόφους στο `orofoi`.
 */
export function akinitaApoXorous(features, euretirio = null) {
  const lista = Array.isArray(euretirio?.orofoi) ? euretirio.orofoi : null;
  const seira = new Map((lista ?? []).map((o, i) => [kodikos(o?.id), i]));
  const orofosTou = id => (lista ? lista.find(o => kodikos(o?.id) === id) : null);
  const zones = new Map();
  for (const f of Array.isArray(features) ? features : []) {
    if (!xorosZonisAkinitou(f) || f?.f == null) continue;
    if (lista && !seira.has(kodikos(f.f))) continue;
    const z = kodikos(f.zoni);
    if (!zones.has(z)) zones.set(z, []);
    zones.get(z).push(f);
  }
  const thesi = id => (seira.has(id) ? seira.get(id) : Number.MAX_SAFE_INTEGER);
  const sygkrineOrofous = (x, y) => thesi(x) - thesi(y) || SYGKRISI.compare(x, y);
  const ap = [];
  for (const [kwd, xoroi] of zones) {
    const idios = xoroi.filter(f => kodikos(f.kod) === kwd);
    const ekprosopoi = idios.length ? idios : [xoroi[0]];
    const orofoi = [...new Set(xoroi.map(f => kodikos(f.f)))].sort(sygkrineOrofous);
    const proto = ekprosopoi[0];
    ap.push({
      kwd, onoma: idios.length ? kodikos(proto.n) : '', ktirio: ktirioAkinitou(proto, kwd),
      orofos: orofoi[0], etiketaOrofou: etiketaOrofou(orofosTou(orofoi[0]), orofoi[0]), orofoi,
    });
  }
  return ap.sort((x, y) => SYGKRISI.compare(x.ktirio, y.ktirio) || sygkrineOrofous(x.orofos, y.orofos) || SYGKRISI.compare(x.kwd, y.kwd));
}

/** Ομαδοποίηση για τη λίστα: [{ktirio, orofoi: [{orofos, etiketa, akinita}]}], με τη σειρά της λίστας. */
export function omadopoiisi(lista) {
  const ktiria = [];
  for (const a of Array.isArray(lista) ? lista : []) {
    let k = ktiria.at(-1);
    if (!k || k.ktirio !== a.ktirio) ktiria.push(k = { ktirio: a.ktirio, orofoi: [] });
    let o = k.orofoi.at(-1);
    if (!o || o.orofos !== a.orofos) k.orofoi.push(o = { orofos: a.orofos, etiketa: a.etiketaOrofou, akinita: [] });
    o.akinita.push(a);
  }
  return ktiria;
}

// Αναζήτηση χωρίς τόνους και πεζά/κεφαλαία, και με τα ελληνικά γράμματα που μοιάζουν με λατινικά ίσα με αυτά: ο κωδικός
// IFC είναι λατινικός («K-QQ-1.01»), η περιγραφή συχνά ελληνική («Διαμέρισμα Κ1.1»)· ο χρήστης γράφει με όποιο πληκτρολόγιο έχει.
const OMOIA = { α: 'a', β: 'b', ε: 'e', ζ: 'z', η: 'h', ι: 'i', κ: 'k', μ: 'm', ν: 'n', ο: 'o', ρ: 'p', τ: 't', υ: 'y', χ: 'x', ς: 's', σ: 's' };
export const kanonikopoiisi = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[αβεζηικμνορτυχςσ]/g, c => OMOIA[c]).replace(/\s+/g, ' ').trim();

/** Τα ακίνητα που ταιριάζουν με όλες τις λέξεις του ερωτήματος (κωδικός, περιγραφή, κτίριο, όροφος). */
export function anazitisi(lista, erotima) {
  const lexeis = kanonikopoiisi(erotima).split(' ').filter(Boolean);
  const l = Array.isArray(lista) ? lista : [];
  if (!lexeis.length) return l.slice();
  return l.filter(a => {
    const k = kanonikopoiisi(`${a.kwd} ${a.onoma} ${a.ktirio} ${a.etiketaOrofou} ${a.orofos}`);
    return lexeis.every(x => k.includes(x));
  });
}

/** Ίδιο κτίριο, με ανοχή στα ελληνικά/λατινικά γράμματα («Α» του σκαριφήματος = «A» του κωδικού IFC). */
export const idioKtirio = (x, y) => kanonikopoiisi(x) === kanonikopoiisi(y);

/** Ο κωδικός του προηγούμενου (vima = -1) ή του επόμενου (+1) ακινήτου· null στα άκρα ή αν ο κωδικός δεν είναι στη λίστα. */
export function geitonas(lista, kwd, vima) {
  const l = Array.isArray(lista) ? lista : [];
  const i = l.findIndex(a => a.kwd === kodikos(kwd));
  if (i < 0) return null;
  return l[i + Math.sign(vima)]?.kwd ?? null;
}

/** Ο κωδικός ακινήτου της διεύθυνσης (?akinito=). */
export const kwdApoDiefthynsi = href => kodikos(new URL(String(href)).searchParams.get('akinito'));

/** Η διεύθυνση της σελίδας για άλλο ακίνητο: αλλάζει το ?akinito= και φεύγουν επίπεδο και καρτέλα του προηγούμενου (ADR-0023)· τα υπόλοιπα μένουν. */
export function diefthynsiAkinitou(href, kwd) {
  const u = new URL(String(href));
  if (u.searchParams.get('akinito') !== kodikos(kwd)) for (const p of [PARAM_EPIPEDO, PARAM_KARTELA]) u.searchParams.delete(p);
  u.searchParams.set('akinito', kodikos(kwd));
  return u.href;
}

/**
 * Πλήκτρα πλοήγησης: Alt+PageUp = προηγούμενο, Alt+PageDown = επόμενο (όπως τα φύλλα του Excel με PageUp/PageDown).
 * Όχι Alt+← / Alt+→: στους browsers είναι το Πίσω / Μπροστά του ιστορικού, που εδώ κάνει άλλη δουλειά (το Back).
 * → -1, +1 ή null. Ποτέ με Ctrl, ⌘ ή Shift· ποτέ κρατημένο πλήκτρο (repeat).
 */
export function entoliPliktrou(e) {
  if (!e?.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return null;
  if (e.key === 'PageUp' || e.code === 'PageUp') return -1;
  if (e.key === 'PageDown' || e.code === 'PageDown') return 1;
  return null;
}

/**
 * Φόρτωση της λίστας από τις πηγές του μοντέλου (window.MELETI3D της σελίδας: {index, pigi}), με έλεγχο sha256 του
 * GLB χώρων έναντι του ευρετηρίου. Κλειστό: χωρίς έλεγχο, ή με λάθος αποτύπωμα, καμία λίστα (πετά σφάλμα).
 */
export async function fortoseAkinita(piges) {
  if (typeof piges?.index !== 'function' || typeof piges?.pigi !== 'function') throw new Error('λείπουν οι πηγές του μοντέλου');
  const euretirio = await piges.index();
  const sha = euretirio?.xoroi?.sha256;
  if (!sha) throw new Error('το μοντέλο δεν έχει χώρους (IfcSpace)');
  const { u } = await seBytes(await piges.pigi(KLEIDI_XORON));
  const h = await sha256hex(u);
  if (h === null || h !== sha) throw new Error('οι χώροι του μοντέλου δεν ήρθαν ακέραιοι (sha256)');
  return akinitaApoXorous(featuresGlb(u), euretirio);
}
