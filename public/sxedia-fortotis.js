// Φορτωτής των σελίδων «Σχέδια άδειας» (sxedia.html?ergo=<έργο>&sxedio=<id>) και «Λεπτομέρειες» (leptomereies.html, ίδιες
// παράμετροι): ίδιο ευρετήριο, ίδιος προβολέας· τι διαφέρει το λέει η SELIDA. Ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης
// ανά έργο με τις άλλες σελίδες. Διαβάζει το /sxedia/<έργο>/index και ΕΝΑ σχέδιο τη φορά, όταν ανοίξει (όριο λήψεων Spark).
// Το SVG ελέγχεται (sha256, aitiaArnisisSvg) και φαίνεται ΜΟΝΟ ως <img> από blob: ποτέ ως μέρος της σελίδας, άρα δεν εκτελεί
// τίποτα. Φύλλο που δίνεται σε συνεργείο (kataskevi) παίρνει τη σήμανσή του ΕΔΩ, όποια σελίδα κι αν το ανοίξει, και πριν γίνει
// χαρτί ή αρχείο ξαναδιαβάζονται τα ευρετήρια: η σελίδα μπορεί να είναι ανοιχτή από το πρωί. Οι ρυθμίσεις Firebase έρχονται από το Hosting (/__/firebase/init.json): κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { SELIDA_LEPTOMEREION } from './leptomereies.js';
import { fereDwg, KOMVOS_DWG, onomaDwg, ORIO_DWG, TYPOS_DWG } from './leptomereies-dwg.js';
import { aitiaArnisisKataskevis, sxedioGiaApotypoma } from './leptomereies-koina.js';
import { elegxosMontelou, meSimansi } from './leptomereies-simansi.js';
import { pliroforiesFyllou } from './leptomereies-stoixeia.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { cssEktyposis, KOUMPIA_FYLLOU, SELIDA_ADEIAS } from './sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
import { diavaseFyllo } from './fyllo_vasis.js';
import { VIMA_ZOOM, provoleas } from './sxedia-provoleas.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;
const SELIDA = [SELIDA_ADEIAS, SELIDA_LEPTOMEREION].find(s => s.kleidi === document.body.dataset.selida);
const MNIMI_SXEDION = 8;   // πόσα ανοιγμένα σχέδια μένουν στη μνήμη, για να μην ξανακατεβαίνουν: χωρά ένα σύνολο που ανοίγει μαζί
// Όσο η σελίδα είναι ανοιχτή και μπροστά, ελέγχεται μόνη της κάθε τόσο: ένα tablet στο εργοτάξιο δεν το αγγίζει κανείς για ώρες.
const EPANELEGXOS_MS = 5 * 60_000;
// Αυτός ο έλεγχος δεν δείχνει τη λωρίδα «δεν ελέγχθηκε» αν η βάση απαντήσει ως τότε: αλλιώς θα αναβόσβηνε όλη μέρα.
const ANOXI_MS = 8_000;
// Από ποιο IFC βγήκε το 3D είναι λίγα bytes και διαβάζεται σε κάθε έλεγχο. Βάση που δεν το έχει ακόμη χωριστά: ολόκληρο το ευρετήριο του
// 3D, περίπου 0,5 MB που μετρούν στο όριο του Spark. Εκείνο ξαναδιαβάζεται μόνο αν είναι παλιότερο, και πάντα πριν από χαρτί ή αρχείο.
const FRESKO_MS = 5 * 60_000, FRESKO_MONO_TOY_MS = 30 * 60_000;   // το δεύτερο όταν η σελίδα ελέγχεται μόνη της
// Πόσο ισχύει ο έλεγχος που έγινε για μια εκτύπωση. Χρόνος και όχι afterprint: σε κινητό το print() γυρίζει πριν φτιαχτεί το χαρτί.
const ELEGXOS_EKTYPOSIS_MS = 60_000;
// Χωρίς σήμα το get της Firebase περιμένει για πάντα. Το πρώτο όριο είναι για λίγα bytes και δείχνει αν υπάρχει σύνδεση, το
// δεύτερο για ολόκληρο ευρετήριο (έως 0,5 MB): σε αργό δίκτυο του εργοταξίου θέλει περισσότερο.
const ORIO_SYNDESIS_MS = 8_000, ORIO_EURETIRIOU_MS = 20_000;
// Αρχείο DWG (έως 9,3 MB σε base64): όσο θέλει με 256 kbit/s. Μετά η σελίδα δεν περιμένει άλλο, αλλά η λήψη συνεχίζει και το επόμενο
// πάτημα παίρνει την ίδια. Χαμένη θεωρείται όταν κάνει τέσσερις φορές τόσο.
const orioDwg = bytes => ORIO_EURETIRIOU_MS + (Number(bytes) || ORIO_DWG) * 4 / 3 / 32;
const XAMENI_DWG = 4, MNIMI_DWG = 3;
// Όσο η κατάσταση δεν έχει επιβεβαιωθεί, νέα δοκιμή κάθε τόσο, όλο και πιο αραιά, και μόνο με τη σελίδα μπροστά.
const PALI_MS = 15_000, PALI_TO_POLY_MS = 60_000;
const ORIO_KOINIS_MS = 120_000;   // λήψη που δεν τελείωσε ως τότε θεωρείται χαμένη
const DEN_VGIKE = 'Δεν έγινε έλεγχος ότι το σχέδιο ισχύει ακόμη, γι’ αυτό δεν βγήκε. Δες τη σύνδεσή σου και ξαναπάτησε.';
const ANANEOSE = 'Τα σχέδια άλλαξαν και αυτή η σελίδα είναι παλιότερη από αυτά. Ανανέωσε τη σελίδα.';

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
}
/** Η υπόσχεση y, αλλά το πολύ ms: μετά σφάλμα. */
function mexri(ms, y, minima = 'η βάση δεν απάντησε') {
  let t;
  return Promise.race([y, new Promise((_, no) => { t = setTimeout(no, ms, new Error(minima)); })]).finally(() => clearTimeout(t));
}
/** Πέρασαν ms από τότε; Ρολόι που γύρισε πίσω δεν ξέρουμε πόσο: μετρά σαν να πέρασαν. */
const perase = (ms, stis) => { const d = Date.now() - stis; return d < 0 || d >= ms; };
/**
 * Μία λήψη τη φορά: όποιος τη ζητήσει όσο κατεβαίνει παίρνει την ίδια, και ό,τι αργεί δεν ξαναρχίζει από την αρχή. Εκτός αν θέλει λήψη
 * που άρχισε μετά τη `meta`. Η σειρά κρίνεται με τον αύξοντα αριθμό της λήψης, όχι με το ρολόι της συσκευής. f(αριθμός λήψης)
 */
function koini(f) {
  let y = null, stis = 0, arithmos = 0;
  const zita = (meta = 0) => {
    if (!y || arithmos <= meta || perase(ORIO_KOINIS_MS, stis)) {
      const neo = f(++arithmos).finally(() => { if (y === neo) y = null; });
      y = neo;
      stis = Date.now();
    }
    return y;
  };
  zita.teleftaia = () => arithmos;
  return zita;
}
const xorisOrio = (ms, y) => y;
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

/** Διαβάζει {sha, <pedio>} και ελέγχει το αποτύπωμα. null = δεν υπάρχει στη βάση. */
async function diavase(db, kleidi, pedio, anamenomeno = null) {
  const t = (await get(ref(db, `sxedia/${ergo}/${kleidi}`))).val();
  if (t == null) return null;
  const sha = typeof t[pedio] === 'string' ? await sha256Keimenou(t[pedio]) : '';
  if (sha === '' || (sha !== null && sha !== t.sha) || (anamenomeno && t.sha !== anamenomeno)) {
    throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)· δοκίμασε ανανέωση της σελίδας');
  }
  return t;
}

/**
 * Το ευρετήριο, ελεγμένο. → { sha | null, stis: πότε διαβάστηκε, sxedia: όσα ανήκουν σε αυτή τη σελίδα, akyro: ήρθε ακέραιο, αλλά αυτός ο
 * κώδικας δεν το ξέρει }. Έγκριση που δεν ισχύει δεν το κάνει άκυρο: εκείνο το φύλλο δείχνει «ΠΡΟΣ ΕΓΚΡΙΣΗ».
 */
async function euretirio(db) {
  const stis = Date.now(), t = await diavase(db, KLEIDI_INDEX, 'json');
  if (!t) return { sha: null, stis, sxedia: [] };
  let apotelesma;
  try { apotelesma = elegxosIndex(JSON.parse(t.json)); } catch (e) { apotelesma = { sxedia: [], lathi: [e.message], sxima: [e.message] }; }
  if (apotelesma.lathi.length) console.error(`ευρετήριο σχεδίων: ${apotelesma.lathi.join(' · ')}`);
  const akyro = apotelesma.sxima.length > 0;
  return { sha: t.sha, stis, akyro, sxedia: akyro ? [] : SELIDA.dika(apotelesma.sxedia) };
}

const katastasiMontelou = (s, ktiria) => (s?.arxeio && s.kataskevi ? elegxosMontelou(s.kataskevi, ktiria) : null);
/** Ό,τι φαίνεται από ένα σχέδιο: αν αλλάξει έστω κάτι (φύλλο, έγκριση, μοντέλο), ο χρήστης πρέπει να το ξαναδεί. */
const ypografi = (s, montelo) => JSON.stringify([s, montelo]);
const oraKeimeno = ms => new Date(ms).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');
function kateva(href, onoma) { const a = document.createElement('a'); a.href = href; a.download = onoma; a.click(); }

/** Η σελίδα μετά τη σύνδεση. E: το ευρετήριο, που ξαναδιαβάζεται όσο η σελίδα μένει ανοιχτή. */
function stise(db, E) {
  const P = provoleas($('skini'), $('fyllo')), mnimi = new Map(), elegmena = new Map();   // elegmena: όσα της μνήμης πέρασαν τους ελέγχους και φάνηκαν, [τι έλεγε τότε το ευρετήριο, SVG]
  const plirofories = pliroforiesFyllou($('skini'), $('fyllo'), { ergo });   // τι είναι το στοιχείο κάτω από τον δείκτη, και το κλικ προς το 3D: ένας μηχανισμός για κάθε σελίδα φύλλων
  const mazi = SELIDA.mazi?.($('skini'), { ergo, href: id => syndesmos(id), otanEpilogi: id => epilogi(id), fere: s => elegmenoKeimeno(s),   // όσα πάνε μαζί με το ανοιχτό, κάτω του
    montelo: s => katastasiMontelou(s, ktiria?.timi), simasmeno: (s, arxiko) => simasmeno(s, arxiko, katastasiMontelou(s, ktiria?.timi)) });
  let L, kataId, seira = 0, url = null, kylisi = 0;
  let anoixto = null;                  // { s, montelo, arxiko, f } του φύλλου που φαίνεται
  let apo = E;                         // το ευρετήριο με το οποίο άνοιξε ό,τι φαίνεται
  // { timi: από ποιο IFC βγήκε κάθε κτίριο του τρέχοντος 3D (pigi.ktiria), n: ποια λήψη, stis: πότε άρχισε, plires: με ολόκληρο το ευρετήριο }
  let ktiria = null, zitithikan = false, ktiriaListas = null;   // zitithikan: τα χρειάστηκε κάποιος· ktiriaListas: με ποια ζωγραφίστηκε η λίστα
  let elaxisti = 0;                    // λήψη του 3D ως και αυτή δεν επιβεβαιώνει τίποτα: άρχισε πριν από εκτύπωση που δεν έγινε
  let anoigma = Promise.resolve(), xronosEktyposis = 0, adeiaStis = 0;   // adeiaStis: πότε δόθηκε η άδεια για το μενού του browser
  let elegmeno = true, elegxos = 0, teleftaios = Date.now();   // επιβεβαιώθηκε ό,τι φαίνεται; ποιος ήσυχος έλεγχος ισχύει; πότε επιβεβαιώθηκε τελευταία φορά;
  let maziGia = null;                  // για ποιο σχέδιο κύλησε τελευταία η στήλη στην αρχή
  let xronosElegxou = 0, xronosLoridas = 0;                    // ο επόμενος έλεγχος, και πότε το γράφει πάνω στο φύλλο ένας που αργεί
  // Ό,τι κατέβηκε μένει, ακόμη κι αν όποιος το ζήτησε έπαψε να περιμένει: αλλιώς σε αργό δίκτυο ξανακατεβαίνει για πάντα.
  let katevasmeno = E;
  const neoEuretirio = koini(async () => (katevasmeno = await euretirio(db)));
  const neaKtiria = koini(async n => {
    const stis = Date.now(), { ktiria: timi, plires } = await pigesMontelou({ db, ref, get, ergo }).ktiria();
    if (!(ktiria?.n > n)) ktiria = { timi, n, stis, plires };
    return ktiria;
  });

  const syndesmos = id => { const q = parametroi(); q.set('ergo', ergo); if (id) q.set('sxedio', id); else q.delete('sxedio'); return `${location.pathname}?${q}`; };
  const epilogi = id => { history.pushState(null, '', syndesmos(id)); anoixe(); elegxeIsyxa(); };
  const deixeMazi = () => mazi?.fyllo(kataId.get(parametroi().get('sxedio')) ?? null, E.sxedia);
  function stiseLista() {
    const kouti = $('lista'), thesi = kouti.scrollTop;
    kataId = new Map(E.sxedia.map(s => [s.id, s]));
    L = SELIDA.lista(kouti, E.sxedia, { href: syndesmos, otanEpilogi: epilogi,
      eikona: eikonaApoMnimi, search: () => location.search, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}`) });
    kouti.scrollTop = thesi;
  }
  /**
   * Τα κτίρια του 3D, από λήψη που άρχισε μετά τη `meta`. fresko: πόσο παλιό γίνεται δεκτό ένα ολόκληρο ευρετήριο (null = ό,τι έχουμε)·
   * τα λίγα bytes ξαναδιαβάζονται πάντα. orio: πόσο περιμένει όποιος ρωτά. Δεν διαβάστηκαν = null: τότε κανένα σχέδιο δεν λέει «τρέχον μοντέλο».
   */
  async function ktiriaTora({ meta = 0, fresko = null, orio = mexri } = {}) {
    zitithikan = true;
    if (ktiria?.n > meta && (fresko === null || (ktiria.plires && !perase(fresko, ktiria.stis)))) return ktiria;
    try { return await orio(ORIO_EURETIRIOU_MS, neaKtiria(meta)); } catch (e) { console.error('ευρετήριο μοντέλου:', e); return null; }
  }
  /** Σήμα «το μοντέλο άλλαξε» στη λίστα, όπου η λίστα το δείχνει. Μετά τη λίστα, ώστε να μην την καθυστερεί, και όσο κι αν αργήσει. */
  const simataListas = () => (L.montela ? ktiriaTora({ orio: xorisOrio }).then(k => {
    ktiriaListas = JSON.stringify(k?.timi);
    L.montela(id => katastasiMontelou(kataId.get(id), k?.timi));
    deixeMazi();
  }) : null);

  const kleidiMnimis = s => `${s.id}/${s.sha256}`;
  function keimeno(s) {
    const kleidi = kleidiMnimis(s);
    if (!mnimi.has(kleidi)) {
      const y = diavaseFyllo({ fere: async k => (await get(ref(db, `sxedia/${ergo}/${k}`))).val(), apotypoma: sha256Keimenou }, s.id, s.sha256);
      y.catch(() => mnimi.delete(kleidi));   // αποτυχία δικτύου: η επόμενη επιλογή ξαναδοκιμάζει
      mnimi.set(kleidi, y);
      if (mnimi.size > MNIMI_SXEDION) {
        const palio = mnimi.keys().next().value;
        mnimi.delete(palio);
        elegmena.delete(palio);
      }
    }
    return mnimi.get(kleidi);
  }
  /**
   * Για τη λίστα: το φύλλο με τη σήμανσή του, μόνο αν είναι στη μνήμη, άνοιξε κανονικά, και το ευρετήριο λέει ακόμη τα ίδια για αυτό.
   * Αλλιώς null: δεν κατεβάζει ποτέ. Ούτε το ανοιχτό, που φαίνεται δίπλα.
   */
  function eikonaApoMnimi(id) {
    const s = kataId.get(id), [tote, arxiko] = (s?.arxeio && elegmena.get(kleidiMnimis(s))) || [];
    return arxiko && tote === ypografi(s) && anoixto?.s.id !== id ? simasmeno(s, arxiko, katastasiMontelou(s, ktiria?.timi)) : null;
  }
  function minima(m) { $('minima').textContent = m ?? ''; $('minima').hidden = !m; }
  function eidopoiise(m) { $('eidopoiisi').textContent = m ?? ''; $('eidopoiisi').hidden = !m; }
  /** Πάνω στο φύλλο συνεργείου, όσο δεν ξέρουμε αν ισχύει ακόμη ό,τι γράφει η σήμανσή του. */
  function deixeElegmeno() { $('anepivevaioto').hidden = elegmeno || !anoixto?.s.kataskevi; mazi?.elegmeno(elegmeno); }
  /** Σχέδιο για συνεργείο τυπώνεται μόνο αφού ελεγχθεί εδώ· από το μενού του browser βγαίνει μήνυμα (sxedia.css, @media print). */
  function epitrepseEktyposi(nai) {
    clearTimeout(xronosEktyposis);
    adeiaStis = Date.now();
    document.body.toggleAttribute('data-elegxthike', nai);
    if (nai) xronosEktyposis = setTimeout(epitrepseEktyposi, ELEGXOS_EKTYPOSIS_MS, false);
  }
  /** Ο χρονοδιακόπτης παγώνει όσο κοιμάται η συσκευή, το ρολόι όχι. Όχι σε κάθε επιστροφή: σε κινητό το χαρτί φτιάχνεται μετά το print(). */
  const lixiAdeias = () => { if (perase(ELEGXOS_EKTYPOSIS_MS, adeiaStis)) epitrepseEktyposi(false); };
  function adeiase() {
    epitrepseEktyposi(false);
    document.body.removeAttribute('data-anelegkto');
    if (url) URL.revokeObjectURL(url);
    url = null;
    anoixto = null;
    deixeElegmeno();
    $('fyllo').hidden = true;
    $('fyllo').removeAttribute('src');
    if (!SELIDA.lipsi) {
      $('lipsi').removeAttribute('href');
      $('lipsi').setAttribute('aria-disabled', 'true');
    }
    for (const b of document.querySelectorAll(KOUMPIA_FYLLOU)) b.disabled = true;
    $('ektyposi-css').textContent = '';
    eidopoiise(null);
    P.fyllo(null);
    plirofories.fyllo(null);
  }

  /** Το SVG με τη σήμανση της στιγμής μέσα του, αν δίνεται σε συνεργείο. */
  const simasmeno = (s, arxiko, montelo) => (s.kataskevi ? meSimansi(arxiko, s, montelo, oraKeimeno(Math.min(E.stis, ktiria?.stis ?? Infinity))) : arxiko);
  /** Το φύλλο ως εικόνα. Όσα δίνονται σε συνεργεία έχουν τη σήμανση μέσα τους: ίδια σε οθόνη, εκτύπωση και λήψη. → το μέγεθός του */
  async function zografise(s, arxiko, montelo) {
    const svg = simasmeno(s, arxiko, montelo);
    const img = $('fyllo'), palio = url;
    document.body.toggleAttribute('data-synergeio', !!s.kataskevi);
    $('lipsi-dwg').hidden = !s.kataskevi;   // DWG βγαίνουν μόνο για τα φύλλα των συνεργείων
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.src = url;
    img.alt = `${s.kodikos} · ${s.onoma}`;
    if (!SELIDA.lipsi) $('lipsi').href = url;
    if (palio) URL.revokeObjectURL(palio);
    await img.decode();
    return diastaseisSvg(svg);
  }

  /** Το SVG ενός σχεδίου, αφού περάσει κάθε έλεγχο: είναι σχέδιο, είναι αυτό του ευρετηρίου, και μπορεί να δοθεί σε συνεργείο. */
  async function elegmenoKeimeno(s) {
    const arxiko = await keimeno(s);
    if (arxiko === null) throw new Error('δεν υπάρχει στη βάση');
    const aitia = aitiaArnisisSvg(arxiko) ?? (s.kataskevi ? aitiaArnisisKataskevis(arxiko, s) : null);
    if (aitia) throw new Error(aitia);
    if (s.kataskevi?.apotypoma && await sha256Keimenou(sxedioGiaApotypoma(arxiko, s)) !== s.kataskevi.apotypoma) throw new Error('το αποτύπωμα του σχεδίου δεν είναι αυτό του ευρετηρίου');
    return arxiko;
  }
  /** Ανοίγει ό,τι λέει η διεύθυνση (?sxedio=). */
  const anoixe = () => (anoigma = anoixeTora());
  async function anoixeTora() {
    const afti = ++seira, id = parametroi().get('sxedio'), s = kataId.get(id) ?? null, apoLista = document.body.dataset.provoli === 'lista';
    apo = E;
    adeiase();
    if (id && apoLista) kylisi = window.scrollY;   // στο κινητό η λίστα κρύβεται: η επιστροφή τη βρίσκει εκεί που ήταν
    document.body.dataset.provoli = id ? 'sxedio' : 'lista';
    if (!id && !apoLista) window.scrollTo(0, kylisi);
    SELIDA.titlosSxediou($('titlos'), s, null, ergo);
    L.trexon(s?.id ?? null);
    if (s?.id !== maziGia) $('provoli').scrollTop = 0;
    maziGia = s?.id;
    deixeMazi();
    document.title = s ? `${s.kodikos} · ${s.onoma}` : SELIDA.titlos;
    if (!s) { minima(id ? 'Δεν υπάρχει σχέδιο με αυτόν τον κωδικό στο ευρετήριο.' : 'Διάλεξε σχέδιο από τη λίστα.'); return; }
    if (!s.arxeio) { minima('Αυτό το σχέδιο λείπει ακόμη.'); return; }
    minima('Φόρτωση του σχεδίου…');
    try {
      const arxiko = await elegmenoKeimeno(s), k = s.kataskevi ? await ktiriaTora() : null, montelo = katastasiMontelou(s, k?.timi);
      if (afti !== seira) return;   // ο χρήστης άνοιξε άλλο στο μεταξύ
      deixeMazi();   // τώρα είναι γνωστό και το 3D: η σήμανσή τους το λέει
      if (montelo) SELIDA.titlosSxediou($('titlos'), s, montelo, ergo);
      const f = await zografise(s, arxiko, montelo);
      if (afti !== seira) return;
      anoixto = { s, montelo, arxiko, f };
      if (mnimi.has(kleidiMnimis(s))) elegmena.set(kleidiMnimis(s), [ypografi(s), arxiko]);
      if (montelo && !k && elegmeno) elegxeIsyxa(); else deixeElegmeno();   // άνοιξε χωρίς το 3D: μένει ανεπιβεβαίωτο ώσπου να διαβαστεί
      $('fyllo').hidden = false;
      minima(null);
      P.fyllo(f);
      plirofories?.fyllo(arxiko, s);
      if (!SELIDA.lipsi) {
        $('lipsi').download = s.arxeio;
        $('lipsi').removeAttribute('aria-disabled');
      }
      for (const b of document.querySelectorAll(KOUMPIA_FYLLOU)) b.disabled = false;
      $('ektyposi-css').textContent = cssEktyposis(f);
    } catch (e) {
      if (afti !== seira) return;
      console.error(e);
      adeiase();
      minima(`Το σχέδιο δεν άνοιξε: ${e?.message || e}`);
    }
  }

  /** Ξανανοίγει το φύλλο αν άλλαξε κάτι από όσα βλέπει ο χρήστης· allaxe(s): το ίδιο σχέδιο, όπως το λέει τώρα το ευρετήριο. → true αν έμεινε ίδιο */
  async function xananoixeAn(allaxe, orio) {
    if (!anoixto) { if (apo !== E) await orio(ORIO_EURETIRIOU_MS, anoixe()); return false; }
    if (!allaxe(kataId.get(anoixto.s.id) ?? null)) return true;
    const neo = anoixe(), afti = seira;
    await orio(ORIO_EURETIRIOU_MS, neo);
    if (afti === seira && anoixto) eidopoiise('Το σχέδιο ή η κατάστασή του άλλαξε από τότε που το άνοιξες. Δες το ξανά πριν το δώσεις.');
    return false;
  }
  /**
   * Ισχύει ακόμη ό,τι δείχνει η σελίδα; Από το ευρετήριο πρώτα μόνο το αποτύπωμα (λίγα bytes), ολόκληρο αν άλλαξε και δεν το έχουμε ήδη·
   * τα κτίρια του 3D από λήψη μετά τη `meta`, το πολύ `fresko` παλιά. orio: πόσο περιμένει κάθε βήμα. isxyei: τον χρειάζεται ακόμη κάποιος;
   * giaXarti: το αποτύπωμα διαβάζεται και τελευταίο, μετά το 3D.
   * → true αν το ανοιχτό φύλλο έμεινε όπως το βλέπει ο χρήστης· αλλιώς το ξανανοίγει. Σφάλμα = δεν ξέρουμε.
   */
  async function xanadiavase({ meta = elaxisti, fresko, orio = xorisOrio, isxyei = () => true, giaXarti = false }) {
    const shaTora = async () => (await orio(ORIO_SYNDESIS_MS, get(ref(db, `sxedia/${ergo}/${KLEIDI_INDEX}/sha`)))).val() ?? null;
    const stis = Date.now(), sha = await shaTora();
    if (!isxyei()) return false;
    if (sha !== E.sha) {
      const neo = katevasmeno.sha === sha ? katevasmeno : await orio(ORIO_EURETIRIOU_MS, neoEuretirio());
      if (!isxyei()) return false;
      if (neo.sha === sha) neo.stis = stis;
      if (neo.akyro && neo.sha === sha) throw new Error(ANANEOSE);   // ίδιο αποτύπωμα: δεν ξανακατεβαίνει ώσπου να βγει νέο
      if (neo !== E && !neo.akyro) {
        if (!neo.sxedia.length) { location.reload(); return false; }
        E = neo;
        stiseLista();
        L.trexon(parametroi().get('sxedio'));
        simataListas();
      }
      if (neo.sha !== sha) return xanadiavase({ meta, fresko, orio, isxyei, giaXarti });   // άλλαξε κι άλλο όσο κατέβαινε
    } else E.stis = stis;
    // αν ανοίγει κάποιο σχέδιο, πρώτα να ανοίξει· ΠΡΙΝ από τα ktiria, γιατί το πρώτο φύλλο συνεργείου τα ζητά ανοίγοντας
    await orio(ORIO_EURETIRIOU_MS, anoigma);
    if (!isxyei()) return false;
    // πρώτα το ίδιο το σχέδιο: μια ανάκληση φτάνει στο φύλλο αμέσως, δεν περιμένει το 3D, που αργεί ή δεν απαντά
    const idio = await xananoixeAn(s => ypografi(s) !== ypografi(anoixto.s), orio);
    const k = zitithikan ? await ktiriaTora({ meta, fresko, orio }) : null;
    if (k && JSON.stringify(k.timi) !== ktiriaListas) simataListas();
    await orio(ORIO_EURETIRIOU_MS, anoigma);   // και όποιο άνοιξε όσο διαβαζόταν το 3D
    if (!isxyei()) return false;
    // φύλλο συνεργείου δεν επιβεβαιώνεται χωρίς το 3D, ό,τι κι αν γράφει. Έργο χωρίς 3D στη βάση έχει απαντήσει: εκεί το k υπάρχει
    if (!k && anoixto?.montelo) throw new Error('το ευρετήριο του 3D δεν διαβάστηκε');
    if (!await xananoixeAn(s => ypografi(s, katastasiMontelou(s, k?.timi)) !== ypografi(anoixto.s, anoixto.montelo), orio) || !idio) return false;
    // τελευταίο πριν από το χαρτί, ξανά το αποτύπωμα του ευρετηρίου: ανάκληση που έγινε όσο κατέβαινε το 3D
    return !giaXarti || await shaTora() === sha || xanadiavase({ meta, fresko, orio, isxyei, giaXarti });
  }
  function epivevaiothike() {
    elegxos++;   // όποιος ήσυχος έλεγχος τρέχει ακόμη δεν χρειάζεται
    clearTimeout(xronosLoridas);
    elegmeno = true;
    teleftaios = Date.now();
    deixeElegmeno();
    if ([DEN_VGIKE, ANANEOSE].includes($('eidopoiisi').textContent)) eidopoiise(null);
    programmatise();
  }
  /** Ο επόμενος έλεγχος, με τη σελίδα μπροστά. Σε κρυμμένη δεν γίνεται: ελέγχεται μόλις ξαναφανεί. */
  function programmatise() {
    clearTimeout(xronosElegxou);
    xronosElegxou = setTimeout(() => {
      if (document.visibilityState === 'visible') elegxeIsyxa({ fresko: FRESKO_MONO_TOY_MS, diakritika: !perase(EPANELEGXOS_MS + ANOXI_MS, teleftaios) });
    }, EPANELEGXOS_MS);
  }
  function anepivevaioto() {
    clearTimeout(xronosLoridas);
    elegmeno = false;
    deixeElegmeno();
  }
  /**
   * Ήσυχος έλεγχος. Ώσπου να τελειώσει, το φύλλο συνεργείου γράφει πάνω του ότι δεν ελέγχθηκε. Δεν έχει όριο, ούτε για το ευρετήριο
   * των σχεδίων ούτε για του 3D: ό,τι απαντηθεί, και αργά, διορθώνει το φύλλο μόλις έρθει. Ο νεότερος ακυρώνει τον προηγούμενο,
   * γιατί εκείνος ίσως διάβασε πριν κοιμηθεί το κινητό. diakritika: το γράφει μόνο αν αργήσει (ANOXI_MS) ή αποτύχει.
   */
  function elegxeIsyxa({ pali = PALI_MS, fresko = FRESKO_MS, diakritika = false } = {}) {
    const aftos = ++elegxos, isxyei = () => aftos === elegxos;
    if (diakritika && elegmeno) xronosLoridas = setTimeout(anepivevaioto, ANOXI_MS); else anepivevaioto();
    clearTimeout(xronosElegxou);
    xronosElegxou = setTimeout(() => { if (document.visibilityState === 'visible') elegxeIsyxa({ pali: Math.min(2 * pali, PALI_TO_POLY_MS), fresko }); }, pali);
    xanadiavase({ fresko, isxyei }).then(() => { if (isxyei()) epivevaiothike(); }, e => {
      console.error('έλεγχος ευρετηρίων:', e);
      if (!isxyei()) return;
      anepivevaioto();
      if (e.message === ANANEOSE) eidopoiise(ANANEOSE);
    });
  }

  /**
   * Πριν φύγει χαρτί ή αρχείο: μόνο ό,τι ισχύει αυτή τη στιγμή, με την ώρα του ελέγχου πάνω του. → το ανοιχτό φύλλο, ή null.
   * Αν ο έλεγχος δεν έγινε, φύλλο συνεργείου δεν βγαίνει· φύλλο μόνο της άδειας τυπώνεται και το γράφει (data-anelegkto, sxedia.css).
   */
  async function epivevaiose() {
    const afti = seira, patima = neaKtiria.teleftaia();   // λήψη του 3D που είχε ήδη αρχίσει ίσως διάβασε πριν από μια αλλαγή
    let anelegkto = false;
    epitrepseEktyposi(false);   // αν αυτός ο έλεγχος αποτύχει, δεν ισχύει ούτε ο προηγούμενος για το μενού του browser
    eidopoiise('Έλεγχος ότι το σχέδιο ισχύει ακόμη…');
    try {   // δικός του έλεγχος, με όριο: δεν περιμένει τους ήσυχους
      let aftos, idio;
      do {
        aftos = elegxos;
        idio = await xanadiavase({ meta: patima, fresko: 0, orio: mexri, giaXarti: true });
      } while (idio && afti === seira && aftos !== elegxos);   // άρχισε και νεότερος: το κινητό ίσως κοιμήθηκε αφού διαβάσαμε
      if (aftos === elegxos) epivevaiothike();
      if (!idio) return null;
    } catch (e) {
      console.error(e);
      elaxisti = patima;
      elegxeIsyxa();   // δεν ξέρουμε αν ισχύει: το γράφει το φύλλο, ώσπου να απαντήσει η βάση
      if (afti !== seira) return null;
      if (anoixto.s.kataskevi) { eidopoiise(e.message === ANANEOSE ? ANANEOSE : DEN_VGIKE); return null; }
      anelegkto = true;
    }
    if (afti !== seira) return null;
    if (anoixto.s.kataskevi) await zografise(anoixto.s, anoixto.arxiko, anoixto.montelo);
    if (afti !== seira) return null;
    document.body.toggleAttribute('data-anelegkto', anelegkto);
    eidopoiise(anelegkto ? 'Δεν έγινε έλεγχος ότι το σχέδιο ισχύει ακόμη. Τυπώνεται όπως το βλέπεις, και το γράφει στο πάνω περιθώριο.' : null);
    return anoixto;
  }
  /** Εκτύπωση ή λήψη, μία τη φορά. Όποιος ανοίξει άλλο φύλλο στο μεταξύ μπορεί να ζητήσει και από εκεί: τα κουμπιά τα ανοίγει η τελευταία. */
  let energeies = 0;
  async function dose(energeia, { protaElegxos = true } = {}) {
    const koumpia = document.querySelectorAll('#ektyposi,button#lipsi,#lipsi-dwg');
    if (!anoixto || $('ektyposi').disabled) return;
    for (const b of koumpia) b.disabled = true;
    const afti = seira, n = ++energeies;
    try {
      const a = protaElegxos ? await epivevaiose() : anoixto;
      if (a) await energeia(a);
    } catch (e) {
      console.error(e);
      if (afti === seira) eidopoiise(`Δεν ολοκληρώθηκε: ${e?.message || e}`);
    }
    if (anoixto && n === energeies) for (const b of koumpia) b.disabled = false;
  }
  const typose = () => dose(() => { epitrepseEktyposi(true); window.print(); });
  function katevaBytes(bytes, typos, onoma) {
    const u = URL.createObjectURL(new Blob([bytes], { type: typos }));
    kateva(u, onoma);
    setTimeout(() => URL.revokeObjectURL(u), 60_000);
  }
  /** Λήψη που φτιάχνεται τη στιγμή που ζητείται, από το φύλλο όπως φαίνεται. */
  const katevase = async ({ s, montelo, f }) => katevaBytes(await SELIDA.lipsi.bytes($('fyllo'), f), SELIDA.lipsi.typos, SELIDA.lipsi.onoma(s, montelo));
  async function diavaseDwg(k) {
    try { return (await get(ref(db, `${KOMVOS_DWG}/${ergo}/${k}`))).val(); } catch (e) {
      throw arneitai(e) ? new Error('η βάση δεν δίνει ακόμη αρχεία DWG για αυτό το έργο') : e;
    }
  }
  const lipseisDwg = new Map();   // <id>/<sha> → { y: η λήψη, stis: πότε άρχισε, orio, irthe }
  const trexeiDwg = l => !l.irthe && !perase(XAMENI_DWG * l.orio, l.stis);
  const katevaineiDwg = () => [...lipseisDwg.values()].some(trexeiDwg);
  const KATEVAINEI_AKOMI = 'το αρχείο DWG κατεβαίνει ακόμη. Ξαναπάτησε σε λίγο, δεν αρχίζει από την αρχή';
  /** Λήψη που άρχισε μένει, κι ας έπαψε να την περιμένει η σελίδα: αλλιώς σε αργό δίκτυο ξανακατεβαίνει για πάντα. */
  function krataDwg(kleidi, bytes, f) {
    const orio = orioDwg(bytes);
    let l = lipseisDwg.get(kleidi);
    if (!l || !(l.irthe || trexeiDwg(l))) {
      const neo = l = { y: f(), stis: Date.now(), orio, irthe: false };
      neo.y.then(() => { neo.irthe = true; }, () => { if (lipseisDwg.get(kleidi) === neo) lipseisDwg.delete(kleidi); });
      lipseisDwg.set(kleidi, neo);
      if (lipseisDwg.size > MNIMI_DWG) lipseisDwg.delete(lipseisDwg.keys().next().value);
    }
    return mexri(orio, l.y, KATEVAINEI_AKOMI);
  }
  /**
   * Το DWG αυτού ακριβώς του φύλλου (leptomereies-dwg.js). Η λήψη κρατά, και το όνομά του γράφει την έγκριση: πριν δοθεί ελέγχεται ξανά
   * ότι το φύλλο ισχύει. Αν στο μεταξύ άνοιξε άλλο ή άλλαξε, δεν δίνεται.
   */
  async function katevaseDwg(a) {
    eidopoiise('Κατεβαίνει το DWG…');
    const stoixeia = id => mexri(ORIO_EURETIRIOU_MS, diavaseDwg(`stoixeia/${id}`), katevaineiDwg() ? KATEVAINEI_AKOMI : undefined);
    const bytes = await fereDwg(a.s, { stoixeia, arxeio: id => diavaseDwg(`arxeia/${id}`), krata: krataDwg });
    if (anoixto !== a || await epivevaiose() !== a) return;
    katevaBytes(bytes, TYPOS_DWG, onomaDwg(a.s, a.montelo));
  }

  $('mikrotera').onclick = () => P.zoom(VIMA_ZOOM);
  $('megalytera').onclick = () => P.zoom(1 / VIMA_ZOOM);
  $('prosarmogi').onclick = () => P.prosarmose();
  $('ektyposi').onclick = typose;
  $('lipsi').onclick = e => {
    if (SELIDA.lipsi) { dose(katevase); return; }
    if (!anoixto?.s.kataskevi) return;   // σχέδιο μόνο της άδειας: ο σύνδεσμος κατεβάζει το αρχείο όπως είναι
    e.preventDefault();
    dose(({ s }) => kateva(url, s.arxeio));
  };
  // Η βάση έχει μία σύνδεση: όσο κατεβαίνει ένα DWG, ο πρώτος έλεγχος θα περίμενε πίσω του και θα έγραφε ότι δεν έγινε. Ο τελευταίος γίνεται πάντα.
  $('lipsi-dwg').onclick = () => dose(katevaseDwg, { protaElegxos: !katevaineiDwg() });
  window.addEventListener('keydown', e => {   // Ctrl+P: ο ίδιος έλεγχος με το κουμπί (code: ίδιο πλήκτρο και με ελληνικό πληκτρολόγιο)
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyP' || !anoixto) return;
    e.preventDefault();
    typose();
  });
  $('piso').onclick = e => {
    e.preventDefault();
    const id = parametroi().get('sxedio');
    history.pushState(null, '', syndesmos(null));
    anoixe();
    [...$('lista').querySelectorAll('a')].find(a => new URL(a.href).searchParams.get('sxedio') === id)?.focus({ preventScroll: true });
  };
  $('piso').href = syndesmos(null);
  window.addEventListener('popstate', () => { anoixe(); elegxeIsyxa(); });
  // συσκευή που ξύπνησε με τη σελίδα ήδη μπροστά: δεν έρχεται visibilitychange, και ο χρονοδιακόπτης κοιμόταν κι αυτός
  window.addEventListener('online', () => { if (!elegmeno || (document.visibilityState === 'visible' && perase(EPANELEGXOS_MS, teleftaios))) elegxeIsyxa(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lixiAdeias(); elegxeIsyxa(); } });
  window.addEventListener('beforeprint', lixiAdeias);
  let mnimiEtiketon = null; try { mnimiEtiketon = window.localStorage; } catch { /* ιδιωτική περιήγηση */ }
  grammiErgaleion(document, { mitroo: SELIDA.entoles, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
  stiseLista();
  simataListas();
  anoixe();
  programmatise();
}

async function fortose(db, xristis) {
  deixe('Φόρτωση των σχεδίων…');
  let E;
  try {
    E = await euretirio(db);
    if (E.akyro) throw new Error('το ευρετήριο των σχεδίων δεν είναι έγκυρο');
  } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση στα σχέδια αυτού του έργου (${xristis.email}).` : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  $('eisodos').hidden = true;
  if (!E.sxedia.length) { document.body.dataset.provoli = 'keno'; return; }
  stise(db, E);
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: SELIDA.kleidi, search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
  });
  const ver = document.createElement('span');   // ποιος κώδικας τρέχει (ekdosi.js), όπως στη σελίδα ελέγχων
  ver.id = 'ver';
  ver.className = 'k-kelyfos-ekdosi';
  riza.querySelector('.k-kelyfos-deksia').prepend(ver);
  ekdosiKodika(document);
}

async function arxi() {
  if (!ERGO_ID.test(ergo)) { deixe('Μη έγκυρο όνομα έργου στον σύνδεσμο.'); return; }
  const apantisi = await fetch('/__/firebase/init.json');
  if (!apantisi.ok) throw new Error(`init.json ${apantisi.status}`);
  const app = initializeApp(await apantisi.json());
  const auth = getAuth(app), db = getDatabase(app);
  $('syndesi').onclick = async () => {
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, google); } catch (e) {
      console.error(e);
      deixe('Η σύνδεση δεν ολοκληρώθηκε. Δοκίμασε ξανά.', { mporeiSyndesi: true });
    }
  };
  $('exodos-othonis').onclick = () => signOut(auth);
  // Αλλαγή λογαριασμού ή αποσύνδεση: νέα φόρτωση, ώστε να μη μείνουν δεδομένα στη σελίδα.
  let trexon;
  onAuthStateChanged(auth, xristis => {
    const uid = xristis ? xristis.uid : null;
    if (trexon && uid !== trexon) { location.reload(); return; }
    const idios = trexon === uid;
    trexon = uid;
    if (!xristis) { import('./mnimi_paketon.js').then(m => m.svise()); deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
    if (idios) return;
    stiseKelyfos(auth, xristis);
    fortose(db, xristis).catch(e => { console.error(e); deixe('Τα σχέδια δεν άνοιξαν σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
