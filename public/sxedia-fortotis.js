// Φορτωτής των σελίδων «Σχέδια άδειας» (sxedia.html?ergo=<έργο>&sxedio=<id>) και «Λεπτομέρειες» (leptomereies.html, ίδιες
// παράμετροι): ίδιο ευρετήριο, ίδιος προβολέας· τι διαφέρει το λέει η SELIDA. Ίδια σύνδεση Google και ίδιος έλεγχος πρόσβασης
// ανά έργο με τις άλλες σελίδες. Διαβάζει το /sxedia/<έργο>/index και ΕΝΑ σχέδιο τη φορά, όταν ανοίξει (όριο λήψεων Spark).
// Το SVG ελέγχεται (sha256, aitiaArnisisSvg) και φαίνεται ΜΟΝΟ ως <img> από blob: ποτέ ως μέρος της σελίδας, άρα δεν εκτελεί
// τίποτα. Οι ρυθμίσεις Firebase έρχονται από το Hosting (/__/firebase/init.json): κανένα κλειδί μέσα στον κώδικα.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getDatabase, ref, get } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js';
import { ERGO_ID, stoixeiaXristi } from './arxeia.js';
import { ekdosiKodika } from './ekdosi.js';
import { kelyfos } from './kelyfos.js';
import { SELIDA_LEPTOMEREION } from './leptomereies.js';
import { pigesMontelou } from './montela_piges.js';
import { PROEPILOGI } from './proepilogi.js';
import { cssEktyposis, KOUMPIA_FYLLOU, SELIDA_ADEIAS } from './sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, KLEIDI_INDEX } from './sxedia-koina.js';
import { VIMA_ZOOM, provoleas } from './sxedia-provoleas.js';
import { sha256Keimenou } from './v3/dedomena3d.js';
import { grammiErgaleion } from './v3/grammi_ergaleion.js';

const $ = id => document.getElementById(id);
const parametroi = () => new URLSearchParams(location.search);
const ergo = parametroi().get('ergo') || PROEPILOGI;
const SELIDA = [SELIDA_ADEIAS, SELIDA_LEPTOMEREION].find(s => s.kleidi === document.body.dataset.selida);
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

/** Από ποιο IFC βγήκε κάθε κτίριο του τρέχοντος 3D (pigi.ktiria), ή null: τότε κανένα σχέδιο δεν λέει «τρέχον μοντέλο». */
async function ktiriaMontelou(db) {
  try { return (await pigesMontelou({ db, ref, get, ergo }).index())?.pigi?.ktiria ?? null; } catch (e) { console.error('ευρετήριο μοντέλου:', e); return null; }
}

/** Η σελίδα μετά τη σύνδεση, με το ευρετήριο διαβασμένο. */
function stise(db, sxedia) {
  const P = provoleas($('skini'), $('fyllo'));
  const kataId = new Map(sxedia.map(s => [s.id, s])), mnimi = new Map();
  let seira = 0, url = null;
  const syndesmos = id => { const q = parametroi(); q.set('ergo', ergo); if (id) q.set('sxedio', id); else q.delete('sxedio'); return `${location.pathname}?${q}`; };
  const L = SELIDA.lista($('lista'), sxedia, { href: syndesmos, otanEpilogi: id => { history.pushState(null, '', syndesmos(id)); anoixe(); },
    search: () => location.search, allaxe: q => history.replaceState(null, '', `${location.pathname}${q}`) });
  // μία ανάγνωση ανά άνοιγμα της σελίδας, αφού φανεί η λίστα
  const ktiria = SELIDA.elegxosMontelou ? ktiriaMontelou(db) : null;
  ktiria?.then(k => L.montela(id => { const s = kataId.get(id); return s.arxeio ? SELIDA.elegxosMontelou(s, k) : null; }));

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
    if (!SELIDA.lipsi) {
      $('lipsi').removeAttribute('href');
      $('lipsi').setAttribute('aria-disabled', 'true');
    }
    for (const b of document.querySelectorAll(KOUMPIA_FYLLOU)) b.disabled = true;
    $('ektyposi-css').textContent = '';
    P.fyllo(null);
  }

  /** Λήψη που φτιάχνεται τη στιγμή που ζητείται, από το φύλλο όπως φαίνεται. */
  async function katevase(s, img, f) {
    const afti = seira;
    $('lipsi').disabled = true;
    try {
      const u = URL.createObjectURL(new Blob([await SELIDA.lipsi.bytes(img, f)], { type: SELIDA.lipsi.typos })), a = document.createElement('a');
      a.href = u; a.download = SELIDA.lipsi.onoma(s); a.click();
      setTimeout(() => URL.revokeObjectURL(u), 60_000);
    } catch (e) {
      console.error(e);
      if (afti === seira) minima(`Η λήψη απέτυχε: ${e?.message || e}`);
    }
    if (afti === seira) $('lipsi').disabled = false;
  }

  /** Ανοίγει ό,τι λέει η διεύθυνση (?sxedio=). */
  async function anoixe() {
    const afti = ++seira, id = parametroi().get('sxedio'), s = kataId.get(id) ?? null;
    adeiase();
    document.body.dataset.provoli = id ? 'sxedio' : 'lista';
    SELIDA.titlosSxediou($('titlos'), s);
    L.trexon(s?.id ?? null);
    document.title = s ? `${s.kodikos} · ${s.onoma}` : SELIDA.titlos;
    if (!s) { minima(id ? 'Δεν υπάρχει σχέδιο με αυτόν τον κωδικό στο ευρετήριο.' : 'Διάλεξε σχέδιο από τη λίστα.'); return; }
    if (!s.arxeio) { minima('Αυτό το σχέδιο λείπει ακόμη.'); return; }
    minima('Φόρτωση του σχεδίου…');
    try {
      const arxiko = await keimeno(s), k = await ktiria;
      if (afti !== seira) return;   // ο χρήστης άνοιξε άλλο στο μεταξύ
      if (arxiko === null) throw new Error('δεν υπάρχει στη βάση');
      const aitia = aitiaArnisisSvg(arxiko);
      if (aitia) throw new Error(aitia);
      const montelo = SELIDA.elegxosMontelou?.(s, k);
      if (montelo) SELIDA.titlosSxediou($('titlos'), s, montelo);
      const svg = SELIDA.simansi ? SELIDA.simansi(arxiko, s, montelo) : arxiko, f = diastaseisSvg(svg);
      url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const img = $('fyllo');
      img.src = url;
      img.alt = `${s.kodikos} · ${s.onoma}`;
      await img.decode();
      if (afti !== seira) return;
      img.hidden = false;
      minima(null);
      P.fyllo(f);
      if (SELIDA.lipsi) $('lipsi').onclick = () => katevase(s, img, f);
      else {
        $('lipsi').href = url;
        $('lipsi').download = s.arxeio;
        $('lipsi').removeAttribute('aria-disabled');
      }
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
  grammiErgaleion(document, { mitroo: SELIDA.entoles, diakoptis: $('ergaleia'), popover: false, paleta: false, mnimi: mnimiEtiketon });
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
    sxedia = SELIDA.dika(apotelesma.sxedia);
  }
  $('eisodos').hidden = true;
  if (!sxedia.length) { document.body.dataset.provoli = 'keno'; return; }
  stise(db, sxedia);
}

function stiseKelyfos(auth, xristis) {
  const { riza } = kelyfos($('kelyfos'), {
    selida: SELIDA.kleidi, search: location.search, logariasmos: { ...stoixeiaXristi(xristis), exodos: () => signOut(auth) },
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
