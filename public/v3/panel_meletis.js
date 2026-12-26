// Το κάτω πάνελ του 3D της μελέτης (.v3-gonia-elegxon, gonia_elegxon.js) με ανοιχτή λίστα («Χωρίς πηγή», «Ζώνες
// λειτουργίας»): το μοντέλο μένει ορατό και τα χειριστήρια δεν μετακινούνται.
// - Φαρδιά οθόνη: η λίστα ανοίγει πάνω από το πάνελ, έξω από τη ροή του (position: fixed), με όριο ύψους και πλάτους και
//   δική της κύλιση. Αν δεν υπάρχει χώρος πάνω από το πάνελ, μένει στη ροή με το ίδιο όριο ύψους.
// - Όταν το πάνελ κυλά, το μήνυμα του 3D και η οδηγία χρήσης της σελίδας μένουν κολλημένα στο κάτω μέρος του, ορατά
//   σε κάθε θέση της κύλισης (position: sticky)· το ύψος τους μπαίνει στο scroll-padding, άρα δεν σκεπάζουν την εστίαση.
// - Στενό πλάτος: η λίστα μένει μέσα στο φύλλο «Προβολή» (fylla_kinitou.js), που έχει δικό του όριο ύψους.
// - Μία ανοιχτή λίστα κάθε φορά: δύο λίστες θα έπεφταν η μία πάνω στην άλλη.
// - Το ζεύγος «Ήλιος / Νύχτα» της σελίδας (#sun) κρύβεται όσο είναι μέσα στο πάνελ και το 3D έχει το δικό του (ilios_ui.js).
//   Ο κανόνας ισχύει μόνο μέσα στο πάνελ, άρα έξω από αυτό το #sun μένει όπως το θέλει η σελίδα.
// Πρότυπα: WCAG 2.1.1 (κύλιση με πληκτρολόγιο), 2.4.7 (ορατή εστίαση), 2.4.11 (η εστίαση δεν σκεπάζεται).
import { KENO_PX, KLASI } from './gonia_elegxon.js';
import { mediaStenou } from './fylla_kinitou.js';

/** Όρια: ύψος λίστας και ύψος πάνελ (με δική του κύλιση, μόνο σε φαρδιά οθόνη) ως μέρος του ύψους του 3D, πλάτος λίστας (px), το λιγότερο χρήσιμο ύψος πάνω από το πάνελ (px), κενό (px). */
export const PROEPILOGES_PANEL = Object.freeze({ ypsosListas: 0.3, ypsosPanel: 0.3, platosListasPx: 360, elaxistoYpsosPx: 120, kenoPx: 6 });
export const ID_STYL = 'v3-panel-styl';
/** Μπαίνει στο πλαίσιο όταν το 3D έχει δικό του Ήλιο: αν δεν άνοιξε, το ζεύγος της σελίδας μένει. */
export const EXEI_ILIO = 'data-exei-ilio';
const RIZA = `.meleti-v3 .${KLASI}`;
const LISTA = `${RIZA} details>ul`;
const MINIMA = '.meleti-v3-minima';
/** Πάνω από το #ctl3: η σελίδα τού δίνει z-index 2 όσο φαίνεται το 3D, και σε παιδί flex ισχύει και χωρίς position. Κάτω από την ανοιχτή λίστα (4). */
const Z_KOLLIMENON = 3;

/** Το CSS (καθαρή συνάρτηση, για το τεστ). diplo = τα χειριστήρια της σελίδας που έχει ήδη το 3D. */
export function cssPanel({ diplo = '#sun', odigia = '#hint', ypsosPanel = PROEPILOGES_PANEL.ypsosPanel, elaxistoYpsosPx = PROEPILOGES_PANEL.elaxistoYpsosPx } = {}) {
  return `.meleti-v3[${EXEI_ILIO}] .${KLASI} ${diplo}{display:none!important}
${LISTA}{box-sizing:border-box;margin:0;padding:4px 8px 4px 24px;overflow:auto;overscroll-behavior:contain;scroll-padding:6px;overflow-wrap:anywhere;max-height:var(--v3-lista-ypsos,30vh);background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-sm)}
${LISTA} button{display:block;width:100%;height:auto;text-align:start;white-space:normal}
${LISTA}:focus-visible,${LISTA} button:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
@media not all and ${mediaStenou()}{
${RIZA}{max-height:max(${+(ypsosPanel * 100).toFixed(2)}%,${elaxistoYpsosPx}px)!important;scroll-padding:6px 6px calc(var(--v3-stathera-ypsos,0px) + 6px)}
${RIZA}[data-kyla]{pointer-events:auto!important;overscroll-behavior:contain}
${RIZA}>${MINIMA},${RIZA}>${odigia}{position:sticky!important;bottom:0;z-index:${Z_KOLLIMENON}}
${RIZA}>${odigia}{inset:auto auto var(--v3-minima-ypsos,0px) auto;background:var(--panel)}
${LISTA}:not([data-thesi="roi"]){position:fixed;z-index:4;left:var(--v3-lista-x,0);bottom:var(--v3-lista-kato,0);width:var(--v3-lista-platos,360px)}
${LISTA}:not([data-thesi]){visibility:hidden}
}`;
}

/** Θέση της λίστας σε φαρδιά οθόνη: πάνω από το πάνελ (exo) ή στη ροή όταν δεν χωρά. Ορθογώνια σε px του παραθύρου. */
export function thesiListas(plaisio, panel, ypsosParathyrou, P = PROEPILOGES_PANEL) {
  const orio = plaisio.height * P.ypsosListas, xoros = panel.top - plaisio.top - 2 * P.kenoPx;
  const exo = xoros >= Math.min(P.elaxistoYpsosPx, orio);
  return {
    exo, ypsos: exo ? Math.min(orio, xoros) : orio,
    x: panel.left, kato: ypsosParathyrou - panel.top + P.kenoPx,
    platos: Math.min(P.platosListasPx, plaisio.right - panel.left - P.kenoPx),
  };
}

/** Το μέρος του 3D που σκεπάζουν τα `kalymmata` (πάνελ και λίστα, κάτω αριστερά), ως κλάσματα {aristera, kato} του πλαισίου.
 *  Κρατά τη μεγαλύτερη ελεύθερη περιοχή: δεξιά από όλα ή πάνω από όλα. null όταν δεν σκεπάζεται τίποτα. */
export function perithoriaApo(plaisio, kalymmata) {
  const l = kalymmata.filter(r => r.width > 0 && r.height > 0);
  if (!l.length || !(plaisio.width > 0 && plaisio.height > 0)) return null;
  const morio = x => Math.min(1, Math.max(0, x));
  const aristera = morio((Math.max(...l.map(r => r.right)) - plaisio.left) / plaisio.width);
  const kato = morio((plaisio.bottom - Math.min(...l.map(r => r.top))) / plaisio.height);
  // η μικρότερη διάσταση της περιοχής ορίζει πόσο μεγάλο φαίνεται το στοιχείο
  const dexia = Math.min((1 - aristera) * plaisio.width, plaisio.height), pano = Math.min(plaisio.width, (1 - kato) * plaisio.height);
  return dexia >= pano ? { aristera, kato: 0 } : { aristera: 0, kato };
}

/**
 * Συνδέει το πάνελ του `pl` (το πλαίσιο .meleti-v3).
 * @returns {{exeiIlio(nai: boolean): void, perithoria(): object|null, katastrofi(): void}} perithoria: για το v3.kamera.perithoria (ploigisi.js), μόνο
 *   όσο είναι ανοιχτή λίστα
 */
export function syndesePanel(pl, { parametroi = {}, diplo, odigia = '#hint' } = {}) {
  const egg = pl?.ownerDocument, para = egg?.defaultView;
  if (typeof pl?.querySelector !== 'function' || typeof pl.addEventListener !== 'function' || !egg?.head || !para) return { exeiIlio() {}, perithoria: () => null, katastrofi() {} };
  const P = { ...PROEPILOGES_PANEL, ...parametroi };
  if (!egg.head.querySelector(`#${ID_STYL}`)) {
    const s = egg.createElement('style');
    s.id = ID_STYL; s.textContent = cssPanel({ ...P, diplo, odigia });
    egg.head.append(s);
  }
  const panel = () => pl.querySelector(`.${KLASI}`);
  const anoixti = () => pl.querySelector(`.${KLASI} details[open]>ul`);
  const parakolouthei = new WeakSet();
  /** Το ύψος των κολλημένων (μήνυμα, οδηγία) στο πάνελ, όχι πάνω τους: όταν γυρίσουν στη σελίδα δεν κρατούν τίποτα. */
  function metraStathera(g) {
    const ypsos = sel => {
      const el = g.querySelector(`:scope>${sel}`);
      if (el && ro && !parakolouthei.has(el)) { parakolouthei.add(el); ro.observe(el); }
      return el?.offsetHeight ? el.offsetHeight + KENO_PX : 0;
    };
    const m = ypsos(MINIMA), o = ypsos(odigia);
    g.style.setProperty('--v3-minima-ypsos', `${m}px`);
    g.style.setProperty('--v3-stathera-ypsos', `${m + o}px`);
  }
  function topothetise() {
    const g = panel(), ul = anoixti();
    // Το κοντέινερ αφήνει τον δείκτη να περνά στο 3D· όταν κυλά, πρέπει να τον πιάνει, αλλιώς η μπάρα κύλισης δεν πατιέται.
    g?.toggleAttribute('data-kyla', g.scrollHeight > g.clientHeight + 1);
    if (g) metraStathera(g);
    if (!g || !ul) return;
    ul.dataset.thesi = 'exo';   // έξω από τη ροή πριν από τη μέτρηση: το πάνελ μετριέται χωρίς τη λίστα
    const t = thesiListas(pl.getBoundingClientRect(), g.getBoundingClientRect(), egg.documentElement.clientHeight, P);
    ul.dataset.thesi = t.exo ? 'exo' : 'roi';
    for (const [k, v] of [['ypsos', t.ypsos], ['x', t.x], ['kato', t.kato], ['platos', t.platos]]) ul.style.setProperty(`--v3-lista-${k}`, `${Math.round(v)}px`);
  }
  function otanAllaxei(e) {
    const d = e.target;
    if (!d?.open || !d.matches?.(`.${KLASI} details`) || !d.querySelector(':scope>ul')) return;
    for (const x of panel().querySelectorAll('details[open]')) if (x !== d && x.querySelector(':scope>ul')) x.open = false;
    const ul = d.querySelector(':scope>ul');
    // η λίστα κυλά με τα βέλη και χωρίς κουμπιά μέσα της· το όνομά της είναι η σύνοψη
    ul.tabIndex = 0;
    ul.setAttribute('aria-label', d.querySelector('summary')?.textContent ?? '');
    topothetise();
  }
  const ac = new para.AbortController(), { signal } = ac;
  pl.addEventListener('toggle', otanAllaxei, { capture: true, signal });   // το toggle δεν ανεβαίνει: μόνο capture
  para.addEventListener('resize', topothetise, { signal });
  para.addEventListener('scroll', e => { if (e.target !== anoixti()) topothetise(); }, { capture: true, passive: true, signal });
  const ro = para.ResizeObserver ? new para.ResizeObserver(topothetise) : null;
  ro?.observe(pl); if (panel()) ro?.observe(panel());
  return {
    exeiIlio: nai => { pl.toggleAttribute(EXEI_ILIO, !!nai); },
    perithoria() {
      const ul = anoixti(), g = panel();
      if (!ul || !g || para.getComputedStyle(g).visibility === 'hidden') return null;
      return perithoriaApo(pl.getBoundingClientRect(), [g.getBoundingClientRect(), ...(ul.dataset.thesi === 'exo' && !para.matchMedia(mediaStenou()).matches ? [ul.getBoundingClientRect()] : [])]);
    },
    katastrofi() { ac.abort(); ro?.disconnect(); },
  };
}
