// ΣΥΝ-01 φάση 2 (#56): λίστα θεμάτων BCF στο 3D, με φίλτρο σοβαρότητας (Κρίσιμο / Σημαντικό / Μικρό, με μετρητές),
// αλλαγή κατάστασης και υπεύθυνου, και άνοιγμα θέματος = όψη του (viewpoint BCF 3.0, opseis.js) + επιλογή των στοιχείων του
// (BCF Components = IfcGuid του IFC, epilogi.vres). Τα θέματα ΔΕΝ αποθηκεύονται εδώ: κάθε αλλαγή πάει στη σελίδα με allagi(θέμα),
// και η σελίδα αποφασίζει πού γράφεται. Όπως το dentro.js: εμφάνιση ΜΕΣΑ σε δοχείο της σελίδας, κλάσεις v3-themata-*.
import { ftiaxeSyndesmo } from './syndesmos_thematos.js';
import { eikonidioSvg } from './grammi_ergaleion.js';
import { etiketaArithmou } from './arithmoi_thematon.js';
import { EIDIKOTITES, KATASTASEIS, SOVAROTITES, egkyroThema, etiketaThematos, filtroSovarotitas, onomaEidikotitas } from './themata.js';
import { KATASTASEIS_FILTROU, KLEISTO, PROS_ELEGXO, filtroKatastasis, filtroThematon, keimenoProsElegxo, metrisiKatastaseon } from './filtro_thematon.js';

// ΘΕΜ-BCF (Γιώργος 21/12/2026, BCF 3.0 / BIMcollab / ACC): φίλτρο κατάστασης στο πάνελ (κοινό με τις καρφίτσες 2D / 3D):
// κουμπιά ανά ανοιχτή κατάσταση με μετρητές, «Εμφάνιση κλειστών» (κλειστό από προεπιλογή), ένδειξη «n προς έλεγχο».
// Ροή επαλήθευσης του BCF: ο διορθωτής βάζει «Προς έλεγχο» (η γέφυρα, όταν το issue κλείνει με συγχωνευμένο PR)· στη γραμμή
// «Προς έλεγχο» φαίνονται «✓ Επαλήθευση — Κλείσιμο» και «↺ Επαναφορά (Ανοιχτό)». Γράφονται με τον ΙΔΙΟ δρόμο (allagi → σελίδα
// → βάση, κανόνες: «Κλειστό» μόνο ο διαχειριστής).
// ΘΕΜ-ΑΡ (Γιώργος 22/12/2026): ο αριθμός του issue («#336», arithmoi_thematon.js) στη θέση του κωδικού του κανόνα· ο κωδικός
// («ΘΕΜ-01») μένει στο tooltip. Χωρίς αριθμό ακόμη: ο κωδικός, όπως πριν.

/**
 * Τα στοιχεία του θέματος στους ΦΟΡΤΩΜΕΝΟΥΣ ορόφους.
 * @returns {{vrethikan: {orofos: string, id: number}[], leipoun: string[]}}  leipoun = IfcGuid χωρίς στοιχείο
 */
export function stoixeiaThematos(v3, thema) {
  const vrethikan = [], leipoun = [];
  for (const g of thema.stoixeia) {
    const v = v3.epilogi.vres(g);
    if (v.length) vrethikan.push(...v); else leipoun.push(g);
  }
  return { vrethikan, leipoun };
}

/**
 * Άνοιγμα θέματος: πρώτα η όψη του, αν έχει (φορτώνει όροφο, τομή, ορατότητα, κάμερα), ΜΕΤΑ η επιλογή των στοιχείων του,
 * ώστε να βρεθούν και στοιχεία ορόφου που μόλις φορτώθηκε. Θέμα χωρίς στοιχεία που να βρίσκονται = καμία επιλογή.
 * @returns {Promise<{ok: boolean, akyri?: boolean, minima?: string|null, epilegmena?: number, leipoun?: string[]}>}
 */
export async function anoixeThema(v3, thema, opsi = null) {
  const t = egkyroThema(thema);
  if (!t) return { ok: false, minima: 'Το θέμα δεν διαβάζεται.' };
  let minima = null;
  if (opsi) {
    const r = await v3.opsi.anoixe(opsi);
    if (r.akyri) return { ok: true, akyri: true };   // στο μεταξύ ζητήθηκε άλλη όψη: ισχύει εκείνη
    if (!r.ok) minima = r.minima;
  }
  const { vrethikan, leipoun } = stoixeiaThematos(v3, t);
  v3.epilogi.polla(vrethikan, 'nea', 'themata');
  return { ok: !minima, minima, epilegmena: vrethikan.length, leipoun };
}

// ΘΕΜ-ΠΙΝΕΖΑ (#231, Γιώργος 21/12/2026): η γραμμή δείχνει ΚΑΙ την εντολή διόρθωσης (BCF Description), όχι μόνο τον τίτλο
// (πολλοί τίτλοι μοιάζουν: «5ΟΣ · 40% · Τοίχος»): 1–2 γραμμές στη λίστα, όλο το κείμενο στο επιλεγμένο / ανοιγμένο θέμα,
// επιλέξιμο κείμενο + «Αντιγραφή». Το επιλεγμένο θέμα (κλικ σε καρφίτσα ή στη λίστα) φωτίζεται και έρχεται σε θέα (όπως ACC /
// BIMcollab: aria-current), φεύγει με Esc. Τα στυλ μπαίνουν inline με μεταβλητές + προεπιλογές, ώστε να δουλεύουν χωρίς CSS σελίδας.

/** Οι πρώτες `n` γραμμές (και ως `maxXar` χαρακτήρες) του κειμένου· perikopike = κόπηκε κάτι. Κενό / null → ''. */
export function syntomoKeimeno(keimeno, { grammes = 2, maxXar = 240 } = {}) {
  const k = typeof keimeno === 'string' ? keimeno.replace(/\r\n?/g, '\n').trim() : '';
  if (!k) return { keimeno: '', perikopike: false };
  const ol = k.split('\n');
  let syn = ol.slice(0, Math.max(1, grammes)).join('\n');
  if (syn.length > maxXar) syn = syn.slice(0, maxXar).trimEnd();
  const perikopike = syn.length < k.length;
  return { keimeno: perikopike ? `${syn}…` : syn, perikopike };
}

/**
 * «Από προηγούμενο»: οι εντολές διόρθωσης (perigrafi) των θεμάτων, μοναδικές, η πιο πρόσφατη πρώτη (dimiourgia),
 * το πολύ `orio`. Άκυρα θέματα και κενά κείμενα αγνοούνται· ίδιο κείμενο με άλλα κενά = ίδιο.
 */
export function prosfataKeimena(themata, { orio = 10 } = {}) {
  const ola = (themata || []).map(egkyroThema).filter(t => t && t.perigrafi)
    .sort((a, b) => (Date.parse(b.dimiourgia) || 0) - (Date.parse(a.dimiourgia) || 0));
  const eidame = new Set(), ap = [];
  for (const t of ola) {
    const kl = t.perigrafi.replace(/\s+/g, ' ').trim();
    if (eidame.has(kl)) continue;
    eidame.add(kl); ap.push(t.perigrafi);
    if (ap.length >= orio) break;
  }
  return ap;
}

/** Νέο επιλεγμένο θέμα: guid που υπάρχει στη λίστα, αλλιώς κανένα (null). */
export function neoEpilegmeno(themata, guid) {
  return guid && (themata || []).some(t => t && t.guid === guid) ? guid : null;
}

const STYL_ENTOLI = 'min-width:0;margin:0;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text;cursor:text;font-size:.92em;line-height:1.35';
const STYL_KLEISTI = ';display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden';
const STYL_EPILOGI = ';background:var(--hover);box-shadow:inset 3px 0 0 var(--focus)';

// ΘΕΜ-ΛΙΣΤΑ-UI (#269, Γιώργος 21/12/2026): στη στενή στήλη (~260–420 px) η γραμμή χάλαγε, γιατί η σελίδα δίνει στο <li> πλέγμα
// 4 στηλών και κάθε νέο στοιχείο (εντολή, «Αντιγραφή», επαλήθευση) γινόταν κελί του. Όπως οι λίστες θεμάτων BIMcollab / ACC,
// η γραμμή είναι στήλη από μπλοκ: (1) σοβαρότητα · σήμα κανόνα · εικονίδιο δεξιά, (2) τίτλος ως 2 γραμμές, (3) κατάσταση +
// υπεύθυνος, (4) [επαλήθευση], (5) εντολή + «Αντιγραφή» δεξιά. Inline στυλ (νικούν τις κλάσεις της σελίδας), flex / grid με
// min-width:0 και overflow-wrap:anywhere, χωρίς απόλυτη θέση.
const STYL_GR = 'display:flex;flex-direction:column;align-items:stretch;gap:4px;min-width:0;padding:6px 4px 6px 8px';
const STYL_KEFALI = 'display:flex;align-items:center;gap:6px;min-width:0';
const STYL_SOV = 'flex:none;white-space:nowrap';
// ADR-0017 (#644): το σήμα του κανόνα είναι .k-sima· εδώ μόνο ό,τι κρατά τη γραμμή μέσα στη στήλη (#269): block για να
// δουλεύει το «…» (το text-overflow δεν πιάνει σε inline-flex)
const STYL_SIMA = 'display:inline-block;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
const STYL_EIKONIDIO = 'flex:none;margin-left:auto';
const STYL_TITLOS = 'display:block;width:100%;min-width:0;margin:0;padding:0;text-align:left;font:inherit;font-weight:600;line-height:1.3;cursor:pointer';
const STYL_TITLOS_KEIMENO = 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;overflow-wrap:anywhere';
const STYL_SEIRA = 'display:flex;flex-wrap:wrap;gap:4px 6px;min-width:0';
const STYL_PEDIO = 'flex:1 1 7rem;min-width:0;max-width:100%';
const STYL_KOUMPI_SEIRAS = 'flex:0 1 auto;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left';
const STYL_ENTOLI_BLOK = 'display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:6px;align-items:start;min-width:0';
const STYL_ANTIGRAFI = 'flex:none;white-space:nowrap';

// ΘΕΜ-ΠΙΝΕΖΑ (#231, Γιώργος 21/12/2026): το κλειστό θέμα κρύβεται από το φίλτρο· όπως το «Undo» του Gmail / Jira, σύντομο μήνυμα
// «Το θέμα «…» έκλεισε — Αναίρεση» για ~10 ″, και ο μετρητής «Εμφάνιση κλειστών (n)» ξεχωρίζει.
const STYL_KLEISTA = 'display:inline-flex;align-items:center;gap:var(--sp-1);min-height:32px;font-weight:var(--fw-semibold);padding:0 var(--sp-2);border:1px solid var(--line);border-radius:var(--r-pill);cursor:pointer';
const STYL_TOAST = 'display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:.35rem 0;padding:.45rem .7rem;border-radius:var(--r-sm);background:var(--sea);color:var(--on-sea)';
// ADR-0017 (#644): κουμπιά = .k-btn .k-btn--pykno (32 px, 44 px με pointer:coarse)· σήματα = .k-sima· πεδία = .k-pedio
const KL_KOUMPI = 'k-btn k-btn--pykno';
export const XRONOS_ANAIRESIS = 10000;
/** Πόσο μένει το «Αναίρεση» (ADR-01 σημ. 5): επιλογή xronosAnairesis· η σταθερά πάνω = ψευδώνυμο. */
export const PROEPILOGES_LISTAS_THEMATON = Object.freeze({ xronosAnairesis: XRONOS_ANAIRESIS });
/** true όταν η αλλαγή palio → neo κλείνει το θέμα (τότε δείχνεται «Αναίρεση»). */
export const kleinei = (palio, neo) => !!palio && !!neo && palio.katastasi !== KLEISTO && neo.katastasi === KLEISTO;
/** Το κείμενο του μηνύματος μετά το κλείσιμο (ο τίτλος κόβεται στους 60 χαρακτήρες). */
export function minimaKleisimatos(thema) {
  const t = String(thema?.titlos || '').trim(), s = t.length > 60 ? t.slice(0, 59) + '…' : t;
  return s ? `Το θέμα «${s}» έκλεισε.` : 'Το θέμα έκλεισε.';
}
const leipounKeimeno = n => (n === 1 ? 'Δεν βρέθηκε 1 στοιχείο' : `Δεν βρέθηκαν ${n} στοιχεία`) + ' του θέματος στους φορτωμένους ορόφους.';

/**
 * Εμφάνιση της λίστας μέσα στο `doxeio`. Φίλτρο: κουμπιά-εναλλαγές (aria-pressed) ανά σοβαρότητα· κανένα πατημένο = όλα.
 * Σειρά: σοβαρότητα, κατάσταση, τίτλος (themata.taxinomisi). Άκυρα θέματα δεν φαίνονται.
 * @param {HTMLElement} doxeio
 * @param {object} v3  ο viewer (epilogi, opsi)
 * @param {{allagi?: (thema: object) => void, opsiGia?: (guid: string) => object|null, keimena?: object}} [rythmiseis]
 *   allagi: κάθε έγκυρη αλλαγή κατάστασης / υπεύθυνου · opsiGia: η αποθηκευμένη όψη του θέματος (ή null)
 * @returns {{ananeosi(themata: object[]): void, arithmoi(m: Map<string, number>): void, themata(): object[], katastrofi(): void}}
 */
export function listaThematonUI(doxeio, v3, { allagi = () => {}, opsiGia = () => null, keimena = {}, filtro = filtroThematon, xronosAnairesis = XRONOS_ANAIRESIS } = {}) {
  const K = {
    lista: 'Θέματα ελέγχου', filtro: 'Φίλτρο σοβαρότητας', kanena: 'Κανένα θέμα.', kanenaFiltro: 'Κανένα θέμα με αυτή τη σοβαρότητα.',
    katastasi: 'Κατάσταση', ypefthynos: 'Υπεύθυνος', filtroKat: 'Φίλτρο κατάστασης', kleista: 'Εμφάνιση κλειστών',
    epalitheusi: 'Επαλήθευση — Κλείσιμο', epalitheusiTitlos: 'Η διόρθωση ελέγχθηκε: το θέμα γίνεται «Κλειστό»',
    epanafora: '↺ Επαναφορά (Ανοιχτό)', epanaforaTitlos: 'Η διόρθωση δεν στέκει: το θέμα ξανανοίγει',
    kryfo: 'Το θέμα κρύβεται από το φίλτρο κατάστασης (π.χ. «Εμφάνιση κλειστών»).', anoixe: 'Δείξε το θέμα στο 3D', antigrafi: 'Αντιγραφή συνδέσμου θέματος', antigraftike: 'Ο σύνδεσμος αντιγράφηκε.', apotyxia: 'Δεν φτιάχτηκε σύνδεσμος για αυτή τη σελίδα.',
    entoli: 'Εντολή διόρθωσης', antigrafiEntolis: 'Αντιγραφή', antigrafiEntolisTitlos: 'Αντιγραφή της εντολής διόρθωσης (για νέο θέμα)',
    anairesi: 'Αναίρεση', anairesiTitlos: 'Το θέμα ξανανοίγει στην κατάσταση που είχε',
    antigraftikeEntoli: 'Η εντολή αντιγράφηκε.', xorisProxeiro: 'Δεν επιτρέπεται το πρόχειρο: επίλεξε το κείμενο και αντίγραψέ το με Ctrl+C.',
    ...keimena,
  };
  const egg = doxeio.ownerDocument;
  const styl = (e, c) => { if (e.style) e.style.cssText = c; };   // (ψεύτικο έγγραφο των τεστ: χωρίς style)
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const riza = el('section', 'v3-themata');
  riza.setAttribute('aria-label', K.lista);
  const filtra = el('div', 'v3-themata-filtra');
  filtra.setAttribute('role', 'group'); filtra.setAttribute('aria-label', K.filtro);
  const koumpia = SOVAROTITES.map(s => {
    const b = el('button', `v3-themata-chip ${KL_KOUMPI}`); b.type = 'button'; b.dataset.sovarotita = s; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (epiloges.has(s)) epiloges.delete(s); else epiloges.add(s);
      zografise();
    });
    return b;
  });
  filtra.append(...koumpia);
  // ΘΕΜ-BCF: φίλτρο κατάστασης (κοινό filtro: ίδιο με τις καρφίτσες) + «Εμφάνιση κλειστών» + «n προς έλεγχο»
  const filtraKat = el('div', 'v3-themata-filtra v3-themata-filtra-kat');
  filtraKat.setAttribute('role', 'group'); filtraKat.setAttribute('aria-label', K.filtroKat);
  const kchips = KATASTASEIS_FILTROU.map(k => {
    const b = el('button', `v3-themata-kchip ${KL_KOUMPI}`); b.type = 'button'; b.dataset.katastasi = k; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => filtro.enallagi(k));
    return b;
  });
  const kleistaEt = el('label', 'v3-themata-kleista'), kleista = el('input'), kleistaK = el('span');
  kleista.type = 'checkbox';
  kleista.addEventListener('change', () => filtro.orise({ emfanisiKleiston: kleista.checked }));
  kleistaEt.append(kleista, kleistaK); styl(kleistaEt, STYL_KLEISTA);
  const badge = el('span', 'v3-themata-elegxos-badge k-sima'); badge.setAttribute('role', 'status');
  filtraKat.append(...kchips, kleistaEt, badge);
  const lista = el('ul', 'v3-themata-lista');
  lista.setAttribute('aria-label', K.lista);
  const minima = el('p', 'v3-themata-minima'); minima.setAttribute('role', 'status');
  const toast = el('div', 'v3-themata-toast'); toast.setAttribute('role', 'status');
  // ΘΕΜ-ΛΙΣΤΑ-UI (#269): το inline display:flex νικούσε το [hidden]{display:none} της σελίδας → κενή σκούρα μπάρα· το display ακολουθεί το hidden
  const toastOrato = nai => { toast.hidden = !nai; styl(toast, STYL_TOAST + (nai ? '' : ';display:none')); };
  toastOrato(false);
  let toastXr = null;
  const krypseToast = () => { if (toastXr) egg.defaultView?.clearTimeout?.(toastXr); toastXr = null; toastOrato(false); toast.replaceChildren(); };
  /** «Το θέμα «…» έκλεισε — Αναίρεση»: η αναίρεση γυρίζει το θέμα στην προηγούμενη κατάσταση. */
  function deixeToast(neo, proigoumeni) {
    krypseToast();
    const b = el('button', `v3-themata-anairesi ${KL_KOUMPI}`, K.anairesi); b.type = 'button'; b.title = K.anairesiTitlos;
    b.addEventListener('click', () => { krypseToast(); allaxePedio(neo.guid, 'katastasi', proigoumeni, 'katastasi'); });
    toast.append(el('span', null, minimaKleisimatos(neo)), b); toastOrato(true);
    toastXr = egg.defaultView?.setTimeout?.(krypseToast, xronosAnairesis) ?? null;
    return b;
  }
  riza.append(filtra, filtraKat, toast, lista, minima);
  doxeio.append(riza);

  let themata = [], epilegmeno = null, arithmoi = new Map();   // guid του φωτισμένου θέματος (καρφίτσα / λίστα) ή null
  const epiloges = new Set();
  // Esc: φεύγει η επισήμανση (δεν σταματά το Esc για τη σελίδα / το 3D)
  const pliktro = e => { if (e.key === 'Escape' && epilegmeno) epilexe(null); };
  egg.addEventListener?.('keydown', pliktro);   // (έγγραφο χωρίς συμβάντα, π.χ. ψεύτικο των τεστ: χωρίς Esc)
  const offFiltro = filtro.on(() => zografise());

  /** onomaTimis: το κείμενο που φαίνεται για κάθε τιμή (π.χ. «Στατικό» για «S»)· η τιμή που γράφεται μένει ο κωδικός. */
  function epilogi(onoma, times, timi, allaxe, onomaTimis = x => x) {
    const s = el('select', `v3-themata-${onoma} k-pedio`);
    s.setAttribute('aria-label', K[onoma]); styl(s, STYL_PEDIO);
    for (const x of times) { const o = el('option', null, onomaTimis(x)); o.value = x; o.selected = x === timi; s.append(o); }
    s.addEventListener('change', () => allaxe(s.value));
    return s;
  }

  /** Αλλαγή ενός πεδίου: μόνο αν το θέμα μένει έγκυρο· η σελίδα το μαθαίνει με allagi(). estiasi = πεδίο που κρατά την εστίαση. */
  function allaxePedio(guid, pedio, timi, estiasi = pedio) {
    const i = themata.findIndex(t => t.guid === guid);
    const neo = i < 0 ? null : egkyroThema({ ...themata[i], [pedio]: timi });
    if (!neo) { zografise(); return; }
    const palio = themata[i];
    themata[i] = neo;
    allagi(neo);
    if (kleinei(palio, neo) && !filtroKatastasis([neo], filtro.pare()).length) {   // κρύφτηκε: εστίαση στην «Αναίρεση»
      zografise(); minima.textContent = K.kryfo; deixeToast(neo, palio.katastasi).focus?.(); return;
    }
    if (kleinei(palio, neo)) deixeToast(neo, palio.katastasi);
    zografise(guid, estiasi);
  }

  function grammi(t) {
    const g = el('li', 'v3-themata-gr');
    g.dataset.guid = t.guid; g.dataset.sovarotita = t.sovarotita; g.dataset.katastasi = t.katastasi;
    const sov = el('span', 'v3-themata-sov', t.sovarotita); styl(sov, STYL_SOV);
    const epil = t.guid === epilegmeno;
    styl(g, STYL_GR + (epil ? STYL_EPILOGI : ''));
    if (epil) { g.className += ' v3-themata-epilegmeno'; g.setAttribute('aria-current', 'true'); }
    // ο τίτλος: ως 2 γραμμές με «…»· ολόκληρος στο κείμενο του κουμπιού (όνομα για αναγνώστη οθόνης) και στο title
    const anoixe = el('button', 'v3-themata-anoixe'); anoixe.type = 'button'; styl(anoixe, STYL_TITLOS);
    const titlos = el('span', 'v3-themata-titlos', t.titlos); styl(titlos, STYL_TITLOS_KEIMENO);
    anoixe.append(titlos);
    const ar = etiketaArithmou(arithmoi.get(t.guid)), kanonas = `${t.kanonas.kodikos} · ${t.kanonas.arthro}`;
    anoixe.title = `${ar ? `${ar} ` : ''}${t.titlos}\n${K.anoixe} · ${kanonas}`;
    anoixe.addEventListener('click', async () => {
      epilexe(t.guid, { estiasi: true });
      const r = await anoixeThema(v3, t, opsiGia(t.guid));
      if (r.akyri) return;
      const leipoun = r.leipoun?.length ? leipounKeimeno(r.leipoun.length) : '';
      minima.textContent = [r.minima, leipoun].filter(Boolean).join(' ');
    });
    const kan = el('span', ar ? 'v3-themata-kanonas v3-themata-arithmos k-sima' : 'v3-themata-kanonas k-sima', etiketaThematos(t, ar));
    kan.title = ar ? `Θέμα ${ar} · ${kanonas}` : kanonas; styl(kan, STYL_SIMA);
    // ΕΙΚ-02 (#530): εικονίδιο Tabler «link» αντί για emoji· χωρίς createElementNS (τεστ) μένει άδειο με aria-label
    const syn = el('button', `v3-themata-syndesmos ${KL_KOUMPI}`); if (typeof egg.createElementNS === 'function') syn.append(eikonidioSvg(egg, 'link'));
    syn.type = 'button'; syn.title = K.antigrafi; syn.setAttribute('aria-label', K.antigrafi); styl(syn, STYL_EIKONIDIO);
    syn.addEventListener('click', async () => {
      const s = ftiaxeSyndesmo(egg.defaultView.location.href, t.guid);
      if (!s) { minima.textContent = K.apotyxia; return; }   // σελίδα που δεν είναι http(s): κανένας σύνδεσμος
      try { await egg.defaultView.navigator.clipboard.writeText(s); minima.textContent = K.antigraftike; }
      catch { minima.textContent = s; }   // χωρίς πρόχειρο (http, άρνηση): δείχνεται ο σύνδεσμος να τον αντιγράψει με το χέρι
    });
    const kefali = el('div', 'v3-themata-kefali'); styl(kefali, STYL_KEFALI);
    kefali.append(sov, kan, syn);
    const pedia = el('div', 'v3-themata-pedia'); styl(pedia, STYL_SEIRA);
    pedia.append(
      epilogi('katastasi', KATASTASEIS, t.katastasi, v => allaxePedio(t.guid, 'katastasi', v)),
      epilogi('ypefthynos', EIDIKOTITES, t.ypefthynos, v => allaxePedio(t.guid, 'ypefthynos', v), onomaEidikotitas));
    g.append(kefali, anoixe, pedia);
    if (t.katastasi === PROS_ELEGXO) {   // BCF: ο ελεγκτής επαληθεύει ή ξανανοίγει
      const kl = el('button', `v3-themata-epalitheusi ${KL_KOUMPI}`, K.epalitheusi); kl.type = 'button'; kl.title = K.epalitheusiTitlos;
      kl.addEventListener('click', () => allaxePedio(t.guid, 'katastasi', KLEISTO));
      const an = el('button', `v3-themata-epanafora ${KL_KOUMPI}`, K.epanafora); an.type = 'button'; an.title = K.epanaforaTitlos;
      an.addEventListener('click', () => allaxePedio(t.guid, 'katastasi', 'Ανοιχτό'));
      styl(kl, STYL_KOUMPI_SEIRAS); styl(an, STYL_KOUMPI_SEIRAS);
      const ep = el('div', 'v3-themata-elegxos'); styl(ep, STYL_SEIRA);
      ep.append(kl, an);
      g.append(ep);
    }
    if (t.perigrafi) {   // η εντολή διόρθωσης: 1–2 γραμμές, ολόκληρη στο επιλεγμένο· επιλέξιμη + «Αντιγραφή» δεξιά, στο ίδιο μπλοκ
      const { keimeno, perikopike } = syntomoKeimeno(t.perigrafi);
      const p = el('p', 'v3-themata-entoli', epil ? t.perigrafi : keimeno);
      p.setAttribute('aria-label', K.entoli);
      styl(p, STYL_ENTOLI + (epil ? '' : STYL_KLEISTI));
      if (perikopike) { p.title = t.perigrafi; p.setAttribute('aria-expanded', String(epil)); }
      const ant = el('button', `v3-themata-antigrafi ${KL_KOUMPI}`, K.antigrafiEntolis); ant.type = 'button'; ant.title = K.antigrafiEntolisTitlos; styl(ant, STYL_ANTIGRAFI);
      ant.addEventListener('click', async () => {
        try { await egg.defaultView.navigator.clipboard.writeText(t.perigrafi); minima.textContent = K.antigraftikeEntoli; }
        catch {   // χωρίς πρόχειρο (http, άρνηση): ολόκληρο το κείμενο, επιλεγμένο, για Ctrl+C
          p.textContent = t.perigrafi; styl(p, STYL_ENTOLI);
          const sel = egg.defaultView.getSelection?.(), r = egg.createRange?.();
          if (sel && r) { r.selectNodeContents(p); sel.removeAllRanges(); sel.addRange(r); }
          minima.textContent = K.xorisProxeiro;
        }
      });
      const blok = el('div', 'v3-themata-entoli-blok'); styl(blok, STYL_ENTOLI_BLOK);
      blok.append(p, ant);
      g.append(blok);
    }
    return g;
  }

  /** Φωτίζει το θέμα `guid` (null = κανένα) και το φέρνει σε θέα· χωρίς να ανοίγει όψη ή επιλογή στο 3D. */
  function epilexe(guid, { estiasi = false } = {}) {
    epilegmeno = neoEpilegmeno(themata, guid);
    zografise(...(estiasi && epilegmeno ? [epilegmeno, 'anoixe'] : []));   // κλικ στη λίστα: η εστίαση μένει στο κουμπί
    const e = epilegmeno && lista.querySelector(`[data-guid="${epilegmeno}"]`);
    if (e) e.scrollIntoView?.({ block: 'nearest' });
    return !!e;
  }

  /** Ξαναφτιάχνει τη λίστα· estiasi = [guid, πεδίο]: η εστίαση μένει στο ίδιο πεδίο του ίδιου θέματος (που ίσως άλλαξε θέση). */
  function zografise(...estiasi) {
    const { themata: anaSov, metrisi } = filtroSovarotitas(themata, epiloges);
    const f = filtro.pare(), orata = filtroKatastasis(anaSov, f), mk = metrisiKatastaseon(themata);
    koumpia.forEach(b => {
      const s = b.dataset.sovarotita;
      b.textContent = `${s} (${metrisi[s]})`;
      b.setAttribute('aria-pressed', String(epiloges.has(s)));
    });
    kchips.forEach(b => {
      const k = b.dataset.katastasi;
      b.textContent = `${k} (${mk[k]})`;
      b.setAttribute('aria-pressed', String(f.katastaseis.includes(k)));
    });
    kleista.checked = f.emfanisiKleiston; kleistaK.textContent = `${K.kleista} (${mk[KLEISTO]})`;
    badge.textContent = keimenoProsElegxo(mk[PROS_ELEGXO]); badge.hidden = !mk[PROS_ELEGXO];
    lista.replaceChildren(...orata.map(grammi));
    if (!orata.length) minima.textContent = themata.length ? K.kanenaFiltro : K.kanena;
    else if (minima.textContent === K.kanena || minima.textContent === K.kanenaFiltro) minima.textContent = '';
    if (estiasi.length) {
      const e = lista.querySelector(`[data-guid="${estiasi[0]}"] .v3-themata-${estiasi[1]}`);
      if (e) e.focus();
      else if (themata.some(t => t.guid === estiasi[0])) { minima.textContent = K.kryfo; kleista.focus(); }   // κρύφτηκε από το φίλτρο
    }
  }

  zografise();
  return {
    /** Νέα θέματα από τη σελίδα (π.χ. μετά από φόρτωση)· τα άκυρα αγνοούνται. Το φίλτρο μένει. */
    ananeosi(nea) { themata = (nea || []).map(egkyroThema).filter(Boolean); epilegmeno = neoEpilegmeno(themata, epilegmeno); zografise(); },
    themata: () => themata.map(t => egkyroThema(t)),
    /** ΘΕΜ-ΑΡ: guid → αριθμός issue (από akroasiArithmon)· ξαναζωγραφίζει. */
    arithmoi(m) { arithmoi = m instanceof Map ? m : new Map(); zografise(); },
    /** Άνοιγμα θέματος με το guid του (σύνδεσμος κοινοποίησης): όψη + επιλογή. false αν το θέμα δεν υπάρχει στη λίστα. */
    async anoixe(guid) {
      const t = themata.find(x => x.guid === guid);
      if (!t) return false;
      epilexe(guid);   // ΘΕΜ-ΠΙΝΕΖΑ: κλικ σε καρφίτσα → η γραμμή φωτίζεται και έρχεται σε θέα
      const r = await anoixeThema(v3, t, opsiGia(t.guid));
      const kryfo = filtroKatastasis([t], filtro.pare()).length ? '' : K.kryfo;
      if (!r.akyri) minima.textContent = [r.minima, r.leipoun?.length ? leipounKeimeno(r.leipoun.length) : '', kryfo].filter(Boolean).join(' ');
      return true;
    },
    /** Επισήμανση χωρίς άνοιγμα (π.χ. η σελίδα καθάρισε την επιλογή: epilexe(null)). false αν δεν φαίνεται στη λίστα. */
    epilexe,
    /** Το φωτισμένο θέμα (guid) ή null. */
    epilegmeno: () => epilegmeno,
    /** «Από προηγούμενο»: οι πρόσφατες εντολές διόρθωσης των θεμάτων της λίστας. */
    prosfataKeimena: (rythmiseis) => prosfataKeimena(themata, rythmiseis),
    katastrofi() { krypseToast(); offFiltro(); egg.removeEventListener?.('keydown', pliktro); riza.remove(); themata = []; epilegmeno = null; },
  };
}
