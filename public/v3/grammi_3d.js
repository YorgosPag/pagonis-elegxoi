// Τα εργαλεία του 3D (μελέτη και σελίδα ελέγχων, grammi_elegxon.js) σε ΜΙΑ γραμμή με μικρά εικονίδια στη βάση της οθόνης, όπως στους viewer της Autodesk και της
// Trimble. Κάθε εικονίδιο ανοίγει το δικό του μικρό πλαίσιο ακριβώς από πάνω του, ένα τη φορά. Πριν, κάθε εργαλείο είχε δική του
// σειρά, πάντα ανοιχτή: οκτώ σειρές στο κάτω μέρος του 3D.
// - Κανένας δεύτερος μηχανισμός: η γραμμή είναι η ίδια .v3-fylla-grammi του κινητού (fylla_kinitou.js), που φαίνεται πια και στο
//   φαρδύ πλάτος, και το πλαίσιο είναι το ίδιο .v3-gonia-elegxon. Κανένα χειριστήριο δεν ξαναφτιάχνεται: το CSS δείχνει μόνο τα
//   μέρη του ανοιχτού εργαλείου (data-ergaleio), άρα τιμές, ακροατές και λίστες (panel_meletis.js) μένουν.
// - Το ανθρωπάκι «Μπες μέσα» είναι το ίδιο κουμπί του anthropaki_ui.js μέσα στη γραμμή: σύρσιμο και κλικ όπως πριν.
// - Εικονίδια, ονόματα και υποδείξεις από το μητρώο εντολών (mitroo_entolon.js, grammi_ergaleion.js).
// - Η οδηγία της σελίδας φαίνεται ως την πρώτη χρήση του μοντέλου (odigia_mia_fora.js) και όχι μαζί με ανοιχτό πλαίσιο ή τα κουμπιά κίνησης μέσα σε χώρο· μετά οι
//   κινήσεις είναι στη «Βοήθεια» (κείμενα από το pliktra.js). Αληθινό μήνυμα στην ίδια θέση φαίνεται πάντα.
// - Το πάνελ «Θέματα» χωρίς ανοιχτά θέματα μένει ένα εικονίδιο στη γραμμή.
// Πληκτρολόγιο: WAI-ARIA APG «Toolbar» (ένα Tab για όλη τη γραμμή, βέλη / Home / End μέσα της), Esc κλείνει το πάνελ.
import { KENO_PX, KLASI as GONIA, valeStiGonia } from './gonia_elegxon.js';
import { KLASI as FYLLA, KLASI_GRAMMIS, KLASI_PROXY, mediaStenou, YPSOS_GRAMMIS_PX } from './fylla_kinitou.js';
import { PLIKTRA_3D } from './pliktra.js';

export const ID_STYL = 'v3-grammi-3d-styl';
/** Όρια: πλάτος του πλαισίου (px), ύψος του ως μέρος του ύψους του 3D (φαρδύ / στενό πλάτος), κενό από τη γραμμή και από την
 *  άκρη (px), ελεύθερο πλάτος δεξιά και αριστερά από τη γραμμή σε φαρδύ πλάτος (px: οι άξονες, 84 + 8 px, axones.js). */
export const ORIA = Object.freeze({ platosPx: 360, ypsos: 0.25, ypsosStenou: 0.35, kenoPx: 4, perithorioPx: 100 });
/** Ονόματα που αλλάζουν στο πλαίσιο: selector → κείμενο. */
export const ONOMATA = Object.freeze({ '#kinFylla>span:first-child': 'Πόρτες και παράθυρα' });
const PONTIKI = Object.freeze(['Σύρσιμο', 'Δεξί κλικ + σύρσιμο', 'Ροδέλα', 'Κλικ']);
const VOITHEIA = 'v3-grammi-voitheia', ANTHROPAKI = '.v3-mesa-anthropaki', YPOMNIMA = '.v3-simeia-ypomnima';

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
 *   aftomata   το στοιχείο το ζήτησε ο χρήστης από αλλού: μόλις εμφανιστεί, ανοίγει το πλαίσιό του
 */
export const ERGALEIA = Object.freeze([
  { id: 'opsi', etiketa: 'Όψη τοίχου', mera: ['#wv'] },
  { id: 'tomi', etiketa: 'Τομή', stoCut: true, mera: ['#cuth', 'label[for="cuth"]', '#cutv'], allagmeno: g => { const r = g.querySelector('#cuth'); return !!r && Number(r.value) < Number(r.max); } },
  { id: 'kinisi', etiketa: 'Κίνηση', stoCut: true, mera: ['#kinRola', '#kinFylla', '#opn', '#kinEpipla', '#zonesLeit'], allagmeno: g => ['#kinRola', '#kinFylla', '#kinEpipla'].some(k => kinisi(k)(g)) },
  { id: 'fos', etiketa: 'Ήλιος / Νύχτα', mera: ['.v3-ilios', '#sun'], allagmeno: g => patimeno(g, '.v3-ilios-koumpi,.v3-nyxta-koumpi,#sunb,#nightb') },
  { id: 'xartis', etiketa: 'Μικρός χάρτης', mera: ['.v3-xartis'], diakoptis: '.v3-xartis-koumpi' },
  { id: 'fosaeras', etiketa: 'Φως και αέρας', mera: ['.fa-3d'], aftomata: true },
  { id: 'voitheia', etiketa: 'Βοήθεια', mera: [`.${VOITHEIA}`] },
].map(Object.freeze));

const MONIMA = Object.freeze(['#isob']), MINIMA = '.meleti-v3-minima';
/**
 * Χειριστήρια του πλαισίου που δεν ανήκουν σε κανένα εργαλείο: το CSS τα κρύβει σε κάθε εργαλείο, άρα ο χρήστης δεν τα βρίσκει ποτέ.
 * @returns {Element[]} κενό = κάθε χειριστήριο έχει εργαλείο
 */
export function orfana(pl, ergaleia = ERGALEIA, { odigia = '#hint', monima = MONIMA } = {}) {
  const dika = [...ergaleia.flatMap(e => e.mera), ...monima, odigia, MINIMA].join();
  return [...pl.querySelectorAll(`.${GONIA} :is(button,input,select,textarea,summary,a[href])`)].filter(e => !e.closest(dika));
}

/** Η οδηγία ποντικιού της σελίδας· κάθε άλλο κείμενο στην ίδια θέση είναι μήνυμα και φαίνεται. */
export const einaiMinima = keimeno => !!keimeno?.trim() && !/^\s*Σύρετε/.test(keimeno);

/** Ποιο κουμπί παίρνει την εστίαση με το πλήκτρο (WAI-ARIA APG «Toolbar»)· null για κάθε άλλο πλήκτρο. */
export function epomeniThesi(pliktro, thesi, plithos) {
  if (!plithos) return null;
  return { ArrowRight: (thesi + 1) % plithos, ArrowLeft: (thesi - 1 + plithos) % plithos, Home: 0, End: plithos - 1 }[pliktro] ?? null;
}

/** Αριστερή άκρη του πλαισίου: στο κέντρο του εικονιδίου του, χωρίς να βγαίνει από το 3D. Όλα σε px. */
export const thesiPlaisiou = (kentro, platos, platos3d, keno = ORIA.kenoPx) => Math.max(keno, Math.min(kentro - platos / 2, platos3d - platos - keno));

/** Το CSS (καθαρή συνάρτηση, για το τεστ). Τα !important νικούν inline θέσεις των πάνελ και κανόνες με #id της σελίδας. */
export function cssGrammis3d(ergaleia = ERGALEIA, { odigia = '#hint', monima = MONIMA, syrtari = '#tpanel', oria = ORIA } = {}) {
  const R = `.${FYLLA}[data-grammi-3d]`, G = `.${GONIA}`, B = `${R} .${KLASI_GRAMMIS}`, TH = '.meleti-v3-themata';
  const ektos = `#ctl3>:not(#cut,${monima.join()}),${G}>:not(#ctl3,.meleti-v3-minima,${odigia})`;
  const apo = YPSOS_GRAMMIS_PX + oria.kenoPx, pc = x => `${+(x * 100).toFixed(2)}%`;
  const plaisio = `${R}[data-ergaleio] ${G},${R}[data-fyllo="ypomnima"] ${YPOMNIMA}`, selida = `body:has(${R}:not([hidden]))`;
  const kartes = ':is(#cut,#wv,#sun,.v3-ilios,.v3-ilios-pinakas,.v3z,.v3-kiniseis)';
  return `${R}:not([data-ergaleio]) :is(#cut,${ektos}){display:none!important}
${ergaleia.map(e => `${R}[data-ergaleio="${e.id}"] :is(${e.stoCut ? '#cut>*' : '#cut'},${ektos}):not(${e.mera.join()}){display:none!important}`).join('\n')}
${R}:is([data-ergaleio],[data-fyllo],:has(.v3-mesa-mesa:not([hidden]))) ${G}>${odigia}:not([data-minima]),${R}[data-ergaleio] .meleti-v3-minima,${R} .v3-xartis-koumpi,${B} :is([data-fyllo="provoli"],.v3-fylla-kleisimo),${R}:not([data-fyllo="ypomnima"]) ${YPOMNIMA},${selida} .${KLASI_PROXY}{display:none!important}
${R}:not([data-fyllo]) ${G} :is(${monima.join()}),${R}:not([data-fyllo]) ${G}>${odigia}{visibility:visible!important}
${R} ${G}>${odigia}:not([data-minima]){pointer-events:none!important}
${plaisio}{position:absolute!important;inset:auto auto ${apo}px var(--v3-plaisio-x,0px)!important;width:max-content!important;max-width:min(${oria.platosPx}px,calc(100% - ${2 * oria.kenoPx}px))!important;max-height:${pc(oria.ypsos)}!important;margin:0!important;padding:var(--sp-1) var(--sp-2)!important;box-sizing:border-box!important;overflow:hidden auto!important;overscroll-behavior:contain;scrollbar-width:thin;pointer-events:auto!important;z-index:7!important;background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--line)!important;border-radius:var(--r-md)!important;box-shadow:var(--sk-2)!important}
${R}[data-ergaleio] #ctl3{max-width:100%;gap:0}
${R}[data-ergaleio] ${kartes}{flex-wrap:wrap!important;gap:var(--sp-1)!important;max-width:100%!important;padding:0!important;background:none!important;color:inherit;border:0!important;box-shadow:none!important}
${R}[data-ergaleio] .kin{display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-1);width:100%}
${R}[data-ergaleio] .kin[hidden]{display:none}
${R}[data-ergaleio] :is(.v3z,.v3-kiniseis){display:flex;flex-direction:row}
${R} .kin>span:first-child{flex:0 0 84px;font-size:var(--fs-xs);line-height:1.2}
${R} .kin>input[type=range]{flex:1 1 60px;width:60px;min-width:60px}
${R}[data-ergaleio] :is(#cut,#wv,#sun) :is(button,select){min-height:max(28px,var(--stoxos-afis,0px));padding-block:0}
${R}[data-ergaleio] details{flex:1 1 100%;font-size:var(--fs-xs)}
${R}[data-ergaleio] summary{display:list-item;align-content:center;min-height:max(22px,var(--stoxos-afis,0px));padding-block:0}
${R}[data-ergaleio] ${G} details>ul{position:static!important;visibility:visible!important;width:auto!important;max-height:none!important;overflow:visible!important;overscroll-behavior:auto!important}
${R} .v3-xartis-kamvas{width:min(160px,calc(var(--v3-plaisio-ypsos,200px) - 36px))!important;height:auto!important;aspect-ratio:1}
${R} .${VOITHEIA} dl{display:grid;grid-template-columns:auto 1fr;gap:2px var(--sp-2);margin:0 0 var(--sp-1);font-size:var(--fs-xs)}
${R} .${VOITHEIA} :is(dt,dd){margin:0}
${R} .${VOITHEIA} dt{font-weight:var(--fw-semibold)}
${B}{scrollbar-width:none;justify-content:safe center}
${B} button{position:relative;flex:none;min-width:max(36px,var(--stoxos-afis,0px))!important;min-height:max(36px,var(--stoxos-afis,0px));padding:0 var(--sp-1);box-shadow:none!important}
${B} .v3-et{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${B} button[aria-expanded="true"]{background:var(--sea);color:var(--on-sea);border-color:var(--sky)}
${B} [data-allagmeno]::after{content:"";position:absolute;top:3px;right:3px;border:4px solid var(--orange);border-radius:50%;outline:1px solid var(--card)}
${R} :is(.v3-klimaka,.v3-minima,.v3-meri-endeixi,.v3-mesa){bottom:${apo + KENO_PX}px!important}
${R}:is([data-ergaleio],[data-fyllo]) :is(.v3-klimaka,.v3-meri-endeixi){visibility:hidden}
${selida} #stage>${syrtari}{bottom:${YPSOS_GRAMMIS_PX}px}
${selida} #stage>${syrtari}:not([style*="height"]){height:${pc(oria.ypsos)}}
@media ${mediaStenou()}{
${plaisio}{max-height:${pc(oria.ypsosStenou)}!important}
${R}:not([data-fyllo]) ${G}{bottom:${apo}px!important}
${R}:is([data-ergaleio],[data-fyllo="ypomnima"]) .v3-mesa{bottom:calc(${apo + KENO_PX}px + var(--v3-plaisio-y,0px))!important}
${selida} #stage>${syrtari}:not([style*="height"]){height:${pc(oria.ypsosStenou)}}
}
@media not all and ${mediaStenou()}{
${B}{display:flex;position:absolute;left:0;right:0;bottom:0;z-index:8;width:fit-content;max-width:calc(100% - ${2 * oria.perithorioPx}px);height:${YPSOS_GRAMMIS_PX}px;margin-inline:auto;padding:1px var(--sp-1);gap:var(--sp-1);box-sizing:border-box;align-items:center;overflow-x:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-bottom:0;border-radius:var(--r-md) var(--r-md) 0 0;box-shadow:var(--sk-2)}
${B} :is([data-fyllo="epilogi"],[hidden]){display:none!important}
${R}:has(${TH}:not([data-anoixta="0"])) .${KLASI_GRAMMIS} [data-fyllo="themata"]{display:none!important}
${R}:not([data-fyllo="themata"]) ${TH}[data-anoixta="0"]:not(:has(${TH}-forma:not([hidden]),${TH}-minima:not(:empty),${TH}-epilogi:not([hidden]))){display:none!important}
}`;
}

/** Το πλαίσιο «Βοήθεια»: οι κινήσεις του ποντικιού και της αφής· το κουμπί ανοίγει όλα τα πλήκτρα (pliktra.js), όταν το 3D τα έχει. */
function ftiaxeVoitheia(pl) {
  const doc = pl.ownerDocument, el = (t, k) => { const e = doc.createElement(t); if (k) e.textContent = k; return e; };
  const v = el('div'), dl = el('dl'), b = el('button', 'Όλα τα πλήκτρα');
  v.className = VOITHEIA; b.type = 'button'; b.className = 'k-btn k-btn--pykno';
  for (const p of PLIKTRA_3D.filter(x => PONTIKI.includes(x.pliktra))) dl.append(el('dt', p.pliktra), el('dd', p.keimeno));
  const pigi = () => pl.querySelector('.v3ge-voitheia');
  b.addEventListener('click', () => pigi()?.click());
  v.append(dl, b);
  valeStiGonia(pl, v, 9);
  return { stoixeio: v, ananeose: () => { const k = !pigi(); if (b.hidden !== k) b.hidden = k; } };
}

/**
 * Συνδέει τα εργαλεία στη γραμμή του πλαισίου `pl` (.meleti-v3, με στημένα fylla_kinitou.js και gonia_elegxon.js).
 * @returns {{anoixe(id: string): void, kleise(): void, anoixto(): string|null, katastrofi(): void}}
 */
export function syndeseErgaleia(pl, { ergaleia = ERGALEIA, odigia = '#hint', monima = MONIMA, oria: orismena = {}, onomata = ONOMATA, syrtari } = {}) {
  const doc = pl.ownerDocument, win = doc.defaultView, oria = { ...ORIA, ...orismena };
  const grammi = pl.querySelector(`.${KLASI_GRAMMIS}`), gonia = pl.querySelector(`.${GONIA}`);
  const provoli = grammi?.querySelector('[data-fyllo="provoli"]'), x = grammi?.querySelector('.v3-fylla-kleisimo');
  if (!gonia || !provoli || !x) return { anoixe() {}, kleise() {}, anoixto: () => null, katastrofi() {} };
  if (!doc.head.querySelector(`#${ID_STYL}`)) {
    const st = doc.createElement('style');
    st.id = ID_STYL; st.textContent = cssGrammis3d(ergaleia, { odigia, monima, oria, syrtari });
    doc.head.append(st);
  }
  const ac = new win.AbortController(), { signal } = ac;
  const koumpia = new Map(), voitheia = ftiaxeVoitheia(pl);
  let tora = null, teleftaio = null;
  // ομάδα με όλα τα παιδιά της hidden = δεν υπάρχει: ποτέ εικονίδιο με άδειο πλαίσιο
  const meros = e => e.mera.map(m => gonia.querySelector(m)).find(m => m && !m.hidden && !(m.children.length && [...m.children].every(c => c.hidden))) ?? null;
  const yparxan = new Set(), patimena = new Map(), eipothike = new WeakSet();
  const diakoptis = (e, nai) => { const b = e?.diakoptis && gonia.querySelector(e.diakoptis); if (b && (b.getAttribute('aria-pressed') === 'true') !== nai) b.click(); };
  const ergaleio = id => ergaleia.find(e => e.id === id);

  for (const e of ergaleia) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'k-btn k-btn--pykno'; b.dataset.ergaleio = e.id; b.textContent = e.etiketa;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { teleftaio = b; if (tora === e.id) kleise(); else anoixe(e.id); }, { signal });
    koumpia.set(e.id, b);
    grammi.append(b);
  }
  /** Η σειρά της γραμμής: εργαλεία, υπόμνημα, πίνακες, βοήθεια, ανθρωπάκι· τελευταία όσα υπάρχουν μόνο κατά περίπτωση. */
  function valeSeira() {
    const g = s => grammi.querySelector(s), lavi = pl.querySelector(ANTHROPAKI);
    if (lavi && !pl.querySelector('.v3-mesa')) lavi.remove();   // το 3D που το έφτιαξε έκλεισε
    const l = [...ergaleia.filter(e => e.id !== 'voitheia').map(e => koumpia.get(e.id)), g('[data-fyllo="ypomnima"]'), ...grammi.querySelectorAll('[data-proxy]'),
      koumpia.get('voitheia'), lavi?.isConnected ? lavi : null, g('[data-fyllo="themata"]'), g('[data-fyllo="epilogi"]'), provoli, x].filter(Boolean);
    if (l.some((b, i) => grammi.children[i] !== b)) grammi.append(...l);
  }
  valeSeira();
  for (const [s, k] of Object.entries(onomata)) { const e = gonia.querySelector(s); if (e) e.textContent = k; }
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

  /** Το πλαίσιο πάνω από το εικονίδιό του. */
  const plaisio = () => (tora ? [gonia, koumpia.get(tora)] : pl.dataset.fyllo === 'ypomnima' ? [pl.querySelector(YPOMNIMA), grammi.querySelector('[data-fyllo="ypomnima"]')] : []);
  function topothetise() {
    const [el, b] = plaisio(), p = pl.getBoundingClientRect();
    pl.style.setProperty('--v3-plaisio-ypsos', `${Math.round(p.height * (win.matchMedia(mediaStenou()).matches ? oria.ypsosStenou : oria.ypsos))}px`);
    if (!el || !b) return;
    const k = b.getBoundingClientRect();
    pl.style.setProperty('--v3-plaisio-y', `${el.offsetHeight}px`);   // στενή οθόνη: η «Έξοδος» της περιήγησης ανεβαίνει πάνω από το πάνελ
    pl.style.setProperty('--v3-plaisio-x', `${Math.round(thesiPlaisiou(k.left + k.width / 2 - p.left, el.offsetWidth, p.width, oria.kenoPx))}px`);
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
  let fylloPrin = null;
  function ananeose() {
    valeSeira(); voitheia.ananeose();
    const f = pl.dataset.fyllo ?? null, yp = pl.querySelector(YPOMNIMA);
    if (f === 'ypomnima' && fylloPrin !== f && yp) yp.open = true;   // ένα πάτημα, όχι δύο
    fylloPrin = f;
    if (tora && (pl.dataset.fyllo !== 'provoli' || !meros(ergaleio(tora)))) {
      if (pl.dataset.fyllo === 'provoli') provoli.click();
      vale(null);
    } else if (!tora && pl.dataset.fyllo === 'provoli') vale(ergaleia.find(meros)?.id ?? null);   // το άνοιξε άλλος: ποτέ άδειο πάνελ
    for (const o of orfana(pl, ergaleia, { odigia, monima })) {
      if (!eipothike.has(o)) { eipothike.add(o); win.console?.warn('γραμμή 3D: χειριστήριο χωρίς εργαλείο', o.id || o.className || o.textContent); }
    }
    for (const e of ergaleia.filter(x => x.aftomata)) {
      const nai = !!meros(e), neo = nai && !yparxan.has(e.id);
      if (nai) yparxan.add(e.id); else yparxan.delete(e.id);
      if (neo) { anoixe(e.id); return; }
    }
    // ο διακόπτης άλλαξε από άλλον (ο χάρτης ανοίγει μόνος του μέσα σε χώρο και κλείνει στην έξοδο): το πάνελ ακολουθεί, αλλιώς θα
    // ήταν ανοιχτό χωρίς να φαίνεται
    for (const e of ergaleia.filter(x => x.diakoptis)) {
      const nai = gonia.querySelector(e.diakoptis)?.getAttribute('aria-pressed') === 'true', prin = !!patimena.get(e.id);
      patimena.set(e.id, nai);
      if (nai !== prin && nai !== (tora === e.id)) { if (nai) anoixe(e.id); else kleise(); return; }
    }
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
    stasiTab(); topothetise();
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
    if (e.key !== 'Escape' || e.defaultPrevented || !tora || !grammi.getClientRects().length) return;   // κρυμμένο 3D: το Esc δεν είναι δικό του
    const b = koumpia.get(tora);
    e.preventDefault(); e.stopPropagation();
    kleise(); b.focus();
  };
  // στη γραμμή και στο πάνελ με capture (ο Ήλιος κρατά τα πλήκτρα του)· αλλού μόνο αν κανείς άλλος δεν πήρε το Esc
  for (const el of [grammi, gonia]) el.addEventListener('keydown', esc, { capture: true, signal });
  doc.addEventListener('keydown', e => {
    esc(e);
    const pin = grammi.querySelector('[data-proxy][aria-expanded="true"]');
    if (e.key === 'Escape' && !e.defaultPrevented && pin && !pl.hidden) { e.preventDefault(); pin.click(); pin.focus(); return; }
    if (e.key === 'Escape' && !e.defaultPrevented && pl.dataset.fyllo && !win.matchMedia(mediaStenou()).matches) { e.preventDefault(); x.click(); }
  }, { signal });
  gonia.addEventListener('input', ananeose, { signal });
  win.addEventListener('resize', () => { stasiTab(); topothetise(); }, { signal });
  grammi.addEventListener('scroll', topothetise, { passive: true, signal });
  const mo = new win.MutationObserver(ananeose);
  mo.observe(pl, { childList: true, attributes: true, attributeFilter: ['data-fyllo', 'hidden'] });
  mo.observe(gonia, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  mo.observe(grammi, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  const ro = new win.ResizeObserver(() => { stasiTab(); topothetise(); });
  for (const el of [pl, gonia, grammi]) ro.observe(el);
  ananeose();
  return {
    anoixe, kleise, anoixto: () => tora,
    katastrofi() {
      kleise(); ac.abort(); mo.disconnect(); ro.disconnect();
      for (const b of koumpia.values()) b.remove();
      voitheia.stoixeio.remove();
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
