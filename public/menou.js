// menou.js — κοινό αναδυόμενο μενού (dropdown) για τις σελίδες (#112 σημεία 2–3, απόφαση Γιώργου 21/12: «Εμφάνιση», «Όροφοι»,
// «Τομή» σε μενού όπου οι επιλογές είναι πολλές· τα segmented μένουν για 2–3 επιλογές). Στυλ στο koino.css (ενότητα 6, .k-menou).
// Πρότυπο: WAI-ARIA Authoring Practices «Menu Button» (role=menu + menuitemradio) και, όταν μέσα υπάρχουν πεδία
// (π.χ. ύψος τομής), «Disclosure» (role=group, χωρίς βελάκια: το Tab κινείται κανονικά).
//
// ΔΕΝ ξαναφτιάχνει τα κουμπιά της σελίδας: τυλίγει την ΥΠΑΡΧΟΥΣΑ ομάδα (ίδια id, data-*, χειρισμοί). Το «επιλεγμένο» το
// διαβάζει από το aria-pressed που ήδη γράφει η σελίδα και το καθρεφτίζει σε aria-checked + στην ετικέτα του κουμπιού.
// Καμία καθολική μεταβλητή: το έγγραφο βγαίνει από το ownerDocument.

const ANOIXTA = new WeakMap();   // έγγραφο → σύνολο των `klise` (ένα ανοιχτό μενού τη φορά)
let aa = 0;

/** Το κείμενο της επιλογής για την ετικέτα: χωρίς <kbd> και κουκκίδες κατάστασης (π.χ. «1ος <kbd>1</kbd>» → «1ος»). */
export function keimenoEpilogis(koumpi) {
  if (!koumpi) return '';
  const k = koumpi.cloneNode(true);
  for (const e of k.querySelectorAll?.('kbd, .dot, .dn, [aria-hidden="true"]') ?? []) e.remove();
  return String(k.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Επόμενος δείκτης με βελάκια / Home / End, κυκλικά, πηδώντας τα ανενεργά. null για άλλο πλήκτρο. */
export function epomenos(pliktro, trexon, energa) {
  const n = energa.length;
  if (!n || !energa.some(Boolean)) return null;
  const vres = (apo, vima) => { for (let i = 1; i <= n; i++) { const j = (((apo + vima * i) % n) + n) % n; if (energa[j]) return j; } return null; };
  if (pliktro === 'ArrowDown') return vres(trexon, 1);
  if (pliktro === 'ArrowUp') return vres(trexon < 0 ? 0 : trexon, -1);
  if (pliktro === 'Home') return vres(-1, 1);
  if (pliktro === 'End') return vres(0, -1);
  return null;
}

const PERITHORIO = 4;   // px ανάμεσα στη λίστα και στην άκρη του πλαισίου

/**
 * Κρατά την ανοιχτή λίστα μέσα στο πλαίσιό της (ο κοντινότερος πρόγονος που κόβει ή κυλά, και το παράθυρο): την τραβά αριστερά όσο
 * βγαίνει δεξιά, και τη στενεύει όταν δεν χωρά ολόκληρη. Αλλιώς κόβεται, και το πλαίσιο κυλά πλάγια κάτω από τον δείκτη.
 */
function xoresi(lista, koumpi) {
  const win = lista.ownerDocument.defaultView;
  if (!win?.getComputedStyle || !lista.getBoundingClientRect || lista.hidden) return;
  let p = koumpi.parentElement;
  while (p && win.getComputedStyle(p).overflowX === 'visible') p = p.parentElement;
  const k = p?.getBoundingClientRect(), platosSelidas = lista.ownerDocument.documentElement.clientWidth;
  const arist = Math.max(0, k?.left ?? 0) + PERITHORIO, dexia = Math.min(platosSelidas, k?.right ?? platosSelidas) - PERITHORIO;
  Object.assign(lista.style, { left: '', maxWidth: '', minWidth: '', width: 'max-content' });
  let r = lista.getBoundingClientRect();
  if (r.width > dexia - arist) {
    Object.assign(lista.style, { minWidth: '0', maxWidth: `${Math.max(0, dexia - arist)}px` });
    r = lista.getBoundingClientRect();
  }
  if (r.right > dexia) lista.style.left = `${Math.max(arist - r.left, dexia - r.right)}px`;
}

/**
 * Κάνει την ομάδα `lista` αναδυόμενο μενού που ανοίγει από το `koumpi`.
 * @param {HTMLButtonElement} koumpi  το κουμπί που ανοίγει (μπαίνει aria-haspopup / aria-expanded / aria-controls)
 * @param {HTMLElement} lista         η υπάρχουσα ομάδα της σελίδας (π.χ. #v3emf)· τα <button> της = οι επιλογές
 * @param {{ etiketa?: string, pedia?: boolean }} [o]
 *   etiketa: το σταθερό μέρος της ετικέτας («Εμφάνιση» ⇒ «Εμφάνιση: Σκίαση ▾»)·
 *   pedia: true όταν μέσα υπάρχουν πεδία (τομή με ύψος): role=group, μένει ανοιχτό μετά την επιλογή, χωρίς βελάκια.
 * @returns {{ anoikse: (estiasi?: boolean) => void, klise: (epistrofi?: boolean) => void, anoixto: () => boolean,
 *             enimerose: () => void, apodesmeuse: () => void }}
 */
export function menou(koumpi, lista, o = {}) {
  const doc = koumpi?.ownerDocument;
  if (!doc || !lista) throw new Error('menou: χρειάζεται κουμπί και λίστα μέσα σε έγγραφο');
  const pedia = !!o.pedia, ac = new AbortController(), signal = ac.signal;
  if (!lista.id) lista.id = `k-menou-${++aa}`;
  lista.classList.add('k-menou-lista');
  lista.hidden = true;
  koumpi.classList.add('k-menou-koumpi');
  koumpi.type = 'button';
  koumpi.setAttribute('aria-haspopup', pedia ? 'true' : 'menu');
  koumpi.setAttribute('aria-expanded', 'false');
  koumpi.setAttribute('aria-controls', lista.id);
  if (!pedia) lista.setAttribute('role', 'menu');
  else lista.setAttribute('role', 'group');
  if (o.etiketa && !lista.getAttribute('aria-label')) lista.setAttribute('aria-label', o.etiketa);

  const epiloges = () => [...lista.querySelectorAll('button')];
  function enimerose() {
    const ola = epiloges();
    let epil = null;
    for (const b of ola) {
      const nai = b.getAttribute('aria-pressed') === 'true';
      if (!pedia) {
        b.setAttribute('role', 'menuitemradio');
        b.setAttribute('aria-checked', String(nai));
        b.tabIndex = -1;
      }
      if (nai && !epil) epil = b;
    }
    const t = keimenoEpilogis(epil);
    koumpi.textContent = `${o.etiketa ?? ''}${o.etiketa && t ? ': ' : ''}${t}`;
    const v = doc.createElement('span');
    v.className = 'k-menou-velos'; v.setAttribute('aria-hidden', 'true'); v.textContent = '▾';
    koumpi.append(v);
  }

  const anoixto = () => !lista.hidden;
  function klise(epistrofi = false) {
    if (lista.hidden) return;
    lista.hidden = true;
    koumpi.setAttribute('aria-expanded', 'false');
    if (epistrofi) koumpi.focus?.();
  }
  function anoikse(estiasi = false) {
    for (const alla of ANOIXTA.get(doc)) if (alla !== klise) alla();
    lista.hidden = false;
    xoresi(lista, koumpi);
    koumpi.setAttribute('aria-expanded', 'true');
    if (estiasi && !pedia) {
      const ola = epiloges(), i = ola.findIndex(b => b.getAttribute('aria-pressed') === 'true' && !b.disabled);
      (ola[i >= 0 ? i : ola.findIndex(b => !b.disabled)] ?? ola[0])?.focus?.();
    }
  }
  // το περιεχόμενο αλλάζει πλάτος όσο είναι ανοιχτή (πεδία και μηνύματα που εμφανίζονται μετά την επιλογή)
  const win = doc.defaultView, ro = win?.ResizeObserver ? new win.ResizeObserver(() => xoresi(lista, koumpi)) : null;
  ro?.observe(lista);
  win?.addEventListener?.('resize', () => xoresi(lista, koumpi), { signal });
  if (!ANOIXTA.has(doc)) ANOIXTA.set(doc, new Set());
  ANOIXTA.get(doc).add(klise);

  koumpi.addEventListener('click', () => (anoixto() ? klise() : anoikse(false)), { signal });
  koumpi.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || ((e.key === 'Enter' || e.key === ' ') && !anoixto())) {
      e.preventDefault(); anoikse(true);
    } else if (e.key === 'Escape' && anoixto()) {
      // ανοιχτό μενού: το Esc κλείνει μόνο αυτό (WAI-ARIA APG, Menu Button)· κλειστό: περνά στον γονέα (π.χ. «⋯» του κινητού, #748)
      e.preventDefault(); e.stopPropagation(); klise(true);
    }
  }, { signal });
  lista.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); klise(true); return; }
    if (e.key === 'Tab') { klise(false); return; }
    if (pedia) return;
    const ola = epiloges(), j = epomenos(e.key, ola.indexOf(doc.activeElement), ola.map(b => !b.disabled));
    if (j !== null) { e.preventDefault(); ola[j].focus?.(); }
  }, { signal });
  // επιλογή: ο χειρισμός της σελίδας τρέχει πρώτος (στη φάση bubble της λίστας)· μετά κλείνει (όχι όταν έχει πεδία)
  lista.addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (!b || !lista.contains(b) || b.disabled) return;
    queueMicrotask(() => { enimerose(); if (!pedia) klise(true); });
  }, { signal });
  doc.addEventListener('click', e => { if (!lista.contains(e.target) && !koumpi.contains(e.target)) klise(); }, { signal });
  // η σελίδα αλλάζει το aria-pressed και αλλιώς (πλήκτρα, URL, συγχρονισμός 3D) ⇒ ίδια ετικέτα πάντα
  const MO = doc.defaultView?.MutationObserver;
  const mo = MO ? new MO(() => enimerose()) : null;
  mo?.observe(lista, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'disabled'], childList: true });

  enimerose();
  return {
    anoikse, klise, anoixto, enimerose,
    apodesmeuse() { ac.abort(); mo?.disconnect(); ro?.disconnect(); ANOIXTA.get(doc)?.delete(klise); },
  };
}
