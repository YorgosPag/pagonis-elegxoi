// Φορτωτής της σελίδας «Προς συζήτηση» (syzitisi.html?ergo=<έργο>&selida=<id φύλλου>): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης
// ανά έργο με τις άλλες σελίδες. Διαβάζει το ευρετήριο και ένα φύλλο του /sxedia, και δείχνει το HTML που έχει μέσα του (ADR-0045).
// Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { diavaseFyllo } from './fyllo_vasis.js';
import { kelyfos } from './kelyfos.js';
import { PROEPILOGI } from './proepilogi.js';
import { elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
import { diavaseSelida, plaisio } from './syzitisi-koina.js';
import { sha256Keimenou } from './v3/dedomena3d.js';

const $ = id => document.getElementById(id);
const parametroi = new URLSearchParams(location.search);
const ergo = parametroi.get('ergo') || PROEPILOGI, id = parametroi.get('selida');

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
}
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

/** Η εγγραφή του φύλλου στο ευρετήριο, ή null. */
async function vresFyllo(fere) {
  const t = await fere(KLEIDI_INDEX);
  if (!t) return null;
  const sha = await sha256Keimenou(t.json);
  if (sha !== null && sha !== t.sha) throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)· δοκίμασε ανανέωση');
  const { sxedia, sxima } = elegxosIndex(JSON.parse(t.json));
  if (sxima.length) throw new Error('το ευρετήριο των σχεδίων δεν είναι έγκυρο');
  // φύλλο για συνεργείο φαίνεται μόνο με τη σήμανση της έγκρισής του, που αυτή η σελίδα δεν γράφει
  return sxedia.find(s => s.id === id && s.arxeio && !s.kataskevi) ?? null;
}

async function fortose(db, xristis) {
  deixe('Φόρτωση της σελίδας…');
  const fere = async k => (await get(ref(db, `sxedia/${ergo}/${k}`))).val();
  let s, html;
  try {
    s = await vresFyllo(fere);
    const svg = s && await diavaseFyllo({ fere, apotypoma: sha256Keimenou }, s.id, s.sha256);
    html = svg && await diavaseSelida(svg);
  } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση σε αυτό το έργο (${xristis.email}).` : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  $('eisodos').hidden = true;
  if (!html) { document.body.dataset.provoli = 'keno'; return; }
  document.title = s.onoma;
  $('selida').replaceChildren(plaisio(document, html, s.onoma));
  document.body.dataset.provoli = 'selida';
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: 'sxedia', search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Η σελίδα δεν άνοιξε σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
