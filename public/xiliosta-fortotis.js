// Φορτωτής της σελίδας «Χιλιοστά» (xiliosta.html?ergo=<έργο>&pinakas=1…5): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης
// ανά έργο με τις άλλες σελίδες. Διαβάζει το /xiliosta/<έργο> = { sha, json, anevike }, ελέγχει το sha256 και το σχήμα, και
// δείχνει. Άκυρο ή αλλοιωμένο αποτέλεσμα δεν φαίνεται ποτέ, ούτε εν μέρει. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { PROEPILOGI } from './proepilogi.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';
import { csv, ENTOLES_XILIOSTON, EPILOGES, kefalida, leptomereies, provoli } from './xiliosta.js';
import { diavaseApotelesma } from './xiliosta-koina.js';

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


/** Η σελίδα με το αποτέλεσμα διαβασμένο και ελεγμένο. */
function stise(r, meta) {
  kefalida($('kefalida'), r, meta);
  leptomereies($('leptomereies'), r);
  const koumpia = new Map();
  let url = null;
  function deixePinaka(e) {
    for (const [k, b] of koumpia) b.setAttribute('aria-pressed', String(k === e));
    provoli($('pinakas'), r, e);
    if (url) URL.revokeObjectURL(url);
    const keimeno = csv(r, e, meta), a = $('csv');
    url = keimeno === null ? null : URL.createObjectURL(new Blob([keimeno], { type: 'text/csv' }));
    if (url) { a.href = url; a.download = `xiliosta_${ergo}_P${e}.csv`; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
  }
  for (const [k, { onoma }] of Object.entries(EPILOGES)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'k-seg-epilogi';
    b.textContent = `Π${k}`;
    b.setAttribute('aria-label', `Π${k} ${onoma}`);
    b.addEventListener('click', () => {
      const q = parametroi();
      q.set('pinakas', k);
      history.replaceState(null, '', `${location.pathname}?${q}`);
      deixePinaka(k);
    });
    koumpia.set(k, b);
    $('epilogi').append(b);
  }
  $('ektyposi').onclick = () => window.print();
  let mnimiEtiketon = null; try { mnimiEtiketon = window.localStorage; } catch { /* ιδιωτική περιήγηση */ }
  grammiErgaleion(document, { mitroo: ENTOLES_XILIOSTON, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
  const arxiki = parametroi().get('pinakas');
  deixePinaka(koumpia.has(arxiki) ? arxiki : '1');
  document.body.dataset.provoli = 'pinakas';
}

async function fortose(db, xristis) {
  deixe('Φόρτωση του πίνακα…');
  let t;
  try { t = (await get(ref(db, `xiliosta/${ergo}`))).val(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Η βάση δεν επέτρεψε την ανάγνωση (${xristis.email}). Ή δεν είσαι μέλος αυτού του έργου, ή δεν έχουν ανέβει ακόμη οι κανόνες της βάσης για τα χιλιοστά.`
      : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  if (t != null) {
    let r;
    try {
      const sha = typeof t.json === 'string' ? await sha256Keimenou(t.json) : '';
      if (sha === '' || (sha !== null && sha !== t.sha)) throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)');
      r = diavaseApotelesma(t.json);
    } catch (e) {
      console.error(e);
      deixe(`Ο πίνακας της βάσης δεν είναι έγκυρος και δεν εμφανίζεται: ${e?.message || e}`, { mporeiExodo: true });
      return;
    }
    const mera = new Date(t.anevike);
    stise(r, { ekdosi: String(t.sha).slice(0, 12), anevike: Number.isNaN(mera.getTime()) ? 'άγνωστο' : mera.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Athens' }) });
  }
  $('eisodos').hidden = true;
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: 'xiliosta', search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Ο πίνακας δεν άνοιξε σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
