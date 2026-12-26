// Φορτωτής της σελίδας «Σχέδια άδειας» (sxedia.html?ergo=<έργο>&sxedio=<id>): ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης
// ανά έργο με τις άλλες σελίδες. Διαβάζει το /sxedia/<έργο>/index και ΕΝΑ σχέδιο τη φορά, όταν ανοίξει (όριο λήψεων Spark).
// Το SVG ελέγχεται (sha256, aitiaArnisisSvg) και φαίνεται ΜΟΝΟ ως <img> από blob: ποτέ ως μέρος της σελίδας, άρα δεν εκτελεί
// τίποτα. Οι ρυθμίσεις Firebase έρχονται από το Hosting (/__/firebase/init.json): κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { PROEPILOGI } from './proepilogi.js';
import { cssEktyposis, ENTOLES_SXEDION, KOUMPIA_FYLLOU, lista, titlosSxediou } from './sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
import { VIMA_ZOOM, provoleas } from './sxedia-provoleas.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;
const MNIMI_SXEDION = 4;   // πόσα ανοιγμένα σχέδια μένουν στη μνήμη, για να μην ξανακατεβαίνουν

function deixe(keimeno, { mporeiSyndesi = false, mporeiExodo = false } = {}) {
  $('eisodos').hidden = false;
  $('eisodos-minima').textContent = keimeno;
  $('syndesi').hidden = !mporeiSyndesi;
  $('exodos-othonis').hidden = !mporeiExodo;
}
const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

/** Διαβάζει {sha, <pedio>} και ελέγχει το αποτύπωμα. null = δεν υπάρχει στη βάση. */
async function diavase(db, kleidi, pedio, anamenomeno = null) {
  const t = (await get(ref(db, `sxedia/${ergo}/${kleidi}`))).val();
  if (t == null) return null;
  const sha = typeof t[pedio] === 'string' ? await sha256Keimenou(t[pedio]) : '';
  if (sha === '' || (sha !== null && sha !== t.sha) || (anamenomeno && t.sha !== anamenomeno)) {
    throw new Error('τα δεδομένα δεν ήρθαν ακέραια (sha256)· δοκίμασε ανανέωση της σελίδας');
  }
  return t[pedio];
}

/** Η σελίδα μετά τη σύνδεση, με το ευρετήριο διαβασμένο. */
function stise(db, sxedia) {
  const P = provoleas($('skini'), $('fyllo'));
  const kataId = new Map(sxedia.map(s => [s.id, s])), mnimi = new Map();
  let seira = 0, url = null;
  const syndesmos = id => { const q = parametroi(); q.set('ergo', ergo); if (id) q.set('sxedio', id); else q.delete('sxedio'); return `${location.pathname}?${q}`; };
  const L = lista($('lista'), sxedia, { href: syndesmos, otanEpilogi: id => { history.pushState(null, '', syndesmos(id)); anoixe(); } });

  function keimeno(s) {
    if (!mnimi.has(s.id)) {
      const y = diavase(db, s.id, 'svg', s.sha256);
      y.catch(() => mnimi.delete(s.id));   // αποτυχία δικτύου: η επόμενη επιλογή ξαναδοκιμάζει
      mnimi.set(s.id, y);
      if (mnimi.size > MNIMI_SXEDION) mnimi.delete(mnimi.keys().next().value);
    }
    return mnimi.get(s.id);
  }
  function minima(m) { $('minima').textContent = m ?? ''; $('minima').hidden = !m; }
  function adeiase() {
    if (url) URL.revokeObjectURL(url);
    url = null;
    $('fyllo').hidden = true;
    $('fyllo').removeAttribute('src');
    $('lipsi').removeAttribute('href');
    $('lipsi').setAttribute('aria-disabled', 'true');
    for (const b of document.querySelectorAll(KOUMPIA_FYLLOU)) b.disabled = true;
    $('ektyposi-css').textContent = '';
    P.fyllo(null);
  }

  /** Ανοίγει ό,τι λέει η διεύθυνση (?sxedio=). */
  async function anoixe() {
    const afti = ++seira, id = parametroi().get('sxedio'), s = kataId.get(id) ?? null;
    adeiase();
    document.body.dataset.provoli = id ? 'sxedio' : 'lista';
    titlosSxediou($('titlos'), s);
    L.trexon(s?.id ?? null);
    document.title = s ? `${s.kodikos} · ${s.onoma}` : 'Σχέδια άδειας';
    if (!s) { minima(id ? 'Δεν υπάρχει σχέδιο με αυτόν τον κωδικό στο ευρετήριο.' : 'Διάλεξε σχέδιο από τη λίστα.'); return; }
    if (!s.arxeio) { minima('Αυτό το σχέδιο λείπει ακόμη.'); return; }
    minima('Φόρτωση του σχεδίου…');
    try {
      const svg = await keimeno(s);
      if (afti !== seira) return;   // ο χρήστης άνοιξε άλλο στο μεταξύ
      if (svg === null) throw new Error('δεν υπάρχει στη βάση');
      const aitia = aitiaArnisisSvg(svg);
      if (aitia) throw new Error(aitia);
      const f = diastaseisSvg(svg);
      url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const img = $('fyllo');
      img.src = url;
      img.alt = `${s.kodikos} · ${s.onoma}`;
      await img.decode();
      if (afti !== seira) return;
      img.hidden = false;
      minima(null);
      P.fyllo(f);
      $('lipsi').href = url;
      $('lipsi').download = s.arxeio;
      $('lipsi').removeAttribute('aria-disabled');
      for (const b of document.querySelectorAll(KOUMPIA_FYLLOU)) b.disabled = false;
      $('ektyposi-css').textContent = cssEktyposis(f);
    } catch (e) {
      if (afti !== seira) return;
      console.error(e);
      adeiase();
      minima(`Το σχέδιο δεν άνοιξε: ${e?.message || e}`);
    }
  }

  $('mikrotera').onclick = () => P.zoom(VIMA_ZOOM);
  $('megalytera').onclick = () => P.zoom(1 / VIMA_ZOOM);
  $('prosarmogi').onclick = () => P.prosarmose();
  $('ektyposi').onclick = () => window.print();
  $('piso').onclick = e => { e.preventDefault(); history.pushState(null, '', syndesmos(null)); anoixe(); };
  $('piso').href = syndesmos(null);
  window.addEventListener('popstate', () => { anoixe(); });
  let mnimiEtiketon = null; try { mnimiEtiketon = window.localStorage; } catch { /* ιδιωτική περιήγηση */ }
  grammiErgaleion(document, { mitroo: ENTOLES_SXEDION, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
  anoixe();
}

async function fortose(db, xristis) {
  deixe('Φόρτωση των σχεδίων…');
  let json;
  try { json = await diavase(db, KLEIDI_INDEX, 'json'); } catch (e) {
    console.error(e);
    deixe(arneitai(e) ? `Δεν έχεις πρόσβαση στα σχέδια αυτού του έργου (${xristis.email}).` : `Η φόρτωση απέτυχε: ${e?.message || e}`, { mporeiExodo: true });
    return;
  }
  let sxedia = [];
  if (json !== null) {
    let apotelesma;
    try { apotelesma = elegxosIndex(JSON.parse(json)); } catch (e) { apotelesma = { lathi: [e.message] }; }
    if (apotelesma.lathi.length) {
      console.error('ευρετήριο σχεδίων:', apotelesma.lathi);
      deixe('Το ευρετήριο των σχεδίων δεν είναι έγκυρο.', { mporeiExodo: true });
      return;
    }
    sxedia = apotelesma.sxedia;
  }
  $('eisodos').hidden = true;
  if (!sxedia.length) { document.body.dataset.provoli = 'keno'; return; }
  stise(db, sxedia);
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
    if (!xristis) { deixe('Συνδέσου με τον λογαριασμό Google που σου έχει εγκριθεί.', { mporeiSyndesi: true }); return; }
    if (idios) return;
    stiseKelyfos(auth, xristis);
    fortose(db, xristis).catch(e => { console.error(e); deixe('Τα σχέδια δεν άνοιξαν σωστά. Δοκίμασε ανανέωση.', { mporeiExodo: true }); });
  });
}

arxi().catch(e => { console.error(e); deixe('Η σελίδα δεν ξεκίνησε. Δοκίμασε ανανέωση.'); });
