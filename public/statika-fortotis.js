// Φορτωτής της σελίδας «Στατικά» (statika.html?ergo=<έργο>&f_…=…): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης ανά έργο με τις
// άλλες σελίδες. Διαβάζει το /statika/<έργο> = { sha, json, anevike } και από ποιο IFC βγήκε το 3D, ελέγχει το sha256 και το σχήμα,
// και δείχνει. Άκυρο ή αλλοιωμένο αρχείο δεν φαίνεται ποτέ, ούτε εν μέρει. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { elegxosMontelou } from './leptomereies-simansi.js';
import { mnimi } from './mnimi-selidas.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { ENTOLES_STATIKON, fyllaOplismou, selidaStatikon } from './statika.js';
import { diavaseStatika } from './statika-koina.js';
import { elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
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

/** Τα φύλλα οπλισμού ανά μέλος. Χωρίς ευρετήριο, ή με ευρετήριο που δεν στέκει, η σελίδα ανοίγει χωρίς συνδέσμους. */
async function diavaseFylla(db) {
  const t = (await get(ref(db, `sxedia/${ergo}/${KLEIDI_INDEX}`))).val();
  if (t == null) return new Map();
  const sha = await sha256Keimenou(t.json);
  if (sha !== null && sha !== t.sha) throw new Error('το ευρετήριο των σχεδίων δεν ήρθε ακέραιο (sha256)');
  const { sxedia, sxima } = elegxosIndex(JSON.parse(t.json));
  if (sxima.length) throw new Error(`το ευρετήριο των σχεδίων δεν είναι έγκυρο: ${sxima[0]}`);
  return fyllaOplismou(sxedia);
}

/** Η σελίδα με το αρχείο διαβασμένο και ελεγμένο. ktiria3d: από ποιο IFC βγήκε κάθε κτίριο του 3D, ή null όταν δεν διαβάστηκε. */
function stise(r, meta, ktiria3d, fylla) {
  const montela = k => elegxosMontelou({ ktiria: [k], montela: [{ ktirio: k, sha256: r.ktiria.find(x => x.ktirio === k).montelo.sha256 }] }, ktiria3d);
  const { anoixeOla, deixeMelos } = selidaStatikon($('statika'), r, { ergo, montela, meta, fylla, search: () => location.search, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}${location.hash}`) });
  window.addEventListener('beforeprint', anoixeOla);   // και από το μενού του browser
  $('ektyposi').onclick = () => window.print();
  grammiErgaleion(document, { mitroo: ENTOLES_STATIKON, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi });
  document.body.dataset.provoli = 'statika';
  $('eisodos').hidden = true;   // πριν από την κύλιση: η σελίδα έχει το τελικό της ύψος
  deixeMelos(location.hash);
  window.addEventListener('hashchange', () => deixeMelos(location.hash));
}

async function fortose(db, xristis) {
  deixe('Φόρτωση των στατικών…');
  // Μαζί με τα στατικά: αν το 3D δεν διαβαστεί, η σελίδα ανοίγει και γράφει «χωρίς επιβεβαίωση»
  const ktiria3d = pigesMontelou({ db, ref, get, ergo }).ktiria().then(x => x.ktiria, e => { console.warn('πηγές του 3D:', e); return null; });
  const fylla = diavaseFylla(db).catch(e => { console.warn('φύλλα οπλισμού:', e); return new Map(); });
  let t;
  try { t = (await get(ref(db, `statika/${ergo}`))).val(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Η βάση δεν επέτρεψε την ανάγνωση (${xristis.email}). Ή δεν είσαι μέλος αυτού του έργου, ή δεν έχουν ανέβει ακόμη οι κανόνες της βάσης για τα στατικά.`
      : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  if (t != null) {
    let r;
    try {
      const sha = typeof t.json === 'string' ? await sha256Keimenou(t.json) : '';
      if (sha === '' || (sha !== null && sha !== t.sha)) throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)');
      r = diavaseStatika(t.json);
    } catch (e) {
      console.error(e);
      deixe(`Τα στατικά της βάσης δεν είναι έγκυρα και δεν εμφανίζονται: ${e?.message || e}`, { mporeiExodo: true });
      return;
    }
    const mera = new Date(t.anevike);
    stise(r, { ekdosi: String(t.sha).slice(0, 12), anevike: Number.isNaN(mera.getTime()) ? 'άγνωστο' : mera.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Athens' }) }, await ktiria3d, await fylla);
  }
  $('eisodos').hidden = true;
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: 'statika', search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
    fortose(db, xristis).catch(e => { console.error(e); deixe('Τα στατικά δεν άνοιξαν σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
