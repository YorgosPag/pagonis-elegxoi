// Φορτωτής της σελίδας «3D Κατασκευής» (kataskevi.html?ergo=<έργο>&ktirio=…&orofos=…&deixe=…): ίδια σύνδεση Google, ίδιος έλεγχος
// πρόσβασης και ίδιο μοντέλο (/montela/<έργο>) με τη σελίδα ελέγχων. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { mnimi } from './mnimi-selidas.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { dedomena3d } from './v3/dedomena3d.js';

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
  $('eisodos-proodos').hidden = true;   // μήνυμα που περιμένει τον χρήστη: δεν φορτώνει τίποτα
}
const VIMATA = ['σύνδεση', 'κατάλογος του μοντέλου', 'προγράμματα του 3D', 'στήσιμο του 3D'];
/** Τι φορτώνει τώρα (1 ως 4). Περιμένει να ζωγραφιστεί: το επόμενο βήμα μπορεί να κρατήσει τη σελίδα για ώρα, και θα έμενε το προηγούμενο. */
async function vima(n) {
  deixe(`Φορτώνει: ${VIMATA[n - 1]} (${n} από ${VIMATA.length})…`);
  $('eisodos-proodos').hidden = false;
  $('eisodos-proodos').value = n;
  await new Promise(r => { setTimeout(r, 250); requestAnimationFrame(() => setTimeout(r)); });   // σε κρυμμένη καρτέλα δεν ζωγραφίζεται τίποτα
}
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

async function fortose(db, xristis) {
  await vima(2);
  const piges = pigesMontelou({ db, ref, get, ergo });
  let idx;
  try { idx = await piges.index(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση σε αυτό το έργο (${xristis.email}).` : 'Η φόρτωση απέτυχε. Δοκίμασε ανανέωση.', { mporeiExodo: true });
    return;
  }
  if (!idx?.orofoi?.length) { $('eisodos').hidden = true; return; }
  await vima(3);
  document.body.dataset.provoli = 'kataskevi';   // πριν από τον προβολέα: ο καμβάς θέλει μέγεθος
  const { selidaKataskevis } = await import('./kataskevi.js');   // το three.js κατεβαίνει μόνο όταν υπάρχει μοντέλο
  await vima(4);
  selidaKataskevis(document, { mnimi, idx, pigi: piges.pigi, dedomena: dedomena3d({ fortosi: piges.dedomena3d }), search: location.search, hash: location.hash, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}${location.hash}`) });
  $('eisodos').hidden = true;   // από εδώ και πέρα την πρόοδο τη γράφει η ίδια η σελίδα, πάνω στο 3D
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
  $('grammata').media = 'all';   // η σελίδα δεν περιμένει τα γράμματα της Google για να φανεί
  if (!ERGO_ID.test(ergo)) { deixe('Μη έγκυρο όνομα έργου στον σύνδεσμο.'); return; }
  await vima(1);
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Το 3D δεν άνοιξε σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
