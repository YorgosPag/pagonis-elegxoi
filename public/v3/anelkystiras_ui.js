// ΚΙΝ-03 (εισιτήριο 710): κουμπιά «όροφος ▲ / ▼» και επιλογή στάσης του ανελκυστήρα, ίδια στις δύο σελίδες (ΕΛΕΓΧΟΙ.html,
// meleti.html): ένα κοινό module (μία πηγή), όπως το kiniseis_ui.js. Ο ελεγκτής είναι το anelkystiresOrofon (anelkystiras.js).
// Πρότυπο: native <button> / <select> / <details> (πληκτρολόγιο χωρίς τίποτα επιπλέον, WCAG 2.1.1) και <output aria-live>
// για τη στάση (WCAG 4.1.3). Χρώματα: τα κουμπιά παίρνουν τις κλάσεις της σελίδας (.k-btn, tokens), το module δεν βάζει στυλ.
//
// Αναμενόμενη δομή (μέσα στη ρίζα):
//   <div id="kinAnelk" role="group" aria-label="Ανελκυστήρας" hidden>
//     <button type="button" class="k-btn" data-kinisi="kato" aria-label="Όροφος κάτω">▼</button>
//     <select class="k-pedio" aria-label="Στάση ανελκυστήρα"></select>
//     <button type="button" class="k-btn" data-kinisi="pano" aria-label="Όροφος πάνω">▲</button>
//     <output aria-live="polite"></output>
//     <details hidden><summary></summary><ul></ul></details>
//   </div>

import { grammiChoris } from './kiniseis_ui.js';

/** Κείμενο μιας στάσης για την επιλογή: «Ισόγειο (+0,00)». */
export const keimenoStasis = s => `${s.onoma} (${s.ypsos >= 0 ? '+' : '−'}${Math.abs(s.ypsos).toFixed(2).replace('.', ',')})`;

/**
 * Δένει την ομάδα `el` με τον ελεγκτή `c` (anelkystiresOrofon). Επιστρέφει την ενημέρωση, που καλείται όταν φορτώνει όροφος
 * (κρύβει την ομάδα όταν δεν υπάρχει ούτε ανελκυστήρας που κινείται ούτε ανελκυστήρας χωρίς πηγή).
 */
export function syndeseAnelkystira(el, c, { doc = el?.ownerDocument } = {}) {
  if (!el || !c) return () => {};
  const sel = el.querySelector('select'), out = el.querySelector('output'), d = el.querySelector('details');
  const pano = el.querySelector('[data-kinisi="pano"]'), kato = el.querySelector('[data-kinisi="kato"]');
  // WCAG 2.4.3: κουμπί που απενεργοποιείται ενώ έχει την εστίαση τη χάνει (πάει στο body)· πριν από αυτό την παίρνει η επιλογή
  const apenergo = (b, off) => {
    if (!b) return;
    if (off && !b.disabled && doc?.activeElement === b) sel?.focus?.();
    b.disabled = off;
  };
  const deixe = () => {
    const a = c.anelkystires().find(x => x.gid === c.epilegmenos());
    const i = c.trexousaStasi(), n = a?.staseis.length ?? 0;
    if (sel && i != null) sel.value = String(i);
    apenergo(pano, !a || i === n - 1);
    apenergo(kato, !a || i === 0);
    if (out) out.textContent = a && i != null ? a.staseis[i].onoma : '';
  };
  if (pano) pano.onclick = () => { c.pano(); deixe(); };
  if (kato) kato.onclick = () => { c.kato(); deixe(); };
  if (sel) sel.onchange = () => { c.stasi(Number(sel.value)); deixe(); };
  return () => {
    c.metaXtisimo();
    const a = c.anelkystires().find(x => x.gid === c.epilegmenos()), l = c.choris();
    el.hidden = !a && !l.length;
    // εισιτήριο 724: χωρίς θάλαμο με άρθρωση δεν φαίνεται κουμπί που δεν κάνει τίποτα· μένει μόνο το «Χωρίς πηγή»
    for (const x of [pano, kato, sel, out]) if (x) x.hidden = !a;
    if (sel) {
      sel.disabled = !a;
      sel.replaceChildren(...(a?.staseis || []).map((s, i) => {
        const o = doc.createElement('option');
        o.value = String(i); o.textContent = keimenoStasis(s);
        return o;
      }));
    }
    if (d) {
      d.hidden = !l.length;
      d.querySelector('summary').textContent = `Χωρίς πηγή (${l.length})`;
      d.querySelector('ul').replaceChildren(...l.map(x => {
        const li = doc.createElement('li');
        li.textContent = grammiChoris(x);
        return li;
      }));
    }
    deixe();
  };
}

/**
 * Φορτώνει τον ελεγκτή και τον δένει στο #kinAnelk μέσα στη `riza` (document ή στοιχείο)· ενημέρωση στο γεγονός 'orofoi'.
 * `raf` / `meiomeni` από το παράθυρο της ρίζας· `modul` μόνο για τα τεστ.
 * @returns {Promise<{c, enimerose: () => void, katastrofi: () => void}>}
 */
export function syndeseAnelkystiraSelida(THREE, v3, riza, { raf, meiomeni, modul = import('./anelkystiras.js') } = {}) {
  const egg = riza?.ownerDocument || riza, para = egg?.defaultView;
  raf ||= f => (para?.requestAnimationFrame ? para.requestAnimationFrame(f) : setTimeout(f, 16));
  meiomeni ||= () => !!para?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  return modul.then(M => {
    const c = M.anelkystiresOrofon({ THREE, v3, raf, meiomeni });
    const enimerose = syndeseAnelkystira(riza?.querySelector('#kinAnelk'), c, { doc: egg });
    v3.on?.('orofoi', enimerose);
    enimerose();
    return { c, enimerose, katastrofi: () => v3.off?.('orofoi', enimerose) };
  });
}
