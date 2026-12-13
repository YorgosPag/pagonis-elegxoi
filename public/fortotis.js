// Φορτωτής: σύνδεση Google -> ανάγνωση /erga/<ergo> -> εκκίνηση του viewer.
// Οι ρυθμίσεις Firebase έρχονται από το ίδιο το Hosting (/__/firebase/init.json),
// γι' αυτό δεν υπάρχει κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, antistoixia, diavase } from './arxeia.js';

const PROEPILOGI = 'kolokytha';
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

function xekina(dedomena) {
  const E = JSON.parse(dedomena.ergo);
  const X = window.ELEGXOI;
  X.ergo(E);
  for (const arxeio of E.arxeia) {
    const { kleidi, synartisi } = antistoixia(arxeio);
    const keimeno = diavase(dedomena, kleidi);
    if (typeof keimeno !== 'string') throw new Error(`Λείπει από τη βάση: ${arxeio}`);
    X[synartisi](JSON.parse(keimeno));
  }
  othoni.hidden = true;
  exodos.hidden = false;
  X.trexe();
}

const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

async function fortose(db, xristis) {
  deixe('Φόρτωση δεδομένων…');
  let apotelesma;
  try {
    apotelesma = await get(ref(db, `erga/${ergo}`));
  } catch (e) {
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση (${xristis.email}).` : 'Η φόρτωση απέτυχε. Δοκίμασε ανανέωση της σελίδας.', { mporeiExodo: true });
    return;
  }
  if (!apotelesma.exists()) {
    deixe('Δεν υπάρχουν ακόμη δεδομένα για αυτό το έργο.', { mporeiExodo: true });
    return;
  }
  try {
    xekina(apotelesma.val());
  } catch (e) {
    console.error(e);
    deixe('Τα δεδομένα του έργου δεν άνοιξαν σωστά.', { mporeiExodo: true });
  }
}

async function arxi() {
  if (!ERGO_ID.test(ergo)) { deixe('Μη έγκυρο όνομα έργου στον σύνδεσμο.'); return; }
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
    else deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true });
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
