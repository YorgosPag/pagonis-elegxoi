// ΣΥΓ-04: πλήκτρα του 3D (Autodesk Viewer: Fit to View / Zoom Window · Revit: Temporary Hide / Isolate) και λίστα
// τους με «?». Ένα σημείο για τα πλήκτρα που ΔΕΝ είχαν ήδη δικό τους (το F είναι στο ploigisi.js, το Ctrl+H στο epilogi.js,
// το Tab / Enter / Esc των μερών στο epilogi.js): εδώ μόνο τα νέα, και η λίστα με ΟΛΑ.
//   · Πιάνονται μόνο όσο η εστίαση είναι μέσα στο 3D (canvas ή κουμπιά του), όχι σε πεδίο κειμένου, και ποτέ με Ctrl / Alt / ⌘:
//     έτσι δεν συγκρούονται με τα πλήκτρα του browser (WCAG 2.1.1 / 2.1.4: μονά πλήκτρα μόνο όσο το στοιχείο έχει την εστίαση).
//   · Κάθε πλήκτρο καλεί την ΙΔΙΑ εντολή με το κουμπί του (v3.epilogi / ploigisi / plaisio), όχι δεύτερη υλοποίηση.
//   · Esc = καμία επιλογή, ΜΕΤΑ από όλα τα άλλα Esc (μέρη, ζουμ, ετικέτα, παράθυρο απομόνωσης): μόνο αν κανείς δεν το πήρε
//     (defaultPrevented) και η επιλογή δεν άλλαξε στο μεταξύ. Σε σύνολο / μέρος: πρώτα ένα επίπεδο πίσω (meriPliktro), όπου κι αν
//     είναι η εστίαση μέσα στο 3D (και σε κουμπί του), και μόνο στο εξωτερικό σύνολο καμία επιλογή.
//   · Κρατημένο πλήκτρο (e.repeat): τίποτα, ώστε το Z / «?» να μην αναβοσβήνει.
//   · + / − = ζουμ, και ΧΩΡΙΣ εστίαση στο 3D: τα ίδια πλήκτρα ζουμάρουν ήδη την κάτοψη της σελίδας. Όταν φαίνονται και τα δύο,
//     ζουμάρει το σχέδιο που χρησιμοποιήθηκε τελευταίο. Κρατημένο πλήκτρο: συνεχές ζουμ.
//   · Λίστα ανοιχτή = παράθυρο (WAI-ARIA APG «Dialog (Modal)»): το Esc την κλείνει ΠΡΩΤΟ (capture, πριν από ζουμ / ετικέτα),
//     το Tab μένει μέσα της, και τα Z / H / I / Shift+H δεν αγγίζουν το μοντέλο.
// Ό,τι φτιάχνει, το φτιάχνει με το document του canvas.

/** Τα πλήκτρα του 3D, με τη σειρά της λίστας. energeia = ό,τι κάνει αυτό το module (null: το κάνει άλλο module). */
export const PLIKTRA_3D = Object.freeze([
  { energeia: null, pliktra: 'F', aria: 'F', keimeno: 'Εστίαση: στην επιλογή, ή σε όλα τα ορατά αν δεν υπάρχει επιλογή' },
  { energeia: 'zoom', pliktra: 'Z', aria: 'Z', keimeno: 'Ζουμ σε κουτί: σύρε ορθογώνιο (Esc = ακύρωση)' },
  { energeia: null, pliktra: '+ / −', aria: null, keimeno: 'Ζουμ: πιο κοντά / πιο μακριά (κρατημένο: συνεχές)' },
  { energeia: 'krypse', pliktra: 'H', aria: 'H Control+H', keimeno: 'Κρύψε την επιλογή (και Ctrl+H)' },
  { energeia: 'mono', pliktra: 'I', aria: 'I', keimeno: 'Μόνο αυτό: απομόνωση της επιλογής' },
  { energeia: 'ola', pliktra: 'Shift+H', aria: 'Shift+H', keimeno: 'Δείξε όλα (ό,τι κρύφτηκε)' },
  { energeia: 'kanavos', pliktra: 'G', aria: 'G', keimeno: 'Κάναβος και ετικέτες ορόφων / χώρων: άνοιγμα / κλείσιμο' },
  { energeia: 'kamia', pliktra: 'Esc', aria: 'Escape', keimeno: 'Καμία επιλογή (σε σύνολο: πρώτα ένα επίπεδο πίσω)' },
  { energeia: null, pliktra: 'Tab', aria: 'Tab', keimeno: 'Σε σύνολο: επόμενο μέρος (Shift+Tab: προηγούμενο, Enter: μέσα)' },
  { energeia: null, pliktra: 'Shift + σύρσιμο', aria: null, keimeno: 'Επιλογή με παράθυρο (δεξιά: ολόκληρα μέσα · αριστερά: ό,τι ακουμπά)' },
  { energeia: null, pliktra: 'Ctrl + κλικ', aria: null, keimeno: 'Πρόσθεση στην επιλογή (Alt + κλικ: αφαίρεση)' },
  { energeia: null, pliktra: 'Σύρσιμο', aria: null, keimeno: 'Περιστροφή' },
  { energeia: null, pliktra: 'Δεξί κλικ + σύρσιμο', aria: null, keimeno: 'Μετακίνηση (αφή: δύο δάχτυλα)' },
  { energeia: null, pliktra: 'Ροδέλα', aria: null, keimeno: 'Ζουμ (αφή: τσίμπημα)' },
  { energeia: null, pliktra: 'Κλικ', aria: null, keimeno: 'Επιλογή στοιχείου και πληροφορίες' },
  { energeia: 'voitheia', pliktra: '?', aria: 'Shift+?', keimeno: 'Αυτή η λίστα' },
]);

const PEDIO_KEIMENOU = 'input, textarea, select, [contenteditable=""], [contenteditable=true]';

/**
 * Ποια ενέργεια του module ζητά το πλήκτρο: 'zoom' | 'krypse' | 'mono' | 'ola' | 'kanavos' | 'kamia' | 'voitheia' | null.
 * Με τον κωδικό του πλήκτρου (e.code), ώστε να δουλεύει και με ελληνικό πληκτρολόγιο. Καθαρή λογική.
 */
export function energeiaPliktrou({ key, code = '', shiftKey = false, ctrlKey = false, altKey = false, metaKey = false } = {}) {
  if (ctrlKey || altKey || metaKey) return null;
  if (key === '?') return 'voitheia';
  if (key === 'Escape') return shiftKey ? null : 'kamia';
  const gramma = (kodikas, lat, ell) => code === kodikas || key === lat || key === lat.toUpperCase() || key === ell || key === ell.toUpperCase();
  if (gramma('KeyH', 'h', 'η')) return shiftKey ? 'ola' : 'krypse';
  if (shiftKey) return null;
  if (gramma('KeyZ', 'z', 'ζ')) return 'zoom';
  if (gramma('KeyI', 'i', 'ι')) return 'mono';
  if (gramma('KeyG', 'g', 'γ')) return 'kanavos';   // Grid (ΣΥΓ-05)
  return null;
}

/** Ζουμ με πλήκτρο: 1 (+, =, + αριθμητικού) πιο κοντά, -1 (-, - αριθμητικού) πιο μακριά, 0 τίποτα. Με Ctrl / Alt / ⌘: του browser. */
export function zoomPliktrou({ key, ctrlKey = false, altKey = false, metaKey = false } = {}) {
  if (ctrlKey || altKey || metaKey) return 0;
  if (key === '+' || key === '=') return 1;
  return key === '-' ? -1 : 0;
}

/** Η τιμή του aria-keyshortcuts για ένα κουμπί που κάνει την ενέργεια `energeia` (ή για το F: 'F'). */
export const ariaPliktrou = energeia => PLIKTRA_3D.find(p => p.energeia === energeia)?.aria ?? null;

/**
 * Σύνδεση στον viewer: ctx.canvas μέσα σε ένα δοχείο (parentElement) · ctx.epilogi.api · ctx.plaisio · ctx.ev · ctx.signal.
 * → {voitheia(nai?), katastrofi()}
 */
export function pliktra(ctx) {
  const { canvas, ev, signal } = ctx, goneas = canvas.parentElement, egg = canvas.ownerDocument;
  if (!goneas || !egg) return { voitheia: () => false, katastrofi() {} };
  const api = () => ctx.epilogi?.api;
  let allages = 0;      // μετρητής αλλαγών επιλογής: το Esc καθαρίζει μόνο αν δεν άλλαξε κάτι στο μεταξύ
  let meri = false;     // η επιλογή είναι σύνολο / μέρος: το Esc το χειρίζεται το epilogi.js (ένα επίπεδο πίσω)
  const off = [ev.on('epilogi', p => { allages++; meri = !!p?.meri; })];

  // --- λίστα πλήκτρων («?»)
  const lista = egg.createElement('div');
  lista.className = 'v3-pliktra';
  lista.setAttribute('role', 'dialog');
  lista.setAttribute('aria-modal', 'true');
  lista.setAttribute('aria-label', 'Πλήκτρα του 3D');
  lista.tabIndex = -1;
  lista.hidden = true;
  // ADR-0017: tokens/κλάσεις του koino.css — ίδιο μοτίβο θέμα-ευαίσθητου popover με το ήδη υπάρχον .k-pop/.k-menou-lista
  // (background/color/border/border-radius/box-shadow, όχι σταθερό άσπρο). Δηλωμένες αλλαγές μεγέθους (όχι ακριβώς «ίδιες
  // οπτικές τιμές»): font-size 13px→--fs-sm (14px), το kbd 4px→--r-sm (6px). border-radius 8px→--r-md και το kbd weight/size
  // 600/12px→--fw-semibold/--fs-xs ήταν ήδη ακριβή. Το κουμπί «Κλείσιμο» γίνεται .k-btn (δευτερεύον)/.k-btn--pykno αντί για
  // χειροποίητο στυλ.
  Object.assign(lista.style, {
    position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', zIndex: '5', maxWidth: 'calc(100% - 24px)',
    maxHeight: 'calc(100% - 24px)', overflow: 'auto', padding: '10px 14px', borderRadius: 'var(--r-md)', boxShadow: 'var(--sk-3)',
    background: 'var(--card)', color: 'var(--ink)', border: '1px solid var(--line)', font: 'var(--fw-regular) var(--fs-sm)/1.45 var(--font)',
  });
  const titlos = egg.createElement('div');
  titlos.textContent = 'Πλήκτρα του 3D (όσο το 3D έχει την εστίαση)';
  Object.assign(titlos.style, { fontWeight: 'var(--fw-semibold)', margin: '0 0 6px' });
  const pinakas = egg.createElement('dl');
  Object.assign(pinakas.style, { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '3px 12px', margin: '0' });
  for (const p of PLIKTRA_3D) {
    const dt = egg.createElement('dt'), dd = egg.createElement('dd');
    const kbd = egg.createElement('kbd');
    kbd.textContent = p.pliktra;
    Object.assign(kbd.style, { font: 'var(--fw-semibold) var(--fs-xs)/1 ui-monospace, monospace', padding: '0 5px', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', whiteSpace: 'nowrap' });
    dt.append(kbd); dd.textContent = p.keimeno; dd.style.margin = '0';
    pinakas.append(dt, dd);
  }
  const kleise = egg.createElement('button');
  kleise.type = 'button'; kleise.textContent = 'Κλείσιμο'; kleise.className = 'v3-pliktra-kleise k-btn k-btn--pykno';
  kleise.style.marginTop = '8px';
  kleise.addEventListener('click', e => { e.stopPropagation(); voitheia(false); }, { signal });
  lista.append(titlos, pinakas, kleise);
  goneas.append(lista);

  let prin = null;   // πού ήταν η εστίαση πριν ανοίξει η λίστα
  function voitheia(nai) {
    if (nai === undefined) return !lista.hidden;
    if (!!nai === !lista.hidden) return !!nai;
    if (nai) { prin = egg.activeElement; lista.hidden = false; lista.focus?.(); }
    else {
      const ixe = lista.contains(egg.activeElement);
      lista.hidden = true;
      if (ixe) (prin && goneas.contains(prin) ? prin : canvas).focus?.();
      prin = null;
    }
    ev.emit('voitheiaPliktron', !lista.hidden);
    return !lista.hidden;
  }

  const stoEstiasi = () => {
    const a = egg.activeElement;
    return !!a && goneas.contains(a) && !a.closest?.(PEDIO_KEIMENOU);
  };

  const ENERGEIES = {
    zoom: () => { ctx.plaisio?.zoom?.(!ctx.plaisio.zoom()); return true; },
    krypse: () => !!api()?.krypse?.(),
    mono: () => !!(api()?.monoEnallagi ?? api()?.monoAuto)?.(),
    kanavos: () => { const k = ctx.kanavos?.api; if (!k?.enallagi) return false; k.enallagi(); return true; },
    ola: () => { if (!api()?.deixeOla) return false; api().deixeOla(); return true; },
    voitheia: () => { voitheia(lista.hidden); return true; },
  };

  // --- ζουμ με + / −: ποιο σχέδιο χρησιμοποιήθηκε τελευταίο. Άλλο σχέδιο = svg / canvas έξω από το 3D (όχι εικονίδιο κουμπιού).
  let allo = null;
  const fainetai = x => !!x?.getClientRects?.().length;
  const simeiose = e => {
    const t = e.target;
    if (goneas.contains(t)) { allo = null; return; }
    if (t?.closest?.('button, a, [role=button], [role=menu], dialog, [role=dialog]')) return;
    allo = t?.closest?.('svg, canvas') ?? allo;
  };
  for (const t of ['pointerdown', 'wheel', 'focusin']) egg.addEventListener(t, simeiose, { signal, capture: true, passive: true });

  // Στο capture, ώστε ό,τι ζουμάρει το 3D να μη φτάνει στο + / − της κάτοψης, που ακούει στο document.
  egg.addEventListener('keydown', e => {
    const fora = zoomPliktrou(e), a = egg.activeElement;
    if (!fora || e.defaultPrevented || !lista.hidden || !fainetai(canvas) || fainetai(allo)) return;
    if (a?.closest?.(PEDIO_KEIMENOU) || a?.closest?.('dialog, [role=dialog], [role=menu]')) return;
    if (!ctx.ploigisi?.zoomVima) return;
    ctx.ploigisi.zoomVima(fora);
    e.preventDefault(); e.stopPropagation();
  }, { signal, capture: true });

  // Λίστα ανοιχτή: στο capture του document, ΠΡΙΝ από κάθε άλλο ακροατή (plaisio.js, perasma.js, epilogi.js: όλοι στο bubble).
  egg.addEventListener('keydown', e => {
    if (lista.hidden) return;
    const mesa = lista.contains(egg.activeElement);
    if (!mesa && !stoEstiasi()) return;
    const en = energeiaPliktrou(e);
    if (en === 'kamia' || (en === 'voitheia' && !e.repeat)) { e.preventDefault(); e.stopPropagation(); voitheia(false); return; }
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {   // παγίδα εστίασης: μόνο το «Κλείσιμο» (και η ίδια η λίστα)
      e.preventDefault(); e.stopPropagation(); kleise.focus?.(); return;
    }
    if (mesa) e.stopPropagation();   // παράθυρο: τα πλήκτρα δεν φτάνουν στο 3D (το Enter / Space του κουμπιού μένουν)
  }, { signal, capture: true });

  egg.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || !lista.hidden || !stoEstiasi()) return;
    const en = energeiaPliktrou(e);
    if (!en) return;
    if (en === 'kamia') {
      if (!api()?.trexousa?.()) return;
      const n = allages, mod = { shiftKey: e.shiftKey };
      // μετά από τα άλλα Esc (epilogi.js: μέρη, με setTimeout 0 που μπήκε πριν από αυτό) και μόνο αν κανείς δεν το πήρε:
      // σε σύνολο πρώτα ένα επίπεδο πίσω (αν το epilogi.js δεν το έκανε, π.χ. εστίαση σε κουμπί του 3D), αλλιώς καμία επιλογή
      setTimeout(() => {
        if (e.defaultPrevented || n !== allages) return;
        if (meri && api()?.meriPliktro?.('Escape', mod)) return;
        api()?.katharise?.();
      }, 0);
      return;
    }
    if (ENERGEIES[en]()) e.preventDefault();
  }, { signal });

  return {
    voitheia,
    katastrofi() { off.forEach(f => f?.()); lista.remove(); },
  };
}
