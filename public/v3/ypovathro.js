// 3D-ΟΡΟΦ-04: υπόβαθρο της κάτοψης 2D, όπως το «Underlay» του Revit (Properties → Underlay: Range Base Level /
// Orientation, «halftone» γκρι): αχνή σχεδίαση ΕΝΟΣ γειτονικού ορόφου κάτω από την κάτοψη του τρέχοντος.
//   - Επιλογή «Υπόβαθρο: Κανένα / Από κάτω / Από πάνω» (προεπιλογή Κανένα), θυμάται την επιλογή (localStorage).
//   - Γκρι 25%, λεπτές γραμμές σταθερού πάχους στην οθόνη, χωρίς γέμισμα, χωρίς κλικ, κάτω από όλα (δική του ομάδα <g> πριν
//     από την κάτοψη, ώστε να μην την αγγίζουν τα επίπεδα, η επιλογή και το «Όλο»).
//   - Πηγή: τα ΙΔΙΑ δεδομένα κάτοψης που έχει ήδη η σελίδα (K.floors[f]: base = γραμμές DWG, model = κάτοψη του μοντέλου)·
//     καμία νέα λήψη. Ό,τι γεωμετρία έχει ο όροφος, μπαίνει σε ΕΝΑ path ανά πηγή (λίγοι κόμβοι DOM).
// Χωρίς DOM στη λογική· μόνο το ypovathroUI αγγίζει στοιχεία.

export const EPILOGES_YPOVATHROU = Object.freeze(['kanena', 'kato', 'panw']);
export const KLEIDI_YPOVATHROU = 'pagonis:ypovathro';
export const ETIKETES_YPOVATHROU = Object.freeze({ kanena: 'Κανένα', kato: 'Από κάτω', panw: 'Από πάνω' });

/** CSS του υποβάθρου: αχνό γκρι («halftone»), λεπτό, χωρίς γέμισμα, ποτέ στόχος του δείκτη. */
export const CSS_YPOVATHROU = '.ypovathro{pointer-events:none}'
  + '.ypovathro path{fill:none;stroke:var(--mute,#808080);stroke-opacity:.25;stroke-width:.8;vector-effect:non-scaling-stroke;'
  + 'stroke-linejoin:round;pointer-events:none}';

/** Η αποθηκευμένη επιλογή· ό,τι άκυρο → «Κανένα». */
export function diavaseYpovathro(keimeno) {
  return EPILOGES_YPOVATHROU.includes(keimeno) ? keimeno : 'kanena';
}

/**
 * Ο όροφος του υποβάθρου: ο αμέσως από κάτω ή από πάνω στη σειρά των ορόφων (αριθμητική, όπως τα f της σελίδας)· null για
 * «Κανένα», για άγνωστο όροφο ή όταν δεν υπάρχει γείτονας. Επιστρέφει κείμενο (κλειδί του K.floors).
 */
export function orofosYpovathrou(orofoi, f, epilogi) {
  if (epilogi !== 'kato' && epilogi !== 'panw') return null;
  const seira = [...new Set((orofoi || []).map(String))].sort((a, b) => Number(a) - Number(b) || (a < b ? -1 : a > b ? 1 : 0));
  const i = seira.indexOf(String(f));
  if (i < 0) return null;
  const j = epilogi === 'kato' ? i - 1 : i + 1;
  return j >= 0 && j < seira.length ? seira[j] : null;
}

/** Ποιες επιλογές έχουν γείτονα (για να είναι ανενεργές οι άλλες). */
export function diathesimaYpovathrou(orofoi, f) {
  return { kanena: true, kato: orofosYpovathrou(orofoi, f, 'kato') != null, panw: orofosYpovathrou(orofoi, f, 'panw') != null };
}

/** Ένα path από επίπεδο πίνακα [x0, y0, x1, y1, …] (y προς τα πάνω, όπως το fl της σελίδας)· '' αν έχει < 2 σημεία. */
export function diadromi(s) {
  if (!Array.isArray(s) || s.length < 4) return '';
  let o = 'M' + s[0] + ' ' + (-s[1]);
  for (let i = 2; i + 1 < s.length; i += 2) o += 'L' + s[i] + ' ' + (-s[i + 1]);
  return o;
}

const diadromes = lista => (lista || []).map(x => (x?.s || []).map(diadromi).join('')).join('');

/**
 * Το SVG του υποβάθρου για τα δεδομένα κάτοψης ενός ορόφου ({base, model}): <g class="ypovathro"> με ένα path ανά πηγή·
 * '' όταν δεν υπάρχει τίποτα. `pigi`: 'ola' (προεπιλογή) | 'base' | 'model'.
 */
export function svgYpovathrou(kf, { pigi = 'ola', orofos = '' } = {}) {
  if (!kf) return '';
  const meri = [];
  if (pigi !== 'model') { const d = diadromes(kf.base); if (d) meri.push(`<path data-yp="base" d="${d}"/>`); }
  if (pigi !== 'base') { const d = diadromes(kf.model); if (d) meri.push(`<path data-yp="model" d="${d}"/>`); }
  if (!meri.length) return '';
  return `<g class="ypovathro" data-ypovathro="${String(orofos).replace(/[^\w.-]/g, '')}" aria-hidden="true">${meri.join('')}</g>`;
}

/** Όλο μαζί για τη σελίδα: ποιος όροφος και το SVG του ('' για «Κανένα» ή χωρίς γείτονα). */
export function ypovathroKatopsis({ orofoi, f, epilogi, floors, pigi } = {}) {
  const id = orofosYpovathrou(orofoi, f, epilogi);
  return id == null ? '' : svgYpovathrou(floors?.[id], { pigi, orofos: id });
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Τα κουμπιά ως HTML (ADR-0017: «μία από πολλές» = .k-seg του koino.css, όπως η «Κάτοψη:» δίπλα). */
export function htmlYpovathrou(epilogi, diathesima = { kanena: true, kato: true, panw: true }) {
  return '<span>Υπόβαθρο</span><span class="k-seg">' + EPILOGES_YPOVATHROU.map(e => {
    const off = !diathesima[e];
    const t = e === 'kanena' ? 'Χωρίς υπόβαθρο' : off ? `Δεν υπάρχει όροφος ${e === 'kato' ? 'από κάτω' : 'από πάνω'}`
      : `Αχνά, κάτω από την κάτοψη, ο όροφος ${e === 'kato' ? 'ακριβώς από κάτω' : 'ακριβώς από πάνω'} (όπως το Underlay του Revit)`;
    return `<button type="button" class="k-seg-epilogi" data-yp="${e}" aria-pressed="${e === epilogi}"${off ? ' disabled' : ''} title="${esc(t)}">${ETIKETES_YPOVATHROU[e]}</button>`;
  }).join('') + '</span>';
}

/**
 * Τα κουμπιά μέσα στο `gonios` (π.χ. <div class="fl pk" id="ypovathro" role="group" aria-label="Υπόβαθρο κάτοψης">).
 * Κάθε αλλαγή γράφεται στο localStorage και καλεί `otanAllaxei(epilogi)` (η σελίδα ξανασχεδιάζει το υπόβαθρο).
 * Επιστρέφει { epilogi(), diathesima({kato, panw}), katastrofi() }.
 */
export function ypovathroUI(gonios, { apothiki = globalThis.localStorage, kleidi = KLEIDI_YPOVATHROU, otanAllaxei = () => {} } = {}) {
  let epilogi = diavaseYpovathro((() => { try { return apothiki?.getItem(kleidi); } catch { return null; } })());
  let dia = { kanena: true, kato: true, panw: true };
  const zografise = () => { gonios.innerHTML = htmlYpovathrou(epilogi, dia); };
  const klik = e => {
    const b = e.target?.closest?.('[data-yp]');
    if (!b || b.disabled || b.dataset.yp === epilogi || !EPILOGES_YPOVATHROU.includes(b.dataset.yp)) return;
    epilogi = b.dataset.yp;
    try { apothiki?.setItem(kleidi, epilogi); } catch { /* χωρίς τοπική αποθήκη: μόνο ως το κλείσιμο */ }
    zografise(); gonios.querySelector?.(`[data-yp="${epilogi}"]`)?.focus?.();
    otanAllaxei(epilogi);
  };
  gonios.addEventListener('click', klik);
  zografise();
  return {
    epilogi: () => epilogi,
    /** Ενημέρωση για τον τρέχοντα όροφο (diathesimaYpovathrou)· η επιλογή μένει ίδια, απλώς δεν σχεδιάζει τίποτα. */
    diathesima(d) { dia = { kanena: true, kato: !!d?.kato, panw: !!d?.panw }; zografise(); },
    katastrofi() { gonios.removeEventListener('click', klik); gonios.innerHTML = ''; },
  };
}
