// ektyposi.js — αναφορά ελέγχων σε A4 (PDF του κελύφους, απόφαση Γιώργου 21/12): τυπώνεται ό,τι δείχνει τώρα η σελίδα
// (φίλτρα, όροφος, κάτοψη / 3D) με κεφαλίδα (λογότυπο, έργο, ημερομηνία, έκδοση), σύνοψη ευρημάτων ανά έλεγχο και ανά
// σοβαρότητα, και τους πίνακες ευρημάτων. Χωρίς κουμπιά και μενού (ektyposi.css, @media print).
// Το 3D (WebGL) δεν τυπώνεται από μόνο του: πριν από την εκτύπωση μπαίνει στη θέση του εικόνα του (stigmiotypo του viewer).
// Πιάνει και το Ctrl+P (beforeprint / afterprint), όχι μόνο το κουμπί. Καμία καθολική μεταβλητή: όλα από το έγγραφο.

/** Σοβαρότητες με τη σειρά της αναφοράς (ίδια σύμβολα με τη σελίδα: ✗ ! ✓ i –). */
export const SOVAROTITES = Object.freeze([
  Object.freeze({ k: 'fail', etiketa: 'Δεν περνά', symvolo: '✗' }),
  Object.freeze({ k: 'warn', etiketa: 'Προσοχή', symvolo: '!' }),
  Object.freeze({ k: 'ok', etiketa: 'Εντάξει', symvolo: '✓' }),
  Object.freeze({ k: 'info', etiketa: 'Πληροφορία', symvolo: 'i' }),
  Object.freeze({ k: 'na', etiketa: 'Χωρίς στοιχεία', symvolo: '–' }),
]);

/**
 * Σύνοψη: [{onoma, katastaseis: ['ok', 'fail', …]}] → { grammes: [{onoma, metra: {fail, warn, ok, info, na}}], synolo: {…} }.
 * Άγνωστη κατάσταση μετρά ως «na».
 */
export function synopsi(elegxoi) {
  const keno = () => Object.fromEntries(SOVAROTITES.map(s => [s.k, 0]));
  const synolo = keno();
  const grammes = (elegxoi ?? []).map(e => {
    const metra = keno();
    for (const k of e.katastaseis ?? []) {
      const kk = Object.hasOwn(metra, k) ? k : 'na';
      metra[kk]++; synolo[kk]++;
    }
    return { onoma: String(e.onoma ?? ''), metra };
  });
  return { grammes, synolo };
}

/** Οι καταστάσεις από τον πίνακα ελέγχων της σελίδας (#ovt): μία γραμμή ανά έλεγχο, κελιά με κλάση s-ok / s-warn / s-fail / … */
export function synopsiApoPinaka(pinakas) {
  if (!pinakas) return [];
  return [...pinakas.querySelectorAll('tr')].map(tr => {
    const nm = tr.querySelector('.nm');
    if (!nm) return null;
    const katastaseis = [...tr.querySelectorAll('[class*="s-"]')]
      .map(e => (/(?:^|\s)s-(\w+)/.exec(e.className) ?? [])[1]).filter(Boolean);
    return { onoma: nm.textContent.trim(), katastaseis };
  }).filter(Boolean);
}

/** Ημερομηνία της αναφοράς: «21/12/2026 14:05». */
export function imerominia(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function st(doc, tag, klasi, keimeno) {
  const e = doc.createElement(tag);
  if (klasi) e.className = klasi;
  if (keimeno != null) e.textContent = keimeno;
  return e;
}

/**
 * Συνδέει την αναφορά στη σελίδα.
 * @param {Document} doc
 * @param {{ onoma?: string, ekdosi?: string, logotypo?: string, logotypoAlt?: string, titlos?: string,
 *           elegxoi?: () => {onoma: string, katastaseis: string[]}[], kamvas?: HTMLCanvasElement|null,
 *           stigmiotypo?: () => string|null, anoixe?: string[], tora?: () => Date }} o
 *   elegxoi(): οι καταστάσεις τη στιγμή της εκτύπωσης (π.χ. synopsiApoPinaka(#ovt)) · kamvas + stigmiotypo(): το 3D ως εικόνα ·
 *   anoixe: επιλογείς <details> που ανοίγουν για την εκτύπωση (και ξανακλείνουν μετά).
 * @returns {{ typose: () => void, proetoimase: () => Element, katharise: () => void, apodesmeuse: () => void }}
 */
export function ektyposi(doc, o = {}) {
  const win = doc.defaultView;
  let riza = null, eikona = null, anoixtikan = [];

  function proetoimase() {
    katharise();
    riza = st(doc, 'section', 'k-typ');
    riza.setAttribute('aria-hidden', 'true');   // μόνο για το χαρτί· στην οθόνη δεν φαίνεται
    const kefali = st(doc, 'header', 'k-typ-kefali');
    if (o.logotypo) { const img = st(doc, 'img', 'k-typ-logo'); img.src = o.logotypo; img.alt = o.logotypoAlt ?? ''; kefali.append(img); }
    const t = st(doc, 'div', 'k-typ-titloi');
    t.append(st(doc, 'h1', 'k-typ-titlos', o.titlos ?? 'Αναφορά ελέγχων'), st(doc, 'p', 'k-typ-ergo', o.onoma ?? ''));
    const m = st(doc, 'p', 'k-typ-meta', [imerominia(o.tora?.() ?? new Date()), o.ekdosi].filter(Boolean).join(' · '));
    kefali.append(t, m);
    riza.append(kefali);

    const { grammes, synolo } = synopsi(o.elegxoi?.() ?? []);
    if (grammes.length) {
      const tb = st(doc, 'table', 'k-typ-synopsi');
      const cap = st(doc, 'caption', null, 'Σύνοψη ευρημάτων ανά έλεγχο και σοβαρότητα');
      const h = st(doc, 'tr');
      h.append(st(doc, 'th', null, 'Έλεγχος'), ...SOVAROTITES.map(s => { const th = st(doc, 'th', `k-typ-s-${s.k}`, `${s.symvolo} ${s.etiketa}`); return th; }));
      const thead = st(doc, 'thead'); thead.append(h);
      const tbody = st(doc, 'tbody');
      for (const g of [...grammes, { onoma: 'Σύνολο', metra: synolo, olo: true }]) {
        const tr = st(doc, 'tr', g.olo ? 'k-typ-synolo' : null);
        tr.append(st(doc, g.olo ? 'th' : 'td', null, g.onoma), ...SOVAROTITES.map(s => st(doc, 'td', g.metra[s.k] ? `k-typ-s-${s.k}` : null, String(g.metra[s.k]))));
        tbody.append(tr);
      }
      tb.append(cap, thead, tbody);
      riza.append(tb);
    }
    doc.body.prepend(riza);

    // 3D: εικόνα στη θέση του καμβά (το WebGL δεν τυπώνεται)
    const k = o.kamvas;
    if (k?.isConnected && k.offsetParent !== null && typeof o.stigmiotypo === 'function') {
      let url = null;
      try { url = o.stigmiotypo(); } catch (e) { console.warn('Το 3D δεν μπήκε στην αναφορά:', e?.message || e); }
      if (url) { eikona = st(doc, 'img', 'k-typ-3d'); eikona.src = url; eikona.alt = 'Το μοντέλο 3D όπως φαίνεται'; k.after(eikona); }
    }
    anoixtikan = [];
    for (const s of o.anoixe ?? []) for (const d of doc.querySelectorAll(s)) if (!d.open) { d.open = true; anoixtikan.push(d); }
    return riza;
  }
  function katharise() {
    riza?.remove(); eikona?.remove(); riza = eikona = null;
    for (const d of anoixtikan) d.open = false;
    anoixtikan = [];
  }
  const prin = () => proetoimase(), meta = () => katharise();
  win?.addEventListener('beforeprint', prin);
  win?.addEventListener('afterprint', meta);
  return {
    typose() { win?.print(); },   // το beforeprint φτιάχνει την αναφορά, το afterprint τη σβήνει
    proetoimase, katharise,
    apodesmeuse() { win?.removeEventListener('beforeprint', prin); win?.removeEventListener('afterprint', meta); katharise(); },
  };
}
