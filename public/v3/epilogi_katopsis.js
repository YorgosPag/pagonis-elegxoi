// ΕΠΙΛ-2D-01 (#221): πολλαπλή επιλογή ΚΑΙ στην κάτοψη 2D, με την ΙΔΙΑ συμπεριφορά με το 3D και με τους μεγάλους
// (AutoCAD, Revit, ArchiCAD — Κ-108):
//   · απλό κλικ = νέα επιλογή· Ctrl+κλικ ή Shift+κλικ = μπαίνει / βγαίνει από την επιλογή (όπως το 3D, epilogi.js)·
//   · παράθυρο (Shift+σύρσιμο): από αριστερά προς δεξιά «window» = μόνο ό,τι είναι ΟΛΟΚΛΗΡΟ μέσα, από δεξιά προς αριστερά
//     «crossing» = ό,τι τέμνει (σύμβαση AutoCAD, logiki.eidosParathyrou)· τρόπος όπως το παράθυρο του 3D (plaisio.js):
//     σκέτο = νέα επιλογή, + Ctrl = προσθήκη, + Alt = αφαίρεση·
//   · Esc = καμία επιλογή (όπως το Esc του 3D, pliktra.js «kamia»)·
//   · μετρητής «3 επιλεγμένα» και υπόδειξη των χειρισμών, γιατί ο χρήστης δεν ήξερε ότι υπάρχει πολλαπλή επιλογή.
// Η επιλογή είναι ΜΙΑ, κοινή με το 3D (ίδια GlobalId, v3.epilogi: apoKatopsi / parathyroKatopsis)· το «+ Θέμα» παίρνει
// όλα τα επιλεγμένα (plaisio_thematos.js, ως ORIA.stoixeia). Η επιλογή ΔΕΝ αλλάζει ποτέ την προβολή (όροφο, τομή, κάμερα).
// Καθαρές συναρτήσεις + ένας μικρός ελεγκτής DOM (epilogiKatopsisUI) που τον συνδέει η σελίδα ελέγχων (ΠΗΓΗ-01).

/** Η υπόδειξη των χειρισμών (tooltip του μετρητή, και κείμενο όταν δεν υπάρχει επιλογή). */
export const YPODEIXI = 'Κλικ: επιλογή · Ctrl/Shift+κλικ: πρόσθεσε ή αφαίρεσε · Shift+σύρσιμο: παράθυρο '
  + '(προς τα δεξιά: όσα είναι ολόκληρα μέσα, προς τα αριστερά: όσα τέμνει) · Esc: καμία επιλογή';

/** Σύντομη υπόδειξη, ορατή όταν δεν υπάρχει επιλογή. */
export const YPODEIXI_SYNTOMI = 'Ctrl+κλικ: πρόσθεσε στην επιλογή';

/** Τρόπος του κλικ (logiki.syndyasmos): Ctrl / Cmd / Shift = εναλλαγή, αλλιώς νέα επιλογή. ΙΔΙΟΣ με το κλικ του 3D. */
export const troposKlik = (e = {}) => (e.ctrlKey || e.metaKey || e.shiftKey ? 'enallagi' : 'nea');

/** Τρόπος του παραθύρου: Ctrl / Cmd = προσθήκη, Alt = αφαίρεση, αλλιώς νέα επιλογή. ΙΔΙΟΣ με το παράθυρο του 3D. */
export const troposParathyrou = (e = {}) => (e.ctrlKey || e.metaKey ? 'prosthesi' : e.altKey ? 'afairesi' : 'nea');

/** Κείμενο του μετρητή: «1 επιλεγμένο», «3 επιλεγμένα», κενό χωρίς επιλογή. */
export function keimenoMetriti(n) {
  n = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  return n === 1 ? '1 επιλεγμένο' : n > 1 ? `${n} επιλεγμένα` : '';
}

const KEIMENO = 'input,textarea,select,[contenteditable=""],[contenteditable="true"]';

/**
 * Πρέπει το Esc να καθαρίσει την επιλογή από την κάτοψη; Μόνο σκέτο Esc (όχι κρατημένο), όχι μέσα σε πεδίο κειμένου,
 * με τον δείκτη ή την εστίαση στην κάτοψη, χωρίς ενεργό εργαλείο (μέτρηση, θέμα: εκείνα ακυρώνονται πρώτα) και με επιλογή.
 */
export function katharizeiEsc(e = {}, { plithos = 0, stinKatopsi = false, ergaleio = false } = {}) {
  if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
  if (e.target?.closest?.(KEIMENO)) return false;
  return !!stinKatopsi && !ergaleio && plithos > 0;
}

/**
 * Ελεγκτής της κάτοψης: μετρητής + υπόδειξη και Esc. Δεν αλλάζει τα κλικ / το παράθυρο της σελίδας: εκείνη παίρνει τους
 * τρόπους από τις troposKlik / troposParathyrou.
 * @param svg το SVG της κάτοψης · goneas πού μπαίνει ο μετρητής (προεπιλογή ο γονέας του svg)
 * @param v3 ο viewer ({on, epilogi: {epilegmena, katharise}}) · energo () => true όσο η κάτοψη δείχνει τη σύνδεση με το 3D
 * @param ergaleio () => true όσο δουλεύει εργαλείο της κάτοψης (μέτρηση, θέμα)
 * @returns {{katastrofi, plithos, stoixeio}} ή κενό αντικείμενο χωρίς svg / v3
 */
export function epilogiKatopsisUI({ svg, goneas = svg?.parentNode, v3, energo = () => true, ergaleio = () => false } = {}) {
  const egg = svg?.ownerDocument;
  if (!svg || !goneas || !egg || !v3?.epilogi) return {};
  const ac = new AbortController(), signal = ac.signal;
  const met = egg.createElement('span');
  met.className = 'k2-epil-plithos';
  met.setAttribute('role', 'status');
  met.setAttribute('aria-live', 'polite');
  met.title = YPODEIXI;
  // ADR-0017: tokens του koino.css. Ο μετρητής μένει σκόπιμα σκούρος ανεξάρτητα από το θέμα της σελίδας, ίδια λογική
  // με το snackbar του 3D (minima_3d.js) και την υπόδειξη (ypodeixi.js) — σταθερά --sea/--on-sea, όχι light-dark().
  // Δηλωμένη αλλαγή: η γωνία 10px γίνεται πλήρες χάπι (--r-pill)· το φόντο ήταν ημιδιάφανο (rgba .78)· γίνεται συμπαγές.
  met.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:5;padding:2px 8px;border-radius:var(--r-pill);'
    + 'font:var(--fw-regular) var(--fs-xs)/18px var(--font);background:var(--sea);color:var(--on-sea);pointer-events:auto;user-select:none';
  goneas.appendChild(met);

  let n = 0, pano = false;
  try { n = v3.epilogi.epilegmena?.().length || 0; } catch { n = 0; }
  const deixe = () => {
    met.hidden = !energo();
    met.textContent = n > 0 ? `${keimenoMetriti(n)} · Esc: καμία` : YPODEIXI_SYNTOMI;
  };
  const off = v3.on?.('epilogi', p => { n = p?.plithos || 0; deixe(); });
  svg.addEventListener('pointerenter', () => { pano = true; }, { signal });
  svg.addEventListener('pointerleave', () => { pano = false; }, { signal });
  // Esc ΜΕΤΑ από τους άλλους ακροατές (setTimeout 0, όπως το 3D) και μόνο αν κανείς δεν το πήρε (defaultPrevented)
  egg.addEventListener('keydown', e => {
    const stinKatopsi = energo() && (pano || svg.contains(egg.activeElement));
    if (!katharizeiEsc(e, { plithos: n, stinKatopsi, ergaleio: ergaleio() })) return;
    setTimeout(() => { if (!e.defaultPrevented && n > 0) v3.epilogi.katharise?.(); }, 0);
  }, { signal });
  deixe();

  return {
    stoixeio: met,
    plithos: () => n,
    /** Ξαναδιαβάζει αν φαίνεται (π.χ. όταν αλλάζει η διάταξη «Κάτοψη» / «Κάτοψη + 3D»). */
    enimerose: deixe,
    katastrofi() { ac.abort(); if (typeof off === 'function') off(); met.remove(); },
  };
}
