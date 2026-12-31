// Κινητό: στο στενό πλάτος (< ORIO_KINITOU) τα πάνελ πάνω στο 3D ανοίγουν ΕΝΑ τη φορά, ως αδιαφανές φύλλο κάτω
// (Material 3 «Bottom sheets», Apple HIG «Sheets»: ένα φύλλο πάνω από το περιεχόμενο, με σαφές κλείσιμο), από μια γραμμή
// κουμπιών στο κάτω μέρος του 3D. Κλείσιμο με ✕, με το ίδιο κουμπί ή με Esc· όταν ανοίγει ένα, το προηγούμενο κλείνει.
// Πριν, στο κινητό τα πλωτά πάνελ (Επιλογή, Θέματα, Ήλιος / Τομή, Υπόμνημα) φαίνονταν όλα μαζί, ημιδιάφανα, το ένα πάνω στο άλλο.
// Στο φαρδύ πλάτος δεν αλλάζει τίποτα: κάθε κανόνας είναι μέσα στο @media και έξω από αυτό η γραμμή είναι display:none.
// Τα κλειστά πάνελ κρύβονται με visibility (όχι display:none), ώστε τα μηνύματα μέσα τους (MINIMATA) να μένουν ορατά.
// Τα πάνελ αναγνωρίζονται από την κλάση τους (όχι από λίστα στοιχείων): όποιο μπει αργότερα στο 3D, πιάνεται μόνο του.
import { ORIO_KINITOU } from './mitroo_entolon.js';

/** Τα φύλλα, με τη σειρά της γραμμής. sel = η κλάση του πάνελ μέσα στη ρίζα. */
export const FYLLA = Object.freeze([
  Object.freeze({ id: 'epilogi', sel: '.v3-grammi-epilogis', etiketa: 'Επιλογή' }),
  Object.freeze({ id: 'provoli', sel: '.v3-gonia-elegxon', etiketa: 'Προβολή' }),
  Object.freeze({ id: 'themata', sel: '.meleti-v3-themata', etiketa: 'Θέματα' }),
  Object.freeze({ id: 'ypomnima', sel: '.v3-simeia-ypomnima', etiketa: 'Υπόμνημα' }),
]);

/** Μηνύματα μέσα σε φύλλο που μένουν ορατά όσο κανένα φύλλο δεν είναι ανοιχτό (π.χ. σφάλμα φόρτωσης στη γωνία ελέγχων). */
export const MINIMATA = Object.freeze(['.meleti-v3-minima']);
/** Μηνύματα έξω από τα φύλλα: στο στενό πλάτος πάνε κάτω από τις ομάδες κουμπιών πάνω, αριστερά από τον κύβο, και
 *  κρύβονται όσο ένα φύλλο είναι ανοιχτό. Ίδιο μέγεθος γραμμάτων με το μήνυμα κάτω, ώστε στα 320 px να χωρούν και τα δύο. */
export const MINIMATA_PANO = Object.freeze(['.meleti-v3-ekdosi']);
/** Πού πάνε τα MINIMATA_PANO: κάτω από τις δύο ομάδες κουμπιών (top 12 και 44, meleti3d_selida.js), αριστερά από τον κύβο
 *  πλοήγησης (112 + 10 px, kyvos.js). */
export const PANO_PX = 80, DEXIA_PX = 132;
/** Η πραγματική θέση, όσο ψηλές κι αν είναι οι ομάδες (αφή 44 px, αναδίπλωση): τη γράφει το epikalypseis.js. Χωρίς αυτήν: PANO_PX. */
export const PANO_VAR = '--v3-minima-pano';
/** Το περιθώριο δεξιά: όταν τα κουμπιά τελειώνουν κάτω από τον κύβο (10 + 112 px, kyvos.js), το μήνυμα πιάνει όλο το πλάτος
 *  (epikalypseis.js). Χωρίς αυτό: DEXIA_PX. */
export const DEXIA_VAR = '--v3-minima-dexia', AKRI_PX = 8, KATO_KYVOU_PX = 122;

export const KLASI = 'v3-fylla', KLASI_GRAMMIS = 'v3-fylla-grammi', KLASI_PROXY = 'v3-fylla-proxy', ID_STYL = 'v3-fylla-styl';
/** Ύψος της γραμμής κουμπιών (px): στόχος αφής 44 px (WCAG 2.5.5) + περιθώρια και γραμμή. Το φύλλο ακουμπά από πάνω της. */
export const YPSOS_GRAMMIS_PX = 48;
/** Το φύλλο πιάνει ως τόσο από το ύψος του 3D· το υπόλοιπο μένει ορατό. */
export const MEGISTO_YPSOS = '55%';

/** Το media query του στενού πλάτους (ίδιο όριο με το «⋯» του ergaleia_kinitou.js). */
export const mediaStenou = (orio = ORIO_KINITOU) => `(max-width:${orio - 0.02}px)`;

/**
 * Το CSS (καθαρή συνάρτηση, για το τεστ). Τα !important υπάρχουν μόνο εδώ: τα πάνελ έχουν inline θέσεις (position, top,
 * right …) που πρέπει να υποχωρήσουν μόνο στο στενό πλάτος.
 */
export function cssFyllon(fylla = FYLLA, { orio = ORIO_KINITOU, minimata = MINIMATA, minimataPano = MINIMATA_PANO } = {}) {
  const kryfa = fylla.map(f => `.${KLASI}:not([data-fyllo="${f.id}"]) ${f.sel}`).join(',\n');
  const anoixta = fylla.map(f => `.${KLASI}[data-fyllo="${f.id}"] ${f.sel}`).join(',\n');
  return `.${KLASI_GRAMMIS}{display:none}
@media ${mediaStenou(orio)}{
.${KLASI_GRAMMIS}{display:flex;position:absolute;left:0;right:0;bottom:0;z-index:8;gap:4px;padding:1px 4px;box-sizing:border-box;height:${YPSOS_GRAMMIS_PX}px;align-items:stretch;overflow-x:auto;background:var(--card);color:var(--ink);border-top:1px solid var(--line)}
.${KLASI_GRAMMIS} button{flex:1 0 auto;min-width:var(--touch,44px);margin:0}
.${KLASI_GRAMMIS} button[hidden]{display:none}
${kryfa}{visibility:hidden!important}
${minimata.map(m => `.${KLASI}:not([data-fyllo]) ${m}`).join(',')}{visibility:visible!important}
${minimataPano.map(m => `.${KLASI} ${m}`).join(',')}{inset:var(${PANO_VAR},${PANO_PX}px) var(${DEXIA_VAR},${DEXIA_PX}px) auto ${AKRI_PX}px!important;max-width:none!important;font-size:var(--fs-xs);line-height:1.4}
${minimataPano.map(m => `.${KLASI}[data-fyllo] ${m}`).join(',')}{display:none!important}
${anoixta}{position:absolute!important;inset:auto 0 ${YPSOS_GRAMMIS_PX}px 0!important;width:auto!important;max-width:none!important;max-height:${MEGISTO_YPSOS}!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;padding:8px!important;background:var(--card)!important;color:var(--ink)!important;opacity:1!important;z-index:7!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:var(--r-md) var(--r-md) 0 0!important;box-shadow:0 -4px 12px rgba(0,0,0,.25)!important;transform:none!important;pointer-events:auto!important}
body:has(.${KLASI}:not([hidden])) .${KLASI_PROXY}{display:none!important}
}`;
}

/**
 * Συνδέει τα φύλλα στη ρίζα (το πλαίσιο του 3D).
 * @param {Element} riza
 * @param {{fylla?: readonly object[], proxy?: {etiketa: string, stoxos: Element, kleisimo?: Element}[], orio?: number}} [r]
 *   proxy: κουμπιά της σελίδας έξω από τη ρίζα (π.χ. «▤ Πίνακες»): όσο φαίνεται το 3D στο στενό πλάτος κρύβονται και
 *   πατιούνται από τη γραμμή. kleisimo = το κουμπί που κλείνει ό,τι άνοιξαν (π.χ. #tclose): πατιέται όταν ανοίγει φύλλο,
 *   ώστε να μη φαίνονται ποτέ δύο μαζί.
 * @returns {{anoixe(id: string): void, kleise(): void, anoixto(): string|null, katastrofi(): void}}
 */
export function fyllaKinitou(riza, { fylla = FYLLA, proxy = [], orio = ORIO_KINITOU } = {}) {
  const doc = riza?.ownerDocument, win = doc?.defaultView;
  if (!doc?.createElement || !doc.head?.querySelector) return { anoixe() {}, kleise() {}, anoixto: () => null, katastrofi() {} };
  if (!doc.head.querySelector('#' + ID_STYL)) {
    const st = doc.createElement('style');
    st.id = ID_STYL; st.textContent = cssFyllon(fylla, { orio });
    doc.head.append(st);
  }
  riza.classList.add(KLASI);
  const grammi = doc.createElement('div');
  grammi.className = KLASI_GRAMMIS;
  grammi.setAttribute('role', 'toolbar');
  grammi.setAttribute('aria-label', 'Πάνελ της προβολής');
  const koumpia = new Map();
  let tora = null;
  const pano = f => (f ? riza.querySelector(f.sel) : null);
  const koumpi = (keimeno, klasi = 'k-btn') => {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = klasi; b.textContent = keimeno;
    return b;
  };
  for (const f of fylla) {
    const b = koumpi(f.etiketa);
    b.dataset.fyllo = f.id;
    b.setAttribute('aria-expanded', 'false');
    b.hidden = true;
    b.addEventListener('click', () => (tora === f.id ? kleise() : anoixe(f.id)));
    koumpia.set(f.id, b); grammi.append(b);
  }
  const anoixtos = k => !!k && !k.hidden && typeof k.click === 'function';
  const enimeroseProxy = [];
  for (const { etiketa, stoxos, kleisimo } of proxy) {
    if (typeof stoxos?.click !== 'function') continue;
    stoxos.classList.add(KLASI_PROXY);
    const b = koumpi(etiketa);
    b.dataset.proxy = '';
    b.addEventListener('click', () => { if (anoixtos(kleisimo)) { kleisimo.click(); return; } kleise(); stoxos.click(); });   // δεύτερο πάτημα: κλείνει
    if (kleisimo) enimeroseProxy.push(() => b.setAttribute('aria-expanded', String(anoixtos(kleisimo))));
    grammi.append(b);
  }
  const x = koumpi('✕', 'k-btn v3-fylla-kleisimo');
  x.setAttribute('aria-label', 'Κλείσιμο πάνελ'); x.title = 'Κλείσιμο πάνελ (Esc)';
  x.hidden = true;
  x.addEventListener('click', () => { const b = koumpia.get(tora); kleise(); b?.focus?.(); });
  grammi.append(x);
  riza.append(grammi);

  function deixe() {
    for (const f of fylla) {
      const b = koumpia.get(f.id), p = pano(f);
      b.hidden = !p;
      if (p && !p.id) p.id = `v3-fyllo-${f.id}`;
      if (p) b.setAttribute('aria-controls', p.id); else b.removeAttribute('aria-controls');
      b.setAttribute('aria-expanded', String(tora === f.id));
    }
    x.hidden = !tora;
    if (tora) riza.dataset.fyllo = tora; else delete riza.dataset.fyllo;
  }
  function anoixe(id) {
    for (const { kleisimo } of proxy) if (anoixtos(kleisimo)) kleisimo.click();
    tora = pano(fylla.find(f => f.id === id)) ? id : null;
    deixe();
  }
  function kleise() { tora = null; deixe(); }

  // πάνελ που μπαίνουν / φεύγουν αργότερα (θέματα, υπόμνημα, γραμμή επιλογής): η γραμμή δείχνει μόνο όσα υπάρχουν
  const parat = typeof win?.MutationObserver === 'function' ? new win.MutationObserver(() => {
    if (tora && !pano(fylla.find(f => f.id === tora))) tora = null;
    deixe();
  }) : null;
  parat?.observe(riza, { childList: true, subtree: true });
  const paratProxy = parat && enimeroseProxy.length ? new win.MutationObserver(() => enimeroseProxy.forEach(f => f())) : null;
  for (const { kleisimo } of proxy) if (kleisimo?.nodeType) paratProxy?.observe(kleisimo, { attributes: true, attributeFilter: ['hidden'] });
  enimeroseProxy.forEach(f => f());
  const steno = () => !!win?.matchMedia?.(mediaStenou(orio)).matches;
  const ac = new AbortController();
  // Esc κλείνει το φύλλο: μόνο στο στενό πλάτος και μόνο αν κανείς άλλος δεν το χειρίστηκε (π.χ. ανοιχτό μενού)
  doc.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !tora || e.defaultPrevented || !steno()) return;
    const b = koumpia.get(tora);
    e.preventDefault(); kleise(); b?.focus?.();
  }, { signal: ac.signal });
  deixe();
  return {
    anoixe, kleise, anoixto: () => tora,
    katastrofi() {
      ac.abort(); parat?.disconnect(); paratProxy?.disconnect(); grammi.remove(); riza.classList.remove(KLASI); delete riza.dataset.fyllo;
      for (const { stoxos } of proxy) stoxos?.classList?.remove(KLASI_PROXY);
    },
  };
}
