// Φορτωτής της σελίδας «Κάτοψη μελέτης» (meleti.html): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης ανά έργο με τη
// σελίδα ελέγχων (fortotis.js). Ορίζει το window.MELETI_LOAD({ergo, akinito}) που ζητά η σελίδα-κέλυφος:
//   χωρίς σύνδεση -> οθόνη σύνδεσης (η υπόσχεση περιμένει)· μετά διαβάζει το /meletes/<ergo>/<κλειδί> και επιστρέφει
//   το κείμενο JSON της μελέτης. Χωρίς πρόσβαση -> «Δεν έχεις πρόσβαση» και απόρριψη.
// Οι ρυθμίσεις Firebase έρχονται από το ίδιο το Hosting (/__/firebase/init.json): κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get, onValue, set, update } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, gwniaVorraIfc, kleidiMeletis } from './arxeia.js';
import { mnimi } from './mnimi-selidas.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { dialexeAkinito, diavaseTeleytaio, grapseTeleytaio, meAkinito } from './teleytaio-akinito.js';
import { fortosiMeMnimi } from './v3/xoroi3d.js';   // η ίδια μνήμη GLB χώρων με το 3D της μελέτης
import { diefthynsiEpipedou, epilexeEpipedo, epilogeasEpipedou, epipedaMeletis, idiosOrofos, KARTELES_EPIPEDOU, PARAM_EPIPEDO, PARAM_KARTELA } from './v3/epipeda_meletis.js';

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
const krypse = () => { othoni.hidden = true; };

const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

async function sha256(keimeno) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(keimeno));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function ksekina() {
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
  return { auth, db };
}

/** Διαβάζει τη μελέτη από τη βάση. Επιστρέφει το κείμενο JSON· πετά Error με μήνυμα για τον άνθρωπο. */
async function diavaseMeleti(db, xristis, ergo, akinito, kleidi, { siopi = false } = {}) {
  if (!siopi) deixe('Φόρτωση της μελέτης…');
  let apotelesma;
  try {
    apotelesma = await get(ref(db, `meletes/${ergo}/${kleidi}`));
  } catch (e) {
    if (!arneitai(e)) throw new Error('η ανάγνωση από τη βάση απέτυχε, δοκίμασε ανανέωση της σελίδας');
    deixe(`Δεν έχεις πρόσβαση (${xristis.email}).`, { mporeiExodo: true });
    const sfalma = new Error(`δεν έχεις πρόσβαση στο έργο «${ergo}»`);
    sfalma.othoni = true;   // το μήνυμα μένει στην οθόνη σύνδεσης, με «Αποσύνδεση»
    throw sfalma;
  }
  const t = apotelesma.val();
  if (!t || typeof t.json !== 'string') throw new Error(`δεν υπάρχει ακόμη μελέτη για το ακίνητο ${akinito}`);
  if (await sha256(t.json) !== t.sha256) throw new Error('τα δεδομένα της μελέτης δεν ήρθαν ακέραια');
  return t.json;
}

// ΠΛΟΗΓ-ΑΚΙΝ-01: επιλογέας ακινήτου στην επάνω γραμμή (αναζήτηση, λίστα ανά κτίριο και όροφο από το IFC, ◀ ▶,
// Alt+PageUp / Alt+PageDown) και οι μικρογραφίες «Θέση ακινήτου» ως πλοήγηση. Η αλλαγή γίνεται χωρίς επαναφόρτωση
// (history.pushState στο ?akinito=) όταν η σελίδα-κέλυφος ορίζει το window.MELETI_ANANEOSI(D, {akinito, kartela}),
// που ξαναζωγραφίζει τη μελέτη με τα νέα δεδομένα· χωρίς αυτό, κανονική μετάβαση στη νέα διεύθυνση (ίδιο αποτέλεσμα).
let ploigisiStithike = false;
async function stisePloigisi({ db, xristis, ergo, akinito }) {
  if (ploigisiStithike) return;
  ploigisiStithike = true;
  const [{ epilogeasAkinitou, ploigisiAkinitou, syndeseMikrografies }, { fortoseAkinita }] = await Promise.all([
    import('./v3/epilogeas_akinitou.js'), import('./v3/lista_akiniton.js')]);
  let epilogeas = null;
  const ploigisi = ploigisiAkinitou({
    parathyro: window,
    fortose: async kwd => {
      if (typeof window.MELETI_ANANEOSI !== 'function') return false;
      const json = await diavaseMeleti(db, xristis, ergo, kwd, kleidiMeletis(kwd), { siopi: true });
      const kartela = document.querySelector('#menu .views [aria-pressed="true"]')?.id || null;
      await window.MELETI_ANANEOSI(JSON.parse(json), { akinito: kwd, kartela });
      grapseTeleytaio(mnimi, ergo, xristis.uid, kwd);
      // Η καρτέλα (Κάτοψη / 3D / Αναπτύγματα) μένει ίδια, αν το κέλυφος δεν την κράτησε μόνο του.
      const b = kartela && document.getElementById(kartela);
      if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
      return true;
    },
    otanAllaxei: kwd => epilogeas?.orise(kwd),
    otanApotyxei: (kwd, e) => { console.warn('αλλαγή ακινήτου:', e); epilogeas?.minima(`${kwd}: ${e?.message ?? e}`); },
  });
  epilogeas = epilogeasAkinitou(document, {
    trexon: akinito,
    fortoseLista: () => fortoseAkinita(window.MELETI3D),
    metavasi: kwd => ploigisi.pigaine(kwd),
  });
  const thesi = document.getElementById('backx');
  if (thesi) thesi.after(epilogeas.stoixeio); else document.querySelector('header .st')?.append(epilogeas.stoixeio);
  epilogeas.syndesePliktra(document);
  syndeseMikrografies(document, { epilogeas, ploigisi, epiloges: '#ka,#ks,#kf,#ka2,#ks2,#kf2', axonometrika: '#ka,#ka2' });
}

/** ADR-0023: η μελέτη του επιπέδου της διεύθυνσης (?epipedo=) και, για μεζονέτα, ο επιλογέας επιπέδου. Η αλλαγή επιπέδου είναι
 *  κανονική μετάβαση, όπως η αλλαγή ακινήτου: το κέλυφος ζωγραφίζει μία μελέτη ανά φόρτωση. → τα δεδομένα για το κέλυφος */
function meletiEpipedou(json) {
  const q = new URLSearchParams(location.search);
  const { meleti, epipeda, trexon } = epilexeEpipedo(JSON.parse(json), q.get(PARAM_EPIPEDO)), kartela = q.get(PARAM_KARTELA);
  // η καρτέλα της διεύθυνσης, μόλις το κέλυφος ζωγραφίσει τη μελέτη· το 3D ανοίγει έτσι και σε ακίνητο με ένα επίπεδο (akinito-syndesmoi.js)
  if (kartela === 'v3') setTimeout(() => document.getElementById(kartela)?.click());
  if (!epipeda.length) return json;
  epilogeasEpipedou(document, {
    meta: document.querySelector('#menu .views'), epipeda, trexon,
    metavasi: orofos => location.assign(diefthynsiEpipedou(location.href, orofos, document.querySelector('#menu .views [aria-pressed="true"]')?.id)),
  });
  // η ίδια καρτέλα μετά την αλλαγή επιπέδου, μόλις το κέλυφος ζωγραφίσει τη μελέτη
  if (KARTELES_EPIPEDOU.includes(kartela)) setTimeout(() => document.getElementById(kartela)?.click());
  return meleti;
}

/**
 * ΦΩΣ-ΑΕΡΑΣ-01: καρτέλα «Φωτισμός και αερισμός» στους πίνακες της μελέτης, για τους χώρους του ακινήτου. Τα δεδομένα είναι στο
 * /montela/<έργο>/fos_aeras (ίδιοι κανόνες με το 3D)· όταν δεν υπάρχουν, η σελίδα μένει όπως είναι. Η έκδοση συγκρίνεται με το
 * IFC από το οποίο βγήκε η ίδια η μελέτη (paragogi.sha256_ifc), όχι με το μεγάλο ευρετήριο του 3D. Άλλη έκδοση ή μελέτη
 * χωρίς sha256_ifc: φαίνεται, όπως στο 3D.
 */
async function stiseFosAera(akinito, meleti) {
  const [F, { kartelaFosAera }, { sha256hex }, { monadikaKtiria }] = await Promise.all([import('./v3/fos_aeras.js'), import('./v3/fos_aeras_ui.js'), import('./v3/bytes_glb.js'), import('./v3/idio_ktirio.js')]);
  const thesi = { tabs: document.getElementById('tabs'), tbl: document.getElementById('tbl'), akinito };
  let d;
  try { d = await F.fortoseFosAera(window.MELETI3D.pigi, { sha256: sha256hex }); } catch (e) {
    console.warn('φωτισμός και αερισμός:', e);
    // αλλοιωμένα ή άγνωστη μορφή: φαίνεται, δεν σιωπά. Χωρίς σύνδεση δεν ξέρουμε αν το έργο έχει μελέτη: καμία καρτέλα
    if (!e?.diktyo) kartelaFosAera(document, { ...thesi, sfalma: e?.message ?? String(e) });
    return;
  }
  if (!d) return;
  const D = typeof meleti === 'string' ? JSON.parse(meleti) : meleti;
  const gids = (D.rooms ?? []).map(r => r.global_id).filter(Boolean);
  const ktiria = monadikaKtiria(F.xoroiAkinitou(d, akinito, gids).map(o => o.x.ktirio));
  const sha256 = D.paragogi?.sha256_ifc, ekdosi = F.elegxosEkdosisFosAera(d, { pigi: { ktiria: ktiria.map(ktirio => ({ ktirio, sha256 })) } }, ktiria);
  const epipeda = epipedaMeletis(D), onomaOrofou = f => epipeda.find(e => idiosOrofos(e.orofos, f))?.onoma;
  kartelaFosAera(document, { ...thesi, d, gids, onomaOrofou, minima: ekdosi.minima });
}

window.MELETI_LOAD = ({ ergo, akinito } = {}) => new Promise((resolve, reject) => {
  if (!ERGO_ID.test(ergo || '')) { reject(new Error('μη έγκυρο όνομα έργου στον σύνδεσμο')); return; }
  let kleidi;
  try { kleidi = kleidiMeletis(akinito); } catch (e) { reject(e); return; }
  deixe('Φόρτωση…');
  ksekina().then(({ auth, db }) => {
    // Αλλαγή λογαριασμού ή αποσύνδεση: νέα φόρτωση, ώστε να μη μείνουν δεδομένα στη σελίδα.
    let trexon;
    onAuthStateChanged(auth, xristis => {
      const uid = xristis ? xristis.uid : null;
      if (trexon && uid !== trexon) { location.reload(); return; }
      trexon = uid;
      if (!xristis) { import('./mnimi_paketon.js').then(m => m.svise()); deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
      // ΜΕΛ-3D: οι ίδιες πηγές του μοντέλου 3D με τη σελίδα ελέγχων (montela_piges.js), για τον viewer v3 της
      // μελέτης. Ορίζονται ΜΟΝΟ μετά τη σύνδεση· τα μοντέλα μένουν στη βάση, πίσω από τους ίδιους κανόνες πρόσβασης.
      // ΗΛΙΟΣ-ΜΕΛ-01: και τα δεδομένα 3D του IFC (θέση έργου IfcSite, βορράς) για τον Ήλιο, όπως η σελίδα ελέγχων.
      window.MELETI3D = { ...pigesMontelou({ db, ref, get, ergo }), vorras: ix => gwniaVorraIfc(ix)?.deg ?? null };
      // ΠΛΟΗΓ-ΑΚΙΝ-01: το GLB των χώρων το διαβάζουν και ο επιλογέας ακινήτου και το 3D· μία λήψη (όριο του Spark).
      window.MELETI3D.pigi = fortosiMeMnimi(window.MELETI3D.pigi);
      // Η οδηγία χρήσης της σελίδας: ο καμβάς του 3D είναι αδιαφανής και θα τη σκέπαζε, οπότε το 3D τη δείχνει στη γωνία του.
      window.MELETI3D.odigia = document.getElementById('hint');
      // ΜΕΛ-ΘΕΜ-01: η ΙΔΙΑ κοινή βάση θεμάτων του έργου με τη σελίδα ελέγχων (fortotis.js oriseThemata): θέματα 3D για όλη την
      // ομάδα, πίσω από τους ίδιους κανόνες (database.rules.json). Τη διαβάζει το κοινό module θεμάτων του v3.
      window.MELETI_ERGO = ergo;
      window.MELETI_THEMATA_DB = Object.freeze({
        ergo,
        xristis: Object.freeze({ uid: xristis.uid, email: xristis.email || '' }),
        fb: Object.freeze({ ref: p => ref(db, p), onValue, set, update }),
      });
      // ο επιλογέας στήνεται με τη σύνδεση, όχι μόνο μετά από επιτυχή φόρτωση μελέτης· έτσι δουλεύει και σε
      // ακίνητο χωρίς ανεβασμένη μελέτη (◀ ▶ ή λίστα μένουν διαθέσιμα πάνω στο μήνυμα σφάλματος).
      import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
      stisePloigisi({ db, xristis, ergo, akinito }).catch(e => console.warn('επιλογέας ακινήτου:', e));
      diavaseMeleti(db, xristis, ergo, akinito, kleidi).then(json => {
        krypse();
        exodos.hidden = false;
        grapseTeleytaio(mnimi, ergo, xristis.uid, akinito);
        const meleti = meletiEpipedou(json);
        resolve(meleti);
        stiseFosAera(akinito, meleti).catch(e => console.warn('φωτισμός και αερισμός:', e));
      }, e => {
        if (!e.othoni) krypse();   // τα άλλα μηνύματα τα δείχνει η ίδια η σελίδα, με σύνδεσμο προς τους ελέγχους
        reject(e);
      });
    });
  }).catch(e => {
    console.error(e);
    deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.');
    reject(e);
  });
});

/** Χωρίς ακίνητο στη διεύθυνση (καρτέλα «Κάτοψη μελέτης» από άλλη σελίδα): μετά τη σύνδεση πηγαίνει στο τελευταίο που είδε ο χρήστης,
 *  αλλιώς στο πρώτο της λίστας (teleytaio-akinito.js). Κανονική μετάβαση, χωρίς νέα εγγραφή στο ιστορικό: το «Πίσω» δεν ξαναπερνά από εδώ. */
async function anoixeXorisAkinito(ergo) {
  deixe('Φόρτωση…');
  const { auth, db } = await ksekina();
  onAuthStateChanged(auth, async xristis => {
    if (!xristis) { import('./mnimi_paketon.js').then(m => m.svise()); deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
    deixe('Φόρτωση της μελέτης…');
    try {
      const kwd = await dialexeAkinito({
        teleytaio: diavaseTeleytaio(mnimi, ergo, xristis.uid),
        exeiMeleti: async k => (await get(ref(db, `meletes/${ergo}/${kleidiMeletis(k)}/sha256`))).exists(),
        lista: async () => (await import('./v3/lista_akiniton.js')).fortoseAkinita(pigesMontelou({ db, ref, get, ergo })),
      });
      if (kwd) location.replace(meAkinito(location.href, ergo, kwd));
      else deixe('Το έργο δεν έχει ακόμη ακίνητα στο μοντέλο.', { mporeiExodo: true });
    } catch (e) {
      console.error(e);
      deixe(arneitai(e) ? `Δεν έχεις πρόσβαση (${xristis.email}).` : 'Δεν βρέθηκε ποιο ακίνητο να ανοίξει. Δοκίμασε ανανέωση της σελίδας.', { mporeiExodo: true });
    }
  });
}
{
  const q = new URLSearchParams(location.search), ergo = q.get('ergo') || PROEPILOGI;
  if (!q.get('akinito') && ERGO_ID.test(ergo)) anoixeXorisAkinito(ergo).catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
}

// ΕΙΚ-01: ίδια γραμμή εργαλείων με τη σελίδα ελέγχων (εικονίδια, tooltip) στα κουμπιά της μελέτης· χωρίς παλέτα / popover (δεν έχει κάτοψη-πηγή).
import('./v3/kylisi_provolis.js').then(m => m.kylisiStinProvoli({ koumpia: ['v2', 'v3', 'v4'].map(id => document.getElementById(id)), stoxos: document.getElementById('stage') }), e => console.warn('κύλιση στην προβολή:', e));
import('./v3/grammi_ergaleion.js').then(m => m.grammiErgaleion(document, { paleta: false, popover: false, mnimi: window.localStorage }), e => console.warn('γραμμή εργαλείων:', e));
// Τα εργαλεία του 3D σε μία γραμμή στη βάση του, με πάνελ στο πάτημα.
import('./v3/grammi_3d.js').then(m => m.grammi3d(document.getElementById('stage')), e => console.warn('εργαλεία του 3D:', e));
