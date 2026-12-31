// Φορτωτής της σελίδας «Ποσοστά» (xiliosta.html?ergo=<έργο>&provoli=epifaneies ή &provoli=xiliosta&pinakas=1…5· παλιός σύνδεσμος
// μόνο με pinakas ανοίγει τα χιλιοστά, ADR-0035): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης ανά έργο με τις άλλες σελίδες. Διαβάζει το /xiliosta/<έργο> = { sha, json, anevike }, ελέγχει το sha256 και το σχήμα, και
// δείχνει. Άκυρο ή αλλοιωμένο αποτέλεσμα δεν φαίνεται ποτέ, ούτε εν μέρει. Οι ρυθμίσεις Firebase έρχονται από το Hosting.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { diavaseDiathesima, idioktisies, komatiaKodikon, menouAkinitou, valeKoumpia } from './akinito-syndesmoi.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { PROEPILOGI } from './proepilogi.js';
import { csvEpifaneion, kefalidaEpifaneion, leptomereiesEpifaneion, provoliEpifaneion, TITLOS_EPIFANEION } from './pososta.js';
import { diavasePaketo } from './pososta-koina.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';
import { csv, ENTOLES_XILIOSTON, EPILOGES, kefalida, leptomereies, provoli } from './xiliosta.js';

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


/** Σύνδεσμος λήψης: νέο κείμενο κάθε φορά, και το προηγούμενο object URL ελευθερώνεται. null = δεν υπάρχει τι να κατέβει. */
function lipsi(a) {
  let url = null;
  return (keimeno, onoma) => {
    if (url) URL.revokeObjectURL(url);
    url = keimeno === null ? null : URL.createObjectURL(new Blob([keimeno], { type: 'text/csv' }));
    if (url) { a.href = url; a.download = `${onoma}.csv`; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
  };
}
/** Μια ομάδα κουμπιών όπου ένα είναι πατημένο. → συνάρτηση που πατά το κλειδί. */
function omadaKoympion(riza, epiloges, dialexe) {
  const koumpia = new Map(epiloges.map(({ kleidi, keimeno, etiketa }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'k-seg-epilogi';
    b.textContent = keimeno;
    if (etiketa) b.setAttribute('aria-label', etiketa);
    b.addEventListener('click', () => dialexe(kleidi));
    return [kleidi, b];
  }));
  riza.replaceChildren(...koumpia.values());
  return kleidi => { for (const [k, b] of koumpia) b.setAttribute('aria-pressed', String(k === kleidi)); };
}
const grapseDieythynsi = times => {
  const q = parametroi();
  for (const [k, v] of Object.entries(times)) if (v === null) q.delete(k); else q.set(k, v);
  history.replaceState(null, '', `${location.pathname}?${q}`);
};

/** Το xlsx φτιάχνεται στο πάτημα, από τα ίδια δεδομένα που φαίνονται. Ο κώδικάς του φορτώνεται μόνο τότε. */
async function katevaseXlsx(p, meta) {
  const { MIME_XLSX, xlsxEpifaneion } = await import('./pososta-xlsx.js');
  const url = URL.createObjectURL(new Blob([xlsxEpifaneion(p, meta)], { type: MIME_XLSX })), a = document.createElement('a');
  a.href = url;
  a.download = `pososta_${ergo}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Η σελίδα με τα δεδομένα διαβασμένα και ελεγμένα: { xiliosta, epifaneies }, ένα από τα δύο ή και τα δύο. */
function stise({ xiliosta: r, epifaneies: p }, meta, diathesima) {
  const eidi = idioktisies(r, p), komatia = komatiaKodikon(eidi.keys()), riza = document.querySelector('main');
  const menou = menouAkinitou(riza, { ergo, eidi, diathesima });
  const syndese = () => { menou.klise(); valeKoumpia(riza, komatia); };   // μετά από κάθε ζωγράφισμα: κάθε κωδικός ανοίγει το 3D
  const csvTora = lipsi($('csv'));
  function deixePinaka(e) {
    patimenos(e);
    provoli($('pinakas'), r, e);
    syndese();
    csvTora(csv(r, e, meta), `xiliosta_${ergo}_P${e}`);
  }
  const patimenos = omadaKoympion($('epilogi'), r ? Object.entries(EPILOGES).map(([kleidi, { onoma }]) => ({ kleidi, keimeno: `Π${kleidi}`, etiketa: `Π${kleidi} ${onoma}` })) : [], k => { grapseDieythynsi({ pinakas: k }); deixePinaka(k); });
  function deixeXiliosta() {
    kefalida($('kefalida'), r, meta);
    leptomereies($('leptomereies'), r);
    const arxiki = parametroi().get('pinakas');
    deixePinaka(Object.hasOwn(EPILOGES, arxiki ?? '') ? arxiki : '1');
  }
  function deixeEpifaneies() {
    kefalidaEpifaneion($('kefalida'), p, meta);
    provoliEpifaneion($('pinakas'), p, r);
    leptomereiesEpifaneion($('leptomereies'), p);
    syndese();
    csvTora(csvEpifaneion(p, meta), `pososta_${ergo}`);
  }
  function deixeProvoli(k) {
    const epif = k === 'epifaneies';
    patimeniProvoli(k);
    $('epilogi').hidden = epif;
    $('xlsx').hidden = !epif;
    $('alli-provoli').hidden = epif || !p;
    document.title = epif ? TITLOS_EPIFANEION : 'Χιλιοστά';
    (epif ? deixeEpifaneies : deixeXiliosta)();
  }
  const allaxe = k => { grapseDieythynsi(k === 'epifaneies' ? { provoli: k, pinakas: null } : { provoli: k }); deixeProvoli(k); };
  const patimeniProvoli = omadaKoympion($('provoles'), [{ kleidi: 'epifaneies', keimeno: 'Επιφάνειες και ποσοστό' }, { kleidi: 'xiliosta', keimeno: 'Χιλιοστά' }], allaxe);
  $('provoles').hidden = !(p && r);
  // Το κουμπί κρύβεται μαζί με τη φράση του: η εστίαση πάει στην προβολή που πατήθηκε, δεν χάνεται.
  $('pros-epifaneies').onclick = () => { allaxe('epifaneies'); scrollTo(0, 0); $('provoles').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  $('ektyposi').onclick = () => window.print();
  $('xlsx').onclick = () => katevaseXlsx(p, meta).catch(e => { console.error(e); $('minima').textContent = 'Το Excel δεν φτιάχτηκε. Δοκίμασε ανανέωση, ή κατέβασε το CSV.'; });
  let mnimiEtiketon = null; try { mnimiEtiketon = window.localStorage; } catch { /* ιδιωτική περιήγηση */ }
  const q = parametroi(), theleiXiliosta = q.get('provoli') === 'xiliosta' || (!q.has('provoli') && q.has('pinakas'));
  deixeProvoli(p && !(r && theleiXiliosta) ? 'epifaneies' : 'xiliosta');
  grammiErgaleion(document, { mitroo: ENTOLES_XILIOSTON, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
  document.body.dataset.provoli = 'pinakas';
}

async function fortose(db, xristis) {
  deixe('Φόρτωση του πίνακα…');
  let t;
  try { t = (await get(ref(db, `xiliosta/${ergo}`))).val(); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Η βάση δεν επέτρεψε την ανάγνωση (${xristis.email}). Ή δεν είσαι μέλος αυτού του έργου, ή δεν έχουν ανέβει ακόμη οι κανόνες της βάσης για τα ποσοστά.`
      : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  if (t != null) {
    let r;
    try {
      const sha = typeof t.json === 'string' ? await sha256Keimenou(t.json) : '';
      if (sha === '' || (sha !== null && sha !== t.sha)) throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)');
      r = diavasePaketo(t.json);
    } catch (e) {
      console.error(e);
      deixe(`Ο πίνακας της βάσης δεν είναι έγκυρος και δεν εμφανίζεται: ${e?.message || e}`, { mporeiExodo: true });
      return;
    }
    const mera = new Date(t.anevike);
    stise(r, { ekdosi: String(t.sha).slice(0, 12), anevike: Number.isNaN(mera.getTime()) ? 'άγνωστο' : mera.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Athens' }) }, () => diavaseDiathesima({ db, ref, get, ergo }));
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
    if (!xristis) { import('./mnimi_paketon.js').then(m => m.svise()); deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
    if (idios) return;
    stiseKelyfos(auth, xristis);
    fortose(db, xristis).catch(e => { console.error(e); deixe('Ο πίνακας δεν άνοιξε σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
    import('./xronos_syndesi.js').then(m => m.metraXrono(db, ergo, xristis)).catch(() => {});   // ADR-0043
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
