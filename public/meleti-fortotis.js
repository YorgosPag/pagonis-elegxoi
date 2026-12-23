// Φορτωτής της σελίδας «Κάτοψη μελέτης» (meleti.html): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης ανά έργο με τη
// σελίδα ελέγχων (fortotis.js). Ορίζει το window.MELETI_LOAD({ergo, akinito}) που ζητά η σελίδα-κέλυφος:
//   χωρίς σύνδεση -> οθόνη σύνδεσης (η υπόσχεση περιμένει)· μετά διαβάζει το /meletes/<ergo>/<κλειδί> και επιστρέφει
//   το κείμενο JSON της μελέτης. Χωρίς πρόσβαση -> «Δεν έχεις πρόσβαση» και απόρριψη.
// Οι ρυθμίσεις Firebase έρχονται από το ίδιο το Hosting (/__/firebase/init.json): κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get, onValue, set, update } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, gwniaVorraIfc, kleidiMeletis } from './arxeia.js';
import { pigesMontelou } from './montela_piges.js';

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
async function diavaseMeleti(db, xristis, ergo, akinito, kleidi) {
  deixe('Φόρτωση της μελέτης…');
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
      if (!xristis) { deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
      diavaseMeleti(db, xristis, ergo, akinito, kleidi).then(json => {
        krypse();
        exodos.hidden = false;
        // ΜΕΛ-3D (#65): οι ίδιες πηγές του μοντέλου 3D με τη σελίδα ελέγχων (montela_piges.js), για τον viewer v3 της
        // μελέτης. Ορίζονται ΜΟΝΟ μετά τη σύνδεση· τα μοντέλα μένουν στη βάση, πίσω από τους ίδιους κανόνες πρόσβασης.
        // ΗΛΙΟΣ-ΜΕΛ-01: και τα δεδομένα 3D του IFC (θέση έργου IfcSite, βορράς) για τον Ήλιο, όπως η σελίδα ελέγχων.
        window.MELETI3D = { ...pigesMontelou({ db, ref, get, ergo }), vorras: ix => gwniaVorraIfc(ix)?.deg ?? null };
        // ΜΕΛ-ΘΕΜ-01 (#490): η ΙΔΙΑ κοινή βάση θεμάτων του έργου με τη σελίδα ελέγχων (fortotis.js oriseThemata): θέματα 3D για όλη την
        // ομάδα, πίσω από τους ίδιους κανόνες (database.rules.json). Τη διαβάζει το κοινό module θεμάτων του v3.
        window.MELETI_ERGO = ergo;
        window.MELETI_THEMATA_DB = Object.freeze({
          ergo,
          xristis: Object.freeze({ uid: xristis.uid, email: xristis.email || '' }),
          fb: Object.freeze({ ref: p => ref(db, p), onValue, set, update }),
        });
        resolve(json);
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

// ΕΙΚ-01 (#479): ίδια γραμμή εργαλείων με τη σελίδα ελέγχων (εικονίδια, tooltip) στα κουμπιά της μελέτης· χωρίς παλέτα / popover (δεν έχει κάτοψη-πηγή).
import('./v3/grammi_ergaleion.js').then(m => m.grammiErgaleion(document, { paleta: false, popover: false, mnimi: window.localStorage }), e => console.warn('γραμμή εργαλείων:', e));
