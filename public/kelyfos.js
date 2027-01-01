// kelyfos.js — κοινό κέλυφος (επάνω γραμμή) για τη σελίδα ελέγχων και τη σελίδα μελέτης (φάσεις 1–2: μενού λογαριασμού και «Ομάδα»).
// Μία γραμμή ≤ 56 px, ίδια σε όλες τις σελίδες: λογότυπο, όνομα έργου, καρτέλες «Έλεγχοι | 3D Κατασκευής | Κάτοψη μελέτης | Σχέδια άδειας | Λεπτομέρειες | Ποσοστά | Στατικά | Προμετρήσεις»
// (η τρέχουσα με aria-current="page"), έκδοση, PDF. Η καρτέλα αντικαθιστά το «ΠΙΣΩ ΣΤΟΥΣ ΕΛΕΓΧΟΥΣ»
// και κρατά στον σύνδεσμο έργο, ακίνητο και όροφο. Το στυλ ζει στο koino.css (ενότητα 4, .k-kelyfos).
// Καμία καθολική μεταβλητή: το έγγραφο βγαίνει από το στοιχείο-ρίζα (ownerDocument).

/**
 * Οι σελίδες, με τη σειρά των καρτελών. `syntomo`: μία λέξη της ετικέτας για στενή οθόνη (koino.css), ώστε να χωρούν όλες·
 * το \u00AD (αόρατο ενωτικό) δείχνει πού σπάει σε δύο σειρές στο κινητό. `spasimo: 'stena'`: μικρή λέξη, σπάει μόνο ως τα 640 px.
 */
export const SELIDES = Object.freeze({
  elegxoi: Object.freeze({ etiketa: 'Έλεγχοι', syntomo: 'Έλεγ\u00ADχοι', spasimo: 'stena', diadromi: '/' }),
  kataskevi: Object.freeze({ etiketa: '3D Κατασκευής', syntomo: 'Κατα\u00ADσκευής', diadromi: '/kataskevi.html' }),
  meleti: Object.freeze({ etiketa: 'Κάτοψη μελέτης', syntomo: 'Κάτο\u00ADψη', spasimo: 'stena', diadromi: '/meleti.html' }),
  sxedia: Object.freeze({ etiketa: 'Σχέδια άδειας', syntomo: 'Σχέ\u00ADδια', spasimo: 'stena', diadromi: '/sxedia.html' }),
  leptomereies: Object.freeze({ etiketa: 'Λεπτομέρειες', syntomo: 'Λεπτο\u00ADμέρειες', diadromi: '/leptomereies.html' }),
  xiliosta: Object.freeze({ etiketa: 'Ποσοστά', syntomo: 'Ποσο\u00ADστά', diadromi: '/xiliosta.html' }),
  statika: Object.freeze({ etiketa: 'Στατικά', syntomo: 'Στα\u00ADτικά', diadromi: '/statika.html' }),
  prometriseis: Object.freeze({ etiketa: 'Προμετρήσεις', syntomo: 'Προμε\u00ADτρήσεις', diadromi: '/prometriseis.html' }),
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

/** Φωτογραφία μέλους: ΜΟΝΟ εικόνα σε data URI (data:image/…) ή https· οτιδήποτε άλλο (javascript:, http:, κενό) → null. */
export function asfalisFoto(foto) {
  if (typeof foto !== 'string') return null;
  const f = foto.trim();
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(f)) return f;
  try { const u = new URL(f); return u.protocol === 'https:' ? u.href : null; } catch { return null; }
}

/** Τηλέφωνο → { href: 'tel:+30…', keimeno: '69x xxx xxxx' } ή null (ψηφία μόνο· ελληνικός αριθμός 10 ψηφίων, με ή χωρίς 30). */
export function tilefono(tel) {
  const d = String(tel ?? '').replace(/\D/g, '').replace(/^(00)?30(?=\d{10}$)/, '');
  if (d.length < 5 || d.length > 15) return null;
  return { href: `tel:+30${d}`, keimeno: d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d };
}

/** Email → 'mailto:…' ή null (απλός έλεγχος μορφής, χωρίς κενά και χωρίς παραμέτρους). */
export function mailto(email) {
  const e = String(email ?? '').trim();
  return /^[^\s@?&#/:]+@[^\s@?&#/:]+\.[^\s@?&#/:]+$/.test(e) ? `mailto:${e}` : null;
}

// ΟΜΑΔΑ-01: «Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας» → αρχικά από το όνομα μόνο (ΝΠ), όχι από πατρώνυμο / ιδιότητα.
export const arxika = onoma => {
  const l = String(onoma ?? '').split('·')[0].replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean);
  return ((l[0]?.[0] ?? '') + (l.length > 1 ? l[l.length - 1][0] : '')).toLocaleUpperCase('el') || '?';
};

/** Κουμπί + αναδυόμενο (Esc ή κλικ έξω το κλείνει και η εστίαση γυρίζει στο κουμπί). Επιστρέφει {koumpi, panel, anoikse, klise}. */
const ANOIXTA = new WeakMap();   // έγγραφο → σύνολο των `klise` των αναδυομένων (ένα ανοιχτό τη φορά)
function anadyomeno(doc, klasi, koumpi, panel, otanAnoigei, otanKleinei) {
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
    otanKleinei?.();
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
    otanAnoigei?.();
  };
  koumpi.addEventListener('click', () => (panel.hidden ? anoikse() : klise()));
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') klise(true); });
  koumpi.addEventListener('keydown', e => { if (e.key === 'Escape') klise(true); });
  doc.addEventListener?.('click', e => { if (!panel.contains(e.target) && !koumpi.contains(e.target)) klise(); });
  return { koumpi, panel, anoikse, klise };
}

/**
 * ΕΙΔΕ-01 «Είδε την έκδοση» (όπως το «Viewed by» του ACC / BIMcollab): με κάθε άνοιγμα του «Ομάδα» ρωτά τον πάροχο
 * (o.episkepseis ή, στη σελίδα ελέγχων, ELEGXOI3D.episkepseis από το fortotis.js — η ίδια γέφυρα με τα themataDb)
 * και γράφει δίπλα σε κάθε μέλος «✓ είδε την 45.22.0 · 21/12 15:10» ή «δεν την έχει δει ακόμα». Χωρίς πάροχο: τίποτα
 * (ούτε η σημείωση). Τίποτα δεν διαβάζεται πριν ανοίξει το αναδυόμενο. Μόνο μέθοδοι DOM.
 */
function eide(doc, o, p, melh) {
  const paroxos = typeof o.episkepseis === 'function' ? o.episkepseis : doc.defaultView?.ELEGXOI3D?.episkepseis;
  if (typeof paroxos !== 'function' || !melh.length) return;
  if (!melh.simeiosi) {
    melh.simeiosi = stoixeio(doc, 'li', 'k-pop-simeiosi', SIMEIOSI_EPISKEPSEON);
    melh.simeiosi.setAttribute('role', 'note');
    p.append(melh.simeiosi);
  }
  Promise.resolve().then(() => paroxos(melh.map(m => m.email))).then(ana => {
    for (const m of melh) {
      const keimeno = ana?.get?.(m.email.toLowerCase());
      if (typeof keimeno !== 'string') continue;
      if (!m.s) { m.s = stoixeio(doc, 'span', 'k-pop-eide'); m.k.append(m.s); }
      m.s.textContent = keimeno;
      m.s.className = keimeno.startsWith('✓') ? 'k-pop-eide k-pop-eide--nai' : 'k-pop-eide';
    }
  }).catch(e => console.warn('«Είδε την έκδοση»: δεν διαβάστηκε', e?.message || e));
}

const SIMEIOSI_XRONOU = 'Η σελίδα καταγράφει πότε μπαίνει κάθε μέλος και πόση ώρα την έχει ανοιχτή μπροστά του (το βλέπει μόνο η ομάδα του έργου).';

/**
 * Χρόνος μελών (ADR-0043): με κάθε άνοιγμα του «Ομάδα» ρωτά τον πάροχο (o.xronos ή ELEGXOI3D.xronos) και γράφει κάτω από κάθε μέλος
 * «τελευταία φορά: σήμερα 14:20 · 35 λεπτά, σύνολο 6 ώρες», και στο τέλος της λίστας ότι η σελίδα καταγράφει είσοδο και χρόνο.
 * Χωρίς πάροχο, ή όσο η βάση αρνείται την ανάγνωση (κανόνες που δεν ανέβηκαν): δεν καταγράφεται και δεν φαίνεται τίποτα.
 */
function xronos(doc, o, p, melh) {
  const paroxos = typeof o.xronos === 'function' ? o.xronos : doc.defaultView?.ELEGXOI3D?.xronos;
  if (typeof paroxos !== 'function' || !melh.length) return;
  Promise.resolve().then(() => paroxos(melh.map(m => m.email))).then(ana => {
    for (const m of melh) {
      const keimeno = ana?.get?.(m.email.toLowerCase());
      if (typeof keimeno !== 'string') continue;
      if (!m.x) { m.x = stoixeio(doc, 'span', 'k-pop-xronos'); m.k.append(m.x); }
      m.x.textContent = keimeno;
    }
    if (melh.simeiosiXronou) return;
    melh.simeiosiXronou = stoixeio(doc, 'li', 'k-pop-simeiosi', SIMEIOSI_XRONOU);
    melh.simeiosiXronou.setAttribute('role', 'note');
    p.append(melh.simeiosiXronou);
  }).catch(e => console.info('Ο χρόνος μελών δεν διαβάστηκε:', e?.message || e));
}

/**
 * ΠΑΡΟΥΣΙΑ-01 «Συνδεδεμένος τώρα» (presence, όπως Google Docs / Teams): όσο είναι ανοιχτό το «Ομάδα» ακούει τον πάροχο
 * (o.parousia ή ELEGXOI3D.parousia από το fortotis.js) και δείχνει πράσινη τελεία δίπλα στο όνομα όποιου είναι μέσα τώρα.
 * Επιστρέφει τη συνάρτηση που σταματά την ακρόαση (στο κλείσιμο). Χωρίς πάροχο: τίποτα. Μόνο μέθοδοι DOM.
 */
function parousia(doc, o, melh) {
  const paroxos = typeof o.parousia === 'function' ? o.parousia : doc.defaultView?.ELEGXOI3D?.parousia;
  if (typeof paroxos !== 'function' || !melh.length) return null;
  const sfalma = e => console.warn('«Συνδεδεμένος τώρα»: δεν διαβάστηκε', e?.message || e);
  try {
    const stamata = paroxos(melh.map(m => m.email), ana => {
      for (const m of melh) {
        const mesa = ana?.get?.(m.email.toLowerCase()) === true;
        if (mesa && !m.t) {
          m.t = stoixeio(doc, 'span', 'k-pop-parousia');
          m.t.setAttribute('role', 'img');
          m.t.setAttribute('aria-label', 'συνδεδεμένος τώρα');
          m.t.title = 'συνδεδεμένος τώρα';
          (m.onoma ?? m.k).append(m.t);   // μέσα στο όνομα: η τελεία ακολουθεί το όνομα, όπως στο Teams
        }
        if (m.t) m.t.hidden = !mesa;
      }
    }, sfalma);
    return typeof stamata === 'function' ? stamata : null;
  } catch (e) { sfalma(e); return null; }
}

/**
 * Χτίζει το κέλυφος μέσα στο `riza` (συνήθως ένα <header>), σβήνοντας ό,τι είχε.
 * @param {Element} riza
 * @param {{ selida: 'elegxoi'|'meleti'|'sxedia'|'leptomereies'|'xiliosta'|'statika', onoma?: string, ekdosi?: string, logotypo?: string,
 *           logotypoAlt?: string, search?: string|URLSearchParams|object, pdf?: (e: Event) => void,
 *           logariasmos?: { onoma?: string, email?: string, exodos: (e: Event) => void },
 *           omada?: { onoma: string, rolos?: string, foto?: string, tel?: string, email?: string }[],
 *           anoiximoMeletis?: (e: Event) => void, episkepseis?: (emails: string[]) => Promise<Map<string, string>>,
 *           parousia?: (emails: string[], otanAllazei: (ana: Map<string, boolean>) => void, sfalma?: (e: any) => void) => () => void }} o
 *   episkepseis: ΕΙΔΕ-01, βλ. eide() πιο πάνω· parousia: ΠΑΡΟΥΣΙΑ-01, βλ. parousia() πιο πάνω·
 *   xronos: (emails) → Promise<Map<email, κείμενο>>, βλ. xronos() πιο πάνω.
 *   logariasmos: μενού πάνω δεξιά (αρχικά) → όνομα, email, «Αποσύνδεση»· omada: κουμπί «Ομάδα» με αναδυόμενη λίστα: ανά μέλος
 *     στρογγυλή φωτογραφία 40 px (foto: data:image/… ή https· αλλιώς τα αρχικά), όνομα, ρόλος, τηλέφωνο (tel:+30…), email
 *     (mailto:). Φωτεινή επιφάνεια με σκούρα γράμματα, όπως τα μενού / popover (Material, Autodesk): είναι μενού, όχι tooltip.
 *   pdf: αν δοθεί, εμφανίζεται κουμπί «PDF» που την καλεί (η σελίδα αποφασίζει τι εκτυπώνει).
 *   anoiximoMeletis: (σελίδα ελέγχων, απόφαση Γιώργου 21/12) η καρτέλα «Κάτοψη μελέτης» ανοίγει το παράθυρο με τα ακίνητα
 *     ανά κτίριο → όροφο (π.χ. anazitisi().anoixe) αντί να πάει κατευθείαν. Ctrl / ⌘ / Shift / μεσαίο κλικ: ο σύνδεσμος, όπως πριν.
 * @returns {{ riza: Element, kartela: (s: string) => HTMLAnchorElement|null, enimerose: (alla: object) => void }}
 *   enimerose({ onoma?, ekdosi?, search? }): π.χ. όταν ο χρήστης αλλάζει όροφο, οι καρτέλες κρατούν τον νέο.
 */
/** ΕΙΔΕ-01: η σημείωση (GDPR, ενημέρωση των μελών) στο κάτω μέρος του «Ομάδα», όταν η σελίδα καταγράφει επισκέψεις. */
export const SIMEIOSI_EPISKEPSEON = 'Καταγράφεται πότε κάθε μέλος άνοιξε κάθε έκδοση (μόνο για την ομάδα του έργου).';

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
    if (s.syntomo) { a.dataset.syntomo = s.syntomo; a.setAttribute('aria-label', s.etiketa); }
    if (s.spasimo) a.dataset.spasimo = s.spasimo;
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
    const melh = [];   // ΕΙΔΕ-01 / ΠΑΡΟΥΣΙΑ-01: { email, k } για τη γραμμή «είδε την έκδοση» και την τελεία «συνδεδεμένος τώρα»
    // τα πλήρη στοιχεία του μέλους, όπως η παλιά λωρίδα «ομάδα έργου». Μόνο μέθοδοι DOM (όχι innerHTML).
    for (const m of o.omada) {
      if (!m?.onoma) continue;
      const li = stoixeio(doc, 'li', 'k-pop-melos');
      const foto = asfalisFoto(m.foto);
      if (foto) {
        const im = stoixeio(doc, 'img', 'k-pop-av');
        im.src = foto; im.alt = ''; im.width = 40; im.height = 40;   // διακοσμητική: το όνομα γράφεται δίπλα
        li.append(im);
      } else {
        const a = stoixeio(doc, 'span', 'k-pop-av k-pop-av--arxika', arxika(m.onoma));
        a.setAttribute('aria-hidden', 'true');
        li.append(a);
      }
      const k = stoixeio(doc, 'span', 'k-pop-melos-k');
      const onomaM = stoixeio(doc, 'strong', 'k-pop-onoma', m.onoma);
      k.append(onomaM);
      if (m.rolos) k.append(stoixeio(doc, 'span', 'k-pop-rolos', m.rolos));
      const t = tilefono(m.tel);
      if (t) { const a = stoixeio(doc, 'a', 'k-pop-tel', t.keimeno); a.href = t.href; k.append(a); }
      const e = mailto(m.email);
      if (e) { const a = stoixeio(doc, 'a', 'k-pop-email', String(m.email).trim()); a.href = e; k.append(a); }
      li.append(k);
      p.append(li);
      if (e) melh.push({ email: String(m.email).trim(), k, onoma: onomaM });
    }
    let stamataParousia = null;
    anadyomeno(doc, 'omada', b, p, () => {
      eide(doc, o, p, melh);
      xronos(doc, o, p, melh);
      stamataParousia?.();
      stamataParousia = parousia(doc, o, melh);
    }, () => { stamataParousia?.(); stamataParousia = null; });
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
