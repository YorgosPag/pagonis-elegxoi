// ΣΕΛ-MOD-06 (σπάσιμο του ενιαίου script, βήμα 6): ο πίνακας επισκόπησης (έλεγχοι × οικόπεδο / όροφοι) και η γραμμή σύνοψης του τρέχοντος ορόφου
// της σελίδας ελέγχων, έξω από το ενιαίο script. Strangler fig (Martin Fowler, StranglerFigApplication, 2004): ίδιο HTML με
// τα overview() / ovsum() του `ΕΛΕΓΧΟΙ.html` (→ public/index.html). Διαφορές: (α) εδώ μόνο φτιάχνεται το HTML· η εγγραφή
// στο #ovt / #ovsum μένει στη σελίδα· (β) η κατάσταση (E, CH, st) περνά ως πλαίσιο x, όπως στο βήμα 5 (epipeda_selidas.js).
// Καθαρές συναρτήσεις: χωρίς DOM, δεν αλλάζουν το πλαίσιο.
import { esc } from './morfopoiisi.js';
import { STN } from './katastaseis.js';
import { C, V } from './epipeda_selidas.js';

/** Το υπόμνημα κάτω από τον πίνακα επισκόπησης. */
export const YPOMNIMA_EPISKOPISIS = '<p class="mut" style="margin-top:6px">✓ εντάξει · ! προσοχή · ✗ δεν περνά · i πληροφορία. Πάτα ένα κουτί για τον έλεγχο και τον όροφο.</p>';

/** Ο πίνακας επισκόπησης (το innerHTML του #ovt): μία γραμμή ανά έλεγχο, στήλες οικόπεδο + όροφοι του έργου (e.orofoi). */
export function pinakasEpiskopisis(x) {
  const {E: e, CH, st} = x, fl_ = e.orofoi;
  let h = '<table><tr><th>Έλεγχος</th><th>Οικόπεδο</th>' + fl_.map(o => `<th>${esc(o.name)}</th>`).join('') + '</tr>';
  for (const c of CH) {
    const v = V(c, x);
    const cell = (s, b, f, lab) => `<td><button class="s-${s.st || s}" data-c="${c.id}" ${f === null ? '' : `data-f="${f}"`} aria-current="${c.id === st.c && (f === null || f === st.f)}" title="${esc(lab + ': ' + (STN[s.st || s] || ['', ''])[1] + (b ? ' · ' + b : ''))}"><span class="ic">${(STN[s.st || s] || ['?'])[0]}</span><span>${esc(b || '')}</span></button></td>`;
    h += `<tr><td class="nm">${esc(c.syntomo)}</td>` + cell(v.plot || 'na', (v.plot || {}).badge, null, 'Οικόπεδο') +
         fl_.map(o => { const y = v.orofoi[String(o.f)] || {st: 'na'}; return cell(y.st, y.badge, o.f, o.name); }).join('') + '</tr>';
  }
  return h + '</table>' + YPOMNIMA_EPISKOPISIS;
}

/** Μία γραμμή (το innerHTML του #ovsum): το οικόπεδο και ο τρέχων όροφος του τρέχοντος ελέγχου. */
export function grammiSynopsis(x) {
  const {E: e, st} = x, v = V(C(x), x), o = e.orofoi.find(y => y.f === st.f), fo = v.orofoi[String(st.f)] || {};
  const pl = v.plot || {};
  return `<span class="chip s-${esc(pl.st || 'na')}">Οικόπεδο: ${esc(pl.badge || '—')}</span> <span class="chip s-${esc(fo.st || 'na')}">${esc(o ? o.name : '')}: ${esc(fo.badge || '—')}</span>`;
}
