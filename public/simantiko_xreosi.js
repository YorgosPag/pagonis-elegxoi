// Πλαίσιο «Σημαντικό» στην κορυφή των «Ελέγχων»: τ.μ. που ένας έλεγχος χρέωσε στη δόμηση χωρίς να το απαγορεύει. Δεν είναι παράβαση
// (γι' αυτό πορτοκαλί, όχι το χρώμα του «δεν περνά»), είναι χαμένη δόμηση. Χωρίς χρέωση το πλαίσιο δεν υπάρχει. Κλικ = η μπάρα της.
//
// Όλα τα νούμερα από τις μπάρες του ελέγχου (synola.groups[].bars[]), ποτέ από το κείμενό τους:
//   v, lim          τιμή και όριο. Για τους εξώστες + ημιυπαίθριους (k «40%», σε τ.μ.) το πέραν του ορίου χρεώνεται: v − lim.
//   xreosi_tm       προαιρετικό: πόσα τ.μ. της μπάρας χρεώθηκαν στη δόμηση. Υπερισχύει του v − lim· 0 = καμία χρέωση.
//                   Χωρίς αυτό, άλλη μπάρα δεν μπαίνει στο πλαίσιο, όσο κι αν ξεπερνά: το v της μπορεί να είναι ποσοστό ή σενάριο.
//   xreosi_titlos   προαιρετικό: πώς λέγεται η χρέωση στο πλαίσιο (αλλιώς το k της μπάρας).
import { fmt } from './v3/morfopoiisi.js';

const EXOSTES = '40%';
const dyo = n => Math.round(n * 100) / 100;   // ό,τι δεν φαίνεται σε δύο δεκαδικά δεν είναι υπέρβαση
const arithmos = n => typeof n === 'number' && Number.isFinite(n);

/** Μία μπάρα → { tm, yperv, v, lim, exostes, titlos } ή null όταν δεν χρέωσε τίποτα. */
export function xreosiMparas(b) {
  const exostes = String(b?.k ?? '').replace(/\s/g, '') === EXOSTES;
  const yperv = exostes && arithmos(b.v) && arithmos(b.lim) ? dyo(b.v - b.lim) : 0;
  const tm = arithmos(b?.xreosi_tm) ? dyo(b.xreosi_tm) : yperv;
  return tm > 0 ? { tm, yperv, v: b.v, lim: b.lim, exostes, titlos: String(b.xreosi_titlos || b.k || '') } : null;
}

/**
 * Οι χρεώσεις όλων των ελέγχων, η μεγαλύτερη πρώτη. ekdoxi(έλεγχος) → κλειδί της εκδοχής που βλέπει ο χρήστης· άγνωστο = defv.
 * elegxos + thesi (σειρά της μπάρας μέσα στα σύνολα) = πού πάει το κλικ.
 */
export function xreoseis(elegxoi, ekdoxi = () => null) {
  return (elegxoi || []).flatMap(c => {
    const V = c.V || {}, v = V[ekdoxi(c)] || V[c.defv];
    return (v?.synola?.groups || []).flatMap(g => g.bars || []).map((b, thesi) => ({ ...xreosiMparas(b), elegxos: c.id, thesi }));
  }).filter(x => x.tm).sort((a, b) => b.tm - a.tm);
}

/** Οι γραμμές κειμένου μιας χρέωσης. */
export function keimena({ tm, yperv, v, lim, exostes, titlos }) {
  if (!exostes || !(yperv > 0)) return [`${titlos}: ${fmt(tm)} τ.μ. έχουν χρεωθεί στη δόμηση.`];
  return [`Εξώστες και ημιυπαίθριοι ξεπερνούν το 40 % κατά ${fmt(yperv)} τ.μ. (έχουμε ${fmt(v)}, όριο ${fmt(lim)}). Τα ${fmt(tm)} τ.μ. έχουν χρεωθεί στη δόμηση.`,
    `Αν μειωθούν κατά ${fmt(yperv)} τ.μ., η δόμηση αυτή ελευθερώνεται.`];
}

/** Η εκδοχή κάθε ελέγχου όπως τη θυμάται η σελίδα (τη γράφει πριν ξανασχεδιάσει)· χωρίς μνήμη, η προεπιλογή του ελέγχου. */
const ekdoxiSelidas = ergo => c => {
  try { return JSON.parse(localStorage.getItem('elegxoi-' + ergo) || 'null')?.v?.[c.id]; } catch { return null; }
};

/** Στήνει το πλαίσιο πρώτο μέσα στο <main> και το ξαναγράφει όποτε η σελίδα ξαναγράφει τα σύνολά της (#tot: άλλος έλεγχος ή πηγή). */
export function simantikoXreosi(doc, { ergo, elegxoi, ekdoxi = ekdoxiSelidas(ergo) }) {
  const tot = doc.getElementById('tot'), main = doc.querySelector('main');
  const el = (tag, klasi, keimeno = '') => { const e = doc.createElement(tag); e.className = klasi; e.textContent = keimeno; return e; };
  const kouti = el('section', 'wide simantiko');
  kouti.setAttribute('aria-labelledby', 'simantiko-t');
  let prin = null;

  const pigaine = ({ elegxos, thesi }) => {
    const k = [...doc.querySelectorAll('#checks button')].find(b => b.dataset.c === elegxos);
    if (k && k.getAttribute('aria-pressed') !== 'true') k.click();
    doc.querySelector('#atabs [data-t="to"]')?.click();
    const mpara = tot.querySelectorAll('.row')[thesi];
    if (!mpara) return;
    tot.querySelector('.simantiko-stoxos')?.classList.remove('simantiko-stoxos');
    mpara.classList.add('simantiko-stoxos');
    mpara.tabIndex = -1; mpara.focus({ preventScroll: true });   // και ο αναγνώστης οθόνης πάει εκεί
    import('./v3/kylisi_provolis.js').then(m => m.fereStinOthoni(mpara, { thesi: 'center', elaxisto: 1 }), () => mpara.scrollIntoView({ block: 'center' }));
  };
  const grapse = () => {
    const x = xreoseis(elegxoi, ekdoxi), kleidi = JSON.stringify(x);
    if (kleidi === prin) return;   // ίδιες χρεώσεις: η εστίαση μένει στο κουμπί
    prin = kleidi;
    if (!x.length) { kouti.remove(); return; }
    const titlos = el('h2', 'simantiko-t', 'Σημαντικό');
    titlos.id = 'simantiko-t';
    kouti.replaceChildren(titlos, ...x.map(y => {
      const b = el('button', 'simantiko-g');
      b.type = 'button'; b.title = 'Δείξε τη μπάρα στο «Οικόπεδο»';
      b.append(...keimena(y).map((k, i) => el('span', i ? '' : 'k-entono', k)));
      b.addEventListener('click', () => pigaine(y));
      return b;
    }));
    if (!kouti.isConnected) main.prepend(kouti);
  };
  grapse();
  new doc.defaultView.MutationObserver(grapse).observe(tot, { childList: true });
}
