// ADR-0023: τα επίπεδα μιας μεζονέτας στη σελίδα μελέτης, όπως στο Revit και στο ArchiCAD: κάθε επίπεδο έχει δική του
// κάτοψη, το 3D δείχνει όλο το ακίνητο ή ένα επίπεδο. Στην κάτοψη τα επίπεδα έρχονται από το `epipeda` της μελέτης
// (pagonis-bim, meleti-akiniton)· στο 3D από τους χώρους (IfcSpace) του IFC. Μελέτη χωρίς `epipeda` μένει όπως ήταν.
// Κανένα καθολικό της σελίδας: έγγραφο και διεύθυνση τα δίνει ο καλών (meleti-fortotis.js, meleti3d_selida.js).

/** Οι παράμετροι της διεύθυνσης: το επίπεδο (όνομα ορόφου) και η καρτέλα που ανοίγει μετά την αλλαγή επιπέδου. */
export const PARAM_EPIPEDO = 'epipedo';
export const PARAM_KARTELA = 'kartela';
/** Οι καρτέλες με δική τους σελίδα ανά επίπεδο. Στο 3D (v3) η επιλογή γίνεται μέσα στον viewer, χωρίς νέα φόρτωση. */
export const KARTELES_EPIPEDOU = Object.freeze(['v2', 'v4']);
/** Η τιμή «όλο το ακίνητο» της επιλογής στο 3D. */
export const OLA = 'ola';

export const KEIMENA = Object.freeze({
  xalasmena: onomata => `Έπιπλα και Η/Μ δεν μπήκαν στο 3D για: ${onomata.map(o => `«${o}»`).join(', ')}. Η μελέτη έχει σφάλμα.`,
  omada: 'Επίπεδο του ακινήτου',
  omada3d: 'Επίπεδα του ακινήτου που φαίνονται στο 3D',
  ola: 'Όλα τα επίπεδα',
  stroseis: (onomata, exeiAlla) => `Έπιπλα και Η/Μ της μελέτης φαίνονται μόνο ${[onomata].flat().length > 1 ? 'στα επίπεδα' : 'στο επίπεδο'} ${[onomata].flat().map(o => `«${o}»`).join(', ')}.${exeiAlla ? ' Για άλλο επίπεδο: «Κάτοψη», διάλεξε επίπεδο, μετά «3D».' : ''}`,
});

const keimeno = o => (o == null ? '' : String(o).trim());
/** Ο ίδιος όροφος με άλλη γραφή: το IFC γράφει «05», το ευρετήριο του 3D «5». */
export const idiosOrofos = (a, b) => {
  const x = keimeno(a), y = keimeno(b);
  if (x === '' || y === '') return false;
  return x === y || (/^-?\d+$/.test(x) && /^-?\d+$/.test(y) && Number(x) === Number(y));
};

/** Τα επίπεδα της μελέτης, από κάτω προς τα πάνω· κενό για ακίνητο με έναν όροφο ή παλιότερη μελέτη. */
export function epipedaMeletis(meleti) {
  const l = Array.isArray(meleti?.epipeda) && meleti.epipeda.every(e => e && typeof e === 'object') ? meleti.epipeda : [];   // χαλασμένο πεδίο: όπως σε μονώροφο
  return l.length > 1 ? l.map(({ orofos, onoma }) => ({ orofos: keimeno(orofos), onoma: keimeno(onoma) || keimeno(orofos) })) : [];
}

/**
 * Η μελέτη του επιπέδου `zitoumeno` (όνομα ορόφου). Χωρίς ζητούμενο ή με άγνωστο: το κατώτερο, δηλαδή η ίδια η μελέτη.
 * → { meleti, epipeda, trexon } (trexon = όροφος του επιπέδου, null όταν το ακίνητο έχει ένα επίπεδο)
 * Όποιο επίπεδο κι αν ανοίξει, το `meleti.epipeda` έχει τις μελέτες των ΑΛΛΩΝ (ίδια αντικείμενα, όχι αντίγραφα): τις θέλει το 3D.
 */
export function epilexeEpipedo(meleti, zitoumeno = null) {
  const epipeda = epipedaMeletis(meleti);
  if (!epipeda.length) return { meleti, epipeda, trexon: null };
  const i = meleti.epipeda.findIndex(e => idiosOrofos(e?.orofos, zitoumeno) && e.meleti);
  if (i < 1) return { meleti, epipeda, trexon: epipeda[0].orofos };
  const { epipeda: _, ...katotero } = meleti;
  const lista = epipeda.map((e, j) => (j === i ? e : { ...e, meleti: j === 0 ? katotero : meleti.epipeda[j].meleti }));
  return { meleti: { ...meleti.epipeda[i].meleti, epipeda: lista }, epipeda, trexon: epipeda[i].orofos };
}

/** Οι μελέτες των άλλων επιπέδων, εκτός από του `orofos`: [{ orofos, onoma, meleti }]. Κενό σε μονώροφο ή παλιότερη μελέτη. */
export function meletesAllon(meleti, orofos) {
  return epipedaMeletis(meleti).map((e, i) => ({ ...e, meleti: meleti.epipeda[i].meleti }))
    .filter(e => e.meleti && !idiosOrofos(e.orofos, orofos));
}

/** Η διεύθυνση της σελίδας για άλλο επίπεδο του ίδιου ακινήτου, με την ίδια καρτέλα (KARTELES_EPIPEDOU). */
export function diefthynsiEpipedou(href, orofos, kartela = null) {
  const u = new URL(String(href));
  u.searchParams.set(PARAM_EPIPEDO, keimeno(orofos));
  if (KARTELES_EPIPEDOU.includes(kartela) && kartela !== KARTELES_EPIPEDOU[0]) u.searchParams.set(PARAM_KARTELA, kartela);
  else u.searchParams.delete(PARAM_KARTELA);
  return u.href;
}

/** Όνομα ορόφου για κουμπί: της μελέτης, αλλιώς του ευρετηρίου του 3D, αλλιώς ο κωδικός του. */
export function onomaEpipedou(orofos, { epipeda = [], euretirio = null } = {}) {
  return epipeda.find(e => idiosOrofos(e.orofos, orofos))?.onoma
    || keimeno(euretirio?.orofoi?.find(o => idiosOrofos(o.id, orofos))?.onoma) || keimeno(orofos);
}

/**
 * Ομάδα κουμπιών (.k-seg του koino.css). epiloges: [{ timi, onoma }]. otan(timi) όταν πατηθεί άλλη από την τρέχουσα.
 * → { stoixeio, orise(timi) }
 */
export function omadaEpipedon(doc, { epiloges, trexon, otan, titlos = KEIMENA.omada, klasi = '' }) {
  const s = doc.createElement('div'), koumpia = [];
  s.className = `${klasi} k-seg`.trim();
  s.setAttribute('role', 'group'); s.setAttribute('aria-label', titlos); s.title = titlos;
  let tora = trexon;
  const deixe = () => { for (const b of koumpia) b.setAttribute('aria-pressed', String(b.dataset.epipedo === tora)); };
  for (const { timi, onoma } of epiloges) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'k-seg-epilogi'; b.dataset.epipedo = timi; b.textContent = onoma;
    b.onclick = () => { if (timi !== tora) otan(timi); };
    koumpia.push(b); s.append(b);
  }
  deixe();
  return { stoixeio: s, orise(t) { tora = t; deixe(); } };
}

/** Στο 3D την επιλογή την έχει ο viewer: η ομάδα της κάτοψης κρύβεται, ώστε να μην υπάρχουν δύο για το ίδιο πράγμα. */
const STYL = '.meleti-epipeda{margin:var(--sp-2) 0}.views:has(#v3[aria-pressed="true"])+.meleti-epipeda{display:none}';

/**
 * Ο επιλογέας επιπέδου κάτω από τα κουμπιά «Κάτοψη / 3D / Αναπτύγματα» (`meta`). Με ένα επίπεδο δεν βάζει τίποτα.
 * metavasi(orofos): αλλαγή επιπέδου. → το στοιχείο ή null
 */
export function epilogeasEpipedou(doc, { meta, epipeda, trexon, metavasi }) {
  if (!meta || epipeda.length < 2) return null;
  const { stoixeio } = omadaEpipedon(doc, {
    epiloges: epipeda.map(e => ({ timi: e.orofos, onoma: e.onoma })), trexon, otan: metavasi, klasi: 'meleti-epipeda',
  });
  const styl = doc.createElement('style');
  styl.textContent = STYL;
  stoixeio.append(styl);
  meta.after(stoixeio);
  return stoixeio;
}
