// ΑΝΑΖΗΤΗΣΗ-01 (εισιτήριο 112, συμπλήρωμα): γρήγορη αναζήτηση ακινήτων με Ctrl+K (⌘K σε Mac), όπως στο GitHub / Linear / Figma.
// Πληκτρολογείς «A2» ⇒ λίστα ακινήτων ⇒ Enter ανοίγει την κάτοψη μελέτης (meleti.html?ergo=…&akinito=…).
// Ανεξάρτητη μονάδα: δεν διαβάζει δεδομένα μόνη της, παίρνει τη λίστα ακινήτων από τη σελίδα (E.meletes).
// Στυλ: anazitisi.css (μόνο μεταβλητές χρωμάτων). Καμία καθολική μεταβλητή του browser: όλα από το έγγραφο που δίνεται.
// Πρότυπο προσβασιμότητας: WAI-ARIA Authoring Practices «Combobox with Listbox Popup» + «Dialog (Modal)».

import { syndesmos } from './kelyfos.js';

/** Πεζά, χωρίς τόνους, τελικό ς → σ, και τα ελληνικά γράμματα που μοιάζουν με λατινικά → λατινικά
 *  (ο κωδικός «A2.3» είναι λατινικός· από ελληνικό πληκτρολόγιο πληκτρολογείται «Α2.3»). */
const ΟΜΟΙΑ = { α: 'a', β: 'b', ε: 'e', ζ: 'z', η: 'h', ι: 'i', κ: 'k', μ: 'm', ν: 'n', ο: 'o', ρ: 'p', τ: 't', υ: 'y', χ: 'x' };
export function kanonika(s) {
  return String(s ?? '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/ς/g, 'σ')
    .replace(/[α-ω]/g, c => ΟΜΟΙΑ[c] ?? c).replace(/\s+/g, ' ').trim();
}

/** Το σύντομο όνομα μέσα στην παρένθεση: «K-QQ-2.03 (K2.3)» → «K2.3». */
/** Ctrl+K / ⌘K, όποια διάταξη πληκτρολογίου κι αν είναι ενεργή: με ελληνικά το e.key είναι «κ», οπότε
 *  κοιτάμε και τη φυσική θέση του πλήκτρου (e.code === 'KeyK'). */
export const einaiCtrlK = e => !!(e && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey
  && (e.code === 'KeyK' || ['k', 'κ'].includes(String(e.key).toLowerCase())));
export const syntomos = kwd => /\(([^)]+)\)\s*$/.exec(String(kwd ?? ''))?.[1] ?? '';

/**
 * Φιλτράρει τη λίστα ακινήτων. Κάθε όρος του ερωτήματος (χωρισμένος με κενό) πρέπει να υπάρχει στον κωδικό, το σύντομο όνομα,
 * το όνομα, τον τύπο, το κτίριο ή τον όροφο. Σειρά: αρχή σύντομου ονόματος, αρχή κωδικού, οτιδήποτε άλλο· ίδια βαθμίδα = σειρά της λίστας.
 */
export function psakse(akinita, erotima) {
  const orous = kanonika(erotima).split(' ').filter(Boolean);
  if (!orous.length) return akinita.slice();
  const vathmos = (a) => {
    const kwd = kanonika(a.kwd), syn = kanonika(syntomos(a.kwd)), keimeno = [kwd, kanonika(a.onoma), kanonika(a.typos), kanonika(a.ktirio), kanonika(a.orofos)].join(' ');
    if (!orous.every(o => keimeno.includes(o))) return -1;
    return syn.startsWith(orous[0]) ? 0 : kwd.startsWith(orous[0]) ? 1 : 2;
  };
  return akinita.map((a, i) => ({ a, i, v: vathmos(a) })).filter(x => x.v >= 0).sort((x, y) => x.v - y.v || x.i - y.i).map(x => x.a);
}

/**
 * Η λίστα για το παράθυρο, ομαδοποιημένη κτίριο → όροφος (απόφαση Γιώργου 21/12: η καρτέλα «Κάτοψη μελέτης» ανοίγει τα 32 ακίνητα
 * ανά κτίριο και όροφο). Επικεφαλίδα μπαίνει όταν αλλάζει το κτίριο / ο όροφος από το προηγούμενο ακίνητο: η σειρά της λίστας
 * (και της κατάταξης του psakse) μένει ακριβώς η ίδια. → [{eidos:'ktirio', keimeno} | {eidos:'orofos', keimeno} | {eidos:'akinito', a, i}]
 */
export function meEpikefalides(akinita) {
  const out = [];
  let k = null, o = null;
  akinita.forEach((a, i) => {
    const kt = a.ktirio ?? '', or = a.orofos ?? '';
    if (kt !== k) { if (kt) out.push({ eidos: 'ktirio', keimeno: `Κτίριο ${kt}` }); o = null; }
    if (or !== o || kt !== k) { if (or) out.push({ eidos: 'orofos', keimeno: or }); }
    k = kt; o = or;
    out.push({ eidos: 'akinito', a, i });
  });
  return out;
}

function stoixeio(doc, tag, klasi, props = {}) {
  const e = doc.createElement(tag);
  if (klasi) e.className = klasi;
  for (const [k, v] of Object.entries(props)) k === 'textContent' ? (e.textContent = v) : e.setAttribute(k, v);
  return e;
}

/**
 * Στήνει την αναζήτηση. doc: το έγγραφο της σελίδας.
 * @param {Document} doc
 * @param {{ akinita: {kwd: string, onoma?: string, typos?: string, ktirio?: string, orofos?: string}[], ergo?: string,
 *           search?: string, pigaino?: (url: string) => void, koumpi?: boolean }} o
 *   akinita: η λίστα της σελίδας (E.meletes) · ergo: ο κωδικός έργου · search: τρέχουσα διεύθυνση (κρατιέται το ?orofos)
 *   pigaino(url): τι γίνεται στο Enter (προεπιλογή: πάει στη διεύθυνση) · koumpi: κουμπί «Αναζήτηση» στη μπάρα (για αφή, χωρίς πληκτρολόγιο).
 * @returns {{ anoixe: () => void, kleise: () => void, anoixto: () => boolean, riza: Element, apodesmeuse: () => void } | null}
 */
export function anazitisi(doc, { akinita = [], ergo = '', search = '', pigaino, koumpi = true } = {}) {
  const body = doc.body;
  if (!body) return null;
  const lista = akinita.filter(a => a?.kwd);
  const paei = pigaino ?? (u => { doc.defaultView.location.assign(u); });
  const link = a => syndesmos('meleti', { ...Object.fromEntries(new URLSearchParams(search)), ergo: ergo || new URLSearchParams(search).get('ergo') || '', akinito: a.kwd });

  const riza = stoixeio(doc, 'div', 'k-anaz', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Γρήγορη αναζήτηση ακινήτου', id: 'anazitisi' });
  riza.hidden = true;
  const kouti = stoixeio(doc, 'div', 'k-anaz-kouti');
  const grammi = stoixeio(doc, 'div', 'k-anaz-grammi');
  const pedio = stoixeio(doc, 'input', 'k-anaz-pedio', { type: 'search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'anazitisi-lista',
    'aria-autocomplete': 'list', 'aria-label': 'Αναζήτηση ακινήτου', placeholder: 'Ακίνητο: π.χ. A2, Β1.3, 1 υπνοδωμάτιο', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  const kleiseB = stoixeio(doc, 'button', 'k-anaz-kleisimo', { type: 'button', 'aria-label': 'Κλείσιμο αναζήτησης', textContent: 'Esc' });
  const ul = stoixeio(doc, 'ul', 'k-anaz-lista', { role: 'listbox', id: 'anazitisi-lista', 'aria-label': 'Ακίνητα' });
  const katastasi = stoixeio(doc, 'p', 'k-anaz-katastasi', { role: 'status', 'aria-live': 'polite' });
  grammi.append(pedio, kleiseB);
  kouti.append(grammi, ul, katastasi);
  riza.append(kouti);
  body.append(riza);

  let apotelesmata = [], epilegmeno = 0, prin = null, epiloges = [];

  const zografise = () => {
    ul.textContent = '';
    epiloges = [];
    for (const x of meEpikefalides(apotelesmata)) {
      if (x.eidos !== 'akinito') {   // επικεφαλίδα κτιρίου / ορόφου: δεν είναι επιλογή (τα βέλη την προσπερνούν)
        ul.append(stoixeio(doc, 'li', `k-anaz-${x.eidos}`, { role: 'presentation', textContent: x.keimeno }));
        continue;
      }
      const { a, i } = x;
      const li = stoixeio(doc, 'li', 'k-anaz-epilogi k-epilogi', { role: 'option', id: `anazitisi-${i}`, 'aria-selected': String(i === epilegmeno) });
      li.append(stoixeio(doc, 'b', 'k-anaz-kwd', { textContent: a.kwd }),
        stoixeio(doc, 'span', 'k-anaz-perigrafi', { textContent: [a.onoma, a.typos, a.ktirio ? `κτίριο ${a.ktirio}` : '', a.orofos].filter(Boolean).join(' · ') }));
      li.addEventListener('mousemove', () => { if (epilegmeno !== i) { epilegmeno = i; markaro(); } });
      li.addEventListener('click', () => anoixeTo(a));
      ul.append(li);
      epiloges.push(li);
    }
    katastasi.textContent = apotelesmata.length ? `${apotelesmata.length} ${apotelesmata.length === 1 ? 'ακίνητο' : 'ακίνητα'}` : 'Κανένα ακίνητο δεν ταιριάζει.';
    markaro(false);
  };
  const markaro = (kylise = true) => {
    epiloges.forEach((li, i) => li.setAttribute('aria-selected', String(i === epilegmeno)));
    const li = epiloges[epilegmeno];
    if (li) { pedio.setAttribute('aria-activedescendant', li.id); if (kylise) li.scrollIntoView?.({ block: 'nearest' }); } else pedio.removeAttribute('aria-activedescendant');
  };
  const anoixeTo = a => { kleise(false); paei(link(a)); };
  const filtrare = () => { apotelesmata = psakse(lista, pedio.value); epilegmeno = 0; zografise(); };

  const anoixe = () => {
    if (!riza.hidden) return;
    prin = doc.activeElement;
    riza.hidden = false;
    pedio.value = '';
    filtrare();
    pedio.focus();
  };
  function kleise(epistrofi = true) {
    if (riza.hidden) return;
    riza.hidden = true;
    if (epistrofi && prin?.isConnected) prin.focus?.();
    prin = null;
  }

  pedio.addEventListener('input', filtrare);
  kleiseB.addEventListener('click', () => kleise());
  riza.addEventListener('mousedown', e => { if (e.target === riza) kleise(); });
  riza.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kleise(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (apotelesmata.length) { epilegmeno = (epilegmeno + (e.key === 'ArrowDown' ? 1 : -1) + apotelesmata.length) % apotelesmata.length; markaro(); }
    } else if (e.key === 'Home' && e.ctrlKey) { epilegmeno = 0; markaro(); }
    else if (e.key === 'Enter' && e.target === pedio) { e.preventDefault(); if (apotelesmata[epilegmeno]) anoixeTo(apotelesmata[epilegmeno]); }
    else if (e.key === 'Tab') {   // παγίδα εστίασης: μόνο το πεδίο και το «Esc»
      e.preventDefault();
      (doc.activeElement === pedio ? kleiseB : pedio).focus();
    }
  });
  const sholio = e => {
    if (einaiCtrlK(e)) {
      e.preventDefault();
      riza.hidden ? anoixe() : kleise();
    }
  };
  doc.addEventListener('keydown', sholio);

  let b = null;
  if (koumpi) {
    const bar = doc.querySelector('.bar .in');
    if (bar) {
      b = stoixeio(doc, 'button', 'k-anaz-anoigma', { type: 'button', 'aria-haspopup': 'dialog', 'aria-controls': 'anazitisi', title: 'Γρήγορη αναζήτηση ακινήτου (Ctrl+K)' });
      b.append(stoixeio(doc, 'span', '', { textContent: 'Αναζήτηση' }), stoixeio(doc, 'kbd', '', { textContent: 'Ctrl K', 'aria-hidden': 'true' }));
      b.addEventListener('click', anoixe);
      bar.append(b);
    }
  }
  return {
    anoixe, kleise: () => kleise(), anoixto: () => !riza.hidden, riza,
    apodesmeuse: () => { doc.removeEventListener('keydown', sholio); riza.remove(); b?.remove(); },
  };
}
