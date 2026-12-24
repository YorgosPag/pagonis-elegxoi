// ΣΕΛ-MOD-03 (#104, βήμα 3): τα σήματα κατάστασης της σελίδας ελέγχων (εντάξει / προσοχή / δεν περνά), έξω από το ενιαίο script.
// Strangler fig (Martin Fowler, StranglerFigApplication, 2004): ένα κομμάτι τη φορά, ίδια συμπεριφορά, τεστ που
// συγκρίνει το νέο με το παλιό. Ακριβές αντίγραφο των STN / chip / WR / worst / dot του `ΕΛΕΓΧΟΙ.html` (→ public/index.html).
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς κατάσταση· το HTML περνά από το esc του βήματος 1.
import { esc, md } from './morfopoiisi.js';

/** Κατάσταση → [σύμβολο, λεκτικό]. */
export const STN = {ok: ['✓', 'Εντάξει'], warn: ['!', 'Προσοχή'], fail: ['✗', 'Δεν περνά'], info: ['i', 'Πληροφορία'], na: ['–', 'Χωρίς στοιχεία']};

/** Ετικέτα κατάστασης s με κείμενο t (το t περνά από esc). */
export const chip = (s, t) => `<span class="chip s-${s}">${esc(t)}</span>`;

/** Βάρος κατάστασης για τη «χειρότερη»: δεν περνά > προσοχή > εντάξει· ό,τι άλλο = 0. */
export const WR = {fail: 3, warn: 2, ok: 1};

/** Η χειρότερη κατάσταση του πίνακα a ('' όταν καμία δεν έχει βάρος). */
export const worst = a => a.reduce((m, s) => ((WR[s] || 0) > (WR[m] || 0) ? s : m), '');

/** Τελεία κατάστασης για κουμπιά ορόφων και καρτέλες ('' για κατάσταση χωρίς βάρος)· t = προαιρετικός τίτλος. */
export const dot = (s, t) => WR[s] ? `<span class="dot d-${s}" title="${esc(t || STN[s][1])}" aria-label="${esc(STN[s][1])}"></span>` : '';

// ΣΕΛ-MOD-04 (#104, βήμα 4): η σύνοψη της κεφαλίδας (#112 σημ. 1 / 5). Ίδια με τη simataSynopsis της σελίδας, με τη
// μόνη διαφορά ότι οι όροφοι (E.orofoi της σελίδας) περνούν ρητά ως παράμετρος αντί για καθολική μεταβλητή.
// Απόκλιση από τη σελίδα: `(orofoi || [])` αντί για `E.orofoi`, ώστε χωρίς ορόφους (undefined / null) να βγαίνει μόνο η
// πρόταση και το οικόπεδο αντί για σφάλμα· με πίνακα ορόφων το αποτέλεσμα είναι ίδιο (το ελέγχει το τεστ).
/** Σειρά σοβαρότητας της σύνοψης: δεν περνά > προσοχή > πληροφορία > εντάξει. */
export const SOVAROTITA = ['fail', 'warn', 'info', 'ok'];

/**
 * Μία γραμμή = το πρώτο κομμάτι της κεντρικής πρότασης (v.headline) + σήμα οικοπέδου + σήμα του ΧΕΙΡΟΤΕΡΟΥ ορόφου,
 * με «+N» όταν κι άλλοι όροφοι έχουν την ίδια κατάσταση. orofoi = [{f, name}] με τη σειρά της σελίδας.
 */
export function simataSynopsis(v, orofoi) {
  const sov = x => { const i = SOVAROTITA.indexOf(x); return i < 0 ? SOVAROTITA.length : i; };
  const chip = (x, keim) => `<span class="chip s-${esc(x)}" title="${esc((STN[x] || STN.na)[1])}">${(STN[x] || STN.na)[0]} ${esc(keim)}</span>`;
  let h = `<span>${md(String(v.headline || '').split(' · ')[0])}</span>`;
  if (v.plot) h += chip(v.plot.st || 'na', 'Οικόπεδο: ' + (v.plot.badge || (STN[v.plot.st] || STN.na)[1]));
  const fl = (orofoi || []).map(o => ({o, x: (v.orofoi || {})[String(o.f)]})).filter(z => z.x && z.x.st);
  if (fl.length) {
    const m = Math.min(...fl.map(z => sov(z.x.st))), idia = fl.filter(z => sov(z.x.st) === m), z = idia[0];
    h += z.x.st === 'ok' ? chip('ok', 'Όλοι οι όροφοι: εντάξει')
      : chip(z.x.st, z.o.name + ': ' + (z.x.badge || (STN[z.x.st] || STN.na)[1]) + (idia.length > 1 ? ` · +${idia.length - 1} όροφοι` : ''));
  }
  return h;
}
