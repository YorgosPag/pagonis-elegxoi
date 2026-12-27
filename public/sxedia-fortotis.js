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
import { aitiaArnisisKataskevis } from './leptomereies-koina.js';
import { elegxosMontelou, meSimansi } from './leptomereies-simansi.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { cssEktyposis, KOUMPIA_FYLLOU, SELIDA_ADEIAS } from './sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
import { VIMA_ZOOM, provoleas } from './sxedia-provoleas.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;
const SELIDA = [SELIDA_ADEIAS, SELIDA_LEPTOMEREION].find(s => s.kleidi === document.body.dataset.selida);
const MNIMI_SXEDION = 4;   // πόσα ανοιγμένα σχέδια μένουν στη μνήμη, για να μην ξανακατεβαίνουν
// Το ευρετήριο του 3D είναι περίπου 0,5 MB και μετρά στο όριο του Spark: όταν η σελίδα γυρίζει στο προσκήνιο ξαναδιαβάζεται μόνο
// αν είναι παλιότερο. Πριν από χαρτί ή αρχείο ξαναδιαβάζεται πάντα.
const FRESKO_MS = 5 * 60_000;
// Πόσο ισχύει ο έλεγχος που έγινε για μια εκτύπωση. Χρόνος και όχι afterprint: σε κινητό το print() γυρίζει πριν φτιαχτεί το χαρτί.
const ELEGXOS_EKTYPOSIS_MS = 60_000;
// Χωρίς σήμα το get της Firebase περιμένει για πάντα. Το πρώτο όριο είναι για λίγα bytes και δείχνει αν υπάρχει σύνδεση, το
// δεύτερο για ολόκληρο ευρετήριο (έως 0,5 MB): σε αργό δίκτυο του εργοταξίου θέλει περισσότερο.
const ORIO_SYNDESIS_MS = 8_000, ORIO_EURETIRIOU_MS = 20_000;
// Όσο η κατάσταση δεν έχει επιβεβαιωθεί, νέα δοκιμή κάθε τόσο, όλο και πιο αραιά, και μόνο με τη σελίδα μπροστά.
const PALI_MS = 15_000, PALI_TO_POLY_MS = 60_000;
const ORIO_KOINIS_MS = 120_000;   // λήψη που δεν τελείωσε ως τότε θεωρείται χαμένη
const DEN_VGIKE = 'Δεν έγινε έλεγχος ότι το σχέδιο ισχύει ακόμη, γι’ αυτό δεν βγήκε. Δες τη σύνδεσή σου και ξαναπάτησε.';

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
}
/** Η υπόσχεση y, αλλά το πολύ ms: μετά σφάλμα. */
function mexri(ms, y) {
  let t;
  return Promise.race([y, new Promise((_, no) => { t = setTimeout(no, ms, new Error('η βάση δεν απάντησε')); })]).finally(() => clearTimeout(t));
}
/** Μία λήψη τη φορά: όποιος τη ζητήσει όσο κατεβαίνει, παίρνει την ίδια, και ό,τι αργεί δεν ξαναρχίζει από την αρχή. */
function koini(f) {
  let y = null, stis = 0;
  return () => {
    if (!y || Date.now() - stis > ORIO_KOINIS_MS) {
      const neo = f().finally(() => { if (y === neo) y = null; });
      y = neo;
      stis = Date.now();
    }
    return y;
  };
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

/** Το ευρετήριο, ελεγμένο. → { sha | null, stis: πότε διαβάστηκε, sxedia: όσα ανήκουν σε αυτή τη σελίδα } */
async function euretirio(db) {
  const stis = Date.now(), t = await diavase(db, KLEIDI_INDEX, 'json');
  if (!t) return { sha: null, stis, sxedia: [] };
  let apotelesma;
  try { apotelesma = elegxosIndex(JSON.parse(t.json)); } catch (e) { apotelesma = { lathi: [e.message] }; }
  if (apotelesma.lathi.length) {
    console.error('ευρετήριο σχεδίων:', apotelesma.lathi);
    throw new Error('το ευρετήριο των σχεδίων δεν είναι έγκυρο');
  }
  return { sha: t.sha, stis, sxedia: SELIDA.dika(apotelesma.sxedia) };
}

const katastasiMontelou = (s, ktiria) => (s?.arxeio && s.kataskevi ? elegxosMontelou(s.kataskevi, ktiria) : null);
/** Ό,τι φαίνεται από ένα σχέδιο: αν αλλάξει έστω κάτι (φύλλο, έγκριση, μοντέλο), ο χρήστης πρέπει να το ξαναδεί. */
const ypografi = (s, montelo) => JSON.stringify([s, montelo]);
const oraKeimeno = ms => new Date(ms).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');
function kateva(href, onoma) { const a = document.createElement('a'); a.href = href; a.download = onoma; a.click(); }

/** Η σελίδα μετά τη σύνδεση. E: το ευρετήριο, που ξαναδιαβάζεται όσο η σελίδα μένει ανοιχτή. */
function stise(db, E) {
  const P = provoleas($('skini'), $('fyllo')), mnimi = new Map();
  let L, kataId, seira = 0, url = null, kylisi = 0;
  let anoixto = null;                  // { s, montelo, arxiko, f } του φύλλου που φαίνεται
  let apo = E;                         // το ευρετήριο με το οποίο άνοιξε ό,τι φαίνεται
  let ktiria = null, zitithikan = false;   // { timi: από ποιο IFC βγήκε κάθε κτίριο του τρέχοντος 3D (pigi.ktiria), stis: πότε διαβάστηκε }· τα χρειάστηκε κάποιος;
  let anoigma = Promise.resolve(), xronosEktyposis = 0;
  let elegmeno = true, elegxos = 0, xronosElegxou = 0;   // επιβεβαιώθηκε ό,τι φαίνεται; ποιος ήσυχος έλεγχος ισχύει, και πότε η επόμενη δοκιμή
  const neoEuretirio = koini(() => euretirio(db));
  // Ό,τι κατέβηκε μένει, ακόμη κι αν όποιος το ζήτησε έπαψε να περιμένει: αλλιώς σε αργό δίκτυο ξανακατεβαίνει για πάντα.
  const neaKtiria = koini(async () => {
    const stis = Date.now(), ix = await pigesMontelou({ db, ref, get, ergo }).index();
    if (!(ktiria?.stis > stis)) ktiria = { timi: ix?.pigi?.ktiria ?? null, stis };
    return ktiria;
  });

  const syndesmos = id => { const q = parametroi(); q.set('ergo', ergo); if (id) q.set('sxedio', id); else q.delete('sxedio'); return `${location.pathname}?${q}`; };
  function stiseLista() {
    const kouti = $('lista'), thesi = kouti.scrollTop;
    kataId = new Map(E.sxedia.map(s => [s.id, s]));
    L = SELIDA.lista(kouti, E.sxedia, { href: syndesmos, otanEpilogi: id => { history.pushState(null, '', syndesmos(id)); anoixe(); elegxeIsyxa(); },
      search: () => location.search, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}`) });
    kouti.scrollTop = thesi;
  }
  /** Τα κτίρια του 3D, το πολύ orioMs παλιά. orio: πόσο περιμένει όποιος ρωτά. Δεν διαβάστηκαν = null: τότε κανένα σχέδιο δεν λέει «τρέχον μοντέλο». */
  async function ktiriaTora(orioMs = Infinity, orio = mexri) {
    zitithikan = true;
    if (ktiria && Date.now() - ktiria.stis < orioMs) return ktiria;
    try { return await orio(ORIO_EURETIRIOU_MS, neaKtiria()); } catch (e) { console.error('ευρετήριο μοντέλου:', e); return null; }
  }
  /** Σήμα «το μοντέλο άλλαξε» στη λίστα, όπου η λίστα το δείχνει. Μετά τη λίστα, ώστε να μην την καθυστερεί, και όσο κι αν αργήσει. */
  const simataListas = () => (L.montela ? ktiriaTora(Infinity, xorisOrio).then(k => L.montela(id => katastasiMontelou(kataId.get(id), k?.timi))) : null);

  function keimeno(s) {
    const kleidi = `${s.id}/${s.sha256}`;
    if (!mnimi.has(kleidi)) {
      const y = diavase(db, s.id, 'svg', s.sha256).then(t => t?.svg ?? null);
      y.catch(() => mnimi.delete(kleidi));   // αποτυχία δικτύου: η επόμενη επιλογή ξαναδοκιμάζει
      mnimi.set(kleidi, y);
      if (mnimi.size > MNIMI_SXEDION) mnimi.delete(mnimi.keys().next().value);
    }
    return mnimi.get(kleidi);
  }
  function minima(m) { $('minima').textContent = m ?? ''; $('minima').hidden = !m; }
  function eidopoiise(m) { $('eidopoiisi').textContent = m ?? ''; $('eidopoiisi').hidden = !m; }
  /** Πάνω στο φύλλο συνεργείου, όσο δεν ξέρουμε αν ισχύει ακόμη ό,τι γράφει η σήμανσή του. */
  function deixeElegmeno() { $('anepivevaioto').hidden = elegmeno || !anoixto?.s.kataskevi; }
  /** Σχέδιο για συνεργείο τυπώνεται μόνο αφού ελεγχθεί εδώ· από το μενού του browser βγαίνει μήνυμα (sxedia.css, @media print). */
  function epitrepseEktyposi(nai) {
    clearTimeout(xronosEktyposis);
    document.body.toggleAttribute('data-elegxthike', nai);
    if (nai) xronosEktyposis = setTimeout(epitrepseEktyposi, ELEGXOS_EKTYPOSIS_MS, false);
  }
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
  }

  /** Το φύλλο ως εικόνα. Όσα δίνονται σε συνεργεία έχουν τη σήμανση μέσα τους: ίδια σε οθόνη, εκτύπωση και λήψη. → το μέγεθός του */
  async function zografise(s, arxiko, montelo) {
    const svg = s.kataskevi ? meSimansi(arxiko, s, montelo, oraKeimeno(Math.min(E.stis, ktiria?.stis ?? Infinity))) : arxiko;
    const img = $('fyllo'), palio = url;
    document.body.toggleAttribute('data-synergeio', !!s.kataskevi);
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.src = url;
    img.alt = `${s.kodikos} · ${s.onoma}`;
    if (!SELIDA.lipsi) $('lipsi').href = url;
    if (palio) URL.revokeObjectURL(palio);
    await img.decode();
    return diastaseisSvg(svg);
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
    SELIDA.titlosSxediou($('titlos'), s);
    L.trexon(s?.id ?? null);
    document.title = s ? `${s.kodikos} · ${s.onoma}` : SELIDA.titlos;
    if (!s) { minima(id ? 'Δεν υπάρχει σχέδιο με αυτόν τον κωδικό στο ευρετήριο.' : 'Διάλεξε σχέδιο από τη λίστα.'); return; }
    if (!s.arxeio) { minima('Αυτό το σχέδιο λείπει ακόμη.'); return; }
    minima('Φόρτωση του σχεδίου…');
    try {
      const arxiko = await keimeno(s), k = s.kataskevi ? await ktiriaTora() : null, montelo = katastasiMontelou(s, k?.timi);
      if (afti !== seira) return;   // ο χρήστης άνοιξε άλλο στο μεταξύ
      if (arxiko === null) throw new Error('δεν υπάρχει στη βάση');
      const aitia = aitiaArnisisSvg(arxiko) ?? (s.kataskevi ? aitiaArnisisKataskevis(arxiko, s) : null);
      if (aitia) throw new Error(aitia);
      if (montelo) SELIDA.titlosSxediou($('titlos'), s, montelo);
      const f = await zografise(s, arxiko, montelo);
      if (afti !== seira) return;
      anoixto = { s, montelo, arxiko, f };
      if (montelo && !k && elegmeno) elegxeIsyxa(); else deixeElegmeno();   // άνοιξε χωρίς το 3D: μένει ανεπιβεβαίωτο ώσπου να διαβαστεί
      $('fyllo').hidden = false;
      minima(null);
      P.fyllo(f);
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
   * Ισχύει ακόμη ό,τι δείχνει η σελίδα; Από το ευρετήριο πρώτα μόνο το αποτύπωμα (λίγα bytes), ολόκληρο αν άλλαξε· το ευρετήριο
   * του 3D αν είναι παλιότερο από orioMs. orio: πόσο περιμένει κάθε βήμα. isxyei: τον χρειάζεται ακόμη κάποιος;
   * → true αν το ανοιχτό φύλλο έμεινε όπως το βλέπει ο χρήστης· αλλιώς το ξανανοίγει. Σφάλμα = δεν ξέρουμε.
   */
  async function xanadiavase(orioMs, { orio = xorisOrio, isxyei = () => true } = {}) {
    const stis = Date.now(), sha = (await orio(ORIO_SYNDESIS_MS, get(ref(db, `sxedia/${ergo}/${KLEIDI_INDEX}/sha`)))).val() ?? null;
    if (!isxyei()) return false;
    if (sha !== E.sha) {
      const neo = await orio(ORIO_EURETIRIOU_MS, neoEuretirio());
      if (!isxyei()) return false;
      if (neo !== E) {
        if (!neo.sxedia.length) { location.reload(); return false; }
        E = neo;
        stiseLista();
        L.trexon(parametroi().get('sxedio'));
        simataListas();
      }
      if (neo.sha !== sha) return xanadiavase(orioMs, { orio, isxyei });   // άλλαξε κι άλλο όσο κατέβαινε
    } else E.stis = stis;
    // αν ανοίγει κάποιο σχέδιο, πρώτα να ανοίξει· ΠΡΙΝ από τα ktiria, γιατί το πρώτο φύλλο συνεργείου τα ζητά ανοίγοντας
    await orio(ORIO_EURETIRIOU_MS, anoigma);
    if (!isxyei()) return false;
    // πρώτα το ίδιο το σχέδιο: μια ανάκληση φτάνει στο φύλλο αμέσως, δεν περιμένει το 3D, που αργεί ή δεν απαντά
    const idio = await xananoixeAn(s => ypografi(s) !== ypografi(anoixto.s), orio);
    const palia = ktiria, k = zitithikan ? await ktiriaTora(orioMs, orio) : null;
    if (ktiria !== palia) simataListas();
    await orio(ORIO_EURETIRIOU_MS, anoigma);   // και όποιο άνοιξε όσο διαβαζόταν το 3D
    if (!isxyei()) return false;
    // φύλλο συνεργείου δεν επιβεβαιώνεται χωρίς το 3D, ό,τι κι αν γράφει. Έργο χωρίς 3D στη βάση έχει απαντήσει: εκεί το k υπάρχει
    if (!k && anoixto?.montelo) throw new Error('το ευρετήριο του 3D δεν διαβάστηκε');
    return await xananoixeAn(s => ypografi(s, katastasiMontelou(s, k?.timi)) !== ypografi(anoixto.s, anoixto.montelo), orio) && idio;
  }
  function epivevaiothike() {
    elegxos++;   // όποιος ήσυχος έλεγχος τρέχει ακόμη δεν χρειάζεται
    clearTimeout(xronosElegxou);
    elegmeno = true;
    deixeElegmeno();
    if ($('eidopoiisi').textContent === DEN_VGIKE) eidopoiise(null);
  }
  /**
   * Ήσυχος έλεγχος. Ώσπου να τελειώσει, το φύλλο συνεργείου γράφει πάνω του ότι δεν ελέγχθηκε. Δεν έχει όριο, ούτε για το ευρετήριο
   * των σχεδίων ούτε για του 3D: ό,τι απαντηθεί, και αργά, διορθώνει το φύλλο μόλις έρθει. Ο νεότερος ακυρώνει τον προηγούμενο,
   * γιατί εκείνος ίσως διάβασε πριν κοιμηθεί το κινητό.
   */
  function elegxeIsyxa(pali = PALI_MS) {
    const aftos = ++elegxos, isxyei = () => aftos === elegxos;
    elegmeno = false;
    deixeElegmeno();
    clearTimeout(xronosElegxou);
    xronosElegxou = setTimeout(() => { if (document.visibilityState === 'visible') elegxeIsyxa(Math.min(2 * pali, PALI_TO_POLY_MS)); }, pali);
    xanadiavase(FRESKO_MS, { isxyei }).then(() => { if (isxyei()) epivevaiothike(); }, e => console.error('έλεγχος ευρετηρίων:', e));
  }

  /**
   * Πριν φύγει χαρτί ή αρχείο: μόνο ό,τι ισχύει αυτή τη στιγμή, με την ώρα του ελέγχου πάνω του. → το ανοιχτό φύλλο, ή null.
   * Αν ο έλεγχος δεν έγινε, φύλλο συνεργείου δεν βγαίνει· φύλλο μόνο της άδειας τυπώνεται και το γράφει (data-anelegkto, sxedia.css).
   */
  async function epivevaiose() {
    const afti = seira;
    let anelegkto = false;
    epitrepseEktyposi(false);   // αν αυτός ο έλεγχος αποτύχει, δεν ισχύει ούτε ο προηγούμενος για το μενού του browser
    eidopoiise('Έλεγχος ότι το σχέδιο ισχύει ακόμη…');
    try {   // δικός του έλεγχος, με όριο: δεν περιμένει τους ήσυχους
      let aftos, idio;
      do {
        aftos = elegxos;
        idio = await xanadiavase(0, { orio: mexri });
      } while (idio && afti === seira && aftos !== elegxos);   // άρχισε και νεότερος: το κινητό ίσως κοιμήθηκε αφού διαβάσαμε
      if (aftos === elegxos) epivevaiothike();
      if (!idio) return null;
    } catch (e) {
      console.error(e);
      elegxeIsyxa();   // δεν ξέρουμε αν ισχύει: το γράφει το φύλλο, ώσπου να απαντήσει η βάση
      if (afti !== seira) return null;
      if (anoixto.s.kataskevi) { eidopoiise(DEN_VGIKE); return null; }
      anelegkto = true;
    }
    if (afti !== seira) return null;
    if (anoixto.s.kataskevi) await zografise(anoixto.s, anoixto.arxiko, anoixto.montelo);
    if (afti !== seira) return null;
    document.body.toggleAttribute('data-anelegkto', anelegkto);
    eidopoiise(anelegkto ? 'Δεν έγινε έλεγχος ότι το σχέδιο ισχύει ακόμη. Τυπώνεται όπως το βλέπεις, και το γράφει στο πάνω περιθώριο.' : null);
    return anoixto;
  }
  /** Εκτύπωση ή λήψη, μία τη φορά. */
  async function dose(energeia) {
    const koumpia = document.querySelectorAll('#ektyposi,button#lipsi');
    if (!anoixto || $('ektyposi').disabled) return;
    for (const b of koumpia) b.disabled = true;
    const afti = seira;
    try {
      const a = await epivevaiose();
      if (a) await energeia(a);
    } catch (e) {
      console.error(e);
      if (afti === seira) eidopoiise(`Δεν ολοκληρώθηκε: ${e?.message || e}`);
    }
    if (anoixto) for (const b of koumpia) b.disabled = false;
  }
  const typose = () => dose(() => { epitrepseEktyposi(true); window.print(); });
  /** Λήψη που φτιάχνεται τη στιγμή που ζητείται, από το φύλλο όπως φαίνεται. */
  async function katevase({ s, montelo, f }) {
    const u = URL.createObjectURL(new Blob([await SELIDA.lipsi.bytes($('fyllo'), f)], { type: SELIDA.lipsi.typos }));
    kateva(u, SELIDA.lipsi.onoma(s, montelo));
    setTimeout(() => URL.revokeObjectURL(u), 60_000);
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
  window.addEventListener('online', () => { if (!elegmeno) elegxeIsyxa(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') elegxeIsyxa(); });
  let mnimiEtiketon = null; try { mnimiEtiketon = window.localStorage; } catch { /* ιδιωτική περιήγηση */ }
  grammiErgaleion(document, { mitroo: SELIDA.entoles, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
  stiseLista();
  simataListas();
  anoixe();
}

async function fortose(db, xristis) {
  deixe('Φόρτωση των σχεδίων…');
  let E;
  try { E = await euretirio(db); } catch (e) {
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
    if (!xristis) { deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
    if (idios) return;
    stiseKelyfos(auth, xristis);
    fortose(db, xristis).catch(e => { console.error(e); deixe('Τα σχέδια δεν άνοιξαν σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
