// ADR-0017, σημεία 9 και 10: η γραμμή εργαλείων στο ΚΙΝΗΤΟ. Κάτω από 768 px μένουν ορατές μόνο οι εντολές της βασικής προβολής
// (κάτοψη / 3D, όροφος, τομή)· όλες οι άλλες μπαίνουν πίσω από ένα κουμπί «⋯» που ανοίγει και κλείνει στη θέση τους.
//
// ΔΕΝ μετακινεί και ΔΕΝ ξαναφτιάχνει κουμπιά (όπως το grammi_ergaleion.js): βάζει μόνο την κλάση .k-deyteron στις δευτερεύουσες
// ομάδες και το CSS τις κρύβει κάτω από το όριο. Από 768 px και πάνω δεν αλλάζει τίποτα. Πρότυπο: WAI-ARIA APG «Disclosure».
import { ORIO_KINITOU } from './mitroo_entolon.js';

const ID_STYLE = 'v3-kinito-style';
const ONOMA = 'Περισσότερες εντολές';

/**
 * Οι γραμμές της σελίδας. Γενικός κανόνας (σημείο 10), όχι λίστα χρήσης: ορατή μένει η βασική προβολή.
 *   riza      η γραμμή
 *   thesi     πού μπαίνει το «⋯» (προεπιλογή: η ίδια η γραμμή)
 *   deytera   selectors όσων πάνε στο «⋯», ή null = κάθε άμεσο παιδί εκτός από τα vasika
 *   vasika    selectors όσων μένουν πάντα ορατά
 */
export const GRAMMES = Object.freeze([
  Object.freeze({ id: 'bar-ergaleia', riza: '.bar', thesi: '.in', deytera: ['#platos', '#v3-paleta-k'], vasika: [] }),
  Object.freeze({ id: 'v3bar-ergaleia', riza: '.v3bar', thesi: null, deytera: null, vasika: ['#v3modesm', '#v3tomim'] }),
]);

// !important μόνο εδώ: η σελίδα ορίζει display με #id για μερικές ομάδες, και το «κρυμμένο στο κινητό» πρέπει να τις νικά.
export const CSS_KINITOU = `
.k-perissotera{display:none}
@media (max-width:${ORIO_KINITOU - 0.02}px){
.k-perissotera{display:inline-flex;min-width:var(--touch);min-height:var(--touch);padding:0;margin-inline-start:auto;font-size:var(--fs-h2)}
[data-perissotera="kleisto"] .k-deyteron,.v3-diakoptis{display:none!important}
.bar .fl>span:not(.k-seg){position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.bar #checks,.bar #floors{flex-wrap:nowrap;overflow-x:auto;max-width:100%}
.bar #checks>*,.bar #floors>*{flex:none}
.k-menou-lista .v3sl{flex-wrap:wrap}
.k-menou-lista .v3sl>*{flex:none}
.k-menou-lista .v3sl>input[type=range]{flex:1 1 60%}
}
`;

/** Οι δευτερεύουσες ομάδες μιας γραμμής (καθαρή επιλογή πάνω στο DOM). */
export function deyteraTis(g, riza) {
  if (g.deytera) return g.deytera.flatMap(s => [...riza.querySelectorAll(s)]);
  return [...riza.children].filter(el => !el.classList.contains('k-perissotera') && !g.vasika.some(s => el.matches(s)));
}

/**
 * Θα φαινόταν το στοιχείο αν ήταν ανοιχτό το «⋯» της γραμμής του; Ανοίγει τη γραμμή για μία μέτρηση και την επαναφέρει στο ίδιο
 * βήμα (δεν ζωγραφίζεται τίποτα). Έτσι ό,τι είναι κρυφό για άλλο λόγο μένει κρυφό.
 */
export function fainetaiMeAnoixto(el) {
  const riza = el.closest('.k-deyteron')?.closest('[data-perissotera="kleisto"]');
  if (!riza) return false;
  riza.dataset.perissotera = 'anoixto';
  try { return el.getClientRects().length > 0; } finally { riza.dataset.perissotera = 'kleisto'; }
}

/**
 * Συνδέει το «⋯» στις γραμμές που υπάρχουν στη σελίδα· όποια λείπει, αγνοείται.
 * @param {Document} doc
 * @param {readonly object[]} [grammes]
 * @returns {{katastrofi(): void, skanare(): void, anoixe(el: Element): void}}
 */
export function ergaleiaKinitou(doc, grammes = GRAMMES) {
  const klisimo = [];
  const ac = new AbortController(), { signal } = ac;
  if (!doc.head.querySelector('#' + ID_STYLE)) {
    const st = doc.createElement('style');
    st.id = ID_STYLE; st.textContent = CSS_KINITOU;
    doc.head.append(st);
    klisimo.push(() => st.remove());
  }
  const skanarismata = [], anoigmata = new Map();   // γραμμή → orise
  for (const g of grammes) {
    const riza = doc.querySelector(g.riza);
    if (!riza) continue;
    if (!riza.id) riza.id = g.id;
    const k = doc.createElement('button');
    k.type = 'button'; k.className = 'k-btn k-perissotera'; k.textContent = '⋯';
    k.setAttribute('aria-label', ONOMA); k.setAttribute('aria-controls', riza.id);
    const orise = anoixto => {
      riza.dataset.perissotera = anoixto ? 'anoixto' : 'kleisto';
      k.setAttribute('aria-expanded', String(anoixto));
      // η σελίδα ξαναμετρά το ύψος της μπάρας (όπως το platos.js)· ΜΟΝΟ στο κινητό: από το όριο και πάνω δεν άλλαξε τίποτα, και
      // ένα περιττό resize μετακινεί τη διάταξη κάτω από τον δείκτη
      const w = doc.defaultView;
      if (w && w.innerWidth < ORIO_KINITOU) w.dispatchEvent(new w.Event('resize'));
    };
    const skanare = () => {
      const nea = new Set(deyteraTis(g, riza));
      for (const el of riza.querySelectorAll('.k-deyteron')) if (!nea.has(el)) el.classList.remove('k-deyteron');
      for (const el of nea) if (!el.classList.contains('k-deyteron')) el.classList.add('k-deyteron');
      k.hidden = !nea.size;
    };
    // το «⋯» μπαίνει μετά την τελευταία βασική ομάδα, ώστε με το Tab ό,τι ανοίγει να έρχεται μετά από αυτό
    skanare();
    const topos = (g.thesi && riza.querySelector(g.thesi)) || riza;
    const vasiko = [...topos.children].filter(el => !el.classList.contains('k-deyteron')).at(-1);
    topos.insertBefore(k, vasiko ? vasiko.nextSibling : topos.firstChild);
    k.addEventListener('click', () => orise(riza.dataset.perissotera !== 'anoixto'), { signal });
    riza.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.defaultPrevented || riza.dataset.perissotera !== 'anoixto' || !k.getClientRects().length) return;
      if (e.target !== k && !e.target.closest?.('.k-deyteron')) return;
      orise(false); k.focus();
    }, { signal });
    orise(false);
    anoigmata.set(riza, orise);
    // κουμπιά που προσθέτει η σελίδα αργότερα (π.χ. «Διαγραφή», «Μετακίνηση»)
    const mo = new doc.defaultView.MutationObserver(skanare);
    mo.observe(riza, { childList: true, subtree: !!g.deytera });
    skanarismata.push(skanare);
    klisimo.push(() => {
      mo.disconnect(); k.remove(); delete riza.dataset.perissotera;
      riza.querySelectorAll('.k-deyteron').forEach(el => el.classList.remove('k-deyteron'));
    });
  }
  return {
    katastrofi() { ac.abort(); klisimo.forEach(f => f()); },
    skanare: () => skanarismata.forEach(f => f()),
    /** Ανοίγει το «⋯» που κρύβει το στοιχείο (εντολή από παλέτα ή συντόμευση)· αν δεν το κρύβει «⋯», δεν κάνει τίποτα. */
    anoixe(el) { if (fainetaiMeAnoixto(el)) anoigmata.get(el.closest('[data-perissotera]'))?.(true); },
  };
}
