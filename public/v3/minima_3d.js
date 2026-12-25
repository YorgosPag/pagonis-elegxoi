// ΜΗΝ-ΑΠΟΜ-01 (#525): ενημερωτικό μήνυμα πάνω στο 3D που ΣΒΗΝΕΙ ΜΟΝΟ ΤΟΥ (Material Design «snackbar», Autodesk viewer toasts).
//   · Σβήνει σε ~4 δευτερόλεπτα, ή νωρίτερα στην επόμενη ενέργεια: πάτημα (κλικ / άγγιγμα) μέσα στο 3D ή νέα επιλογή.
//   · role="status" + aria-live="polite": ο αναγνώστης οθόνης το διαβάζει χωρίς να κλέβει την εστίαση (WCAG 4.1.3).
//   · Δεν πιάνει τον δείκτη (pointer-events: none): ποτέ δεν κρύβει ή μπλοκάρει το 3D από κάτω.
// Πριν, η σελίδα έδειχνε το «Διάλεξε πρώτα στοιχείο…» σε δικό της #v3msg που καθάριζε μόνο με αλλαγή προβολής, άρα έμενε
// στη μέση του 3D και ΜΕΤΑ την επιλογή. Τώρα ο viewer έχει ΕΝΑ μήνυμα με κύκλο ζωής, ίδιο σε κάθε σελίδα (v3.minima).
// Όρος v3: τίποτα καθολικό· το document βγαίνει από τον γονέα, οι χρονοδιακόπτες δίνονται (για τα τεστ).

/** Προεπιλογές του μηνύματος· αλλάζουν ανά κλήση με τις επιλογές του minima3d (ίδια ονόματα).
 *  xronos = πόσο μένει ένα μήνυμα (ms), αν δεν το σβήσει νωρίτερα μια ενέργεια. */
export const PROEPILOGES_MINIMATOS = Object.freeze({ xronos: 4000 });
export const XRONOS_MINIMATOS = PROEPILOGES_MINIMATOS.xronos;
/** Το μήνυμα όταν μια εντολή θέλει επιλογή και δεν υπάρχει (Απομόνωση). */
export const MINIMA_XORIS_EPILOGI = 'Διάλεξε πρώτα στοιχείο στο 3D ή στο δέντρο.';
export const MINIMA_XORIS_GEOMETRIAS = 'Η επιλογή δεν έχει γεωμετρία σε αυτή την προβολή.';

/**
 * Μήνυμα του 3D μέσα στο `goneas` (το πλαίσιο του canvas).
 * epiloges: {ev (γεγονότα του viewer: νέα επιλογή → σβήνει), signal (AbortSignal: τέλος), xronos (ms),
 *   xronometra: {setTimeout, clearTimeout} (προεπιλογή του παραθύρου)}.
 * → {deixe(keimeno, {xronos}?), krypse(), orato(), keimeno(), stoixeio, katastrofi()}
 */
export function minima3d(goneas, { ev = null, signal = null, xronos = XRONOS_MINIMATOS, xronometra = null } = {}) {
  const egg = goneas?.ownerDocument;
  const win = egg?.defaultView || globalThis;
  const xr = xronometra || { setTimeout: (f, t) => win.setTimeout(f, t), clearTimeout: x => win.clearTimeout(x) };
  if (!egg?.createElement) return { deixe() {}, krypse() {}, orato: () => false, keimeno: () => '', stoixeio: null, katastrofi() {} };

  const div = egg.createElement('div');
  div.className = 'v3-minima';
  div.setAttribute('role', 'status');
  div.setAttribute('aria-live', 'polite');
  div.hidden = true;
  // ADR-0017: tokens του koino.css. Το snackbar μένει σκόπιμα σκούρο ανεξάρτητα από το θέμα της σελίδας (Material Design
  // convention, το ίδιο ισχύει ήδη για το --sea/--on-sea του πάνω κελύφους) — γι' αυτό --sea/--on-sea (σταθερά), όχι
  // light-dark() tokens. Δηλωμένη αλλαγή: το φόντο ήταν ημιδιάφανο (rgba .9)· γίνεται συμπαγές, σαν το κέλυφος.
  Object.assign(div.style, {
    position: 'absolute', left: '50%', bottom: '48px', transform: 'translateX(-50%)', zIndex: '4', maxWidth: 'calc(100% - 40px)',
    padding: '8px 14px', borderRadius: 'var(--r-sm)', background: 'var(--sea)', color: 'var(--on-sea)', font: 'var(--fw-regular) var(--fs-sm)/1.35 var(--font)',
    textAlign: 'center', pointerEvents: 'none', boxShadow: 'var(--sk-2)',
  });
  goneas.append(div);

  let xronometro = null;
  const stamata = () => { if (xronometro != null) xr.clearTimeout(xronometro); xronometro = null; };
  function krypse() {
    stamata();
    if (div.hidden) return false;
    div.hidden = true; div.textContent = '';
    return true;
  }
  function deixe(keimeno, { xronos: t = xronos } = {}) {
    const k = String(keimeno ?? '').trim();
    if (!k) return krypse();
    stamata();
    div.textContent = k; div.hidden = false;
    if (t > 0) xronometro = xr.setTimeout(() => { xronometro = null; krypse(); }, t);
    return true;
  }

  // η επόμενη ενέργεια το σβήνει: πάτημα μέσα στο 3D (capture: πριν το φάει κάποιο εργαλείο) ή νέα επιλογή
  const ak = new AbortController();
  signal?.addEventListener?.('abort', () => ak.abort(), { once: true });
  goneas.addEventListener?.('pointerdown', () => krypse(), { capture: true, signal: ak.signal });
  const off = ev?.on?.('epilogi', p => { if (p) krypse(); });

  return {
    deixe, krypse,
    orato: () => !div.hidden,
    keimeno: () => (div.hidden ? '' : div.textContent),
    stoixeio: div,
    katastrofi() { stamata(); ak.abort(); off?.(); div.remove?.(); },
  };
}
