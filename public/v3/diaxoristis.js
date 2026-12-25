// ΚΑΤ-ΔΙΑΧ-01 (#330): διαχωριστής που σέρνεται ανάμεσα στην κάτοψη 2D και στο 3D, μόνο στην προβολή «Κάτοψη + 3D».
// Όπως οι διαιρεμένες όψεις του Revit / ArchiCAD και τα πάνελ του VS Code· προσβασιμότητα κατά το WAI-ARIA APG «Window Splitter»
// (role="separator", aria-valuenow, βέλη, Home / End). Pointer events (ποντίκι + αφή), ένα καρέ ανά requestAnimationFrame,
// διπλό κλικ = 50/50, ο λόγος θυμάται στο localStorage. Καθαρή λογική + σύνδεση σε στοιχεία που δίνει η σελίδα (χωρίς global):
// τη συνδέει η πηγή ΕΛΕΓΧΟΙ.html. Η διάταξη αλλάζει μόνο με τη μεταβλητή CSS `--diax-a` στο .pw και με το CSS του module, που
// ισχύει μόνο στο `.prov-dipla` και σε φαρδιά οθόνη: οι προβολές «Κάτοψη» και «3D» και η στοίβαξη σε στενή οθόνη μένουν ίδιες.

export const KLEIDI = 'pagonis.diaxoristis.katopsi3d';
/**
 * Σχεδιαστικές τιμές του διαχωριστή (ΠΑΡ-01): παράμετροι με προεπιλογή, ως μερίδιο της κάτοψης στο διαθέσιμο πλάτος.
 * Το syndeseDiaxoristi τις δέχεται ως `r.parametroi`· οι παλιές σταθερές (ELAXISTO, MEGISTO, ARXIKO, VIMA) μένουν ως οι
 * προεπιλογές τους. Το μέγιστο είναι πάντα 1 − ελάχιστο (συμμετρικά όρια για τα δύο πάνελ).
 */
export const PROEPILOGES_DIAXORISTI = Object.freeze({
  elaxisto: 0.2,   // το στενότερο που γίνεται ένα από τα δύο πάνελ
  arxiko: 0.5,     // μισό-μισό (και διπλό κλικ / Enter)
  vima: 0.05,      // ανά πάτημα βέλους
});
export const ELAXISTO = PROEPILOGES_DIAXORISTI.elaxisto;
export const MEGISTO = 1 - ELAXISTO;
export const ARXIKO = PROEPILOGES_DIAXORISTI.arxiko;
export const VIMA = PROEPILOGES_DIAXORISTI.vima;
export const METAVLITI = '--diax-a';

const ar = r => Math.round(r * 1000) / 1000;

/** Λόγος (πλάτος κάτοψης / διαθέσιμο) μέσα στα όρια· μη αριθμός = η αρχική τιμή (50/50). P = οι παράμετροι. */
export function periorise(r, P = PROEPILOGES_DIAXORISTI) {
  const v = Number(r);
  if (!Number.isFinite(v)) return P.arxiko;
  return ar(Math.min(1 - P.elaxisto, Math.max(P.elaxisto, v)));
}

/**
 * Θέση του δείκτη → λόγος. a, d = getBoundingClientRect() του αριστερού (κάτοψη) και του δεξιού (3D) πάνελ.
 * Διαθέσιμο = ό,τι μοιράζουν τα δύο πάνελ (χωρίς τη λαβή και τα κενά ανάμεσα), όπως το flex-grow του CSS.
 */
export function apoThesi(x, a, d, P = PROEPILOGES_DIAXORISTI) {
  const kena = Math.max(0, d.left - a.right);
  const diathesimo = d.right - a.left - kena;
  if (!(diathesimo > 0)) return P.arxiko;
  return periorise((x - a.left - kena / 2) / diathesimo, P);
}

/** Πλήκτρο → νέος λόγος, ή null αν το πλήκτρο δεν αφορά τον διαχωριστή (κατακόρυφη λαβή: ←/↓ μικραίνει την κάτοψη). */
export function apoPliktro(r, key, vima = VIMA, P = PROEPILOGES_DIAXORISTI) {
  switch (key) {
    case 'ArrowLeft': case 'ArrowDown': return periorise(r - vima, P);
    case 'ArrowRight': case 'ArrowUp': return periorise(r + vima, P);
    case 'Home': return P.elaxisto;
    case 'End': return 1 - P.elaxisto;
    case 'Enter': return P.arxiko;   // όπως το διπλό κλικ
    default: return null;
  }
}

/** Αποθηκευμένος λόγος (χαλασμένη / άδεια τιμή ή χωρίς αποθήκη = 50/50). */
export function diavase(apothiki, P = PROEPILOGES_DIAXORISTI) {
  try {
    const t = apothiki?.getItem(KLEIDI);
    return t == null ? P.arxiko : periorise(parseFloat(t), P);
  } catch { return P.arxiko; }
}

export function apothikeyse(apothiki, r, P = PROEPILOGES_DIAXORISTI) {
  try { apothiki?.setItem(KLEIDI, String(periorise(r, P))); } catch { /* ιδιωτική περιήγηση / γεμάτη αποθήκη: μόνο για αυτή τη συνεδρία */ }
}

/** Τιμή ARIA (ακέραιο ποσοστό του πλάτους της κάτοψης). */
export const aria = (r, P = PROEPILOGES_DIAXORISTI) => Math.round(periorise(r, P) * 100);

/**
 * CSS του διαχωριστή. Μόνο στο `.prov-dipla` και πάνω από 980px (κάτω από εκεί η σελίδα στοιβάζει τα πάνελ).
 * flex-grow με βάση 0: τα δύο πάνελ μοιράζουν ό,τι μένει μετά το μενού «Επίπεδα», τη λαβή και τα κενά.
 */
export const CSS = `.diax{display:none}
@media (min-width:981px){
.prov-dipla .pw>.plate.k2{flex:var(${METAVLITI},${ARXIKO}) 1 0;min-width:0}
.prov-dipla .pw>.plate.v3p{flex:calc(1 - var(${METAVLITI},${ARXIKO})) 1 0;min-width:0}
.prov-dipla .pw>.diax{display:block;flex:0 0 6px;align-self:stretch;margin:0 -5px;position:relative;cursor:col-resize;touch-action:none;z-index:2;outline:none}
.prov-dipla .pw>.diax::after{content:"";position:absolute;top:0;bottom:0;left:2px;width:2px;border-radius:var(--r-sm);background:transparent;transition:background .12s}
.prov-dipla .pw>.diax:hover::after,.prov-dipla .pw>.diax:focus-visible::after,.prov-dipla .pw>.diax.syrsimo::after{background:var(--ink)}
}
body.diax-syrsimo{cursor:col-resize;user-select:none}
body.diax-syrsimo iframe,body.diax-syrsimo canvas,body.diax-syrsimo svg{pointer-events:none}`;

/**
 * Σύνδεση στη σελίδα. pw = το .pw (flex), aristero = .plate.k2 (κάτοψη), dexi = .plate.v3p (3D).
 * r.energo() → true μόνο στην «Κάτοψη + 3D» · r.megethos() = υπάρχον resize της μηχανής 3D (μία φορά ανά καρέ)
 * r.apothiki = η αποθήκη της σελίδας (ή null) · r.raf = requestAnimationFrame (για τα τεστ)
 * r.parametroi = αλλαγές στις PROEPILOGES_DIAXORISTI (ελάχιστο, αρχικό, βήμα).
 * Επιστρέφει { lavi, timi(), orise(r), katastrofi() }.
 */
export function syndeseDiaxoristi(pw, aristero, dexi, r = {}) {
  const doc = pw.ownerDocument;   // κανένα καθολικό της σελίδας (ΟΡΟΣ του πακέτου v3)
  const energo = r.energo || (() => true);
  const megethos = r.megethos || (() => {});
  const apothiki = r.apothiki || null;   // την αποθήκη τη δίνει η σελίδα (localStorage)· χωρίς αυτή, μόνο για τη συνεδρία
  const raf = r.raf || (f => (globalThis.requestAnimationFrame ? requestAnimationFrame(f) : setTimeout(f, 16)));
  const P = { ...PROEPILOGES_DIAXORISTI, ...r.parametroi };

  const lavi = doc.createElement('div');
  lavi.className = 'diax';
  lavi.setAttribute('role', 'separator');
  lavi.setAttribute('aria-orientation', 'vertical');
  lavi.setAttribute('aria-label', 'Πλάτος κάτοψης / 3D');
  lavi.setAttribute('aria-valuemin', String(aria(P.elaxisto, P)));
  lavi.setAttribute('aria-valuemax', String(aria(1 - P.elaxisto, P)));
  lavi.setAttribute('tabindex', '0');
  lavi.title = 'Σύρετε για να αλλάξει το πλάτος κάτοψης / 3D · διπλό κλικ = μισό-μισό · βέλη ±5%';
  pw.insertBefore(lavi, dexi);

  let r0 = diavase(apothiki, P), ekkremei = null, kare = false, syrsimo = null;

  function efarmose(v) {
    r0 = periorise(v, P);
    pw.style.setProperty(METAVLITI, String(r0));
    lavi.setAttribute('aria-valuenow', String(aria(r0, P)));
    lavi.setAttribute('aria-valuetext', `Κάτοψη ${aria(r0, P)}% · 3D ${100 - aria(r0, P)}%`);
  }
  function zita(v) {   // ένα καρέ: πολλές κινήσεις του δείκτη → μία αλλαγή διάταξης + ένα megethos
    ekkremei = v;
    if (kare) return;
    kare = true;
    raf(() => {
      kare = false;
      if (ekkremei == null) return;
      const t = ekkremei; ekkremei = null;
      efarmose(t);
      try { megethos(r0); } catch (e) { console.error('Διαχωριστής:', e); }
    });
  }
  const oriste = v => { zita(v); apothikeyse(apothiki, periorise(v, P), P); };

  const onDown = e => {
    if (!energo() || (e.button != null && e.button !== 0)) return;
    e.preventDefault();
    syrsimo = { id: e.pointerId, a: aristero.getBoundingClientRect(), d: dexi.getBoundingClientRect() };
    try { lavi.setPointerCapture?.(e.pointerId); } catch { /* χωρίς capture: ακούμε ακόμη στη λαβή */ }
    lavi.classList.add('syrsimo'); doc.body?.classList.add('diax-syrsimo');
  };
  const onMove = e => {
    if (!syrsimo || e.pointerId !== syrsimo.id) return;
    zita(apoThesi(e.clientX, syrsimo.a, syrsimo.d, P));
  };
  const onUp = e => {
    if (!syrsimo || (e.pointerId != null && e.pointerId !== syrsimo.id)) return;
    syrsimo = null;
    try { lavi.releasePointerCapture?.(e.pointerId); } catch { /* ήδη ελεύθερο */ }
    lavi.classList.remove('syrsimo'); doc.body?.classList.remove('diax-syrsimo');
    apothikeyse(apothiki, ekkremei ?? r0, P);
  };
  const onKey = e => {
    if (!energo()) return;
    const v = apoPliktro(ekkremei ?? r0, e.key, P.vima, P);
    if (v == null) return;
    e.preventDefault();
    oriste(v);
  };
  const onDbl = e => { if (!energo()) return; e.preventDefault?.(); oriste(P.arxiko); };

  lavi.addEventListener('pointerdown', onDown);
  lavi.addEventListener('pointermove', onMove);
  lavi.addEventListener('pointerup', onUp);
  lavi.addEventListener('pointercancel', onUp);
  lavi.addEventListener('lostpointercapture', onUp);
  lavi.addEventListener('keydown', onKey);
  lavi.addEventListener('dblclick', onDbl);

  efarmose(r0);

  return {
    lavi,
    timi: () => r0,
    orise: oriste,
    katastrofi() {
      for (const [t, f] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp],
        ['lostpointercapture', onUp], ['keydown', onKey], ['dblclick', onDbl]]) lavi.removeEventListener(t, f);
      lavi.remove?.();
      pw.style.removeProperty(METAVLITI);
      doc.body?.classList.remove('diax-syrsimo');
    },
  };
}
