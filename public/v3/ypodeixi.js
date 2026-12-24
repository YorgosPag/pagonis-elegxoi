// ΥΠΟΔΕΙΞΗ (tooltip): ΕΝΑ στυλ για την κάτοψη 2D και για το 3D (απόφαση Γιώργου 21/12/2026: «ενοποίησε τα tooltips στο 2D
// και στο 3D, με σκούρο φόντο, λευκά γράμματα και το μικρό μέγεθος της κάτοψης»). Όπως οι μεγάλοι (ACC, Revit, BIMcollab):
// ένα μικρό tooltip σε όλη την εφαρμογή. Σκούρο φόντο (τα χρώματα του 3D), λευκά γράμματα, 12px όπως το εγγενές της κάτοψης,
// μικρό περιθώριο, πλάτος ως 280px με αναδίπλωση· δίπλα στον δείκτη (δεν τον καλύπτει) και πάντα μέσα στο παράθυρο.
// Ο κανόνας CSS ζει ΜΟΝΟ εδώ (CSS_YPODEIXIS): τον βάζει στη σελίδα η valeStylYpodeixis(), μία φορά, όποιος τον χρειαστεί πρώτος
// (perasma.js για το 3D, η σελίδα για την κάτοψη). Το πέρασμα (hover) μένει σε κάθε όψη χωριστά.

export const KLASI_YPODEIXIS = 'v3-ypodeixi';
const ID_STYL = 'v3-ypodeixi-css';
/** Απόσταση από τον δείκτη (px): κάτω δεξιά, όπως τα εγγενή tooltips. */
export const APOSTASI = { dx: 14, dy: 18 };
const AKRI = 4;   // px από την άκρη του παραθύρου

// ADR-0017: tokens του koino.css. Η υπόδειξη μένει σκόπιμα σκούρη ανεξάρτητα από το θέμα της σελίδας (η ίδια η απόφαση
// Γιώργου 21/12/2026 το ζητά ρητά, και είναι η συνήθης πρακτική native tooltips/ACC/Revit/BIMcollab) — γι' αυτό
// --sea/--on-sea (σταθερά), ίδια λογική με το snackbar του 3D (minima_3d.js). Δηλωμένη αλλαγή: border-radius 3px→
// --r-sm (6px)· το φόντο ήταν ημιδιάφανο (rgba .92)· γίνεται συμπαγές.
export const CSS_YPODEIXIS = `.${KLASI_YPODEIXIS}{position:fixed;left:0;top:0;z-index:40;pointer-events:none;box-sizing:border-box;`
  + 'max-width:min(280px,calc(100vw - 8px));padding:2px 6px;border-radius:var(--r-sm);background:var(--sea);color:var(--on-sea);'
  + 'font:var(--fw-regular) var(--fs-xs)/1.35 var(--font);white-space:normal;overflow-wrap:anywhere;text-align:left;'
  + `box-shadow:var(--sk-1)}.${KLASI_YPODEIXIS}[hidden]{display:none}`;

/** Βάζει τον κανόνα CSS στο έγγραφο, μία φορά. true αν υπάρχει (ή μπήκε). */
export function valeStylYpodeixis(doc) {
  if (!doc?.createElement) return false;
  const riza = doc.head || doc.documentElement;
  if (riza?.querySelector?.(`style#${ID_STYL}`)) return true;
  const s = doc.createElement('style');
  s.id = ID_STYL;
  s.textContent = CSS_YPODEIXIS;
  riza?.append?.(s);
  return true;
}

/**
 * Θέση (left, top σε px του παραθύρου) για υπόδειξη μεγέθους {w, h} με τον δείκτη στο {x, y} μέσα σε παράθυρο {vw, vh}.
 * Κάτω δεξιά από τον δείκτη (+dy επιπλέον, π.χ. κάτω από άλλη ετικέτα)· αν δεν χωρά, από την άλλη μεριά του δείκτη·
 * πάντα μέσα στο παράθυρο.
 */
export function thesiYpodeixis({ x, y }, { w, h }, { vw, vh }, { dx = APOSTASI.dx, dy = APOSTASI.dy } = {}) {
  let left = x + dx, top = y + dy;
  if (left + w > vw - AKRI) left = x - dx - w;
  if (top + h > vh - AKRI) top = y - Math.max(6, dy - 10) - h;
  left = Math.max(AKRI, Math.min(left, vw - AKRI - w));
  top = Math.max(AKRI, Math.min(top, vh - AKRI - h));
  return { left: Math.round(left), top: Math.round(top) };
}

/**
 * Μία υπόδειξη: στοιχείο με την κοινή κλάση (και όποιες άλλες δοθούν), μέσα στον goneas (ή στο body).
 * → {stoixeio, deixe(keimeno, x, y, {dy}), metakinise(x, y, {dy}), krypse(), katastrofi()}. x, y = clientX / clientY.
 */
export function ypodeixi(doc, { goneas = null, klaseis = '', rolos = 'tooltip' } = {}) {
  if (!doc?.createElement) return null;
  valeStylYpodeixis(doc);
  const e = doc.createElement('div');
  e.className = [KLASI_YPODEIXIS, klaseis].filter(Boolean).join(' ');
  if (rolos) e.setAttribute('role', rolos);
  e.hidden = true;
  (goneas || doc.body)?.append?.(e);
  const parathyro = () => ({ vw: doc.documentElement?.clientWidth || 1024, vh: doc.documentElement?.clientHeight || 768 });
  function metakinise(x, y, apostasi = {}) {
    const r = e.getBoundingClientRect?.() || { width: 0, height: 0 };
    const t = thesiYpodeixis({ x, y }, { w: r.width, h: r.height }, parathyro(), { ...APOSTASI, ...apostasi });
    e.style.left = `${t.left}px`; e.style.top = `${t.top}px`;
  }
  return {
    stoixeio: e,
    deixe(keimeno, x, y, apostasi) {
      if (!keimeno) { e.hidden = true; return; }
      e.textContent = keimeno; e.hidden = false;
      metakinise(x, y, apostasi);
    },
    metakinise,
    krypse() { e.hidden = true; },
    katastrofi() { e.remove(); },
  };
}
