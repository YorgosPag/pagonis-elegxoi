// Χρόνος μελών (ADR-0043): πότε μπήκε κάθε μέλος τελευταία φορά και πόση ώρα είχε μπροστά του τη σελίδα.
//  · Εγγραφή: xronos/<έργο>/<uid> = { m, t, eisodos, episkepsi, synolo }. Μία εγγραφή ανά μέλος, δεν μεγαλώνει με τον χρόνο.
//      m = το ψευδώνυμο του episkepseis.js (SHA-256 του email)· t = ώρα διακομιστή της τελευταίας εγγραφής·
//      eisodos = πότε άρχισε η τελευταία επίσκεψη· episkepsi, synolo = δευτερόλεπτα με ορατή καρτέλα.
//  · Μετρά μόνο όσο φαίνεται η καρτέλα. Γράφει ανά λεπτό και όταν η καρτέλα κρύβεται ή κλείνει.
//  · Χωρίς διπλομέτρηση: κάθε εγγραφή είναι συναλλαγή και προσθέτει το πολύ όσος χρόνος πέρασε από την προηγούμενη του ίδιου
//      μέλους, από όποια καρτέλα ή συσκευή. Το ίδιο όριο το επιβάλλουν και οι κανόνες της βάσης.
//  · Πρώτα διαβάζει τη δική του εγγραφή. Αν η βάση αρνηθεί (κανόνες που δεν ανέβηκαν, όχι μέλος), δεν γράφει τίποτα.
// Χωρίς Firebase εδώ μέσα: τη σύνδεση τη δίνει το xronos_syndesi.js.
import { kanonikoEmail, psevdonymo } from './episkepseis.js';
import { oraKeimeno } from './ekdosi.js';

export const RIZA = 'xronos';
export const PARAMETROI_XRONOU = Object.freeze({
  eggrafiMs: 60_000,        // κάθε πότε γράφει με ορατή καρτέλα
  kenoMs: 30 * 60_000,      // μεγαλύτερο διάλειμμα = νέα επίσκεψη
  megistoS: 300,            // το πολύ ανά εγγραφή (και στους κανόνες)
  elaxistoS: 5,             // όταν κρύβεται η καρτέλα, λιγότερα από αυτά περιμένουν την επόμενη εγγραφή
  arniseis: 3,              // τόσες συνεχόμενες αρνήσεις της βάσης: σταματά
});
const HASH_RE = /^[a-f0-9]{64}$/;

/**
 * Η επόμενη τιμή της εγγραφής, ή undefined όταν δεν υπάρχει κάτι να γραφτεί.
 * @param {object|null} prin η τιμή στη βάση
 * @param {{ m: string, tora: number, deyt: number, ora: any }} o tora: εκτίμηση της ώρας του διακομιστή· ora: serverTimestamp()
 */
export function epomeni(prin, { m, tora, deyt, ora }, { kenoMs, megistoS } = PARAMETROI_XRONOU) {
  if (!prin || tora - prin.t >= kenoMs) return { m, t: ora, eisodos: ora, episkepsi: 0, synolo: prin?.synolo ?? 0 };
  const s = Math.floor(Math.min(deyt, megistoS, (tora - prin.t) / 1000));
  return s >= 1 ? { m, t: ora, eisodos: prin.eisodos, episkepsi: prin.episkepsi + s, synolo: prin.synolo + s } : undefined;
}

/**
 * Μετρά τον χρόνο του χρήστη όσο φαίνεται η καρτέλα.
 * @param {{ fb: { ref: Function, onValue: Function, runTransaction: Function, serverTimestamp: Function }, ergo: string,
 *           xristis: { uid?: string, email?: string }|null, doc: Document, rologi?: () => number, tora?: () => number,
 *           xronometra?: { vale: Function, vgale: Function }, subtle?: SubtleCrypto, sfalma?: (e: any) => void, parametroi?: object }} o
 *   rologi: ms που μόνο αυξάνονται· tora: η ώρα του υπολογιστή.
 * @returns {Promise<(() => void)|null>} σταμάτημα· null όταν δεν υπάρχει τίποτα να μετρηθεί (ανώνυμος, χωρίς email ή έργο)
 */
export async function metra({ fb, ergo, xristis, doc, rologi = () => performance.now(), tora = Date.now, subtle, sfalma = () => {},
  xronometra = { vale: (f, ms) => setInterval(f, ms), vgale: id => clearInterval(id) }, parametroi = PARAMETROI_XRONOU } = {}) {
  const uid = xristis?.uid;
  if (!fb || !ergo || !doc || typeof uid !== 'string' || !uid) return null;
  const m = await psevdonymo(xristis.email, subtle);
  if (!m) return null;
  const r = fb.ref(`${RIZA}/${ergo}/${uid}`);
  let diafora = 0, deyt = 0, apo = null, xronometro = null, grafei = false, arniseis = 0, etoimo = false, telos = false;
  const off = [];

  // υπολογιστής που κοιμήθηκε με ορατή καρτέλα: ο χρονομετρητής δεν χτύπησε, άρα το κενό δεν ήταν παρουσία
  const mazepse = () => {
    if (apo === null) return;
    const n = rologi();
    deyt += Math.min(n - apo, 1.5 * parametroi.eggrafiMs) / 1000;
    apo = n;
  };
  const grapse = async () => {
    if (grafei || telos) return;
    grafei = true;
    const d = deyt;
    deyt = 0;
    try {
      await fb.runTransaction(r, prin => epomeni(prin, { m, tora: tora() + diafora, deyt: d, ora: fb.serverTimestamp() }, parametroi));
      arniseis = 0;
    } catch (e) {
      if (++arniseis >= parametroi.arniseis) { stamata(); sfalma(e); }
    } finally { grafei = false; }
  };
  const allagi = () => {
    if (!etoimo || telos) return;
    const fainetai = doc.visibilityState === 'visible';
    if (fainetai && apo === null) {
      apo = rologi();
      xronometro = xronometra.vale(() => { mazepse(); grapse(); }, parametroi.eggrafiMs);
      grapse();   // γράφει μόνο αν αρχίζει νέα επίσκεψη ή περισσεύει χρόνος από πριν
    } else if (!fainetai && apo !== null) {
      mazepse();
      apo = null;
      xronometra.vgale(xronometro);
      if (deyt >= parametroi.elaxistoS) grapse();
    }
  };
  function stamata() {
    telos = true;
    if (apo !== null) xronometra.vgale(xronometro);
    apo = null;
    doc.removeEventListener('visibilitychange', allagi);
    for (const f of off.splice(0)) f?.();
  }

  doc.addEventListener('visibilitychange', allagi);
  off.push(fb.onValue(fb.ref('.info/serverTimeOffset'), s => { diafora = Number(s?.val?.()) || 0; }));
  // η ακρόαση κρατά την τιμή στη μνήμη: στο κλείσιμο η συναλλαγή φεύγει αμέσως, χωρίς να περιμένει πρώτα ανάγνωση
  off.push(fb.onValue(r, () => { if (!etoimo) { etoimo = true; allagi(); } }, e => { stamata(); sfalma(e); }));
  if (telos) for (const f of off.splice(0)) f?.();   // άρνηση πριν προλάβει να επιστρέψει η onValue
  return stamata;
}

/** 0 → «λιγότερο από 1 λεπτό», 2100 → «35 λεπτά», 21600 → «6 ώρες», 3900 → «1 ώρα 5 λεπτά». */
export function diarkeia(s) {
  const l = Math.floor(s / 60), w = Math.floor(l / 60), y = l % 60;
  const lepta = y === 1 ? '1 λεπτό' : `${y} λεπτά`;
  if (!l) return 'λιγότερο από 1 λεπτό';
  if (!w) return lepta;
  return `${w === 1 ? '1 ώρα' : `${w} ώρες`}${y ? ` ${lepta}` : ''}`;
}

const MERA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' });
/** «σήμερα 14:20», «χθες 09:05», «21/12 15:10», σε ώρα Ελλάδας. */
export function pote(t, tora = Date.now()) {
  const keimeno = oraKeimeno(t), mera = MERA.format(t);
  const lexi = mera === MERA.format(tora) ? 'σήμερα' : mera === MERA.format(tora - 86_400_000) ? 'χθες' : null;
  return lexi ? `${lexi} ${keimeno.split(' ')[1]}` : keimeno;
}

/** «τελευταία φορά: σήμερα 14:20 · 35 λεπτά, σύνολο 6 ώρες» */
export function keimenoXronou(e, tora = Date.now()) {
  return e ? `τελευταία φορά: ${pote(e.eisodos, tora)} · ${diarkeia(e.episkepsi)}, σύνολο ${diarkeia(e.synolo)}` : 'τελευταία φορά: δεν έχει καταγραφεί ακόμα';
}

const egkyri = e => !!e && HASH_RE.test(e.m ?? '') && [e.t, e.eisodos, e.episkepsi, e.synolo].every(Number.isFinite);

/** Πάροχος για το «Ομάδα»: async (emails) → Map<κανονικό email, κείμενο>. Μία ανάγνωση σε κάθε άνοιγμα. Αν η βάση αρνηθεί: απόρριψη. */
export function paroxos({ fb, ergo, tora = Date.now, subtle } = {}) {
  if (!fb || !ergo) return null;
  return async emails => {
    const s = await fb.get(fb.ref(`${RIZA}/${ergo}`)), ana = new Map(), apotelesma = new Map();
    for (const e of Object.values(s?.val?.() ?? {})) if (egkyri(e) && !(ana.get(e.m)?.t >= e.t)) ana.set(e.m, e);
    for (const email of emails ?? []) {
      const m = await psevdonymo(email, subtle);
      if (m) apotelesma.set(kanonikoEmail(email), keimenoXronou(ana.get(m), tora()));
    }
    return apotelesma;
  };
}
