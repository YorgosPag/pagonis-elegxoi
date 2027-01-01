// Φορτωτής: σύνδεση Google -> ανάγνωση /erga/<ergo> -> εκκίνηση του viewer.
// Οι ρυθμίσεις Firebase έρχονται από το ίδιο το Hosting (/__/firebase/init.json),
// γι' αυτό δεν υπάρχει κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get, onValue, set, update, serverTimestamp, push, onDisconnect } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, antistoixia, diavase, gwniaVorra, gwniaVorraIfc, kleidiMeletis, stoixeiaXristi } from './arxeia.js';
import { dedomena3d } from './v3/dedomena3d.js';
import { katagrapse, paroxos } from './episkepseis.js';
import { dilose, paroxos as paroxosParousias } from './parousia.js';
import { pigesMontelou } from './montela_piges.js';
import { meProxeiro } from './proxeiro_piges.js';
import { RIZA as RIZA_MELON, mitrooApo, omadaMeMitroo, xristisMeMitroo } from './meli.js';
import { PROEPILOGI } from './proepilogi.js';
import { mnimi } from './mnimi-selidas.js';

const ergo = new URLSearchParams(location.search).get('ergo') || PROEPILOGI;

const othoni = document.getElementById('eisodos');
const minima = document.getElementById('eisodos-minima');
const syndesi = document.getElementById('syndesi');
const exodos = document.getElementById('exodos');
const exodosOthonis = document.getElementById('exodos-othonis');

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  othoni.hidden = false;
  minima.textContent = keimeno;
  syndesi.hidden = !mporeiSyndesi;
  exodosOthonis.hidden = !mporeiExodo;
}

/** Ανάσα ανάμεσα στα βήματα: κάθε βήμα γίνεται δική του εργασία, και η σελίδα απαντά στον χρήστη ενδιάμεσα. */
const anasa = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r)));
let xronoi = null;   // μόνο με ?xronoi=1 (xronoi_anoigmatos.js)

async function xekina(dedomena, xristis, mitroo = new Map()) {
  await anasa();   // έξω από το μήνυμα της βάσης
  const E = JSON.parse(dedomena.ergo);
  const X = window.ELEGXOI;
  // μενού λογαριασμού του κελύφους: μόνο όνομα + email, πριν από την εκκίνηση. ΟΜΑΔΑ-01: το όνομα από το
  // μητρώο μελών (όνομα + πατρώνυμο + ιδιότητα), όχι από τον λογαριασμό Google· η σελίδα το γράφει ως συγγραφέα θεμάτων /
  // σχολίων, άρα το ίδιο φτάνει και στη συζήτηση και στο Telegram (gefyra_thematon.mjs).
  X.xristis = xristisMeMitroo(stoixeiaXristi(xristis), mitroo);
  E.omada = omadaMeMitroo(E.omada, mitroo);   // «Ομάδα» (κέλυφος + λίστα): διαφορετικά δύο ίδια ονόματα
  X.ergo(E);
  // ΚΑΤ-ΜΟΝΤΕΛΟ-01: σελίδα χωρίς τη σύνδεση της κάτοψης μοντέλου κρατά απλώς τα δεδομένα, δεν σπάει.
  if (typeof X.katopsiMontelou !== 'function') X.katopsiMontelou = function (o) { this.KM = o; };
  for (const arxeio of E.arxeia) {
    const { kleidi, synartisi } = antistoixia(arxeio);
    const keimeno = diavase(dedomena, kleidi);
    if (typeof keimeno !== 'string') throw new Error(`Λείπει από τη βάση: ${arxeio}`);
    X[synartisi](JSON.parse(keimeno));
    await anasa();
  }
  xronoi?.stadio('τα δεδομένα διαβάστηκαν');
  othoni.hidden = true;
  exodos.hidden = false;
  X.trexe();
  xronoi?.stadio('η σελίδα στήθηκε');
  await anasa();
  // ΕΙΚ-01: κοινή γραμμή εργαλείων (εικονίδια, tooltip, συντομεύσεις, παλέτα Ctrl+K) πάνω στα υπάρχοντα κουμπιά· σφάλμα της δεν σταματά τη σελίδα.
  Promise.all([import('./v3/grammi_ergaleion.js'), import('./mnimi-selidas.js')]).then(([m, s]) => m.grammiErgaleion(document, { mnimi: s.mnimi }), e => console.warn('γραμμή εργαλείων:', e));
  import('./v3/anazitisi_epipedon.js').then(m => m.anazitisiEpipedon(document.getElementById('lyp'), { prin: document.getElementById('layers') })).catch(e => console.warn('αναζήτηση επιπέδου:', e));
  import('./simantiko_xreosi.js').then(m => m.simantikoXreosi(document, { ergo: E.id, elegxoi: X.C })).catch(e => console.warn('σημαντικό:', e));
  // η γραμμή εργαλείων του 3D, ίδια με της μελέτης: το module έρχεται όταν ανοίξει το 3D. Μόνο στο νέο 3D: η κάρτα του δέντρου
  // του (#v3tcard) μένει κρυφή όσο τρέχει το παλιό (NEO = false στη σελίδα), άρα η επιστροφή μένει μία αλλαγή
  const v3p = document.getElementById('v3p'), kartaNeou = document.getElementById('v3tcard');
  if (v3p) {
    const stise = () => {
      if (v3p.hidden || !kartaNeou || kartaNeou.hidden) return;
      mo.disconnect();
      import('./v3/grammi_elegxon.js').then(m => m.grammiElegxon(v3p)).catch(e => console.warn('γραμμή του 3D:', e));
    };
    const mo = new MutationObserver(stise);
    mo.observe(v3p, { attributes: true, attributeFilter: ['hidden'] });
    stise();
  }
  // κινητό: το πάνελ του 3D ανοίγει κάτω από την οθόνη. Το module έρχεται με το πάτημα: τίποτα του 3D δεν φορτώνει πριν ζητηθεί
  for (const id of ['k5anoixe', 'v3thk']) {
    document.getElementById(id)?.addEventListener('click', () => import('./v3/kylisi_provolis.js')
      .then(m => m.fereStinOthoni(document.getElementById('k5pan'), { thesi: 'nearest' }), e => console.warn('κύλιση στο πάνελ:', e)));
  }
  return E;
}

const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

/**
 * ΟΜΑΔΑ-01: το μητρώο μελών meli/<έργο> (όνομα, πατρώνυμο, ιδιότητα ανά email· το γράφει ο Γιώργος με
 * scripts/meli.mjs). Μία ανάγνωση στην εκκίνηση· αν λείπει ή οι κανόνες δεν ανέβηκαν ακόμη: κενό, η σελίδα δουλεύει όπως πριν.
 */
async function diavaseMitroo(db) {
  try {
    const s = await get(ref(db, `${RIZA_MELON}/${ergo}`));
    return mitrooApo(s.exists() ? s.val() : null);
  } catch (e) {
    if (!arneitai(e)) console.warn('Μητρώο μελών:', e?.message || e);
    return new Map();
  }
}

// 3D του μοντέλου (συμβόλαιο της σελίδας 45.1.0): η βιβλιοθήκη από το Hosting (μόνο κώδικας), τα μοντέλα ΜΟΝΟ από τη
// βάση, /montela/<έργο>, πίσω από τη σύνδεση. Ένας όροφος τη φορά, μόνο όταν ο χρήστης ανοίξει το 3D· η σελίδα ελέγχει
// το sha256 πριν τον δείξει. Χωρίς montela στη βάση το κουμπί «Προβολή» μένει κρυφό.
const LIB_3D = 'elegxoi3d_three-0.170.0.js';
// ΜΕΛ-3D: οι πηγές του μοντέλου (index, όροφοι) από το κοινό montela_piges.js, ίδιο με τη σελίδα μελέτης.

/** Το μοντέλο και, αν υπάρχει, το πρόχειρο πάνω του (ADR-0044). */
const pigesMeProxeiro = db => meProxeiro(pigesMontelou({ db, ref, get, ergo }), { db, ref, get, ergo });

/** Πριν από το X.trexe(): η σελίδα διαβάζει το ELEGXOI3D.lib όταν ξεκινά. */
function orise3d(db) {
  const X3 = window.ELEGXOI3D = window.ELEGXOI3D || {};
  X3.lib = LIB_3D;
  X3.pigi = id => pigesMeProxeiro(db).pigi(id);   // {sha, b64}
  // ΣΥΓ-Δ: δεδομένα 3D από το IFC (index + ιδιότητες ανά όροφο), /dedomena3d/<έργο>/{index, orofoi/<όροφος>}·
  // ΣΥΓ-09: και ids = αποτέλεσμα του ελέγχου IDS.
  // → {sha, json} ή null όταν λείπουν (η σελίδα δείχνει «δεν υπάρχουν ιδιότητες IFC»). Τον έλεγχο sha256 τον κάνει το v3/dedomena3d.js.
  // ΗΛΙΟΣ-ΜΕΛ-01: ο ίδιος κώδικας με τη σελίδα μελέτης (montela_piges.js)
  X3.dedomena3d = diadromi => pigesMontelou({ db, ref, get, ergo }).dedomena3d(diadromi);
}

/**
 * Πραγματικός βορράς του έργου (ΚΑΤ-ΒΟΡ-IFC, Κ-099): ΠΡΩΤΑ από το IFC, δηλαδή το `voras` του dedomena_3d index
 * (/dedomena3d/<έργο>/index, ΣΥΓ-Δ, έλεγχος sha256 από τον κοινό φορτωτή). Το IFC λέει ρητά «κανένας βορράς» (axonas_Y) →
 * null. Μόνο όταν το index δεν υπάρχει ακόμη στη βάση: μεταβατικά το geo της μελέτης (meleti.html, ως τη ΜΕΛ-IFC).
 */
function oriseVorra(db) {
  // ΕΝΑΣ κοινός φορτωτής για βορρά, κάναβο και ιδιότητες (η σελίδα τον παίρνει από το ELEGXOI3D.d3): το index διαβάζεται μία φορά.
  // «δεν υπάρχει στη βάση» = έργο χωρίς δεδομένα IFC ακόμη· κανονική κατάσταση, όχι προειδοποίηση.
  const X3 = window.ELEGXOI3D;
  const d3 = X3.d3 = dedomena3d({
    fortosi: X3.dedomena3d,
    sfalma: (p, m) => { if (!/δεν υπάρχει στη βάση/.test(m)) console.warn(`Δεδομένα 3D (${p}): ${m}`); },
  });
  window.ELEGXOI3D.vorras = async meletes => {
    const ifc = gwniaVorraIfc(await d3.index());
    if (ifc) {
      if (ifc.deg === null) console.warn('Λείπει ο βορράς από το IFC (κανένα TrueNorth / IfcMapConversion): κανένα βέλος βορρά.');
      else if (ifc.kanavos) console.info('Βορράς κανάβου από το IfcMapConversion (χωρίς σύγκλιση μεσημβρινών).');
      return ifc.deg;
    }
    for (const { kwd } of meletes || []) {
      try {
        const s = await get(ref(db, `meletes/${ergo}/${kleidiMeletis(kwd)}/json`));
        const deg = s.exists() ? gwniaVorra(JSON.parse(s.val()).geo) : null;
        if (deg !== null) return deg;
      } catch (e) {
        console.warn(`Ο βορράς δεν διαβάστηκε από τη μελέτη ${kwd}:`, e?.message || e);
      }
    }
    return null;
  };
}

/**
 * Κοινά θέματα 3D: η σελίδα παίρνει τη βάση ΜΟΝΟ από εδώ (ELEGXOI3D.themataDb) και τη δίνει στο
 * v3/themata_vasi.js. Κόμβος themata/<έργο>· τι επιτρέπεται το λένε οι κανόνες (database.rules.json). Χωρίς αυτό (file:)
 * η σελίδα μένει στην αποθήκη του φυλλομετρητή.
 */
function oriseThemata(db, xristis) {
  window.ELEGXOI3D.themataDb = Object.freeze({
    ergo,
    xristis: Object.freeze({ uid: xristis.uid, email: xristis.email || '' }),
    fb: Object.freeze({ ref: p => ref(db, p), onValue, set, update }),
  });
}

/**
 * ΕΙΔΕ-01 «Είδε την έκδοση»: μία εγγραφή ανά χρήστη ανά έκδοση (episkepseis/<έργο>/<έκδοση>/<uid>) και ο πάροχος που
 * διαβάζει το «Ομάδα» του κελύφους ΜΟΝΟ όταν ανοίγει (ELEGXOI3D.episkepseis). Εδώ φτάνει μόνο συνδεδεμένος χρήστης·
 * αποτυχία (π.χ. κανόνες που δεν ανέβηκαν ακόμη) δεν πειράζει τη σελίδα.
 */
function episkepsi(db, xristis, ekdosi) {
  const fb = { ref: p => ref(db, p), get, set, serverTimestamp };
  const p = paroxos({ fb, ergo, ekdosi });
  if (p) window.ELEGXOI3D.episkepseis = p;
  katagrapse({ fb, ergo, ekdosi, xristis }).catch(e => console.warn('Η επίσκεψη δεν καταγράφηκε:', e?.message || e));
}

/**
 * ΠΑΡΟΥΣΙΑ-01 «Συνδεδεμένος τώρα» (Firebase presence: .info/connected + onDisconnect): ο χρήστης δηλώνει ότι είναι
 * μέσα (parousia/<έργο>/<uid>/<σύνδεση>) και το «Ομάδα» του κελύφους ακούει ΜΟΝΟ όσο είναι ανοιχτό (ELEGXOI3D.parousia).
 * Εδώ φτάνει μόνο συνδεδεμένος χρήστης με πρόσβαση στο έργο· αποτυχία (π.χ. κανόνες που δεν ανέβηκαν ακόμη) δεν πειράζει τη σελίδα.
 */
function parousia(db, xristis) {
  const fb = { ref: p => ref(db, p), onValue, push, onDisconnect, set, serverTimestamp };
  const p = paroxosParousias({ fb, ergo });
  if (p) window.ELEGXOI3D.parousia = p;
  const sfalma = e => console.warn('«Συνδεδεμένος τώρα»: η παρουσία δεν γράφτηκε:', e?.message || e);
  dilose({ fb, ergo, xristis, sfalma }).catch(sfalma);
}

/**
 * Χρόνος μελών (ADR-0043): μετρά τον ορατό χρόνο του χρήστη (xronos/<έργο>/<uid>) και δίνει στο «Ομάδα» πότε μπήκε κάθε μέλος
 * και πόση ώρα έμεινε (ELEGXOI3D.xronos). Χωρίς τους κανόνες της βάσης δεν γράφεται και δεν φαίνεται τίποτα.
 */
function xronosMelon(db, xristis) {
  import('./xronos_syndesi.js').then(m => {
    window.ELEGXOI3D.xronos = m.paroxosXronou(db, ergo);
    return m.metraXrono(db, ergo, xristis);
  }).catch(() => {});
}

/** Μετά την εκκίνηση: το ευρετήριο του μοντέλου εμφανίζει το κουμπί «Προβολή». Αποτυχία εδώ δεν πειράζει τους ελέγχους. */
async function fortose3d(evretirio) {
  let d;
  try {
    d = await evretirio;
  } catch (e) {
    console.warn('Το μοντέλο 3D δεν φορτώθηκε:', e?.message || e);
    return;
  }
  if (!d) return;
  const X3 = window.ELEGXOI3D;
  xronoi?.stadio('ήρθε το ευρετήριο 3D');
  if (typeof X3.index === 'function') X3.index(d); else X3.idx = d;
}

async function fortose(db, xristis) {
  deixe('Φόρτωση δεδομένων…');
  let apotelesma;
  // όσα δεν εξαρτώνται από τα δεδομένα ζητούνται μαζί τους, όχι μετά από αυτά· η βάση απαντά με τη σειρά, άρα δεν τα καθυστερούν
  const dedomena = get(ref(db, `erga/${ergo}`)), mitroo = diavaseMitroo(db), evretirio = pigesMeProxeiro(db).index();
  for (const x of [mitroo, evretirio]) x.catch(() => {});   // αν πέσουν τα δεδομένα δεν τα περιμένει κανείς· αλλιώς το σφάλμα το χειρίζεται όποιος τα περιμένει
  import('./proetoimasia_3d.js').then(m => m.proetoimase(location.search)).catch(() => {});
  try {
    apotelesma = await dedomena;
  } catch (e) {
    if (arneitai(e)) {
      // και ξανά όταν τελειώσει το ευρετήριο: ζητήθηκε μαζί με τα δεδομένα, και αν ήρθε πρόλαβε να γραφτεί μετά το πρώτο σβήσιμο
      const svise = () => import('./mnimi_paketon.js').then(m => m.svise(ergo)).catch(() => {});
      svise(); evretirio.then(svise, svise);
    }
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση (${xristis.email}).` : 'Η φόρτωση απέτυχε. Δοκίμασε ανανέωση της σελίδας.', { mporeiExodo: true });
    return;
  }
  xronoi?.stadio('ήρθαν τα δεδομένα');
  if (!apotelesma.exists()) {
    deixe('Δεν υπάρχουν ακόμη δεδομένα για αυτό το έργο.', { mporeiExodo: true });
    return;
  }
  try {
    orise3d(db);
    oriseVorra(db);
    oriseThemata(db, xristis);
    const E = await xekina(apotelesma.val(), xristis, await mitroo);
    try { episkepsi(db, xristis, E?.ekdosi?.v); } catch (e) { console.warn('«Είδε την έκδοση»:', e?.message || e); }
    try { parousia(db, xristis); } catch (e) { console.warn('«Συνδεδεμένος τώρα»:', e?.message || e); }
    xronosMelon(db, xristis);
  } catch (e) {
    console.error(e);
    deixe('Τα δεδομένα του έργου δεν άνοιξαν σωστά.', { mporeiExodo: true });
    return;
  }
  fortose3d(evretirio).catch(e => console.warn('Το μοντέλο 3D δεν άνοιξε:', e?.message || e))
    .finally(() => window.ELEGXOI3D.telos?.());   // σύνδεσμος «3D» χωρίς μοντέλο: η σελίδα στήνει την κάτοψη που περίμενε
}

async function arxi() {
  if (!ERGO_ID.test(ergo)) { deixe('Μη έγκυρο όνομα έργου στον σύνδεσμο.'); return; }
  if (new URLSearchParams(location.search).get('xronoi') === '1') xronoi = (await import('./xronoi_anoigmatos.js')).xronoiAnoigmatos();
  const apantisi = await fetch('/__/firebase/init.json');
  if (!apantisi.ok) throw new Error(`init.json ${apantisi.status}`);
  const app = initializeApp(await apantisi.json());
  const auth = getAuth(app);
  const db = getDatabase(app);

  syndesi.onclick = async () => {
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, google);
    } catch (e) {
      console.error(e);
      deixe('Η σύνδεση δεν ολοκληρώθηκε. Δοκίμασε ξανά.', { mporeiSyndesi: true });
    }
  };
  exodos.onclick = exodosOthonis.onclick = () => signOut(auth);

  // Αλλαγή λογαριασμού ή αποσύνδεση: νέα φόρτωση, ώστε να μη μείνουν δεδομένα στη σελίδα.
  let trexon;
  onAuthStateChanged(auth, xristis => {
    const uid = xristis ? xristis.uid : null;
    if (trexon && uid !== trexon) { location.reload(); return; }
    trexon = uid;
    if (xristis) fortose(db, xristis);
    else { import('./mnimi_paketon.js').then(m => m.svise()); deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); }
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
