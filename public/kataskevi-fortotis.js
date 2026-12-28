// Φορτωτής της σελίδας «3D Κατασκευής» (kataskevi.html?ergo=<έργο>&ktirio=…&orofos=…&deixe=…): ίδια σύνδεση Google, ίδιος έλεγχος
// πρόσβασης και ίδιο μοντέλο (/montela/<έργο>) με τη σελίδα ελέγχων. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { mnimi } from './mnimi-selidas.js';
import { syndeseApothiki } from './v3/poiotita3d.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { dedomena3d } from './v3/dedomena3d.js';

syndeseApothiki(mnimi);   // «Ποιότητα 3D»

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
}
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

async function fortose(db, xristis) {
  deixe('Φόρτωση του μοντέλου…');
  const piges = pigesMontelou({ db, ref, get, ergo });
  let idx;
  try { idx = await piges.index(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση σε αυτό το έργο (${xristis.email}).` : 'Η φόρτωση απέτυχε. Δοκίμασε ανανέωση.', { mporeiExodo: true });
    return;
  }
  $('eisodos').hidden = true;
  if (!idx?.orofoi?.length) return;
  document.body.dataset.provoli = 'kataskevi';   // πριν από τον προβολέα: ο καμβάς θέλει μέγεθος
  const { selidaKataskevis } = await import('./kataskevi.js');   // το three.js κατεβαίνει μόνο όταν υπάρχει μοντέλο
  selidaKataskevis(document, { mnimi, idx, pigi: piges.pigi, dedomena: dedomena3d({ fortosi: piges.dedomena3d }), search: location.search, hash: location.hash, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}${location.hash}`) });
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: 'kataskevi', search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Το 3D δεν άνοιξε σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
