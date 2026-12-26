// ΕΙΚ-01: ΚΟΙΝΗ ΓΡΑΜΜΗ ΕΡΓΑΛΕΙΩΝ για τη σελίδα ελέγχων και τη σελίδα μελέτης. Όλα βγαίνουν από το μητρώο εντολών
// (mitroo_entolon.js): ό,τι έχει κουμπί στη σελίδα παίρνει εικονίδιο Tabler (public/v3/eikonidia/) + ετικέτα, tooltip
// «Όνομα · Συντόμευση» (hover και focus, κλείνει με Esc και μένει ανοιχτό όσο το ποντίκι είναι πάνω του: WCAG 1.4.13),
// στόχο ≥ 24 px (WCAG 2.5.8) και συντόμευση. Επιπλέον: διακόπτης «Ετικέτες: Πάντα / Συμπαγής», παλέτα εντολών Ctrl+K και
// ένα popover «Υπόβαθρο & πηγή» που μαζεύει την Πηγή, την Κάτοψη και το Υπόβαθρο της κάτοψης σε ένα κουμπί.
//
// ΔΕΝ ξαναγράφει τα κουμπιά: τα στολίζει (progressive enhancement), ώστε οι λειτουργίες τους να μένουν στα υπάρχοντα modules
// (ένα μέρος για κάθε λειτουργία, Κ-099). Ό,τι αλλάζει η σελίδα αργότερα (κείμενο, title) ξαναστολίζεται από MutationObserver.
// Χρειάζεται DOM· η καθαρή λογική είναι στο mitroo_entolon.js.
import { EIKONIDIA } from './eikonidia/sprite.js';
import {
  MITROO, KLEIDI_ETIKETON, tooltip, tropoEtiketon, allagiEtiketon, keimenoDiakopti, entoliPliktrou, filtraPaletas, keimenoSyntomefsis, ariaSyntomefsis,
} from './mitroo_entolon.js';
import { ergaleiaKinitou, fainetaiMeAnoixto } from './ergaleia_kinitou.js';

const NS = 'http://www.w3.org/2000/svg';
const ID_STYLE = 'v3-grammi-style';

const CSS = `
[data-entoli]{display:inline-flex;align-items:center;gap:5px;min-height:24px;min-width:24px;box-sizing:border-box}
@media (pointer:coarse){[data-entoli]{min-height:var(--touch,44px);min-width:var(--touch,44px)}}
[data-entoli][hidden]{display:none}
.v3-eik{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
[data-entoli]>.v3-eik{pointer-events:none}
#elev [data-entoli]>.v3-eik{width:16px;height:16px;border:0;border-radius:0;background:none}
.v3-etiketes-syntomi [data-entoli] .v3-et,[data-entoli] .v3-et--kryfo{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
:where([data-entoli]){position:relative;justify-content:center}
.v3-tip{pointer-events:none;position:fixed;z-index:90;max-width:min(320px,92vw);padding:6px 9px;border-radius:var(--r-sm);font:var(--fw-regular) var(--fs-xs)/1.35 var(--font);background:var(--sea);color:var(--on-sea);border:1px solid var(--sea-line);box-shadow:0 2px 10px rgba(0,0,0,.35)}
.v3-tip b{display:block;font-weight:var(--fw-semibold)}
.v3-tip span{display:block;opacity:.88;margin-top:2px}
.v3-diakoptis{margin-inline-start:auto}.v3-diakoptis,.v3-diakoptis+[data-entoli]{vertical-align:top}
@media not (pointer:coarse){.v3-diakoptis+[data-entoli]{min-height:32px;margin-inline-start:var(--sp-1)}}
.v3-pop{position:relative;display:inline-block}
.v3-pop-panel{position:absolute;z-index:70;top:calc(100% + 4px);left:0;display:flex;flex-direction:column;gap:8px;min-width:240px;max-width:min(420px,92vw);padding:10px;border-radius:var(--r-md);border:1px solid var(--line);background:var(--card);color:var(--ink);box-shadow:0 4px 18px rgba(0,0,0,.3)}
.v3-pop-panel[hidden]{display:none}
.v3-pop-panel{transition:opacity .15s ease,transform .15s ease,display .15s allow-discrete}
.v3-pop-panel[hidden]{opacity:0;transform:translateY(-3px);pointer-events:none}
@starting-style{.v3-pop-panel:not([hidden]){opacity:0;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.v3-pop-panel{transition:none}}
.v3-pop-panel h3{margin:0 0 3px;font:var(--fw-semibold) var(--fs-xs)/1.2 var(--font);text-transform:uppercase;letter-spacing:.04em;color:var(--mute)}
.v3-pop-kat{opacity:.8;font-size:.9em}
.v3-pal{position:fixed;inset:0;z-index:95;display:flex;justify-content:center;align-items:flex-start;padding-top:12vh;background:rgba(0,0,0,.35)}
.v3-pal[hidden]{display:none}
.v3-pal-kouti{width:min(520px,94vw);max-height:70vh;display:flex;flex-direction:column;border-radius:var(--r-lg);border:1px solid var(--line);background:var(--card);color:var(--ink);box-shadow:0 8px 30px rgba(0,0,0,.4)}
.v3-pal input{margin:10px;padding:8px 10px;font:var(--fs-sm) var(--font);border-radius:var(--r-sm);border:1px solid var(--line);background:var(--paper);color:inherit}
.v3-pal ul{list-style:none;margin:0 0 8px;padding:0 6px;overflow:auto}
.v3-pal li{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:var(--r-sm);cursor:pointer;font:var(--fw-regular) var(--fs-sm) var(--font)}
.v3-pal li[aria-selected="true"]{background:var(--hover)}
.v3-pal li[aria-disabled="true"]{opacity:.5;cursor:default}
.v3-pal kbd{margin-inline-start:auto;font:var(--fs-xs) ui-monospace,monospace;opacity:.8}
`;

/** Εικονίδιο Tabler ως στοιχείο <svg>· άγνωστο όνομα → σφάλμα (το τεστ του μητρώου το πιάνει νωρίτερα). */
export function eikonidioSvg(doc, onoma) {
  const esoteriko = EIKONIDIA[onoma];
  if (esoteriko == null) throw new Error(`Το εικονίδιο «${onoma}» δεν υπάρχει στο sprite.`);
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'v3-eik');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = esoteriko;
  return svg;
}

/**
 * Ένα κουμπί της εντολής `id` του μητρώου για σελίδα που ΧΤΙΖΕΙ δικά της κουμπιά (π.χ. μελέτη): εικονίδιο + ετικέτα, ίδιο όνομα με τη
 * σελίδα ελέγχων. Δουλεύει και με απλό (ψεύτικο) έγγραφο: μόνο createElement / append.
 */
export function ftiaxeKoumpi(doc, id, { onClick, mitroo = MITROO, klasi = '' } = {}) {
  const x = mitroo.find(y => y.id === id);
  if (!x) throw new Error(`Άγνωστη εντολή «${id}».`);
  const b = doc.createElement('button');
  b.type = 'button';
  b.textContent = x.onoma;
  if (klasi) b.className = klasi;
  if (typeof onClick === 'function') b.onclick = onClick;
  return b;
}

/** Κείμενο χωρίς κανένα γράμμα ή ψηφίο («×», «⌂», emoji): σύμβολο στη θέση εικονιδίου, όχι λέξη. */
const monoSymvolo = keimeno => !/[\p{L}\p{N}]/u.test(keimeno);
/** Πόσο μένει η υπόδειξη μετά από άγγιγμα (ms): στην αφή δεν υπάρχει «φεύγω από το κουμπί» για να την κλείσει. */
export const YPODEIXI_AFIS_MS = 1500;
/** Κουμπί εκτός μητρώου με σκέτο σύμβολο και δικό του aria-label, χωρίς title: το όνομά του φαίνεται στην κοινή υπόδειξη (ADR-0017). */
export const koumpiSymvolo = el => el.matches('button[aria-label]:not([data-entoli]):not([title])') && monoSymvolo(el.textContent ?? '');
/** Σύμβολο ή emoji πριν από τη λέξη (όχι το «+»): φεύγει, το εικονίδιο λέει το ίδιο. */
const ARXIKO_SYMVOLO = /^\s*(?!\+)\p{S}\uFE0F?\s+(?=[\p{L}\p{N}])/u;
/** Σύμβολο κλεισίματος (U+2715) ή βέλος «άνοιξε» (U+25B8) μετά τη λέξη: το ίδιο. */
const TELIKO_SYMVOLO = /\s+[\u2715\u25B8]\s*$/u;

/**
 * Στολίζει το κουμπί `el` με την εντολή `x`: εικονίδιο μπροστά, το κείμενο σε <span class="v3-et"> (κρύβεται στη «Συμπαγή»),
 * title → data-perigrafi (το tooltip είναι δικό μας), aria-label μόνο όταν δεν υπάρχει ορατή λέξη, aria-keyshortcuts.
 * Κουμπί που έχει μόνο σύμβολο: το εικονίδιο το αντικαθιστά και μένει το δικό του aria-label (λέει ΤΙ κλείνει, τι πλαισιώνει).
 * Ξαναπεράστε το ελεύθερα: αν είναι ήδη έτοιμο δεν αγγίζει τίποτα.
 */
export function stolise(el, x) {
  const doc = el.ownerDocument;
  el.dataset.entoli = x.id;
  if (el.hasAttribute('title')) {
    const t = el.getAttribute('title');
    if (t) el.dataset.perigrafi = t;
    el.removeAttribute('title');
  }
  if (x.syntomefsi && !el.hasAttribute('aria-keyshortcuts')) el.setAttribute('aria-keyshortcuts', ariaSyntomefsis(x.syntomefsi));
  if (el.firstElementChild?.classList?.contains('v3-eik')) return;
  const keimeno = (el.textContent ?? '').trim();
  const svg = eikonidioSvg(doc, x.eikonidio);
  // κουμπί με δικό του σχέδιο (π.χ. η «Μέτρηση» της μελέτης): μένει μόνο το εικονίδιο του μητρώου
  if (!keimeno) el.querySelectorAll(':scope > svg').forEach(s => s.remove());
  if (keimeno && monoSymvolo(keimeno)) {
    el.replaceChildren(svg);
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', x.onoma);
    return;
  }
  const paidia = [...el.childNodes];
  if (paidia[0]?.nodeType === 3) paidia[0].data = paidia[0].data.replace(ARXIKO_SYMVOLO, '').replace(TELIKO_SYMVOLO, '');
  if (keimeno) {
    const et = doc.createElement('span');
    et.className = x.etiketa === 'eikonidio' ? 'v3-et v3-et--kryfo' : 'v3-et';
    for (const n of paidia) et.append(n);
    el.replaceChildren(svg, et);
  } else {
    el.prepend(svg);
  }
  if (x.etiketa === 'eikonidio' || !keimeno) el.setAttribute('aria-label', (!keimeno && el.getAttribute('aria-label')) || x.onoma);
  // δικό του aria-label που περιέχει τη λέξη («Κλείσιμο συρταριού πινάκων») μένει· αλλιώς το όνομα είναι η ορατή λέξη
  else if (!el.getAttribute('aria-label')?.includes(el.textContent.trim())) el.removeAttribute('aria-label');
}

/** Πεδία που γράφεις ή διαλέγεις (όχι κουτάκια, ολισθητές, αρχεία) και η κλάση τους για την αφή. */
export const PEDIA = ':is(input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=color], [type=hidden]), select, textarea)';
export const KLASI_PEDIOU = 'k-pedio-afis';

const energo = el => !el.hidden && !el.closest('[hidden]') && !el.disabled && el.getAttribute('aria-disabled') !== 'true';
const orato = el => (el.getClientRects?.().length ?? 1) > 0;

/** Το πρώτο ορατό και ενεργό κουμπί της εντολής· αλλιώς το πρώτο που το κρύβει μόνο το κλειστό «⋯» του κινητού (ADR-0017)· αλλιώς null. */
export function koumpiEntolis(riza, x) {
  const energa = x.epiloges.flatMap(s => [...riza.querySelectorAll(s)]).filter(energo);
  return energa.find(orato) ?? energa.find(fainetaiMeAnoixto) ?? null;
}

/**
 * Συνδέει τη γραμμή εργαλείων στη σελίδα.
 * @param {Document} doc
 * @param {{riza?: ParentNode, mitroo?: readonly object[], diakoptis?: Element|null, popover?: boolean, mnimi?: Storage|null, paleta?: boolean, ypodeixiAfisMs?: number}} [o]
 * @returns {{katastrofi(): void, tropos(): string, orise(t: string): void, anoixePaleta(): void, skanare(): void}}
 */
export function grammiErgaleion(doc, o = {}) {
  const win = doc.defaultView;
  const riza = o.riza ?? doc;
  const mitroo = o.mitroo ?? MITROO;
  const mnimi = o.mnimi ?? null;   // η μνήμη (localStorage) δίνεται από τη σελίδα: το πακέτο δεν αγγίζει καθολικά
  const ac = new AbortController();
  const { signal } = ac;
  const klisimo = [];

  if (!doc.head.querySelector('#' + ID_STYLE)) {
    const st = doc.createElement('style');
    st.id = ID_STYLE; st.textContent = CSS;
    doc.head.append(st);
  }

  // --- στόλισμα (και τα πεδία: η κλάση δίνει 16 px και 44 px μόνο στην αφή, koino.css)
  const skanare = (kombi = [riza]) => {
    for (const x of mitroo) for (const s of x.epiloges) for (const n of kombi) {
      if (n.nodeType === 1 && n.matches?.(s)) stolise(n, x);
      n.querySelectorAll?.(s).forEach(el => stolise(el, x));
    }
    for (const n of kombi) {
      if (n.nodeType === 1 && n.matches?.(PEDIA)) n.classList.add(KLASI_PEDIOU);
      n.querySelectorAll?.(PEDIA).forEach(el => el.classList.add(KLASI_PEDIOU));
    }
  };

  // --- τρόπος ετικετών
  let epilogi = null;
  try { epilogi = mnimi?.getItem(KLEIDI_ETIKETON) ?? null; } catch { /* ιδιωτική περιήγηση */ }
  let tropos = tropoEtiketon({ epilogi, platos: win.innerWidth });
  let diakoptisKoumpi = null;
  const efarmose = () => {
    tropos = tropoEtiketon({ epilogi, platos: win.innerWidth });
    doc.documentElement.classList.toggle('v3-etiketes-syntomi', tropos === 'syntomi');
    if (diakoptisKoumpi) diakoptisKoumpi.textContent = keimenoDiakopti(tropos);
  };
  const orise = t => {
    epilogi = t;
    try { mnimi?.setItem(KLEIDI_ETIKETON, t); } catch { /* ιδιωτική περιήγηση */ }
    efarmose();
  };
  win.addEventListener('resize', efarmose, { signal });

  // --- διακόπτης ετικετών + κουμπί παλέτας (ο διακόπτης υπάρχει πάντα)
  const thiki = o.diakoptis ?? doc.querySelector('.bar') ?? doc.body;
  diakoptisKoumpi = doc.createElement('button');
  diakoptisKoumpi.type = 'button'; diakoptisKoumpi.id = 'v3-etiketes-k'; diakoptisKoumpi.className = 'v3-diakoptis k-btn k-btn--pykno';
  diakoptisKoumpi.dataset.perigrafi = 'Λέξη δίπλα στα εικονίδια: «Πάντα», ή «Συμπαγής» (μόνο εικονίδια). Κάτω από ~1400 px η σελίδα περνά μόνη της σε «Συμπαγή».';
  diakoptisKoumpi.onclick = () => orise(allagiEtiketon(tropos));
  thiki.append(diakoptisKoumpi);
  klisimo.push(() => diakoptisKoumpi.remove());
  if (o.paleta !== false) {
    const pk = doc.createElement('button');
    pk.type = 'button'; pk.id = 'v3-paleta-k'; pk.className = 'k-btn k-btn--pykno'; pk.textContent = 'Παλέτα εντολών';
    pk.onclick = () => anoixePaleta();
    thiki.append(pk);
    klisimo.push(() => pk.remove());
  }
  efarmose();

  // --- tooltip
  const tip = doc.createElement('div');
  tip.className = 'v3-tip'; tip.id = 'v3-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  doc.body.append(tip);
  klisimo.push(() => tip.remove());
  let tipEl = null, xronos = 0, afi = false;
  let pontiki = false, patimeno = null;   // κλικ με ποντίκι: η εστίαση που φέρνει δεν ξαναδείχνει την υπόδειξη, ούτε το πέρασμα ώσπου να φύγει ο δείκτης
  const kryfsiTip = () => {
    clearTimeout(xronos);
    if (tipEl) { if (tipEl.getAttribute('aria-describedby') === tip.id) tipEl.removeAttribute('aria-describedby'); tipEl = null; }
    tip.hidden = true;
  };
  const deixeTip = el => {
    const x = mitroo.find(y => y.id === el.dataset.entoli);
    const symvolo = koumpiSymvolo(el);
    const t = x ? tooltip(x) : symvolo ? { titlos: el.getAttribute('aria-label'), perigrafi: '' } : { titlos: el.id === 'v3-etiketes-k' ? 'Ετικέτες κουμπιών' : (el.textContent ?? '').trim(), perigrafi: '' };
    const perigrafi = el.dataset.perigrafi || t.perigrafi;
    tip.replaceChildren();
    const b = doc.createElement('b'); b.textContent = t.titlos; tip.append(b);
    if (perigrafi && perigrafi !== t.titlos) { const s = doc.createElement('span'); s.textContent = perigrafi; tip.append(s); }
    tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - w - 4))}px`;
    tip.style.top = `${Math.min(r.bottom + 6, win.innerHeight - tip.offsetHeight - 4)}px`;
    // σκέτο σύμβολο: η υπόδειξη είναι το ίδιο το όνομά του, ο αναγνώστης οθόνης το λέει ήδη
    if (!symvolo) el.setAttribute('aria-describedby', tip.id);
    tipEl = el;
    if (afi) xronos = win.setTimeout(kryfsiTip, o.ypodeixiAfisMs ?? YPODEIXI_AFIS_MS);
  };
  const stoxosTip = e => {
    const el = e.target?.closest?.('[data-entoli], #v3-etiketes-k, button[aria-label]');
    return el && (el.matches('[data-entoli], #v3-etiketes-k') || koumpiSymvolo(el)) ? el : null;
  };
  doc.addEventListener('pointerover', e => { const el = stoxosTip(e); if (el !== patimeno) patimeno = null; if (el && el !== tipEl && el !== patimeno) { kryfsiTip(); xronos = win.setTimeout(() => deixeTip(el), 350); } }, { signal });
  doc.addEventListener('focusin', e => { const el = stoxosTip(e); if (el && !pontiki) { kryfsiTip(); deixeTip(el); } }, { signal });
  doc.addEventListener('pointerout', e => { if (stoxosTip(e) && !tip.contains(e.relatedTarget)) { clearTimeout(xronos); xronos = win.setTimeout(kryfsiTip, 120); } }, { signal });
  tip.addEventListener('pointerover', () => clearTimeout(xronos), { signal });
  tip.addEventListener('pointerout', () => { xronos = win.setTimeout(kryfsiTip, 120); }, { signal });
  doc.addEventListener('focusout', e => { if (stoxosTip(e)) kryfsiTip(); }, { signal });
  doc.addEventListener('pointerdown', e => { afi = e.pointerType === 'touch'; pontiki = !afi; patimeno = pontiki ? stoxosTip(e) : null; kryfsiTip(); }, { signal, capture: true });
  doc.addEventListener('keydown', e => { afi = pontiki = false; if (e.key === 'Escape' && !tip.hidden) kryfsiTip(); }, { signal, capture: true });

  // --- popover «Υπόβαθρο & πηγή»
  const popover = o.popover === false ? null : ftiaxePopover(doc, riza, mitroo, signal);
  if (popover) klisimo.push(popover.katastrofi);

  // --- κινητό (ADR-0017): ό,τι δεν είναι η βασική προβολή μπαίνει στο «⋯»
  const kinito = ergaleiaKinitou(doc);
  klisimo.push(kinito.katastrofi);
  // το μενού ή το πάνελ που ανοίγει η εντολή ζει στη γραμμή της: πρώτα ανοίγει το «⋯» (η παλέτα είναι δικό της παράθυρο)
  const patise = (k, x) => { if (x.id !== 'paleta') kinito.anoixe(k); k.click(); };

  // --- παλέτα εντολών (Ctrl+K)
  let pal = null;
  function anoixePaleta() {
    if (pal) { pal.klise(); return; }
    kryfsiTip();
    const efoxo = doc.activeElement;
    const kalymma = doc.createElement('div');
    kalymma.className = 'v3-pal';
    kalymma.innerHTML = '<div class="v3-pal-kouti" role="dialog" aria-modal="true" aria-label="Παλέτα εντολών"><input type="text" role="combobox" aria-expanded="true" aria-controls="v3-pal-lista" aria-label="Αναζήτηση εντολής" placeholder="Γράψε μια εντολή…" autocomplete="off" spellcheck="false"><ul id="v3-pal-lista" role="listbox" aria-label="Εντολές"></ul></div>';
    const eisodos = kalymma.querySelector('input'), lista = kalymma.querySelector('ul');
    let apotelesmata = [], thesi = 0;
    const zografise = () => {
      apotelesmata = filtraPaletas(mitroo, eisodos.value);
      thesi = Math.min(thesi, Math.max(0, apotelesmata.length - 1));
      lista.replaceChildren(...apotelesmata.map((x, i) => {
        const li = doc.createElement('li');
        const diathesimi = !!koumpiEntolis(riza, x);
        li.id = `v3-pal-${x.id}`; li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === thesi));
        if (!diathesimi) li.setAttribute('aria-disabled', 'true');
        const onomaEl = doc.createElement('span'); onomaEl.textContent = x.onoma;
        li.append(eikonidioSvg(doc, x.eikonidio), onomaEl);
        if (x.syntomefsi) { const k = doc.createElement('kbd'); k.textContent = keimenoSyntomefsis(x.syntomefsi); li.append(k); }
        // stopPropagation: αλλιώς το ίδιο κλικ φτάνει στο document και κλείνει το μενού που μόλις άνοιξε η εντολή (menou.js)
        li.addEventListener('click', e => { e.stopPropagation(); ektelese(x); });
        return li;
      }));
      if (apotelesmata[thesi]) eisodos.setAttribute('aria-activedescendant', `v3-pal-${apotelesmata[thesi].id}`); else eisodos.removeAttribute('aria-activedescendant');
    };
    const klise = () => { kalymma.remove(); pal = null; if (efoxo?.isConnected) efoxo.focus?.(); };
    const ektelese = x => {
      const k = koumpiEntolis(riza, x);
      if (!k) return;
      klise();
      patise(k, x);
    };
    eisodos.addEventListener('input', () => { thesi = 0; zografise(); });
    eisodos.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); klise(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); thesi = Math.max(0, Math.min(apotelesmata.length - 1, thesi + (e.key === 'ArrowDown' ? 1 : -1))); zografise(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (apotelesmata[thesi]) ektelese(apotelesmata[thesi]); }
    });
    kalymma.addEventListener('pointerdown', e => { if (e.target === kalymma) klise(); });
    doc.body.append(kalymma);
    pal = { klise };
    zografise();
    eisodos.focus();
  }
  klisimo.push(() => pal?.klise());

  // --- συντομεύσεις
  doc.addEventListener('keydown', e => {
    if (e.defaultPrevented || pal) return;
    const x = entoliPliktrou(e, mitroo);
    if (!x) return;
    const k = koumpiEntolis(riza, x);
    if (!k) return;
    e.preventDefault();
    patise(k, x);
  }, { signal });

  // --- παρατηρητής: ό,τι ξαναγράφει η σελίδα (κείμενο κουμπιού, title) ξαναστολίζεται
  skanare();
  let anamoni = null;
  const mo = new win.MutationObserver(eggrafes => {
    anamoni ??= new Set();
    for (const g of eggrafes) {
      if (g.type === 'attributes') anamoni.add(g.target);
      else { anamoni.add(g.target); g.addedNodes.forEach(n => n.nodeType === 1 && anamoni.add(n)); }
    }
    queueMicrotask(() => {
      const kombi = [...(anamoni ?? [])].filter(n => n.isConnected && !tip.contains(n));
      anamoni = null;
      if (!kombi.length) return;
      // ένα κουμπί που ξαναγράφτηκε: ο γονιός του (το ίδιο το κουμπί ή ό,τι το περιέχει) ξανασκανάρεται
      const gonia = kombi.map(n => (n.closest?.('[data-entoli]') ?? n));
      skanare(gonia);
    });
  });
  mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] });

  return {
    katastrofi() { mo.disconnect(); ac.abort(); klisimo.forEach(f => f()); doc.documentElement.classList.remove('v3-etiketes-syntomi'); },
    tropos: () => tropos,
    orise,
    anoixePaleta,
    skanare: () => skanare(),
  };
}

/** Μετατόπιση (px, ≤ 0) ώστε το [aristera, dexia] να χωρά στο [min, max]· αν δεν χωρά ολόκληρο, μένει ορατή η αρχή του. */
export const metatopisiNaXora = (aristera, dexia, min, max) => Math.min(0, Math.max(max - dexia, min - aristera));

/** Φέρνει το ανοιχτό panel μέσα στο πλαίσιο που το κόβει (στενή οθόνη), με κενό `keno` px από την άκρη. */
function xoraPanel(panel, keno = 8) {
  panel.style.left = '';
  const doc = panel.ownerDocument;
  let min = 0, max = doc.documentElement.clientWidth;
  for (let g = panel.parentElement; g && g !== doc.body; g = g.parentElement) {
    if (doc.defaultView.getComputedStyle(g).overflowX === 'visible') continue;
    const r = g.getBoundingClientRect();
    min = Math.max(min, r.left); max = Math.min(max, r.right);
  }
  const r = panel.getBoundingClientRect();
  const dx = metatopisiNaXora(r.left, r.right, min + keno, max - keno);
  if (dx) panel.style.left = `${dx}px`;
}

/**
 * Ένα κουμπί «Υπόβαθρο & πηγή ▾» με popover, που μαζεύει τα τρία υπάρχοντα group της κάτοψης (#src Πηγή, #kmseg Κάτοψη, #ypovathro
 * Υπόβαθρο). Μετακινεί τα ίδια τα στοιχεία (ids και handlers μένουν): η λειτουργία τους δεν αλλάζει. Δείχνει την τρέχουσα κατάσταση
 * (τα πατημένα κουμπιά). Αν λείπουν τα group (άλλη σελίδα), δεν κάνει τίποτα.
 */
export function ftiaxePopover(doc, riza, mitroo, signal) {
  const periexomena = [['#src', 'Πηγή μέτρησης'], ['#kmseg', 'Κάτοψη'], ['#ypovathro', 'Υπόβαθρο']]
    .map(([s, t]) => [riza.querySelector(s), t]).filter(([el]) => el);
  if (!periexomena.length) return null;
  const x = mitroo.find(y => y.id === 'ypovathro-pigi');
  const arxi = periexomena[0][0];
  const kouti = doc.createElement('span');
  kouti.className = 'v3-pop';
  const koumpi = doc.createElement('button');
  koumpi.type = 'button'; koumpi.id = 'v3pop-k'; koumpi.dataset.entoli = x.id;
  koumpi.setAttribute('aria-haspopup', 'dialog'); koumpi.setAttribute('aria-expanded', 'false'); koumpi.setAttribute('aria-controls', 'v3pop');
  const et = doc.createElement('span'); et.className = 'v3-et';
  const onoma = doc.createTextNode(x.onoma);
  const katastasi = doc.createElement('span'); katastasi.className = 'v3-pop-kat';
  et.append(onoma, ' ', katastasi);
  koumpi.append(eikonidioSvg(doc, x.eikonidio), et, eikonidioSvg(doc, 'chevron-down'));
  const panel = doc.createElement('div');
  panel.id = 'v3pop'; panel.className = 'v3-pop-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', x.onoma); panel.hidden = true;
  for (const [el, titlos] of periexomena) {
    const h = doc.createElement('h3'); h.textContent = titlos;
    const par = el.parentNode;
    panel.append(h, el);
    if (par && el.id === 'src') el.dataset.proelevsi = par.id || 'k2bar';
  }
  kouti.append(koumpi, panel);
  const pinakas = periexomena[0][0];
  // μπαίνει εκεί που ήταν το πρώτο group
  const gonias = (riza.querySelector('#k2bar') ?? doc.body);
  gonias.insertBefore(kouti, gonias.querySelector('#k2msg') ?? null);
  void pinakas; void arxi;

  const ananeose = () => {
    const kat = periexomena
      .filter(([el]) => !el.hidden)
      .map(([el]) => el.querySelector('[aria-pressed="true"], .on, [aria-current="true"]')?.textContent?.trim())
      .filter(Boolean);
    katastasi.textContent = kat.length ? `· ${kat.join(' · ')}` : '';
  };
  const klise = (epistrofi = false) => {
    panel.hidden = true; koumpi.setAttribute('aria-expanded', 'false');
    if (epistrofi) koumpi.focus();
  };
  koumpi.addEventListener('click', () => {
    const anoixto = panel.hidden;
    panel.hidden = !anoixto; koumpi.setAttribute('aria-expanded', String(anoixto));
    if (anoixto) { xoraPanel(panel); panel.querySelector('button')?.focus(); }
  }, { signal });
  doc.addEventListener('pointerdown', e => { if (!panel.hidden && !kouti.contains(e.target)) klise(); }, { signal });
  kouti.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); klise(true); } }, { signal });
  const mo = new doc.defaultView.MutationObserver(ananeose);
  mo.observe(panel, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'class', 'hidden'] });
  ananeose();
  return {
    koumpi, panel,
    katastrofi() { mo.disconnect(); for (const [el] of periexomena) gonias.insertBefore(el, kouti); kouti.remove(); },
  };
}
