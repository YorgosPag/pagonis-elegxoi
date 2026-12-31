// 3D-ΔΕΝΤΡΟ-02, τα υπόλοιπα της κάρτας «Στοιχείο μοντέλου 3D», ως κοινός κώδικας του v3 (κάθε σελίδα μόνο συνδέει):
//   · κουμπιά «Μόνο αυτό» · «Κρύψε» · «Δείξε όλα» για την επιλογή (και πολλαπλή), όπως Navisworks «Hide Unselected» /
//     «Hide» / «Unhide All»· ίδιος κώδικας με το δέντρο (oratotita.js, μέσω v3.epilogi), όχι δεύτερη υλοποίηση·
//   · σε πολλαπλή επιλογή: «N στοιχεία» και οι ΚΟΙΝΕΣ τιμές (Revit Properties: διαφορετικές τιμές = «<ποικίλει>»).
// Το Ctrl+H (Κρύψε) είναι στο epilogi.js. Ό,τι φτιάχνει, το φτιάχνει με το document του δοχείου.

import { ariaSyntomefsis, vresEntoli } from './mitroo_entolon.js';

/** Τα πεδία που δείχνει η κάρτα, με τη σειρά τους. */
export const PEDIA_KARTAS = Object.freeze([['ly', 'Επίπεδο'], ['mat', 'Υλικό'], ['ifc', 'Κλάση IFC'], ['typos', 'Τύπος']]);
export const POIKILEI = Object.freeze({});   // σημάδι: τα επιλεγμένα έχουν διαφορετικές τιμές

const timiPediou = (f, p) => { const t = f?.[p]; return t == null || t === '' ? null : Array.isArray(t) ? t.join(', ') : String(t); };

/**
 * Κοινές τιμές πολλών στοιχείων: [{pedio, onoma, timi}] με timi = η κοινή τιμή, POIKILEI αν διαφέρουν, null αν δεν την έχει
 * κανένα. Πεδίο που δεν το έχει ΚΑΝΕΝΑ στοιχείο παραλείπεται. Καθαρή λογική.
 */
export function koinesTimes(stoixeia, pedia = PEDIA_KARTAS) {
  const ola = (stoixeia || []).filter(Boolean);
  const ap = [];
  if (!ola.length) return ap;
  for (const [pedio, onoma] of pedia) {
    const times = new Set(ola.map(f => timiPediou(f, pedio)));
    if (times.size === 1 && times.has(null)) continue;
    ap.push({ pedio, onoma, timi: times.size === 1 ? [...times][0] : POIKILEI });
  }
  return ap;
}

/** «N στοιχεία» (και ανά όροφο όταν είναι σε πάνω από έναν): ola = [{orofos, id}], onomaOrofou(id) → κείμενο. */
export function titlosPollon(ola, onomaOrofou = id => id) {
  const n = (ola || []).length, ana = new Map();
  for (const { orofos } of ola || []) ana.set(orofos, (ana.get(orofos) || 0) + 1);
  const t = `${n} ${n === 1 ? 'στοιχείο' : 'στοιχεία'}`;
  return ana.size > 1 ? `${t} σε ${ana.size} ορόφους` : t;
}

/**
 * Κουμπιά ενεργειών της επιλογής μέσα στο `doxeio` (π.χ. η κάρτα του στοιχείου): «Μόνο αυτό», «Κρύψε», «Δείξε όλα».
 * Γράφουν ΜΟΝΟ μέσω v3.epilogi (monoAuto / krypse / deixeOla), άρα και μέσω της ίδιας κατάστασης ορατότητας με το δέντρο.
 * «Δείξε όλα» ενεργό μόνο όταν κάτι είναι κρυφό. Στόχος αφής ≥ 44 px στο κινητό (WCAG 2.5.5).
 * → {stoixeio: HTMLElement, katastrofi()}
 */
export function energeiesEpilogis(doxeio, v3, keimena = {}) {
  const K = { omada: 'Ενέργειες επιλογής', mono: 'Μόνο αυτό', monoT: 'Κρύβει όλα τα άλλα στοιχεία (Navisworks «Hide Unselected»)',
    piso: 'Πίσω', pisoT: 'Δείχνει ό,τι φαινόταν πριν από το «Μόνο αυτό»', krypse: 'Κρύψε', krypseT: 'Κρύβει την επιλογή (Ctrl+H)', ola: 'Δείξε όλα', olaT: 'Δείχνει ό,τι είναι κρυφό', ...keimena };
  const egg = doxeio.ownerDocument;
  const omada = egg.createElement('div');
  omada.className = 'v3-karta-energeies';
  omada.setAttribute('role', 'group');
  omada.setAttribute('aria-label', K.omada);
  Object.assign(omada.style, { display: 'flex', flexWrap: 'wrap', gap: '6px', margin: '8px 0 0' });
  const xondro = egg.defaultView?.matchMedia?.('(pointer: coarse)')?.matches;
  const koumpi = (txt, tit, f, kleidi) => {
    const b = egg.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = tit; b.dataset.e = kleidi;
    if (kleidi === 'krypse') b.setAttribute('aria-keyshortcuts', ariaSyntomefsis(vresEntoli('krypse').syntomefsi));   // από το μητρώο, και σε σελίδα χωρίς τη γραμμή εργαλείων
    // ADR-0017: όψη του .k-btn με τα ίδια tokens· στο style και όχι σε κλάση, γιατί η σελίδα το αντιγράφει στο δικό της «Απομόνωση σε παράθυρο»
    Object.assign(b.style, { minHeight: xondro ? '44px' : '28px', minWidth: xondro ? '44px' : '', padding: '0 10px', font: 'var(--fw-semibold) var(--fs-sm)/1.2 var(--font)', cursor: 'pointer',
      background: 'var(--card)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)' });
    b.addEventListener('click', e => { e.stopPropagation(); f(); katastasi(); });
    omada.append(b);
    return b;
  };
  const mono = koumpi(K.mono, K.monoT, () => (v3.epilogi.monoEnallagi ?? v3.epilogi.monoAuto)(), 'mono');
  const krypse = koumpi(K.krypse, K.krypseT, () => v3.epilogi.krypse(), 'krypse');
  const ola = koumpi(K.ola, K.olaT, () => v3.epilogi.deixeOla(), 'ola');
  function katastasi() {
    if (!omada.isConnected && omada.dataset.mpike) { off?.(); return; }   // η σελίδα ξανάγραψε την κάρτα: αποσύνδεση
    const ep = !!v3.epilogi.trexousa?.();
    const energo = !!v3.epilogi.monoEnergo?.();
    if (energo !== (mono.dataset.piso === '1')) {   // η σελίδα μπορεί να έχει βάλει εικονίδιο: αλλάζει μόνο η ετικέτα
      (mono.querySelector('.v3-et') ?? mono).textContent = energo ? K.piso : K.mono; mono.title = energo ? K.pisoT : K.monoT;
      mono.dataset.piso = energo ? '1' : '';
    }
    mono.disabled = !ep; krypse.disabled = !ep;
    ola.disabled = !(v3.epilogi.kryfa?.() > 0);
    for (const b of [mono, krypse, ola]) b.style.opacity = b.disabled ? '.5' : '';
  }
  let off = null;
  katastasi();
  off = v3.on?.('oratotita', katastasi);
  doxeio.append(omada); omada.dataset.mpike = '1';
  return { stoixeio: omada, katastasi, katastrofi() { off?.(); omada.remove(); } };
}
