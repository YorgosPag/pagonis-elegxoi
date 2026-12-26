// ΣΕΛ-MOD-08 (σπάσιμο του ενιαίου script, βήμα 8): η κεφαλίδα της σελίδας ελέγχων (πρόταση, πηγή, επίπεδα, κουμπιά ελέγχων) και τα σήματα των
// ορόφων / καρτελών, έξω από το ενιαίο script. Strangler fig (Martin Fowler, StranglerFigApplication, 2004): ίδιο HTML / κείμενο
// με τα header() / marks() και την εγγραφή στο #checks του `ΕΛΕΓΧΟΙ.html` (→ public/index.html). Διαφορές: (α) εδώ μόνο
// φτιάχνεται το περιεχόμενο· η εγγραφή στα στοιχεία της σελίδας, τα aria-pressed των κουμπιών ελέγχων και τα κουμπιά του
// 3D (#kmseg) μένουν στη σελίδα· (β) η κατάσταση (E, K, CH, st) περνά ως πλαίσιο x, όπως στα βήματα 5–7.
// Καθαρές συναρτήσεις: χωρίς DOM, δεν αλλάζουν το πλαίσιο.
import { esc, md } from './morfopoiisi.js';
import { STN, dot, worst, simataSynopsis } from './katastaseis.js';
import { C, V, vk, FO, allLayers, isOn } from './epipeda_selidas.js';

/** Η κεφαλίδα: σήματα σύνοψης (#find), πρόταση (#fpar), υπότιτλος (#made), κουμπιά πηγής (#src, '' ⇒ κρυφό) και επιπέδων (#layers). */
export function kefalidaSelidas(x) {
  const {E: e} = x, c = C(x), v = V(c, x), ek = c.ekdoxes || [];
  return {
    synopsi: simataSynopsis(v, e.orofoi),
    protasi: md(v.headline || ''),
    ypotitlos: v.subline || '',
    pigi: ek.length > 1 ? '<span>Πηγή:</span>' + '<span class="k-seg">' + ek.map(y => `<button class="k-seg-epilogi" data-v="${y.k}" aria-pressed="${y.k === vk(c, x)}" title="${esc(y.desc)}">${esc(y.name)}</button>`).join('') + '</span><kbd>Β</kbd>' : '',
    epipeda: allLayers(x).map(l => `<button class="k-ep-k" role="checkbox" data-l="${l.id}" aria-checked="${isOn(l, x)}"><span class="k-ep-xr" style="background:${l.sw}"></span>${esc(l.name)} <kbd>${esc((l.key || '').toUpperCase())}</kbd></button>`).join(''),
  };
}

/** Τα κουμπιά επιλογής ελέγχου (#checks). */
export const koumpiaElegxon = CH => CH.length > 1 ? '<span>Έλεγχος:</span><span class="k-seg">' + CH.map(c => `<button class="k-seg-epilogi" data-c="${c.id}" title="${esc(c.titlos)}">${esc(c.syntomo)}</button>`).join('') + '</span>' : '<span>Έλεγχος:</span>' + `<button data-c="${CH[0].id}" title="${esc(CH[0].titlos)}">${esc(CH[0].syntomo)}</button>`;

/** Το περιεχόμενο κάθε κουμπιού ορόφου (#floors), ανά f: όνομα, πλήκτρο και σήμα κατάστασης. */
export function simataOrofon(x) {
  const v = V(C(x), x), o = {};
  const {E: e} = x;
  for (const y of e.orofoi) { const k = v.orofoi[String(y.f)] || {}; o[y.f] = `${esc(y.name)} <kbd>${y.f}</kbd>${dot(k.st, y.name + ': ' + (k.badge || ''))}`; }
  return o;
}

/** Τα σήματα των καρτελών (#atabs): όροφος (or), λίστα (li, το χειρότερο και πόσα), οικόπεδο (to). */
export function simataKartelon(x) {
  const c = C(x), v = V(c, x), fo = v.orofoi[String(x.st.f)] || {}, pl = v.plot || {};
  const it = ((FO(c, x).lista || {}).items) || [], ws = worst(it.map(i => i.st)), n = it.filter(i => i.st === ws).length;
  return {or: dot(fo.st, fo.badge), li: dot(ws, n + ' · ' + ((STN[ws] || ['', ''])[1])), to: dot(pl.st, pl.badge)};
}
