// ΣΕΛ-MOD-07 (σπάσιμο του ενιαίου script, βήμα 7): οι πίνακες της στήλης της σελίδας ελέγχων (πίνακας ορόφου, δεύτερος πίνακας, λίστα, επιλογή,
// σύνολα) έξω από το ενιαίο script. Strangler fig (Martin Fowler, StranglerFigApplication, 2004): ίδιο HTML / κείμενο με τα
// table() / table2() / slist() / info() / totals() του `ΕΛΕΓΧΟΙ.html` (→ public/index.html). Διαφορές: (α) εδώ μόνο φτιάχνεται
// το περιεχόμενο· η εγγραφή στα στοιχεία της σελίδας (και το «Μπες μέσα» του table2) μένει στη σελίδα· (β) η κατάσταση
// (E, K, CH, st) περνά ως πλαίσιο x, όπως στα βήματα 5–6. Καθαρές συναρτήσεις: χωρίς DOM, δεν αλλάζουν το πλαίσιο.
import { esc, md, fmt } from './morfopoiisi.js';
import { STN, chip } from './katastaseis.js';
import { C, V, FO, items } from './epipeda_selidas.js';

const arithmos = j => (j ? ' class="k-arithmos"' : '');
const keli = (x, j) => `<td${arithmos(j)}>${j && typeof x === 'number' ? fmt(x) : esc(x)}</td>`;
const kefalida = T => '<thead><tr>' + T.cols.map((x, j) => `<th${arithmos(j)}>${esc(x)}</th>`).join('') + '</tr></thead><tbody>';

/** Ο πίνακας του ορόφου: {titlos} για το #fth και {html} για το #ftab. */
export function pinakasOrofou(x) {
  const {E: e, st} = x, o = e.orofoi.find(y => y.f === st.f), T = FO(C(x), x).tab;
  const titlos = o ? o.name : 'Όροφος';
  if (!T) return {titlos, html: '<tr><td class="mut">Χωρίς στοιχεία</td></tr>'};
  return {titlos, html: kefalida(T) + T.rows.map(r => '<tr>' + r.map(keli).join('') + '</tr>').join('') + '</tbody>'};
}

/** Ο δεύτερος πίνακας του ορόφου (π.χ. ανά διαμέρισμα): null όταν δεν υπάρχει (η κάρτα #t2card κρύβεται). */
export function pinakas2(x) {
  const T = FO(C(x), x).tab2;
  if (!T) return null;
  const html = kefalida(T) + T.rows.map((r, i) => `<tr${T.sel && T.sel[i] ? ` data-r="${i}" style="cursor:pointer"` : ''}${T.gr && T.gr[i] ? ` data-gr="${esc(T.gr[i])}"` : ''}>` + r.map(keli).join('') + '</tr>').join('') + '</tbody>';
  return {T, titlos: T.t || '', eisagogi: T.intro || '', html};
}

/** Η λίστα του ορόφου (#slist): null όταν ο έλεγχος δεν έχει λίστα (η κάρτα #lcard κρύβεται). */
export function listaOrofou(x) {
  const L = FO(C(x), x).lista;
  if (!L) return null;
  const html = L.items.length ? L.items.map((y, j) => `<button data-j="${j}"><span>${esc(y.a)}</span><span>${esc(y.m)}</span>${chip(y.st, y.c)}</button>`).join('') : '<p class="mut">Κανένας σε αυτόν τον όροφο.</p>';
  return {titlos: L.t, eisagogi: L.intro || '', html};
}

/** Το κουτί της επιλογής (#info). */
export function plaisioEpilogis(x) {
  const {st} = x, c = C(x);
  if (!st.sel) return `<h2>Επιλογή</h2><p class="mut">${esc(c.selectHint || 'Πάτα πάνω σε μια χρωματιστή περιοχή.')}</p>`;
  const o = items(st.sel.k, x)[st.sel.i];
  if (!o || !o.i) return '<h2>Επιλογή</h2>';
  let t = `<h2>${esc(o.i.t)}${o.i.st ? ' ' + chip(o.i.st, STN[o.i.st][1]) : ''}</h2>` + (o.i.l || []).map(y => `<p>${md(y)}</p>`).join('');
  if (o.i.n && o.i.n.length) t += '<ul class="law">' + o.i.n.map(n => `<li>${esc((c.nomos || {})[n] || n)}</li>`).join('') + '</ul>';
  return t;
}

/** Τα σύνολα του ελέγχου (#tot), με μπάρες ορίου. */
export function synola(x) {
  const S = V(C(x), x).synola;
  if (!S) return '<p class="mut">Χωρίς σύνολα για αυτόν τον έλεγχο.</p>';
  const bar = (b) => `<span class="trk"><span class="fil${b.v > b.lim ? ' over' : ''}" style="width:${Math.min(100, b.v / b.max * 100)}%"></span><span class="lim" style="left:${b.lim / b.max * 100}%"></span></span>`;
  let t = S.intro ? `<p class="mut">${md(S.intro)}</p>` : '';
  for (const g of S.groups) {
    t += `<h2 style="margin-top:12px">${esc(g.t)}</h2>`;
    t += g.bars.map(b => `<div class="row" title="${esc(b.note || '')}"><b class="k-entono">${esc(b.k)}</b>${bar(b)}<span class="v">${esc(b.show)}</span></div><p class="mut" style="margin:-4px 0 6px">${esc(b.note || '')}</p>`).join('');
  }
  return t;
}
