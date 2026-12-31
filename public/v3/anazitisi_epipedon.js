// Αναζήτηση μέσα σε λίστα επιπέδων: της κάτοψης και του 3D (γραμμές .k-ep-* του lista_epipedon.js), σε όποια σελίδα κι αν είναι. Φιλτράρει ΜΟΝΟ τη
// λίστα· τι φαίνεται στο 3D δεν το αγγίζει. Ούτε τη θυμημένη κατάσταση των ομάδων: ανοίγουν με κλάση, άρα με το σβήσιμο είναι όπως ήταν.
// Πρότυπο: το πεδίο αναζήτησης στα Visibility/Graphics του Revit και στα Layers του Figma. Τίποτα του 3D δεν φορτώνει από εδώ.
import { eikonidioSvg } from './grammi_ergaleion.js';
import { KLASI } from './lista_epipedon.js';

export const KEIMENA = Object.freeze({
  etiketa: 'Αναζήτηση επιπέδου', katharismos: 'Καθαρισμός αναζήτησης', kanena: 'Δεν βρέθηκε επίπεδο',
  anenergo: 'Όσο ψάχνεις δεν φαίνονται όλα τα επίπεδα. Καθάρισε την αναζήτηση για να αλλάξεις πολλά μαζί.',
});
export const plithos = n => (n === 1 ? '1 επίπεδο' : n ? `${n} επίπεδα` : KEIMENA.kanena);

/** Χωρίς τόνους, κεφαλαία και τελικό σίγμα· «ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ» και «Κλειδιά και ντίζες» γίνονται σκέτες λέξεις. */
export const katharo = s => String(s ?? '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Λέξη που λέει ο κόσμος (αρχή της, χωρίς τόνους) → αρχές λέξεων που γράφει η λίστα. Ό,τι γράφει ήδη η λίστα δεν θέλει γραμμή. */
const SYNONYMA = Object.freeze([
  ['ρευμα ηλεκτρ', 'ισχυρα ασθενη φωτιστικ'], ['μπετ σκυροδεμ τσιμεντο', 'φερων θεμελιωσ μπετο'], ['κολον', 'υποστυλωμ'], ['δοκαρ', 'δοκο δοκαρ'],
  ['πριζα', 'πριζεσ'], ['καλωδι συρμα', 'καλωδι σχαρεσ κουτια'], ['σωλην', 'σωλην υδρευσ αποχετευσ θερμανσ ομβρια'], ['υδραυλικ', 'υδρευσ αποχετευσ ομβρια υγιειν'],
  ['νερο', 'υδρευσ ομβρια'], ['καλοριφερ', 'θερμανσ'], ['φωτα φωτισμ λαμπ', 'φωτιστικ'], ['ιντερνετ internet δικτυο τηλεφων', 'δεδομεν κατανεμητ'],
  ['τουβλ', 'τοιχοποιι'], ['παραθυρ πορτ τζαμ', 'κουφωμ'], ['μπαλκον βεραντ', 'εξωστ'], ['μονωσ', 'θερμοπροσοψ θερμομονωσ υγρομονωσ στεγανωσ'],
  ['κεραμιδ σκεπη ταρατσ', 'στεγη'], ['πλακακ', 'δαπεδ'], ['μπανι λεκαν νιπτηρ τουαλετ', 'υγιειν'], ['παντζουρ', 'ρολα'], ['σοβα', 'τελικη'],
  ['παρκινγκ parking αυτοκινητ', 'σταθμευσ'], ['χωμα οικοπεδο', 'εδαφοσ εκσκαφ επιχωσ'], ['σκαψιμ', 'εκσκαφ'], ['ξυλοτυπ', 'καλουπ'], ['λατακ', 'στηριγμ'],
  ['διαμερισμ', 'ακινητ'], ['δωματι', 'χωροι'],
].map(([apo, se]) => Object.freeze([apo.split(' '), se.split(' ')])));
const MIN_SYNONYMO = 3;   // λιγότερα γράμματα ταιριάζουν με πολλά

/** Το κείμενο του χρήστη → λέξεις με τα συνώνυμά τους· [] όταν δεν ψάχνει τίποτα. */
export const oroi = keimeno => katharo(keimeno).split(' ').filter(Boolean).map(lexi => ({
  lexi, synonyma: lexi.length < MIN_SYNONYMO ? [] : SYNONYMA.filter(([apo]) => apo.some(a => lexi.startsWith(a) || a.startsWith(lexi))).flatMap(([, se]) => se),
}));

/** Όλες οι λέξεις μέσα στο κείμενο; Κομμάτι λέξης αρκεί· ένα γράμμα μόνο του και τα συνώνυμα θέλουν αρχή λέξης. */
export function tairiazei(l, keimeno) {
  const k = ` ${katharo(keimeno)}`, arxi = x => k.includes(` ${x}`);
  return l.every(({ lexi, synonyma }) => (lexi.length > 1 ? k.includes(lexi) : arxi(lexi)) || synonyma.some(arxi));
}

/** Ποιες γραμμές μιας ομάδας μένουν: όλες όταν ταιριάζει το όνομά της, αλλιώς όσες ταιριάζουν μαζί με αυτό («ηλεκτρολογικά πρίζες»). */
export const grammesPouMenoun = (l, omada, grammes) => (omada && tairiazei(l, omada) ? grammes.map(() => true) : grammes.map(g => tairiazei(l, `${omada} ${g}`)));

const KRYFO = 'ep-kryfo', ANOIXTI = 'ep-anoixti', VELOS_OXI = 'ep-xoris-velos';
const GRAMMI = 'button[data-l3], button[data-fk], button[data-ep-k], button[data-l], button[data-rola]';

/**
 * Το πεδίο μέσα στο `riza` (το πλαίσιο που κυλά), πριν από το `prin`. Οι λίστες είναι τα παιδιά .k-ep του riza· ξαναχτίζονται όποτε θέλουν.
 * → { katharise(), katastrofi() }
 */
export function anazitisiEpipedon(riza, { prin = null } = {}) {
  const doc = riza.ownerDocument, win = doc.defaultView, ak = new win.AbortController();
  const el = (tag, klasi) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; return e; };
  const kouti = el('div', 'ep-anaz'), grammi = el('div', 'ep-anaz-grammi'), pedio = el('input', 'k-pedio'), apotelesma = el('p', 'ep-anaz-plithos'), x = el('button', 'ep-anaz-x');
  kouti.setAttribute('role', 'search');
  Object.assign(pedio, { type: 'search', placeholder: KEIMENA.etiketa, autocomplete: 'off', spellcheck: false });
  pedio.setAttribute('aria-label', KEIMENA.etiketa);
  apotelesma.setAttribute('role', 'status');
  x.type = 'button'; x.title = KEIMENA.katharismos; x.setAttribute('aria-label', KEIMENA.katharismos); x.append(eikonidioSvg(doc, 'x'));
  grammi.append(pedio); kouti.append(grammi, apotelesma); riza.insertBefore(kouti, prin);

  let l = [];
  const listes = () => [...riza.children].filter(e => e.classList.contains(KLASI));
  const fainetai = e => win.getComputedStyle(e).display !== 'none';
  const pes = t => { if (apotelesma.textContent !== t) apotelesma.textContent = t; };
  const kryve = (e, nai) => e.classList.toggle(KRYFO, nai);
  /** Το όνομα της γραμμής, χωρίς το πλήκτρο και χωρίς τη μέτρηση κάτω από αυτό. */
  const onoma = b => [...(b.querySelector(`.${KLASI}-on`) ?? b).childNodes].filter(n => n.nodeName !== 'KBD' && !n.classList?.contains(`${KLASI}-metr`)).map(n => n.textContent).join(' ');

  /** Κουμπί που αλλάζει και επίπεδα που δεν φαίνονται τώρα στη λίστα: δεν πατιέται, και λέει γιατί. */
  function anenergo(b, nai) {
    if (nai === (b.dataset.anazTitlos !== undefined)) return;
    if (nai) { b.dataset.anazTitlos = b.title; b.title = KEIMENA.anenergo; b.setAttribute('aria-disabled', 'true'); }
    else { b.title = b.dataset.anazTitlos; delete b.dataset.anazTitlos; b.removeAttribute('aria-disabled'); }
  }

  /** Μία ομάδα → πόσα επίπεδά της μένουν. */
  function filtrareOmada(om) {
    const lista = om.querySelector(`.${KLASI}-lista`), grammes = [];
    let ypo = null;
    for (const gr of lista.children) {
      const by = gr.querySelector('[data-ypo]');
      if (by) { ypo = { gr, by, menoun: [] }; continue; }
      const b = gr.querySelector(GRAMMI);
      if (b) grammes.push({ gr, ypo, keimeno: `${ypo?.by.dataset.ypo ?? ''} ${onoma(b)} ${b.dataset.l3 ?? ''}` });
    }
    const menoun = l.length ? grammesPouMenoun(l, (om.getAttribute('aria-label') ?? '').replace(/^\S{1,2}\. /, ''), grammes.map(g => g.keimeno)) : grammes.map(() => true);
    grammes.forEach((g, i) => { kryve(g.gr, !menoun[i]); g.ypo?.menoun.push(menoun[i]); });
    for (const y of new Set(grammes.map(g => g.ypo).filter(Boolean))) { kryve(y.gr, !y.menoun.includes(true)); anenergo(y.by, y.menoun.includes(false)); }
    const n = menoun.filter(Boolean).length;
    kryve(om, l.length > 0 && !n);
    lista.classList.toggle(ANOIXTI, l.length > 0);
    om.classList.toggle(VELOS_OXI, l.length > 0);
    for (const b of om.querySelectorAll('[data-omada-ck], [data-mono-omada]')) anenergo(b, n < menoun.length);
    return n;
  }

  function efarmogi() {
    let n = 0;
    for (const li of listes()) {
      let edo = 0;
      for (const om of li.querySelectorAll(`.${KLASI}-omada`)) edo += filtrareOmada(om);
      for (const b of li.querySelectorAll('button[data-l], button[data-rola]')) {
        const menei = !l.length || tairiazei(l, onoma(b));
        kryve(b.dataset.rola ? b.parentElement : b, !menei);
        edo += menei;
      }
      for (const b of li.querySelectorAll('[data-ep]')) anenergo(b, l.length > 0);
      for (const e of li.children) if (e.matches(`.${KLASI}-titlos, .${KLASI}-ola`)) kryve(e, l.length > 0 && !edo);
      if (fainetai(li)) n += edo;
    }
    if (pedio.value && !x.isConnected) grammi.append(x); else if (!pedio.value) x.remove();
    pes(l.length ? plithos(n) : '');
  }
  function psaxe() { l = oroi(pedio.value); efarmogi(); }
  function katharise() { pedio.value = ''; psaxe(); pedio.focus(); }

  const apotelesmata = () => [...riza.querySelectorAll(GRAMMI)].filter(b => !b.disabled && b.getClientRects().length);
  function pliktro(e) {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const stoPedio = e.target === pedio, lista = l.length || stoPedio ? apotelesmata() : [], i = lista.indexOf(e.target);
    if (stoPedio) e.stopPropagation();   // τα γράμματα δεν φτάνουν στις συντομεύσεις της σελίδας
    else if (i < 0 || !l.length) return;
    const pigaine = b => { if (b) b.focus(); };
    if (e.key === 'Escape') { if (!pedio.value) return; katharise(); }
    else if (e.key === 'ArrowDown') pigaine(lista[i + 1]);
    else if (e.key === 'ArrowUp' && !stoPedio) pigaine(lista[i - 1] ?? pedio);
    else if (e.key === 'Enter' && stoPedio) { if (l.length && lista.length === 1) lista[0].click(); else if (l.length) pigaine(lista[0]); }
    else return;   // Enter πάνω στο επίπεδο: το κλικ του κουμπιού
    e.preventDefault(); e.stopPropagation();
  }

  const { signal } = ak;
  pedio.addEventListener('input', psaxe, { signal });
  x.addEventListener('click', katharise, { signal });
  riza.addEventListener('keydown', pliktro, { signal });
  riza.addEventListener('click', e => {   // πριν από τη λίστα
    if (!e.target.closest?.('button[data-anaz-titlos]')) return;
    e.preventDefault(); e.stopPropagation(); pes(KEIMENA.anenergo);
  }, { signal, capture: true });
  // νέος όροφος = νέα λίστα· Κάτοψη ↔ 3D = άλλη λίστα στην οθόνη. Χωρίς κείμενο δεν γίνεται τίποτα.
  const paratiritis = new win.MutationObserver(r => { if (l.length && r.some(m => !kouti.contains(m.target))) efarmogi(); });
  paratiritis.observe(riza, { childList: true, subtree: true });
  paratiritis.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  return { katharise, katastrofi() { pedio.value = ''; psaxe(); ak.abort(); paratiritis.disconnect(); kouti.remove(); } };
}
