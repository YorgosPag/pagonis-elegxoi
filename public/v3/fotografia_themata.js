// ΘΕΜ-01 βήμα 5 (#61, απόφαση Γιώργου στο #182): φωτογραφία κινητού δεμένη με θέμα 3D, ΠΡΟΣΩΡΙΝΑ στη Realtime Database
// (όχι Storage, όχι Blaze). Μεγαλύτερη πλευρά ≤ 1280 px, JPEG ≤ ~150 KB (≈ 200 000 χαρακτήρες base64).
// Όταν λυθεί το θέμα χρέωσης: η φωτογραφία σε χώρο αρχείων, στη βάση μόνο ο σύνδεσμος (το πεδίο `tg` κρατά ήδη το αυθεντικό στο Telegram).
// Καθαρές συναρτήσεις: η σελίδα δίνει στη sympiesi() το createImageBitmap και το καμβά (δοκιμάζονται χωρίς φυλλομετρητή).
// Δομή βάσης: fotografies/<έργο>/<θέμα>/<φωτογραφία> = { uid, dedomena, megethos, imerominia, tg? }  (βαριά, διαβάζονται μία μία)
//             themata/<έργο>/<θέμα>/fotografies/<φωτογραφία> = { uid, megethos, imerominia, tg? }       (ελαφριά, για λίστα και μετρητή χώρου)
/** Προεπιλογές φωτογραφιών (σχεδιαστικές τιμές): μεγαλύτερη πλευρά σε px, κατώφλι προειδοποίησης χώρου, σκαλιά ποιότητας JPEG. */
export const PROEPILOGES_FOTOGRAFION = Object.freeze({ megistiPleyra: 1280, proeidopoiisi: 0.7, poiotites: Object.freeze([0.82, 0.72, 0.62, 0.52, 0.42, 0.32]) });
export const MEGISTI_PLEYRA = PROEPILOGES_FOTOGRAFION.megistiPleyra;
export const ORIO_DEDOMENON = 200_000;                 // = database.rules.json fotografies/$ergo/$guid/$f/dedomena
export const PROTHEMA_JPEG = 'data:image/jpeg;base64,';
export const XORITIKOTITA_BYTES = 1_000_000_000;       // Firebase Spark: 1 GB αποθήκευση Realtime Database
export const PROEIDOPOIISI = PROEPILOGES_FOTOGRAFION.proeidopoiisi;                      // προειδοποίηση στο 70% του χώρου
export const POIOTITES = PROEPILOGES_FOTOGRAFION.poiotites;

/** Νέες διαστάσεις: η μεγαλύτερη πλευρά ≤ όριο, αναλογία ίδια, ποτέ μεγέθυνση, ποτέ 0. */
export function diastaseis(platos, ypsos, orio = MEGISTI_PLEYRA) {
  if (!(platos > 0) || !(ypsos > 0)) return null;
  const k = Math.min(1, orio / Math.max(platos, ypsos));
  return { platos: Math.max(1, Math.round(platos * k)), ypsos: Math.max(1, Math.round(ypsos * k)) };
}

/** Έγκυρη φωτογραφία βάσης: JPEG data URL, base64, εντός ορίου. */
export const einaiFotografia = s => typeof s === 'string' && s.startsWith(PROTHEMA_JPEG) && s.length > PROTHEMA_JPEG.length
  && s.length <= ORIO_DEDOMENON && /^[A-Za-z0-9+/]+={0,2}$/.test(s.slice(PROTHEMA_JPEG.length));

/**
 * Συμπίεση: μικραίνει στη 1280 px και κατεβάζει την ποιότητα ως να χωρέσει στο όριο. null αν δεν χωρά ούτε στη χαμηλότερη.
 * @param pigi Blob/File εικόνας · @param ergaleia { createImageBitmap(pigi), kamvas(platos, ypsos) → { zografise(bitmap, platos, ypsos), jpeg(poiotita) → data URL } }
 */
export async function sympiesi(pigi, { createImageBitmap, kamvas }, { orio = ORIO_DEDOMENON, pleyra = MEGISTI_PLEYRA, poiotites = POIOTITES } = {}) {
  const b = await createImageBitmap(pigi), d = diastaseis(b.width, b.height, pleyra);
  if (!d) return null;
  const k = kamvas(d.platos, d.ypsos);
  k.zografise(b, d.platos, d.ypsos);
  for (const p of poiotites) {
    const s = k.jpeg(p);
    if (typeof s === 'string' && s.length <= orio) return einaiFotografia(s) ? { dedomena: s, platos: d.platos, ypsos: d.ypsos, poiotita: p } : null;
  }
  return null;
}

/** Φωτογραφία → { vari (fotografies/…), elafri (themata/…/fotografies/…) } ή null. tg = file_id του αυθεντικού στο Telegram. */
export function eggrafiFotografias({ dedomena, uid, imerominia = new Date().toISOString(), tg = null }) {
  if (!einaiFotografia(dedomena) || typeof uid !== 'string' || !uid) return null;
  const megethos = dedomena.length, elafri = { uid, megethos, imerominia };
  if (typeof tg === 'string' && tg && tg.length <= 200) elafri.tg = tg;
  return { vari: { ...elafri, dedomena }, elafri };
}

/** Μετρητής χώρου από τις ελαφριές εγγραφές όλων των θεμάτων: { bytes, pososto, proeidopoiisi, gemato }. */
export function xoros(themata, xoritikotita = XORITIKOTITA_BYTES, { proeidopoiisi = PROEIDOPOIISI } = {}) {
  let bytes = 0;
  for (const t of themata || []) for (const f of Object.values(t?.fotografies || {})) if (Number.isFinite(f?.megethos) && f.megethos > 0) bytes += f.megethos;
  const pososto = bytes / xoritikotita;
  return { bytes, pososto, proeidopoiisi: pososto >= proeidopoiisi, gemato: pososto >= 1 };
}

/** Μήνυμα για τον χρήστη ή null. */
export function minimaXorou(x) {
  if (x.gemato) return 'Ο χώρος φωτογραφιών της βάσης γέμισε: δεν αποθηκεύονται νέες.';
  if (x.proeidopoiisi) return `Ο χώρος φωτογραφιών γέμισε στο ${Math.round(x.pososto * 100)}%: ενημέρωσε τον Γιώργο πριν γεμίσει.`;
  return null;
}
