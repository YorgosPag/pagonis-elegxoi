// ΣΥΓ-02: υπόμνημα του χρωματισμού κατά κανόνα (kanones_xromatos.js) με επιλογή συνόλου. Κάθε γραμμή = κουμπί
// (WCAG 2.1.1: Tab / Enter / Space, χωρίς δικά του πλήκτρα συντόμευσης· αυτά ανήκουν στο pliktra.js) που επιλέγει τα
// στοιχεία του κανόνα· δείγμα χρώματος ΚΑΙ κείμενο ΚΑΙ πλήθος (WCAG 1.4.1: όχι μόνο χρώμα). Χρώματα από τα tokens της
// σελίδας (--ink / --paper / --line), ώστε να διαβάζεται σε φωτεινό και σκοτεινό θέμα. Το module δεν αγγίζει καθολικά της
// σελίδας: φτιάχνει στοιχεία μόνο με doxeio.ownerDocument.
import { ETOIMA } from './kanones_xromatos.js';

export const KEIMENA_YPOMNIMATOS = Object.freeze({
  titlos: 'Χρωματισμός κατά κανόνα',
  synolo: 'Χρωματισμός',
  kanena: 'Κανένας',
  etoima: 'Έτοιμα',
  apothikevmena: 'Αποθηκευμένα',
  katharise: 'Καθάρισε',
  kryfa: 'κρυφά',
  xoroi: 'Χώροι: φωτισμός και αερισμός',
  fortosi: 'Φόρτωση χώρων…',
  filtro: (l, n) => `δείξε μόνο: ${l} (${n} ${n === 1 ? 'χώρος' : 'χώροι'})`,
  xorisDedomena: 'Δεν υπάρχουν δεδομένα για αυτόν τον χρωματισμό.',
  epilexe: n => `επιλογή ${n === 1 ? 'του στοιχείου' : `των ${n} στοιχείων`}`,
});

// ADR-0017: μόνο tokens του koino.css, χωρίς εφεδρικά hex· επιλογή συνόλου = .k-pedio, «Καθάρισε» = .k-btn.
// Το χρώμα κάθε δείγματος (g.xroma) είναι χρώμα δεδομένων του κανόνα και δεν αλλάζει.
const STYL_RIZA = 'display:flex;flex-direction:column;gap:var(--sp-2);color:var(--ink);background:var(--paper);font-size:var(--fs-sm)';
const STYL_LISTA = 'list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px';
const STYL_GRAMMI = 'font:inherit;display:flex;align-items:center;gap:var(--sp-2);width:100%;text-align:start;padding:var(--sp-1) var(--sp-2);cursor:pointer;color:var(--ink);background:transparent;border:1px solid transparent;border-radius:var(--r-sm)';
// περίγραμμα σε χρώμα μελανιού: το δείγμα ξεχωρίζει από το φόντο και όταν το χρώμα του είναι κοντά στο χαρτί (WCAG 1.4.11)
const STYL_DEIGMA = 'flex:none;width:14px;height:14px;border-radius:calc(var(--r-sm) / 2);border:1px solid var(--ink)';
const STYL_PLITHOS = 'margin-inline-start:auto;font-variant-numeric:tabular-nums';

/**
 * Το υπόμνημα μέσα στο `doxeio`. v3 = η διεπαφή του viewer (v3.kanones, v3.epilogi, v3.on).
 * synola = αποθηκευμένα σύνολα (neaSynola) ή null · xromata = {id έτοιμου: {τιμή: '#rrggbb'}} από τη σελίδα (π.χ. πωλήσεις).
 * → {riza, ananeosi(), katastrofi()}
 */
export function ypomnimaUI(doxeio, v3, { synola = null, xromata = null, etoima = ETOIMA, keimena = {} } = {}) {
  const K = { ...KEIMENA_YPOMNIMATOS, ...keimena };
  const egg = doxeio.ownerDocument;
  const styl = (e, c) => { if (e.style) e.style.cssText = c; };
  const neo = (tag, cls, c) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (c) styl(e, c); return e; };

  const riza = neo('section', 'v3-ypomnima', STYL_RIZA);
  riza.setAttribute('aria-label', K.titlos);
  const id = `v3-ypomnima-${Math.random().toString(36).slice(2, 8)}`;
  const etiketa = neo('label', 'v3-ypomnima-etiketa');
  etiketa.textContent = K.synolo; etiketa.htmlFor = `${id}-synolo`;
  const epilogi = neo('select', 'v3-ypomnima-synolo k-pedio');
  epilogi.id = `${id}-synolo`;
  const katharise = neo('button', 'v3-ypomnima-katharise k-btn k-btn--pykno');
  katharise.type = 'button'; katharise.textContent = K.katharise;
  const minima = neo('p', 'v3-ypomnima-minima', 'margin:0');
  minima.setAttribute('role', 'status');
  const lista = neo('ul', 'v3-ypomnima-lista', STYL_LISTA);
  const kefali = neo('div', 'v3-ypomnima-kefali', 'display:flex;gap:var(--sp-2);align-items:center;flex-wrap:wrap');
  kefali.append(etiketa, epilogi, katharise);
  riza.append(kefali, lista, minima);
  doxeio.append(riza);

  function epiloges() {
    const trexon = epilogi.value;
    epilogi.replaceChildren();
    const opt = (value, text) => { const o = egg.createElement('option'); o.value = value; o.textContent = text; return o; };
    epilogi.append(opt('', K.kanena));
    const g1 = egg.createElement('optgroup'); g1.label = K.etoima;
    for (const e of etoima) g1.append(opt(`e:${e.id}`, e.onoma));
    epilogi.append(g1);
    // ΦΩΣ-ΑΕΡΑΣ-01: τα «color schemes» των χώρων, μόνο όταν το έργο έχει μελέτη φωτισμού / αερισμού
    const sx = v3.fosAeras?.sximata?.() ?? [];
    if (sx.length) {
      const g3 = egg.createElement('optgroup'); g3.label = K.xoroi;
      for (const s of sx) g3.append(opt(`f:${s.id}`, s.onoma));
      epilogi.append(g3);
    }
    const apoth = synola?.lista?.() || [];
    if (apoth.length) {
      const g2 = egg.createElement('optgroup'); g2.label = K.apothikevmena;
      for (const s of apoth) g2.append(opt(`s:${s.onoma}`, s.onoma));
      epilogi.append(g2);
    }
    epilogi.value = [...epilogi.options].some(o => o.value === trexon) ? trexon : '';
  }

  /** xoroi: οι γραμμές είναι καταστάσεις χώρων (v3.fosAeras)· το κλικ φιλτράρει τους χώρους αντί να επιλέγει στοιχεία. */
  function ananeosi(grammes = v3.kanones.ypomnima(), xoroi = false) {
    lista.replaceChildren();
    for (const g of grammes) {
      const li = neo('li', 'v3-ypomnima-grammi');
      const b = neo('button', 'v3-ypomnima-kanonas', STYL_GRAMMI);
      b.type = 'button'; b.dataset.thesi = String(g.thesi);
      const deigma = neo('span', 'v3-ypomnima-deigma', STYL_DEIGMA + (g.xroma ? `;background:${g.xroma}` : ';background:transparent'));
      deigma.setAttribute('aria-hidden', 'true');
      const keimeno = neo('span', 'v3-ypomnima-keimeno');
      keimeno.textContent = g.krypse ? `${g.etiketa} (${K.kryfa})` : g.etiketa;
      const plithos = neo('span', 'v3-ypomnima-plithos', STYL_PLITHOS);
      plithos.textContent = String(g.plithos);
      b.append(deigma, keimeno, plithos);
      b.title = xoroi ? K.filtro(g.etiketa, g.plithos) : K.epilexe(g.plithos);
      b.disabled = g.plithos === 0 || g.krypse;
      b.addEventListener('click', () => (xoroi ? v3.fosAeras.filtro(g.thesi) : v3.epilogi?.polla?.(v3.kanones.stoixeiaKanona(g.thesi))));
      li.append(b);
      lista.append(li);
    }
    katharise.disabled = !grammes.length;
    if (!grammes.length && epilogi.value === '') minima.textContent = '';
  }

  epilogi.addEventListener('change', () => {
    const t = epilogi.value;
    minima.textContent = '';
    if (t.startsWith('f:')) { minima.textContent = K.fortosi; v3.fosAeras.vale(t.slice(2)); return; }
    v3.fosAeras?.katharise?.();
    if (!t) { v3.kanones.katharise(); return; }
    const s = t.startsWith('e:') ? v3.kanones.etoimo(t.slice(2), { xromata: xromata?.[t.slice(2)] ?? null })
      : v3.kanones.vale(synola?.pare?.(t.slice(2)));
    if (!s) { v3.kanones.katharise(); minima.textContent = K.xorisDedomena; }
  });
  katharise.addEventListener('click', () => { epilogi.value = ''; minima.textContent = ''; v3.fosAeras?.katharise?.(); v3.kanones.katharise(); });

  const offKanones = v3.on('kanones', e => ananeosi(e?.ypomnima ?? []));
  // Το σχήμα αλλάζει και από το υπόμνημα πάνω στο 3D (fos_aeras_3d.js): η λίστα το ακολουθεί
  const offXoroi = v3.on('fos_aeras', e => {
    if (e?.sxima) epilogi.value = `f:${e.sxima}`; else if (epilogi.value.startsWith('f:')) epilogi.value = '';
    ananeosi(e?.sxima ? e.ypomnima : v3.kanones.ypomnima(), !!e?.sxima);
    minima.textContent = e?.sfalma ?? (e?.sxima && !e.ypomnima?.length ? K.fortosi : '');
  });
  const offSynola = synola?.on?.(epiloges);
  epiloges();
  ananeosi();
  return {
    riza,
    ananeosi,
    katastrofi() { offKanones?.(); offXoroi?.(); offSynola?.(); riza.remove(); },
  };
}
