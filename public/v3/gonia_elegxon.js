// ΕΠΙΚ-3D-01: ΕΝΑ κοντέινερ για τα στοιχεία ελέγχου της προβολής κάτω αριστερά στο 3D (Ήλιος / Νύχτα, μικρός χάρτης,
// μήνυμα της μελέτης, «Τομή στο ύψος», «Όψη τοίχου», … της σελίδας). Πριν, κάθε κομμάτι είχε δικό του `position:absolute`
// με σταθερό `bottom` (ilios_ui 10 px, μήνυμα μελέτης 12 px, μικρός χάρτης 100 px, #ctl3 της σελίδας 10 px) και όποιο
// ψήλωνε (π.χ. δεύτερη γραμμή σε στενή οθόνη) σκέπαζε τα άλλα. Τώρα όλα μπαίνουν σε μία στήλη flex με `gap` (πρακτική
// Autodesk Viewer / xeokit / Speckle: μία γραμμή εργαλείων ή πάνελ, όχι πλωτά κουτιά σε σταθερές θέσεις):
//   · το κοντέινερ αγκυρώνεται ΜΟΝΟ κάτω (bottom, χωρίς top) πάνω από το σύμβολο αξόνων (axones.js: 84 + 8 px), άρα ψηλώνει
//     προς τα πάνω όσο χρειάζεται·
//   · τα παιδιά είναι στη ροή (position: static) και η σειρά τους ορίζεται με `order` (SEIRA), όχι με συντεταγμένες·
//   · κάθε γραμμή τυλίγεται μόνη της (flex-wrap στα παιδιά) και, αν δεν χωρά το ύψος, το κοντέινερ κυλά (overflow auto):
//     τίποτα δεν κρύβεται κάτω από κάτι άλλο, σε κανένα πλάτος.
// Χωρίς querySelector: ένα κοντέινερ ανά γονέα μέσω WeakMap (δουλεύει και με τα ψεύτικα DOM των τεστ).

/** Θέση του κοντέινερ (px): πάνω από τη γωνία αξόνων (axones.js MEGETHOS 84 + PERITHORIO 8) και ελεύθερο πάνω περιθώριο
 *  για τη γραμμή εργαλείων / την ένδειξη έκδοσης της πάνω πλευράς. */
export const APO_ARISTERA_PX = 10, APO_KATO_PX = 100, PERITHORIO_PANO_PX = 80, KENO_PX = 6;

/** Σειρά από πάνω προς τα κάτω (μικρότερο = πιο ψηλά). Η σελίδα (π.χ. #ctl3 της μελέτης) πάνω, το μήνυμα κάτω. */
export const SEIRA = Object.freeze({ selida: 10, ilios: 20, xartis: 30, odigia: 35, minima: 40 });

export const KLASI = 'v3-gonia-elegxon';

/** Το στυλ του κοντέινερ (εξάγεται για το τεστ). */
export const STYL_GONIAS = Object.freeze({
  position: 'absolute', left: `${APO_ARISTERA_PX}px`, bottom: `${APO_KATO_PX}px`, top: 'auto', right: 'auto', zIndex: '3',
  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: `${KENO_PX}px`, flexWrap: 'nowrap',
  maxWidth: `calc(100% - ${2 * APO_ARISTERA_PX}px)`, maxHeight: `calc(100% - ${APO_KATO_PX + PERITHORIO_PANO_PX}px)`,
  overflowX: 'hidden', overflowY: 'auto', boxSizing: 'border-box', pointerEvents: 'none',
});

/** Στυλ που παίρνει κάθε παιδί: στη ροή, χωρίς δικές του συντεταγμένες. */
export const STYL_PAIDIOU = Object.freeze({
  position: 'static', left: '', right: '', top: '', bottom: '', transform: '', maxWidth: '100%', flex: '0 0 auto', pointerEvents: 'auto',
});

const gonies = new WeakMap();

/** Το κοντέινερ κάτω αριστερά του `goneas` (ένα ανά γονέα· φτιάχνεται την πρώτη φορά). null χωρίς έγγραφο. */
export function goniaElegxon(goneas) {
  if (!goneas || typeof goneas !== 'object') return null;
  const yparxei = gonies.get(goneas);
  if (yparxei && yparxei.parentElement === goneas) return yparxei;
  const egg = goneas.ownerDocument;
  if (typeof egg?.createElement !== 'function') return null;
  const g = egg.createElement('div');
  g.className = KLASI;
  g.setAttribute?.('role', 'group');
  g.setAttribute?.('aria-label', 'Στοιχεία ελέγχου της προβολής');
  Object.assign(g.style, STYL_GONIAS);
  goneas.append(g);
  gonies.set(goneas, g);
  return g;
}

/**
 * Βάζει το `el` στο κοντέινερ του `goneas`, στη θέση `thesi` (κλειδί της SEIRA ή αριθμός), στη ροή.
 * → συνάρτηση που το βγάζει και το γυρίζει εκεί που ήταν, με τα παλιά inline στυλ (για στοιχεία της σελίδας).
 */
export function valeStiGonia(goneas, el, thesi = 'selida') {
  const g = goniaElegxon(goneas);
  if (!g || !el?.style) return () => {};
  const palios = { goneas: el.parentElement ?? null, epomeno: el.nextSibling ?? null };
  const kleidia = [...Object.keys(STYL_PAIDIOU), 'order'];
  const palia = Object.fromEntries(kleidia.map(k => [k, el.style[k] ?? '']));
  const seira = SEIRA[thesi] ?? Number(thesi);
  const taxi = Number.isFinite(seira) ? seira : 0;
  Object.assign(el.style, STYL_PAIDIOU, { order: String(taxi) });
  // DOM ίδια σειρά με την οπτική (order): το Tab ακολουθεί τη ροή του εγγράφου, όχι το CSS `order` (WCAG 2.4.3).
  // Αμυντικά στα children (ψεύτικα DOM των τεστ χωρίς πραγματικό NodeList): χωρίς παιδιά ή insertBefore, απλό append.
  const epomeno = Array.from(g.children ?? []).find(c => c !== el && Number(c.style.order) > taxi) ?? null;
  if (epomeno && typeof g.insertBefore === 'function') g.insertBefore(el, epomeno); else g.append(el);
  return () => {
    Object.assign(el.style, palia);
    if (el.parentElement !== g) return;
    if (palios.goneas?.insertBefore && palios.epomeno?.parentElement === palios.goneas) palios.goneas.insertBefore(el, palios.epomeno);
    else if (palios.goneas?.append) palios.goneas.append(el);
    else el.remove?.();
  };
}
