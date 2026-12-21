// kelyfos.js — κοινό κέλυφος (επάνω γραμμή) για τη σελίδα ελέγχων και τη σελίδα μελέτης (#117, φάση 1).
// Μία γραμμή ≤ 56 px, ίδια στις δύο σελίδες: λογότυπο, όνομα έργου, καρτέλες «Έλεγχοι | Κάτοψη μελέτης»
// (η τρέχουσα με aria-current="page"), έκδοση, PDF. Η καρτέλα αντικαθιστά το «ΠΙΣΩ ΣΤΟΥΣ ΕΛΕΓΧΟΥΣ»
// και κρατά στον σύνδεσμο έργο, ακίνητο και όροφο. Το στυλ ζει στο koino.css (ενότητα 4, .k-kelyfos).
// Καμία καθολική μεταβλητή: το έγγραφο βγαίνει από το στοιχείο-ρίζα (ownerDocument).

/** Οι δύο σελίδες, με τη σειρά των καρτελών. */
export const SELIDES = Object.freeze({
  elegxoi: Object.freeze({ etiketa: 'Έλεγχοι', diadromi: '/' }),
  meleti: Object.freeze({ etiketa: 'Κάτοψη μελέτης', diadromi: '/meleti.html' }),
});

/** Οι παράμετροι που ταξιδεύουν από σελίδα σε σελίδα (οι υπόλοιπες, π.χ. provoli, μένουν στη σελίδα τους). */
export const KRATIMENA = Object.freeze(['ergo', 'akinito', 'orofos']);

/**
 * Σύνδεσμος προς τη σελίδα `stoxos`, με τις παραμέτρους KRATIMENA από το `search` (ή από αντικείμενο).
 * Κενές τιμές δεν γράφονται. Π.χ. syndesmos('meleti', '?ergo=k&provoli=3d&akinito=A-1') → '/meleti.html?ergo=k&akinito=A-1'.
 */
export function syndesmos(stoxos, search = '') {
  const s = SELIDES[stoxos];
  if (!s) throw new Error(`άγνωστη σελίδα: ${stoxos}`);
  const apo = search instanceof URLSearchParams ? search
    : typeof search === 'string' ? new URLSearchParams(search) : new URLSearchParams(Object.entries(search ?? {}));
  const q = new URLSearchParams();
  for (const k of KRATIMENA) {
    const v = apo.get(k);
    if (v != null && v !== '') q.set(k, v);
  }
  const t = q.toString();
  return t ? `${s.diadromi}?${t}` : s.diadromi;
}

function stoixeio(doc, tag, klasi, keimeno) {
  const e = doc.createElement(tag);
  if (klasi) e.className = klasi;
  if (keimeno != null) e.textContent = keimeno;
  return e;
}

/**
 * Χτίζει το κέλυφος μέσα στο `riza` (συνήθως ένα <header>), σβήνοντας ό,τι είχε.
 * @param {Element} riza
 * @param {{ selida: 'elegxoi'|'meleti', onoma?: string, ekdosi?: string, logotypo?: string,
 *           logotypoAlt?: string, search?: string|URLSearchParams|object, pdf?: (e: Event) => void }} o
 *   pdf: αν δοθεί, εμφανίζεται κουμπί «PDF» που την καλεί (η σελίδα αποφασίζει τι εκτυπώνει).
 * @returns {{ riza: Element, kartela: (s: string) => HTMLAnchorElement|null, enimerose: (alla: object) => void }}
 *   enimerose({ onoma?, ekdosi?, search? }): π.χ. όταν ο χρήστης αλλάζει όροφο, οι καρτέλες κρατούν τον νέο.
 */
export function kelyfos(riza, o) {
  if (!riza?.ownerDocument) throw new Error('kelyfos: χρειάζεται στοιχείο-ρίζα μέσα σε έγγραφο');
  if (!SELIDES[o?.selida]) throw new Error(`kelyfos: άγνωστη σελίδα: ${o?.selida}`);
  const doc = riza.ownerDocument;
  riza.replaceChildren();
  riza.classList.add('k-kelyfos');

  const brand = stoixeio(doc, 'div', 'k-kelyfos-brand');
  if (o.logotypo) {
    const img = stoixeio(doc, 'img', 'k-kelyfos-logo');
    img.src = o.logotypo;
    img.alt = o.logotypoAlt ?? '';
    brand.append(img);
  }
  const onoma = stoixeio(doc, 'span', 'k-kelyfos-onoma', o.onoma ?? '');
  brand.append(onoma);

  const nav = stoixeio(doc, 'nav', 'k-karteles');
  nav.setAttribute('aria-label', 'Σελίδες');
  const karteles = {};
  for (const [k, s] of Object.entries(SELIDES)) {
    const a = stoixeio(doc, 'a', 'k-kartela', s.etiketa);
    a.dataset.selida = k;
    if (k === o.selida) a.setAttribute('aria-current', 'page');
    karteles[k] = a;
    nav.append(a);
  }

  const ekdosi = stoixeio(doc, 'span', 'k-kelyfos-ekdosi', o.ekdosi ?? '');
  const deksia = stoixeio(doc, 'div', 'k-kelyfos-deksia');
  deksia.append(ekdosi);
  if (typeof o.pdf === 'function') {
    const b = stoixeio(doc, 'button', 'k-btn k-btn--pykno k-kelyfos-pdf', 'PDF');
    b.type = 'button';
    b.setAttribute('aria-label', 'Εκτύπωση σε PDF');
    b.addEventListener('click', o.pdf);
    deksia.append(b);
  }
  riza.append(brand, nav, deksia);

  let search = o.search ?? '';
  const enimerose = (alla = {}) => {
    if ('onoma' in alla) onoma.textContent = alla.onoma ?? '';
    if ('ekdosi' in alla) ekdosi.textContent = alla.ekdosi ?? '';
    if ('search' in alla) search = alla.search ?? '';
    onoma.hidden = !onoma.textContent;
    ekdosi.hidden = !ekdosi.textContent;
    for (const [k, a] of Object.entries(karteles)) a.href = syndesmos(k, search);
  };
  enimerose();
  return { riza, kartela: s => karteles[s] ?? null, enimerose };
}
