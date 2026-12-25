// Τα εργαλεία του 3D της μελέτης σε ΜΙΑ γραμμή στη βάση της οθόνης, όπως στους viewer της Autodesk και της Trimble: ένα εικονίδιο
// ανά εργαλείο, και το πάνελ του ανοίγει ακριβώς από πάνω μόνο στο πάτημα, ένα τη φορά. Πριν, κάθε εργαλείο είχε δική του σειρά,
// πάντα ανοιχτή, στη στοίβα #ctl3.
// - Κανένας δεύτερος μηχανισμός: η γραμμή είναι η ίδια .v3-fylla-grammi του κινητού (fylla_kinitou.js), που φαίνεται πια και στο
//   φαρδύ πλάτος, και τα πάνελ είναι τα ίδια στοιχεία μέσα στο .v3-gonia-elegxon. Κανένα δεν μετακινείται ούτε ξαναφτιάχνεται: το
//   CSS δείχνει μόνο τα μέρη του ανοιχτού εργαλείου (data-ergaleio), άρα τιμές, ακροατές και λίστες (panel_meletis.js) μένουν.
// - Εικονίδια, ετικέτες και υποδείξεις από το μητρώο εντολών (mitroo_entolon.js, grammi_ergaleion.js).
// - Η οδηγία ποντικιού δεν πιάνει χώρο: τις ίδιες κινήσεις τις γράφει η βοήθεια «?» (pliktra.js). Αληθινό μήνυμα στην ίδια θέση φαίνεται.
// - Το πάνελ «Θέματα» χωρίς ανοιχτά θέματα μένει ένα εικονίδιο στη γραμμή.
// Πληκτρολόγιο: WAI-ARIA APG «Toolbar» (ένα Tab για όλη τη γραμμή, βέλη / Home / End μέσα της), Esc κλείνει το πάνελ.
import { KENO_PX, KLASI as GONIA } from './gonia_elegxon.js';
import { KLASI as FYLLA, KLASI_GRAMMIS, mediaStenou, YPSOS_GRAMMIS_PX } from './fylla_kinitou.js';

export const ID_STYL = 'v3-grammi-3d-styl';
/** Ελεύθερο πλάτος δεξιά και αριστερά (px): οι άξονες (84 + 8 px, axones.js) και το κουμπί «Πίνακες» της σελίδας. */
export const PERITHORIO_PX = Object.freeze({ grammi: 130, panel: 100 });

const patimeno = (g, sel) => [...g.querySelectorAll(sel)].some(b => b.getAttribute('aria-pressed') === 'true');
/** Ομάδα 0 / 50 / 100 %: με κουμπί «Αρχική θέση» ισχύει αυτό, αλλιώς αρχική είναι το 0 %. Μικτή κατάσταση = αλλαγμένη. */
const kinisi = sel => g => {
  const o = g.querySelector(sel), r = o?.querySelector('input[type=range]');
  if (!r || o.hidden) return false;
  const arxiki = o.querySelector(':scope>button:not([data-t])');
  return arxiki ? arxiki.getAttribute('aria-pressed') !== 'true' : r.value !== '0' || r.hasAttribute('aria-valuetext');
};

/**
 * Τα εργαλεία, με τη σειρά της γραμμής.
 *   mera       τα στοιχεία του πάνελ (selectors)· το εργαλείο υπάρχει όσο κάποιο από αυτά δεν είναι hidden
 *   stoCut     τα μέρη είναι μέσα στην κάρτα #cut της σελίδας
 *   allagmeno  (γωνία) → η τιμή δεν είναι στην αρχική θέση
 *   diakoptis  κουμπί που ανοίγει / κλείνει μαζί με το πάνελ
 */
export const ERGALEIA = Object.freeze([
  { id: 'tomi', etiketa: 'Τομή', stoCut: true, mera: ['#cuth', 'label[for="cuth"]', '#cutv'], allagmeno: g => { const r = g.querySelector('#cuth'); return !!r && Number(r.value) < Number(r.max); } },
  { id: 'rola', etiketa: 'Ρολά', stoCut: true, mera: ['#kinRola'], allagmeno: kinisi('#kinRola') },
  { id: 'fylla', etiketa: 'Φύλλα', stoCut: true, mera: ['#kinFylla', '#opn'], allagmeno: kinisi('#kinFylla') },
  { id: 'epipla', etiketa: 'Έπιπλα', stoCut: true, mera: ['#kinEpipla', '#zonesLeit'], allagmeno: kinisi('#kinEpipla') },
  { id: 'opsi', etiketa: 'Όψη τοίχου', mera: ['#wv'] },
  { id: 'fos', etiketa: 'Ήλιος / Νύχτα', mera: ['.v3-ilios', '#sun'], allagmeno: g => patimeno(g, '.v3-ilios-koumpi,.v3-nyxta-koumpi,#sunb,#nightb') },
  { id: 'xartis', etiketa: 'Χάρτης', mera: ['.v3-xartis'], diakoptis: '.v3-xartis-koumpi' },
].map(Object.freeze));

/** Η οδηγία ποντικιού της σελίδας· κάθε άλλο κείμενο στην ίδια θέση είναι μήνυμα και φαίνεται. */
export const einaiMinima = keimeno => !!keimeno?.trim() && !/^\s*Σύρετε/.test(keimeno);

/** Ποιο κουμπί παίρνει την εστίαση με το πλήκτρο (WAI-ARIA APG «Toolbar»)· null για κάθε άλλο πλήκτρο. */
export function epomeniThesi(pliktro, thesi, plithos) {
  if (!plithos) return null;
  return { ArrowRight: (thesi + 1) % plithos, ArrowLeft: (thesi - 1 + plithos) % plithos, Home: 0, End: plithos - 1 }[pliktro] ?? null;
}

/** Το CSS (καθαρή συνάρτηση, για το τεστ). Τα !important νικούν inline θέσεις των πάνελ και κανόνες με #id της σελίδας. */
export function cssGrammis3d(ergaleia = ERGALEIA, { odigia = '#hint', monima = ['#isob'], perithorio = PERITHORIO_PX } = {}) {
  const R = `.${FYLLA}[data-grammi-3d]`, G = `.${GONIA}`, B = `${R} .${KLASI_GRAMMIS}`, TH = '.meleti-v3-themata';
  const ektos = `#ctl3>:not(#cut,${monima.join()}),${G}>:not(#ctl3,.meleti-v3-minima,${odigia})`;
  const apo = `calc(${YPSOS_GRAMMIS_PX + KENO_PX}px + var(--v3-gonia-ypsos,0px))`;
  return `${R}:not([data-ergaleio]) :is(#cut,${ektos}){display:none!important}
${ergaleia.map(e => `${R}[data-ergaleio="${e.id}"] :is(${e.stoCut ? '#cut>*' : '#cut'},${ektos}):not(${e.mera.join()}){display:none!important}`).join('\n')}
${R} ${G}>${odigia}:not([data-minima]),${B} [data-fyllo="provoli"],${R} .v3-xartis-koumpi{display:none!important}
${R}:not([data-fyllo]) ${G} :is(${monima.join()}),${R}:not([data-fyllo]) ${G}>${odigia}[data-minima]{visibility:visible!important}
${R} :is(#cut,#wv,#sun,.v3-ilios){flex-wrap:nowrap!important;max-width:100%;box-sizing:border-box;overflow-x:auto;scrollbar-width:thin;padding:var(--sp-1) var(--sp-2);white-space:nowrap}
${R} :is(#cut,#wv,#sun){background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-md);box-shadow:var(--sk-2)}
${R} :is(#cut,#wv,#sun,.v3-ilios,.kin)>*{flex:none}
${R} .kin{flex-wrap:nowrap}
${R} ${G} details>ul{white-space:normal}
${R} .kin>input[type=range]{width:120px}
${R} :is(#cut,#wv,#sun) :is(button,select,summary){min-height:max(32px,var(--stoxos-afis,0px))}
${R} :is(.kin,#cut) summary{display:list-item;align-content:center}
${R} :is(#cut,#sun) input[type=range]{min-height:max(24px,var(--stoxos-afis,0px))}
${R} .v3-ilios-pinakas{flex-wrap:nowrap!important;max-width:none!important;padding:0!important;border:0!important;box-shadow:none!important}
${R} .v3-ilios-endeixi{white-space:normal;min-width:200px;max-width:320px}
${B}{scrollbar-width:none}
${B} button{position:relative;flex:none;min-width:44px;font-size:var(--fs-xs)}
${B} [data-ergaleio][aria-expanded="true"]{background:var(--sea);color:var(--on-sea);border-color:var(--sky);box-shadow:inset 0 0 0 1px var(--sky)}
${B} [data-allagmeno]::after{content:"";position:absolute;top:3px;right:3px;border:4px solid var(--orange);border-radius:50%;outline:1px solid var(--card)}
${B} .v3-fylla-kleisimo{position:sticky;right:0;z-index:1}
${R} .v3-klimaka{bottom:${apo}!important}
@media ${mediaStenou()}{
${R}:not([data-fyllo]) ${G}{bottom:${YPSOS_GRAMMIS_PX + KENO_PX}px!important}
${R}[data-fyllo] .v3-klimaka{display:none!important}
${R} :is(#cut,.kin):has(details[open]>ul){flex-wrap:wrap!important;white-space:normal}
}
@media not all and ${mediaStenou()}{
${B}{display:flex;position:absolute;left:0;right:0;bottom:0;z-index:8;width:fit-content;max-width:calc(100% - ${2 * perithorio.grammi}px);height:${YPSOS_GRAMMIS_PX}px;margin-inline:auto;padding:1px var(--sp-1);gap:var(--sp-1);box-sizing:border-box;align-items:center;overflow-x:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-bottom:0;border-radius:var(--r-md) var(--r-md) 0 0;box-shadow:var(--sk-2)}
${B} :is([data-fyllo]:not([data-fyllo="themata"]),[data-proxy],[hidden]){display:none!important}
${R} ${G}{left:0!important;right:0!important;bottom:${YPSOS_GRAMMIS_PX + KENO_PX}px!important;width:fit-content;max-width:calc(100% - ${2 * perithorio.panel}px)!important;margin-inline:auto;align-items:center!important}
${R} .v3-simeia-ypomnima{bottom:${apo}!important}
${R}:has(${TH}:not([data-anoixta="0"])) .${KLASI_GRAMMIS} [data-fyllo="themata"]{display:none!important}
${R}:not([data-fyllo="themata"]) ${TH}[data-anoixta="0"]:not(:has(${TH}-forma:not([hidden]),${TH}-minima:not(:empty),${TH}-epilogi:not([hidden]))){display:none!important}
}`;
}

/**
 * Συνδέει τα εργαλεία στη γραμμή του πλαισίου `pl` (.meleti-v3, με στημένα fylla_kinitou.js και gonia_elegxon.js).
 * @returns {{anoixe(id: string): void, kleise(): void, anoixto(): string|null, katastrofi(): void}}
 */
export function syndeseErgaleia(pl, { ergaleia = ERGALEIA, odigia = '#hint' } = {}) {
  const doc = pl.ownerDocument, win = doc.defaultView;
  const grammi = pl.querySelector(`.${KLASI_GRAMMIS}`), gonia = pl.querySelector(`.${GONIA}`);
  const provoli = grammi?.querySelector('[data-fyllo="provoli"]'), x = grammi?.querySelector('.v3-fylla-kleisimo');
  if (!gonia || !provoli || !x) return { anoixe() {}, kleise() {}, anoixto: () => null, katastrofi() {} };
  if (!doc.head.querySelector(`#${ID_STYL}`)) {
    const st = doc.createElement('style');
    st.id = ID_STYL; st.textContent = cssGrammis3d(ergaleia, { odigia });
    doc.head.append(st);
  }
  const ac = new win.AbortController(), { signal } = ac;
  const koumpia = new Map();
  let tora = null, teleftaio = null;
  const meros = e => e.mera.map(m => gonia.querySelector(m)).find(m => m && !m.hidden) ?? null;
  const diakoptis = (e, nai) => { const b = e?.diakoptis && gonia.querySelector(e.diakoptis); if (b && (b.getAttribute('aria-pressed') === 'true') !== nai) b.click(); };
  const ergaleio = id => ergaleia.find(e => e.id === id);

  for (const e of ergaleia) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'k-btn k-btn--pykno'; b.dataset.ergaleio = e.id; b.textContent = e.etiketa;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { teleftaio = b; if (tora === e.id) kleise(); else anoixe(e.id); }, { signal });
    koumpia.set(e.id, b);
    provoli.parentElement.insertBefore(b, grammi.querySelector('[data-fyllo]'));
  }
  grammi.setAttribute('aria-label', 'Εργαλεία του 3D');
  pl.toggleAttribute('data-grammi-3d', true);
  grammi.after(gonia);   // μετά τη γραμμή και στο DOM: το Tab από το εικονίδιο πάει στο πάνελ του (WCAG 2.4.3)

  function vale(id) {
    if (tora === id) return;
    const prin = ergaleio(tora);
    // κλειστό πάνελ: και οι λίστες του κλειστές (μαζί και η ένδειξη των ζωνών στο 3D)
    for (const d of gonia.querySelectorAll('details[open]')) d.open = false;
    tora = id;
    if (id) pl.dataset.ergaleio = id; else delete pl.dataset.ergaleio;
    diakoptis(prin, false); diakoptis(ergaleio(id), true);
  }
  function anoixe(id) {
    if (!koumpia.has(id)) return;
    vale(id);
    if (pl.dataset.fyllo !== 'provoli') provoli.click();   // το ίδιο «ένα τη φορά» με τα φύλλα (Θέματα, Επιλογή …)
    ananeose();
  }
  function kleise() {
    if (pl.dataset.fyllo === 'provoli') provoli.click();
    vale(null); ananeose();
  }

  /** Ένα Tab για όλη τη γραμμή: tabindex 0 μόνο στο τελευταίο ορατό που είχε την εστίαση, αλλιώς στο πρώτο. */
  const orata = () => [...grammi.querySelectorAll('button')].filter(b => b.getClientRects().length);
  function stasiTab() {
    const l = orata();
    if (!l.length) return;
    const stasi = l.find(b => b === doc.activeElement) ?? l.find(b => b.tabIndex === 0 && b.dataset.stasi === '') ?? l[0];
    for (const b of grammi.querySelectorAll('button')) { b.tabIndex = b === stasi ? 0 : -1; if (b === stasi) b.dataset.stasi = ''; else delete b.dataset.stasi; }
  }
  /** Η γραμμή από την κατάσταση των πάνελ: μία πηγή, τα ίδια τα στοιχεία. */
  function ananeose() {
    if (tora && (pl.dataset.fyllo !== 'provoli' || !meros(ergaleio(tora)))) {
      if (pl.dataset.fyllo === 'provoli') provoli.click();
      vale(null);
    } else if (!tora && pl.dataset.fyllo === 'provoli') vale(ergaleia.find(meros)?.id ?? null);   // το άνοιξε άλλος: ποτέ άδειο πάνελ
    for (const e of ergaleia) {
      const b = koumpia.get(e.id), m = meros(e), allagmeno = !!m && !!e.allagmeno?.(gonia);
      if (b.hidden !== !m) b.hidden = !m;   // μόνο σε αλλαγή: ο παρατηρητής ακούει το hidden της γραμμής
      if (m) { m.id ||= `v3-ergaleio-${e.id}`; b.setAttribute('aria-controls', m.id); } else b.removeAttribute('aria-controls');
      b.setAttribute('aria-expanded', String(tora === e.id));
      b.toggleAttribute('data-allagmeno', allagmeno);
      if (e.allagmeno) b.setAttribute('aria-label', allagmeno ? `${e.etiketa}, αλλαγμένο` : e.etiketa);
    }
    const h = gonia.querySelector(`:scope>${odigia}`);
    h?.toggleAttribute('data-minima', einaiMinima(h.textContent));
    stasiTab();
  }

  x.addEventListener('click', () => { if (teleftaio?.getClientRects().length) teleftaio.focus(); }, { signal });
  grammi.addEventListener('focusin', stasiTab, { signal });
  grammi.addEventListener('keydown', e => {
    const l = orata(), n = epomeniThesi(e.key, l.indexOf(e.target.closest('button')), l.length);
    if (n == null || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault(); e.stopPropagation();
    l[n].focus(); l[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, { signal });
  const esc = e => {
    if (e.key !== 'Escape' || e.defaultPrevented || !tora) return;
    const b = koumpia.get(tora);
    e.preventDefault(); e.stopPropagation();
    kleise(); b.focus();
  };
  // στη γραμμή και στο πάνελ με capture (ο Ήλιος κρατά τα πλήκτρα του)· αλλού μόνο αν κανείς άλλος δεν πήρε το Esc
  for (const el of [grammi, gonia]) el.addEventListener('keydown', esc, { capture: true, signal });
  doc.addEventListener('keydown', e => {
    esc(e);
    if (e.key === 'Escape' && !e.defaultPrevented && pl.dataset.fyllo && !win.matchMedia(mediaStenou()).matches) { e.preventDefault(); x.click(); }
  }, { signal });
  gonia.addEventListener('input', ananeose, { signal });
  win.addEventListener('resize', stasiTab, { signal });
  const mo = new win.MutationObserver(ananeose);
  mo.observe(pl, { attributes: true, attributeFilter: ['data-fyllo', 'hidden'] });
  mo.observe(gonia, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  mo.observe(grammi, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  // η κλίμακα και το υπόμνημα του 3D στέκονται πάνω από ό,τι δείχνει το πάνελ (και από τα μηνύματά του)
  const ro = new win.ResizeObserver(() => { pl.style.setProperty('--v3-gonia-ypsos', gonia.offsetHeight ? `${gonia.offsetHeight + KENO_PX}px` : '0px'); stasiTab(); });
  ro.observe(gonia); ro.observe(grammi);
  ananeose();
  return {
    anoixe, kleise, anoixto: () => tora,
    katastrofi() {
      kleise(); ac.abort(); mo.disconnect(); ro.disconnect();
      for (const b of koumpia.values()) b.remove();
      pl.removeAttribute('data-grammi-3d');
    },
  };
}

/**
 * Το 3D της μελέτης φτιάχνεται την πρώτη φορά που πατιέται «3D»: περιμένει το πλαίσιό του μέσα στο `goneas` (#stage) και συνδέει τα εργαλεία.
 * @returns {() => void} αποσύνδεση
 */
export function grammi3d(goneas, epiloges = {}) {
  const win = goneas?.ownerDocument?.defaultView;
  if (!win) return () => {};
  let api = null;
  const vres = () => {
    const pl = goneas.querySelector(`:scope>.${FYLLA}`);
    if (pl) { mo.disconnect(); api = syndeseErgaleia(pl, epiloges); }
  };
  const mo = new win.MutationObserver(vres);
  mo.observe(goneas, { childList: true });
  vres();
  return () => { mo.disconnect(); api?.katastrofi(); };
}
