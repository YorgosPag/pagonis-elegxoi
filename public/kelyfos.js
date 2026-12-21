// kelyfos.js — κοινό κέλυφος (επάνω γραμμή) για τη σελίδα ελέγχων και τη σελίδα μελέτης (#117, φάσεις 1–2: μενού λογαριασμού και «Ομάδα»).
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

const arxika = onoma => {
  const l = String(onoma ?? '').trim().split(/\s+/).filter(Boolean);
  return ((l[0]?.[0] ?? '') + (l.length > 1 ? l[l.length - 1][0] : '')).toLocaleUpperCase('el') || '?';
};

/** Κουμπί + αναδυόμενο (Esc ή κλικ έξω το κλείνει και η εστίαση γυρίζει στο κουμπί). Επιστρέφει {koumpi, panel, anoikse, klise}. */
const ANOIXTA = new WeakMap();   // έγγραφο → σύνολο των `klise` των αναδυομένων (ένα ανοιχτό τη φορά)
function anadyomeno(doc, klasi, koumpi, panel) {
  const id = `k-pop-${klasi}`;
  panel.id = id;
  panel.hidden = true;
  koumpi.setAttribute('aria-haspopup', 'true');
  koumpi.setAttribute('aria-expanded', 'false');
  koumpi.setAttribute('aria-controls', id);
  const klise = (epistrofi = false) => {
    if (panel.hidden) return;
    panel.hidden = true;
    koumpi.setAttribute('aria-expanded', 'false');
    if (epistrofi) koumpi.focus?.();
  };
  if (!ANOIXTA.has(doc)) ANOIXTA.set(doc, new Set());
  ANOIXTA.get(doc).add(klise);
  const anoikse = () => {
    for (const alla of ANOIXTA.get(doc)) if (alla !== klise) alla();   // κλείνει και το aria-expanded του άλλου κουμπιού
    const r = koumpi.getBoundingClientRect?.();
    if (r && panel.style) {   // position:fixed: δεν κόβεται από το overflow της γραμμής
      panel.style.top = `${Math.round(r.bottom) + 4}px`;
      panel.style.right = `${Math.max(0, Math.round((doc.defaultView?.innerWidth ?? r.right) - r.right))}px`;
    }
    panel.hidden = false;
    koumpi.setAttribute('aria-expanded', 'true');
  };
  koumpi.addEventListener('click', () => (panel.hidden ? anoikse() : klise()));
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') klise(true); });
  koumpi.addEventListener('keydown', e => { if (e.key === 'Escape') klise(true); });
  doc.addEventListener?.('click', e => { if (!panel.contains(e.target) && !koumpi.contains(e.target)) klise(); });
  return { koumpi, panel, anoikse, klise };
}

/**
 * Χτίζει το κέλυφος μέσα στο `riza` (συνήθως ένα <header>), σβήνοντας ό,τι είχε.
 * @param {Element} riza
 * @param {{ selida: 'elegxoi'|'meleti', onoma?: string, ekdosi?: string, logotypo?: string,
 *           logotypoAlt?: string, search?: string|URLSearchParams|object, pdf?: (e: Event) => void,
 *           logariasmos?: { onoma?: string, email?: string, exodos: (e: Event) => void },
 *           omada?: { onoma: string, rolos?: string }[], anoiximoMeletis?: (e: Event) => void }} o
 *   logariasmos: μενού πάνω δεξιά (αρχικά) → όνομα, email, «Αποσύνδεση»· omada: κουμπί «Ομάδα» με αναδυόμενη λίστα.
 *   pdf: αν δοθεί, εμφανίζεται κουμπί «PDF» που την καλεί (η σελίδα αποφασίζει τι εκτυπώνει).
 *   anoiximoMeletis: (σελίδα ελέγχων, απόφαση Γιώργου 21/12) η καρτέλα «Κάτοψη μελέτης» ανοίγει το παράθυρο με τα ακίνητα
 *     ανά κτίριο → όροφο (π.χ. anazitisi().anoixe) αντί να πάει κατευθείαν. Ctrl / ⌘ / Shift / μεσαίο κλικ: ο σύνδεσμος, όπως πριν.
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
    else if (k === 'meleti' && typeof o.anoiximoMeletis === 'function') {
      a.setAttribute('aria-haspopup', 'dialog');
      a.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (e.button ?? 0) !== 0) return;   // νέα καρτέλα / παράθυρο: ο σύνδεσμος
        e.preventDefault();
        o.anoiximoMeletis(e);
      });
    }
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
  let enimerosiLogariasmou = () => {};
  if (Array.isArray(o.omada) && o.omada.length) {
    const b = stoixeio(doc, 'button', 'k-btn k-btn--pykno k-kelyfos-omada', 'Ομάδα');
    b.type = 'button';
    const p = stoixeio(doc, 'ul', 'k-pop k-pop-omada');
    for (const m of o.omada) {
      const li = stoixeio(doc, 'li', null, m.rolos ? `${m.onoma} — ${m.rolos}` : m.onoma);
      p.append(li);
    }
    anadyomeno(doc, 'omada', b, p);
    deksia.append(b, p);
  }
  if (o.logariasmos && typeof o.logariasmos.exodos === 'function') {
    const b = stoixeio(doc, 'button', 'k-kelyfos-logariasmos');
    b.type = 'button';
    b.setAttribute('aria-label', 'Λογαριασμός');
    const p = stoixeio(doc, 'div', 'k-pop k-pop-logariasmos');
    const onomaL = stoixeio(doc, 'strong', 'k-pop-onoma');
    const emailL = stoixeio(doc, 'span', 'k-pop-email');
    const exodos = stoixeio(doc, 'button', 'k-btn k-pop-exodos', 'Αποσύνδεση');
    exodos.type = 'button';
    exodos.addEventListener('click', o.logariasmos.exodos);
    p.append(onomaL, emailL, exodos);
    anadyomeno(doc, 'logariasmos', b, p);
    enimerosiLogariasmou = l => {
      const t = l?.onoma || l?.email || '';
      b.textContent = arxika(t);
      b.setAttribute('aria-label', `Λογαριασμός: ${t}`.trim());
      onomaL.textContent = l?.onoma ?? '';
      emailL.textContent = l?.email ?? '';
      onomaL.hidden = !l?.onoma;
    };
    enimerosiLogariasmou(o.logariasmos);
    deksia.append(b, p);
  }
  riza.append(brand, nav, deksia);

  let search = o.search ?? '';
  const enimerose = (alla = {}) => {
    if ('onoma' in alla) onoma.textContent = alla.onoma ?? '';
    if ('ekdosi' in alla) ekdosi.textContent = alla.ekdosi ?? '';
    if ('search' in alla) search = alla.search ?? '';
    if ('logariasmos' in alla) enimerosiLogariasmou(alla.logariasmos);
    onoma.hidden = !onoma.textContent;
    ekdosi.hidden = !ekdosi.textContent;
    for (const [k, a] of Object.entries(karteles)) a.href = syndesmos(k, search);
  };
  enimerose();
  return { riza, kartela: s => karteles[s] ?? null, enimerose };
}
