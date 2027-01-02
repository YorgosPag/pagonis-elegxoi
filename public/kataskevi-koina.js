// «3D Κατασκευής» (3D-ΚΑΤ-01, ADR-0038): κτίρια, όροφοι και τι κρατά ο προβολέας από το κοινό μοντέλο. Καθαρή λογική, χωρίς DOM.
import './pinakas_sxedion.js';
import { einaiDiakosmitiko, paketoDiakosmitikon } from './kataskevi-diakosmitika.js';
import { OLOI, epilegmenoiOrofoi, timiOrofon } from './kataskevi-orofoi.js';
import { einaiFeron, einaiSkyrodema } from './v3/feron_stoixeio.js';
import { idioKtirio, kanonikopoiisi, monadikaKtiria } from './v3/idio_ktirio.js';
import { KATASKEVI, euretirioSelidas } from './v3/selides_3d.js';
import { omadaEpipedou } from './v3/taxinomisi_epipedon.js';

export const KALOUPIA = 'K';
const FERON = 'A';
/** Τι φαίνεται: κλειδί της διεύθυνσης (?deixe=) → ετικέτα και ομάδες επιπέδων. Το πρώτο είναι η προεπιλογή. */
export const EMFANISEIS = Object.freeze({
  ola: Object.freeze({ etiketa: 'Και τα δύο', skyrodema: true, kaloupi: true }),
  skyrodema: Object.freeze({ etiketa: 'Σκυρόδεμα', skyrodema: true, kaloupi: false }),
  kaloupi: Object.freeze({ etiketa: 'Καλούπι', skyrodema: false, kaloupi: true }),
});

/** Η τιμή του ?orofos= για όλους τους ορόφους μαζί. */
export const OLA = OLOI;

/** Με τι στηρίζεται το καλούπι: το ekdoxi του πακέτου στο ευρετήριο → ετικέτα. Το πρώτο είναι η προεπιλογή, και ό,τι δεν το γράφει. */
export const STIRIXEIS = Object.freeze({ lataki: 'Ξύλινα λατάκια', metallika: 'Μεταλλικά' });
export const [STIRIXI] = Object.keys(STIRIXEIS);

/** Τα κτίρια του μοντέλου, με τη σειρά που δηλώθηκαν. Κενό ή ένα = δεν υπάρχει τι να διαλέξει ο χρήστης. */
export const ktiriaModelou = idx => monadikaKtiria((Array.isArray(idx?.pigi?.ktiria) ? idx.pigi.ktiria : []).map(k => String(k?.ktirio ?? '')).filter(Boolean));

/** Το κτίριο ενός πακέτου καλουπιών: το λέει το ευρετήριο (ktirio), αλλιώς τα επίπεδά του, «ΚΑΛΟΥΠΙ_<είδος>_<κτίριο>». null = αφορά όλα. */
export const ktirioPaketou = (s, ktiria) => ktiria.find(k => (s.ktirio != null ? idioKtirio(s.ktirio, k) : s.epipeda?.length && s.epipeda.every(ly => kanonikopoiisi(ly).endsWith(`_${kanonikopoiisi(k)}`)))) ?? null;

/**
 * Το κτίριο κάθε στοιχείου ενός ορόφου, από το IFC: το ευρετήριο το γράφει ανά σειρά στοιχείων, ktiria: [[κτίριο, πόσα], …]
 * (scripts/ifc_ktiria.mjs), ποτέ από το όνομα. → θέση στοιχείου → κτίριο ή null, και null όταν ο όροφος δεν το γράφει.
 */
export function ktiriaOrofou(orofos) {
  if (!Array.isArray(orofos?.ktiria)) return null;
  const l = orofos.ktiria.flatMap(([k, n]) => Array(n).fill(k));
  return i => l[i] ?? null;
}
/** Μοντέλο με πολλά κτίρια που δεν λέει σε ποιο ανήκει ο φέρων αυτού του ορόφου. */
export const agnostoKtirio = (idx, id) => ktiriaModelou(idx).length > 1 && !ktiriaOrofou(idx.orofoi.find(o => String(o.id) === id));

/**
 * (στοιχείο, θέση, όροφος) → μένει στον προβολέα; Τα καλούπια και τα διακοσμητικά (το κτίριό τους το έχει διαλέξει ήδη το ευρετήριο) και ό,τι είναι φέρον
 * κατά την κλάση του, του κτιρίου. Στοιχείο χωρίς κτίριο στο IFC (τοιχίο περίφραξης) ή όροφος που δεν το γράφει: φαίνεται σε όλα, δεν
 * κρύβεται φέρον επειδή λείπει μια πληροφορία.
 */
export function krataKataskevis(idx, ktirio) {
  const polla = ktiriaModelou(idx).length > 1, ana = new Map((idx.orofoi ?? []).map(o => [String(o.id), ktiriaOrofou(o)]));
  return (f, i, orofos) => {
    if (omadaEpipedou(f.ly) === KALOUPIA || einaiDiakosmitiko(f.ly)) return true;
    if (!einaiFeron(f)) return false;
    const k = polla ? ana.get(String(orofos))?.(i) ?? null : null;
    return k === null || idioKtirio(k, ktirio);
  };
}

/**
 * Κάθε πακέτο είναι ολόκληρο το καλούπι του ορόφου του, άρα μία εκδοχή ανά όροφο: η ζητούμενη, αλλιώς όποια υπάρχει.
 * → { synoda: μόνο της εκδοχής που φαίνεται, ana: όροφος → { ekdoxi, ekdoxes } }.
 */
function miaStirixi(synoda, orofoi, stirixi) {
  const grafei = new Map(orofoi.map(o => [String(o.id), o.ekdoxi])), ekdoxi = s => grafei.get(String(s.paketo)) ?? STIRIXI, ana = {};
  for (const s of synoda) for (const id of s.me.map(String)) (ana[id] ??= { ekdoxes: [] }).ekdoxes.push(ekdoxi(s));
  for (const x of Object.values(ana)) {
    const gnostes = Object.keys(STIRIXEIS).filter(k => x.ekdoxes.includes(k));
    x.ekdoxes = [...new Set([...gnostes, ...x.ekdoxes])];
    x.ekdoxi = x.ekdoxes.includes(stirixi) ? stirixi : x.ekdoxes[0];
  }
  return { ana, synoda: synoda.map(s => ({ ...s, me: s.me.map(String).filter(id => ana[id].ekdoxi === ekdoxi(s)) })).filter(s => s.me.length) };
}

const enosi = l => (l.length ? l.reduce((a, b) => a.map((v, i) => (i < 3 ? Math.min(v, b[i]) : Math.max(v, b[i])))) : null);

/**
 * Το ευρετήριο της σελίδας για ένα κτίριο: φέρων, τα πακέτα καλουπιών του με μία στήριξη και τα διακοσμητικά του, κανένα άλλο. Όροφος με καλούπι παίρνει το κουτί του
 * καλουπιού, ώστε η κάμερα να ανοίγει πάνω στο κτίριο και όχι σε όλο το οικόπεδο.
 */
export function euretirioKtiriou(idx, ktirio, stirixi = STIRIXI) {
  const ktiria = ktiriaModelou(idx), e = euretirioSelidas(idx, KATASKEVI);
  const tou = e.synoda.filter(s => { const k = ktirioPaketou(s, ktiria); return k === null || idioKtirio(k, ktirio); });
  const { synoda: kaloupia, ana: stirixeis } = miaStirixi(tou.filter(s => !paketoDiakosmitikon(s)), e.orofoi, stirixi);
  const synoda = [...kaloupia, ...tou.filter(paketoDiakosmitikon)], krata = new Set(synoda.map(s => String(s.paketo))), alla = new Set(e.synoda.map(s => String(s.paketo)).filter(id => !krata.has(id)));
  const orofoi = e.orofoi.filter(o => !alla.has(String(o.id))), ana = new Map(orofoi.map(o => [String(o.id), o]));
  const kouti = id => enosi(kaloupia.filter(s => s.me.map(String).includes(id)).map(s => ana.get(String(s.paketo))?.bbox).filter(Boolean));
  return { ...e, synoda, stirixeis, orofoi: orofoi.map(o => (krata.has(String(o.id)) ? o : { ...o, bbox: kouti(String(o.id)) ?? o.bbox })) };
}

/**
 * krata που μετρά ό,τι κρατά: ο όροφος χωρίς καλούπι παίρνει στη φόρτωση το κουτί των στοιχείων που φαίνονται, ώστε κάμερα και όρια
 * τομής να είναι του κτιρίου και όχι του οικοπέδου. Αλλάζει το e, που είναι της σελίδας.
 */
export function krataKaiMetra(e, krata) {
  const xoris = new Set(orofoiKataskevis(e).filter(o => !o.kaloupi).map(o => o.id)), ana = new Map(e.orofoi.map(o => [String(o.id), o])), metrimenoi = new Set();
  return (f, i, id) => {
    const menei = krata(f, i, id), k = String(id);
    if (menei && f.bb && xoris.has(k)) {
      const o = ana.get(k);
      o.bbox = metrimenoi.has(k) ? enosi([o.bbox, f.bb]) : [...f.bb];
      metrimenoi.add(k);
    }
    return menei;
  };
}

/** Οι όροφοι για τα κουμπιά, από το ευρετήριο ενός κτιρίου: [{ id, onoma, kaloupi, ekdoxi, ekdoxes }]· ekdoxi = η στήριξη που φαίνεται. */
export function orofoiKataskevis(e) {
  const paketa = new Set(e.synoda.map(s => String(s.paketo))), me = new Set(e.synoda.filter(s => !paketoDiakosmitikon(s)).flatMap(s => s.me.map(String)));
  return e.orofoi.filter(o => !paketa.has(String(o.id))).map(o => ({ id: String(o.id), onoma: String(o.onoma ?? o.id), kaloupi: me.has(String(o.id)), ekdoxi: null, ekdoxes: [], ...e.stirixeis?.[String(o.id)] }));
}

/**
 * Με ποιο κτίριο ανοίγει: το ζητούμενο, αλλιώς το πρώτο που έχει καλούπι (σε όροφο που ζητά η διεύθυνση, αν ζητά), αλλιώς το πρώτο με
 * καλούπι σε όποιον όροφο, αλλιώς το πρώτο.
 */
export function arxikoKtirio(idx, zitoumeno, orofos = null) {
  const ktiria = ktiriaModelou(idx), exei = id => k => orofoiKataskevis(euretirioKtiriou(idx, k)).some(o => o.kaloupi && (id == null || String(id).split(',').includes(o.id)));
  return ktiria.find(k => idioKtirio(k, zitoumeno)) ?? ktiria.find(exei(orofos)) ?? ktiria.find(exei(null)) ?? ktiria[0] ?? null;
}

/**
 * Χρώμα ενός υλικού του GLB εδώ: σκυρόδεμα από τον έναν πίνακα υλικών (ADR-0037), γιατί το κόκκινο του επιπέδου σημαίνει εδώ «να οριστεί».
 * Φέρον σε άλλο επίπεδο (π.χ. πλακάκι γραμμένο ως πλάκα): το χρώμα του υλικού του. Καλούπι και διακοσμητικό: null, μένει του επιπέδου του.
 */
export function xromaKataskevis(e) {
  const omada = omadaEpipedou(e.layer), { ylika } = globalThis.PINAKAS_SXEDION;
  if (omada === KALOUPIA || einaiDiakosmitiko(e.layer)) return null;
  return omada === FERON || !e.yliko || einaiSkyrodema(e.yliko) ? ylika.skyr.gemisma : e.yliko_rgb ?? null;
}

/** Το κουτί των ορόφων ids του κτιρίου, ή όλων, για την κάμερα: κάτοψη από τα καλούπια του, αν έχει (ο φέρων μπορεί να είναι και των δύο κτιρίων), ύψος από όλους. */
export function koutiKtiriou(e, ids = null) {
  const tou = orofoiKataskevis(e).filter(o => !ids || ids.includes(o.id)), me = new Set(tou.filter(o => o.kaloupi).map(o => o.id)), orofoi = new Set(tou.map(o => o.id));
  const l = e.orofoi.filter(o => o.bbox && orofoi.has(String(o.id))), olo = enosi(l.map(o => o.bbox)), k = enosi(l.filter(o => me.has(String(o.id))).map(o => o.bbox));
  return k ? [k[0], olo[1], k[2], k[3], olo[4], k[5]] : olo;
}

/** Μικρά κομμάτια του καλουπιού (σφήνες, ντίζες, δεσίματα): σε αργό υπολογιστή δεν σχεδιάζονται όσο κινείται η κάμερα. */
const MIKRA = /_(ΜΑΔΕΡΙΑ_ΣΦΗΝΕΣ|ΚΛΕΙΔΙΑ_ΝΤΙΖΕΣ|ΔΕΣΙΜΟ)(_|$)/;
export const mikraEpipeda = e => Object.keys(e.layers ?? {}).filter(ly => omadaEpipedou(ly) === KALOUPIA && MIKRA.test(ly));

/** Με ποιους ορόφους ανοίγει: όσους ζητήθηκαν και υπάρχουν, αλλιώς τον πρώτο που έχει καλούπι, αλλιώς τον πρώτο. */
export const arxikosOrofos = (orofoi, zitoumenos) => timiOrofon(orofoi, epilegmenoiOrofoi(orofoi, zitoumenos)) ?? (orofoi.find(o => o.kaloupi) ?? orofoi[0])?.id ?? null;
