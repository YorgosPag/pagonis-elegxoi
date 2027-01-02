// Φορτωτής της σελίδας «Προμετρήσεις» (prometriseis.html?ergo=<έργο>&f_…=…): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης ανά έργο με
// τις άλλες σελίδες. Διαβάζει το /prometriseis/<έργο> = { sha, json, anevike }, ελέγχει το sha256 και το σχήμα, και δείχνει. Άκυρο ή
// αλλοιωμένο αρχείο δεν φαίνεται ποτέ, ούτε εν μέρει. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { mnimi } from './mnimi-selidas.js';
import { PROEPILOGI } from './proepilogi.js';
import { ENTOLES_PROMETRISEON, selidaPrometriseon } from './prometriseis.js';
import { diavasePrometriseis } from './prometriseis-koina.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';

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

/** Το xlsx φτιάχνεται στο πάτημα, από τις γραμμές που φαίνονται. Ο κώδικάς του φορτώνεται μόνο τότε. */
async function katevaseXlsx(r, meta, { trexouses, onomata }) {
  const [{ xlsxPrometriseon }, { MIME_XLSX }] = await Promise.all([import('./prometriseis-xlsx.js'), import('./xlsx.js')]);
  const url = URL.createObjectURL(new Blob([xlsxPrometriseon(r, trexouses(), onomata, meta)], { type: MIME_XLSX })), a = document.createElement('a');
  a.href = url;
  a.download = `prometriseis_${ergo}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Η σελίδα με το αρχείο διαβασμένο και ελεγμένο. */
function stise(r, meta) {
  const selida = selidaPrometriseon($('prometriseis'), r, { meta, search: () => location.search, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}`) });
  window.addEventListener('beforeprint', selida.anoixeOla);   // και από το μενού του browser
  $('ektyposi').onclick = () => window.print();
  $('xlsx').onclick = () => {
    $('minima').textContent = '';
    katevaseXlsx(r, meta, selida).catch(e => { console.error(e); $('minima').textContent = 'Το Excel δεν φτιάχτηκε. Δοκίμασε ανανέωση.'; });
  };
  grammiErgaleion(document, { mitroo: ENTOLES_PROMETRISEON, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi });
  document.body.dataset.provoli = 'prometriseis';
}

async function fortose(db, xristis) {
  deixe('Φόρτωση των προμετρήσεων…');
  let t;
  try { t = (await get(ref(db, `prometriseis/${ergo}`))).val(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Η βάση δεν επέτρεψε την ανάγνωση (${xristis.email}). Ή δεν είσαι μέλος αυτού του έργου, ή δεν έχουν ανέβει ακόμη οι κανόνες της βάσης για τις προμετρήσεις.`
      : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  if (t != null) {
    let r;
    try {
      const sha = typeof t.json === 'string' ? await sha256Keimenou(t.json) : '';
      if (sha === '' || (sha !== null && sha !== t.sha)) throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)');
      r = diavasePrometriseis(t.json);
    } catch (e) {
      console.error(e);
      deixe(`Οι προμετρήσεις της βάσης δεν είναι έγκυρες και δεν εμφανίζονται: ${e?.message || e}`, { mporeiExodo: true });
      return;
    }
    const mera = new Date(t.anevike);
    stise(r, { ekdosi: String(t.sha).slice(0, 12), anevike: Number.isNaN(mera.getTime()) ? 'άγνωστο' : mera.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Athens' }) });
  }
  $('eisodos').hidden = true;
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: 'prometriseis', search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Οι προμετρήσεις δεν άνοιξαν σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
