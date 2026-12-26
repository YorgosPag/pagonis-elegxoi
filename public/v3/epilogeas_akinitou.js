// ΠΛΟΗΓ-ΑΚΙΝ-01: επιλογέας ακινήτου πάνω στη σελίδα μελέτης, για αλλαγή διαμερίσματος χωρίς «← Έλεγχοι».
// Πρακτική των μεγάλων: ACC / BIMcollab (dropdown με το τρέχον στοιχείο + προηγούμενο / επόμενο), Revit Project Browser
// και ArchiCAD Navigator (αλλαγή χωρίς έξοδο από το παράθυρο). Η λίστα είναι combobox με listbox κατά το W3C ARIA APG
// (aria-activedescendant, ↑ ↓ Enter Esc), ομαδοποιημένη ανά κτίριο και όροφο· ◀ ▶ και Alt+PageUp / Alt+PageDown.
// Η αλλαγή γίνεται με history.pushState στο ?akinito= (κοινοποιήσιμος σύνδεσμος, δουλεύει το Back): ploigisiAkinitou.
// Η λίστα έρχεται ΜΟΝΟ από το IFC (lista_akiniton.js, Κ-099) και φορτώνεται όταν χρειαστεί (όριο λήψεων του Spark).
// Κανένα καθολικό της σελίδας: το έγγραφο και το παράθυρο τα δίνει ο καλών (meleti-fortotis.js).
import { KODIKOS_AKINITOU } from './kodikos_akinitou.js';
import { anazitisi, diefthynsiAkinitou, entoliPliktrou, geitonas, idioKtirio, kwdApoDiefthynsi, omadopoiisi } from './lista_akiniton.js';

export const KEIMENA = Object.freeze({
  omada: 'Επιλογή ακινήτου',
  proigoumeno: 'Προηγούμενο ακίνητο (Alt+PageUp)',
  epomeno: 'Επόμενο ακίνητο (Alt+PageDown)',
  trexon: kwd => `Ακίνητο ${kwd}: άλλαξε ακίνητο (λίστα ανά κτίριο και όροφο)`,
  anazitisi: 'Αναζήτηση: κωδικός, περιγραφή, όροφος',
  fortosi: 'Φόρτωση της λίστας ακινήτων…',
  kamia: 'Κανένα ακίνητο δεν ταιριάζει',
  sfalmaListas: m => `Η λίστα ακινήτων δεν φορτώθηκε: ${m}`,
  proto: 'Είναι το πρώτο ακίνητο της λίστας',
  teleytaio: 'Είναι το τελευταίο ακίνητο της λίστας',
  ektosListas: 'Το ακίνητο δεν υπάρχει στη λίστα του IFC',
  ktirio: k => `Κτίριο ${k || '—'}`,
  filtroOrofou: (k, o) => `Κτίριο ${k || '—'} · ${o}`,
  filtroKtiriou: k => `Κτίριο ${k || '—'}`,
  olaTaAkinita: 'όλα τα ακίνητα',
});

const kodikos = k => (k == null ? '' : String(k).trim());
let metritis = 0;

// ADR-0017: τιμές/κλάσεις από το koino.css· το πάνελ ακολουθεί ακριβώς το ήδη υπάρχον .k-pop (background/color/
// border/border-radius/box-shadow θέμα-ευαίσθητα με light-dark(), όχι σταθερό άσπρο — αλλιώς σε σκοτεινό θέμα η
// αντίθεση των light-dark() tokens μέσα του θα ήταν κακή πάνω σε σταθερό φόντο). Μικρές, δηλωμένες αλλαγές μεγέθους
// (όχι ακριβώς «ίδιες οπτικές τιμές»): border-radius 4px→--r-sm (6px, μόνο στο κουμπί/πεδίο/επιλογή — το πάνελ ήταν
// ήδη 6px, άρα --r-sm εκεί είναι ακριβές)· font-size 13px→--fs-sm (14px) και 11.5px→--fs-xs (12px, τα 12px ήταν ήδη
// ακριβή)· #ffffff80→--on-sea-veil4, #0004 σκιά→--sk-3 (ακριβή ταιριάσματα, ίδια με .k-pop)· #e65100→--orange (ένα
// μόνο χρώμα έμφασης)· #7a4f01→--wac· #0d47a1→--mute (όχι --sea: σταθερό σκούρο μπλε θα ήταν αδιάβαστο σε σκοτεινό
// θέμα πάνω σε --card)· #e3f2fd→--hover, #1d6fd6→--sea-sel-line (ίδιο με την επιλογή πλοήγησης αλλού στο v3).
const STYL = `.v3-ea{position:relative;display:inline-flex;align-items:center;gap:4px;margin:0 8px;font-size:var(--fs-sm);vertical-align:middle}
.v3-ea button{font:inherit;cursor:pointer;border:1px solid var(--on-sea-veil4);background:transparent;color:inherit;border-radius:var(--r-sm);padding:2px 8px}
.v3-ea button[disabled]{opacity:.45;cursor:default}
.v3-ea-trexon{font-weight:var(--fw-semibold);min-width:7em}
.v3-ea-trexon>.k-velos{margin-inline-start:var(--sp-1)}
.v3-ea-panel{position:absolute;top:calc(100% + 4px);left:0;right:auto;gap:0;width:min(360px,90vw);max-width:none;padding:6px}
.v3-ea-panel input{width:100%;box-sizing:border-box;font:inherit;padding:4px 6px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);color:var(--ink)}
.v3-ea-filtro{display:flex;justify-content:space-between;gap:6px;margin-top:4px;font-size:var(--fs-xs);color:var(--mute)}
.v3-ea-filtro button{border-color:var(--line);color:var(--mute);padding:0 6px}
.v3-ea-lista{list-style:none;margin:6px 0 0;padding:0;max-height:min(60vh,420px);overflow:auto}
.v3-ea-omada{font-size:var(--fs-xs);font-weight:var(--fw-semibold);color:var(--mute);padding:6px 4px 2px;border-bottom:1px solid var(--line)}
.v3-ea-epilogi{padding:4px 6px;border-radius:var(--r-sm);cursor:pointer}
.v3-ea-epilogi[aria-selected="true"]{background:var(--hover);outline:1px solid var(--sea-sel-line)}
.v3-ea-epilogi[aria-current="page"]{font-weight:var(--fw-semibold);color:var(--orange)}
.v3-ea-minima{font-size:var(--fs-xs);color:var(--wac);padding:4px}
@media (pointer:coarse){.v3-ea button,.v3-ea-panel input,.v3-ea-epilogi{min-height:var(--touch)}.v3-ea button{min-width:var(--touch)}}`;

/**
 * Ο επιλογέας. fortoseLista: () => Promise<λίστα από το lista_akiniton.js> (καλείται μία φορά, όταν χρειαστεί).
 * metavasi(kwd): ζητά αλλαγή ακινήτου (τη χειρίζεται η ploigisiAkinitou).
 * → { stoixeio, orise(kwd), anoixe({orofos, ktirio, epilegmeno}), kleise(), vima(±1), lista(), listaTora(), minima(t),
 *     syndesePliktra(stoxos), trexon() }
 */
export function epilogeasAkinitou(doc, { trexon = '', fortoseLista, metavasi } = {}) {
  if (typeof fortoseLista !== 'function' || typeof metavasi !== 'function') throw new Error('epilogeasAkinitou: λείπουν fortoseLista / metavasi');
  const id = `v3-ea-${++metritis}`;
  const ftiaxe = (tag, klasi, keimeno) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; if (keimeno != null) e.textContent = keimeno; return e; };

  const riza = ftiaxe('div', 'v3-ea');
  riza.setAttribute('role', 'group'); riza.setAttribute('aria-label', KEIMENA.omada);
  const styl = ftiaxe('style', '', STYL);
  const velos = pros => { const v = ftiaxe('span', `k-velos ${pros}`); v.setAttribute('aria-hidden', 'true'); return v; };   // το ένα βέλος, koino.css
  const piso = ftiaxe('button', 'v3-ea-piso');
  const koumpi = ftiaxe('button', 'v3-ea-trexon');
  const mpros = ftiaxe('button', 'v3-ea-mpros');
  piso.appendChild(velos('k-velos--aristera')); mpros.appendChild(velos('k-velos--dexia'));
  for (const [b, t] of [[piso, KEIMENA.proigoumeno], [mpros, KEIMENA.epomeno]]) { b.type = 'button'; b.title = t; b.setAttribute('aria-label', t); }
  koumpi.type = 'button';
  koumpi.setAttribute('aria-haspopup', 'listbox'); koumpi.setAttribute('aria-expanded', 'false'); koumpi.setAttribute('aria-controls', `${id}-panel`);
  const katastasi = ftiaxe('span', 'v3-ea-minima');
  katastasi.setAttribute('role', 'status'); katastasi.hidden = true;

  const panel = ftiaxe('div', 'k-pop v3-ea-panel'); panel.id = `${id}-panel`; panel.hidden = true;
  const pedio = ftiaxe('input');
  pedio.type = 'search'; pedio.placeholder = KEIMENA.anazitisi; pedio.autocomplete = 'off';
  pedio.setAttribute('role', 'combobox'); pedio.setAttribute('aria-label', KEIMENA.anazitisi);
  pedio.setAttribute('aria-autocomplete', 'list'); pedio.setAttribute('aria-controls', `${id}-lista`); pedio.setAttribute('aria-expanded', 'true');
  const filtroGrammi = ftiaxe('div', 'v3-ea-filtro'); filtroGrammi.hidden = true;
  const filtroKeimeno = ftiaxe('span');
  const filtroOla = ftiaxe('button', '', KEIMENA.olaTaAkinita); filtroOla.type = 'button';
  filtroGrammi.appendChild(filtroKeimeno); filtroGrammi.appendChild(filtroOla);
  const lista = ftiaxe('ul', 'v3-ea-lista'); lista.id = `${id}-lista`; lista.setAttribute('role', 'listbox'); lista.setAttribute('aria-label', KEIMENA.omada);
  const minimaListas = ftiaxe('div', 'v3-ea-minima'); minimaListas.hidden = true;
  for (const e of [pedio, filtroGrammi, minimaListas, lista]) panel.appendChild(e);
  for (const e of [styl, piso, koumpi, mpros, katastasi, panel]) riza.appendChild(e);

  let kwd = kodikos(trexon), dedomena = null, fortonei = null, filtro = null, orata = [], energo = -1;

  function deixeMinima(t) { katastasi.textContent = t || ''; katastasi.hidden = !t; }
  function koumpiaAkron() {
    if (!dedomena) { piso.disabled = false; mpros.disabled = false; return; }
    piso.disabled = geitonas(dedomena, kwd, -1) === null;
    mpros.disabled = geitonas(dedomena, kwd, 1) === null;
  }
  function orise(neos) {
    kwd = kodikos(neos);
    koumpi.textContent = kwd; koumpi.appendChild(velos(''));
    koumpi.title = KEIMENA.trexon(kwd);
    deixeMinima('');
    koumpiaAkron();
  }

  /** Η λίστα (μία φόρτωση· σε αποτυχία ξαναδοκιμάζει την επόμενη φορά). */
  function listaAkiniton() {
    if (dedomena) return Promise.resolve(dedomena);
    if (!fortonei) {
      fortonei = Promise.resolve().then(fortoseLista).then(l => { dedomena = Array.isArray(l) ? l : []; koumpiaAkron(); return dedomena; },
        e => { fortonei = null; throw e; });
    }
    return fortonei;
  }

  function energopoiise(i) {
    energo = orata.length ? Math.max(0, Math.min(i, orata.length - 1)) : -1;
    orata.forEach((o, j) => o.e.setAttribute('aria-selected', String(j === energo)));
    if (energo >= 0) { pedio.setAttribute('aria-activedescendant', orata[energo].e.id); orata[energo].e.scrollIntoView?.({ block: 'nearest' }); } else pedio.removeAttribute('aria-activedescendant');
  }

  function zografise() {
    if (!dedomena) return;
    let l = anazitisi(dedomena, pedio.value);
    if (filtro?.orofos != null) l = l.filter(a => a.orofoi.includes(filtro.orofos) && (filtro.ktirio == null || idioKtirio(a.ktirio, filtro.ktirio)));
    else if (filtro?.ktirio != null) l = l.filter(a => idioKtirio(a.ktirio, filtro.ktirio));
    lista.replaceChildren();
    orata = [];
    for (const k of omadopoiisi(l)) {
      for (const o of k.orofoi) {
        const kef = ftiaxe('li', 'v3-ea-omada', `${KEIMENA.ktirio(k.ktirio)} · ${o.etiketa}`);
        kef.setAttribute('role', 'presentation');
        lista.appendChild(kef);
        for (const a of o.akinita) {
          const e = ftiaxe('li', 'v3-ea-epilogi', a.onoma && a.onoma !== a.kwd ? `${a.kwd} — ${a.onoma}` : a.kwd);
          e.id = `${id}-${orata.length}`;
          e.dataset.kwd = a.kwd;
          e.setAttribute('role', 'option');
          if (a.kwd === kwd) e.setAttribute('aria-current', 'page');
          e.addEventListener('pointerdown', ev => ev.preventDefault?.());   // η εστίαση μένει στο πεδίο αναζήτησης
          e.addEventListener('click', () => dialexe(a.kwd));
          orata.push({ a, e });
          lista.appendChild(e);
        }
      }
    }
    minimaListas.textContent = orata.length ? '' : KEIMENA.kamia;
    minimaListas.hidden = orata.length > 0;
    const i = filtro?.epilegmeno != null ? orata.findIndex(o => o.a.kwd === filtro.epilegmeno) : orata.findIndex(o => o.a.kwd === kwd);
    energopoiise(i >= 0 ? i : 0);
  }

  function kleise({ estiasi = false } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    koumpi.setAttribute('aria-expanded', 'false');
    if (estiasi) koumpi.focus?.();
  }

  /** Ανοίγει τη λίστα· με orofos / ktirio δείχνει μόνο αυτά (κλικ σε όροφο ή κτίριο του σκαριφήματος). */
  async function anoixe({ orofos = null, ktirio = null, epilegmeno = null } = {}) {
    filtro = orofos != null || ktirio != null || epilegmeno != null ? { orofos: orofos == null ? null : String(orofos), ktirio, epilegmeno } : null;
    pedio.value = '';
    panel.hidden = false;
    const w = doc.documentElement?.clientWidth;
    if (w && panel.getBoundingClientRect) {   // κινητό: το πάνελ δεν βγαίνει δεξιά από την οθόνη
      panel.style.left = '';
      const { right } = panel.getBoundingClientRect();
      if (right > w - 8) panel.style.left = `${w - 8 - right}px`;
    }
    koumpi.setAttribute('aria-expanded', 'true');
    pedio.focus?.();
    if (!dedomena) {
      lista.replaceChildren(); minimaListas.textContent = KEIMENA.fortosi; minimaListas.hidden = false;
      try { await listaAkiniton(); } catch (e) { minimaListas.textContent = KEIMENA.sfalmaListas(e?.message ?? e); return; }
    }
    const ap = orofos != null ? dedomena.find(a => a.orofoi.includes(String(orofos)) && (ktirio == null || idioKtirio(a.ktirio, ktirio))) : null;
    filtroGrammi.hidden = !filtro || (filtro.orofos == null && filtro.ktirio == null);
    filtroKeimeno.textContent = filtro?.orofos != null ? KEIMENA.filtroOrofou(ap?.ktirio ?? ktirio, ap?.etiketaOrofou ?? filtro.orofos)
      : filtro?.ktirio != null ? KEIMENA.filtroKtiriou(ktirio) : '';
    zografise();
  }

  function dialexe(neos) {
    kleise({ estiasi: true });
    if (neos && neos !== kwd) metavasi(neos);
  }

  async function vima(s) {
    let l;
    try { l = await listaAkiniton(); } catch (e) { deixeMinima(KEIMENA.sfalmaListas(e?.message ?? e)); return null; }
    const g = geitonas(l, kwd, s);
    if (g === null) {
      const yparxei = Array.isArray(l) && l.some(a => a.kwd === kwd);
      deixeMinima(!yparxei ? KEIMENA.ektosListas : s < 0 ? KEIMENA.proto : KEIMENA.teleytaio);
      return null;
    }
    metavasi(g);
    return g;
  }

  koumpi.addEventListener('click', () => (panel.hidden ? anoixe() : kleise()));
  piso.addEventListener('click', () => vima(-1));
  mpros.addEventListener('click', () => vima(1));
  filtroOla.addEventListener('click', () => { filtro = null; filtroGrammi.hidden = true; zografise(); pedio.focus?.(); });
  pedio.addEventListener('input', () => { if (filtro) filtro.epilegmeno = null; zografise(); });
  pedio.addEventListener('keydown', ev => {
    const k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { ev.preventDefault?.(); energopoiise(energo + (k === 'ArrowDown' ? 1 : -1)); } else if (k === 'Home' || k === 'End') { if (!pedio.value) { ev.preventDefault?.(); energopoiise(k === 'Home' ? 0 : orata.length - 1); } } else if (k === 'Enter') { ev.preventDefault?.(); if (energo >= 0) dialexe(orata[energo].a.kwd); } else if (k === 'Escape') { ev.preventDefault?.(); ev.stopPropagation?.(); kleise({ estiasi: true }); }
  });
  riza.addEventListener('focusout', ev => { if (ev.relatedTarget && !riza.contains?.(ev.relatedTarget)) kleise(); });
  // κλικ έξω σε σημείο χωρίς εστίαση (relatedTarget = null) κλείνει κι αυτό τη λίστα, όπως τα αναδυόμενα του kelyfos.js.
  doc.addEventListener?.('pointerdown', ev => { if (!panel.hidden && !riza.contains?.(ev.target)) kleise(); });

  /** Alt+PageUp / Alt+PageDown σε όλη τη σελίδα (stoxos: το έγγραφο). → συνάρτηση αποσύνδεσης. */
  function syndesePliktra(stoxos) {
    const h = ev => { const s = entoliPliktrou(ev); if (s === null) return; ev.preventDefault?.(); vima(s); };
    stoxos.addEventListener('keydown', h);
    return () => stoxos.removeEventListener?.('keydown', h);
  }

  orise(kwd);
  return { stoixeio: riza, orise, anoixe, kleise, vima, lista: listaAkiniton, listaTora: () => dedomena, minima: deixeMinima, syndesePliktra, trexon: () => kwd };
}

/**
 * Πλοήγηση χωρίς επαναφόρτωση: pushState στο ?akinito=, popstate για το Back / Forward.
 * parathyro: { location, history, addEventListener } της σελίδας.
 * fortose(kwd): φέρνει και δείχνει το ακίνητο· επιστρέφει false όταν η σελίδα δεν μπορεί να αλλάξει χωρίς φόρτωση
 *   (τότε γίνεται κανονική μετάβαση στη διεύθυνση, ίδιο αποτέλεσμα για τον χρήστη)· σφάλμα = μένει το τρέχον ακίνητο.
 * otanAllaxei(kwd): μετά από κάθε επιτυχημένη αλλαγή (π.χ. epilogeas.orise). otanApotyxei(kwd, sfalma): μήνυμα.
 * Δύο γρήγορες αλλαγές στη σειρά: μετρά μόνο η τελευταία (η απάντηση της πρώτης αγνοείται).
 */
export function ploigisiAkinitou({ parathyro, fortose, otanAllaxei = () => {}, otanApotyxei = () => {} } = {}) {
  if (!parathyro?.location || !parathyro?.history || typeof fortose !== 'function') throw new Error('ploigisiAkinitou: λείπουν parathyro / fortose');
  const { location: topos, history: istoria } = parathyro;
  let trexon = kwdApoDiefthynsi(topos.href), aritmos = 0;
  istoria.replaceState({ ...(istoria.state && typeof istoria.state === 'object' ? istoria.state : {}), akinito: trexon }, '', topos.href);

  async function efarmose(kwd, { neaEggrafi }) {
    if (typeof kwd !== 'string' || !KODIKOS_AKINITOU.test(kwd)) return false;   // ποτέ fortose / pushState με κωδικό εκτός μορφής (../x, <img>, κενό)
    const n = ++aritmos;
    let ok;
    try {
      ok = await fortose(kwd);
    } catch (e) {
      if (n !== aritmos) return false;
      if (!neaEggrafi) { topos.reload(); return false; }   // Back σε ακίνητο που δεν φορτώθηκε: η διεύθυνση άλλαξε ήδη, άρα φόρτωση
      otanApotyxei(kwd, e);
      return false;
    }
    if (n !== aritmos) return false;
    if (ok === false) {
      if (neaEggrafi) topos.assign(diefthynsiAkinitou(topos.href, kwd)); else topos.reload();
      return false;
    }
    if (neaEggrafi) istoria.pushState({ akinito: kwd }, '', diefthynsiAkinitou(topos.href, kwd));
    trexon = kwd;
    otanAllaxei(kwd);
    return true;
  }

  const otanPopstate = () => {
    const kwd = kwdApoDiefthynsi(topos.href);
    if (typeof kwd !== 'string' || !KODIKOS_AKINITOU.test(kwd)) return false;
    if (kwd !== trexon) efarmose(kwd, { neaEggrafi: false });
  };
  parathyro.addEventListener('popstate', otanPopstate);

  return {
    /** Μετάβαση σε άλλο ακίνητο (νέα εγγραφή στο ιστορικό). */
    pigaine: kwd => { const k = kodikos(kwd); return k && k !== trexon ? efarmose(k, { neaEggrafi: true }) : Promise.resolve(false); },
    trexon: () => trexon,
    katastrepse: () => parathyro.removeEventListener?.('popstate', otanPopstate),
  };
}

/**
 * Οι μικρογραφίες «Θέση ακινήτου» και το «Σκαρίφημα θέσης» ως πλοήγηση (στόχος: το έγγραφο, σε φάση capture, ώστε να
 * προλαβαίνει το κλικ της σελίδας που φορτώνει ξανά όλη τη σελίδα). epiloges: οι επιλογείς των SVG (π.χ. '#ka,#ks2').
 * Αξονομετρικό (axonometrika): κλικ σε ακίνητο → η λίστα του ορόφου του, με επιλεγμένο αυτό. Κάτοψη ορόφου / οικόπεδο:
 * κλικ σε άλλο ακίνητο → μετάβαση. Κλικ σε κτίριο (data-kt) → η λίστα του κτιρίου. Κωδικός που δεν είναι στη λίστα του
 * IFC: με τη λίστα ήδη φορτωμένη το κλικ μένει στη σελίδα (όπως πριν)· αλλιώς ανοίγει η λίστα. → συνάρτηση αποσύνδεσης.
 */
export function syndeseMikrografies(stoxos, { epilogeas, ploigisi, epiloges, axonometrika = '' } = {}) {
  const h = async ev => {
    const svg = ev.target?.closest?.(epiloges);
    if (!svg) return;
    const e = ev.target.closest('[data-kw],[data-kt]');
    if (!e) return;
    const kw = kodikos(e.dataset?.kw), kt = kodikos(e.dataset?.kt);
    if (kw && kw === ploigisi.trexon()) return;   // το ίδιο ακίνητο: η σελίδα το χειρίζεται (κύλιση στην κάτοψη)
    const tora = epilogeas.listaTora?.();
    if (kw && tora && !tora.some(x => x.kwd === kw)) return;   // όχι ακίνητο του IFC: οι πληροφορίες της σελίδας
    ev.stopPropagation?.(); ev.preventDefault?.();
    if (kt && !kw) { epilogeas.anoixe({ ktirio: kt }); return; }
    let l;
    try { l = await epilogeas.lista(); } catch { l = null; }
    const a = l?.find(x => x.kwd === kw);
    if (!a) { epilogeas.anoixe({ epilegmeno: kw }); return; }
    if (axonometrika && svg.matches?.(axonometrika)) epilogeas.anoixe({ orofos: a.orofos, ktirio: a.ktirio, epilegmeno: kw });
    else ploigisi.pigaine(kw);
  };
  stoxos.addEventListener('click', h, true);
  return () => stoxos.removeEventListener?.('click', h, true);
}
