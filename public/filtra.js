// Τα φίλτρα μιας λίστας, ένα για όλες τις σελίδες («Λεπτομέρειες», «Στατικά»): οι τιμές τους, η διεύθυνση που τα κρατά, ποιες εγγραφές
// περνούν. Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο. Κάθε σελίδα δίνει τη δική της λίστα:
//   [{ kleidi, etiketa, times: εγγραφή → [τιμές], onoma: τιμή → κείμενο, seira: πίνακας τιμών ή συνάρτηση σύγκρισης }]
import { kanonikopoiisi } from './v3/lista_akiniton.js';

/** Δικό τους πρόθεμα στη διεύθυνση: το «orofos» που ταξιδεύει από άλλη σελίδα (kelyfos.js) δεν κρύβει εγγραφές. */
export const PARAM = k => `f_${k}`;
const ANAZITISI = PARAM('q');

/** Οι τιμές κάθε φίλτρου που υπάρχουν στις εγγραφές, στη σειρά τους. → { kleidi: [...], … } */
export const timesFiltron = (filtra, eggrafes) => Object.fromEntries(filtra.map(({ kleidi, times, seira }) => {
  const v = [...new Set(eggrafes.flatMap(times))];
  return [kleidi, v.sort(Array.isArray(seira) ? (a, b) => seira.indexOf(a) - seira.indexOf(b) : seira)];
}));

/** Τα ενεργά φίλτρα της διεύθυνσης· τιμή που δεν υπάρχει στις εγγραφές αγνοείται. → { kleidi: Set, …, q } */
export function filtraApo(filtra, search, yparxoun) {
  const p = new URLSearchParams(search), F = { q: p.get(ANAZITISI) ?? '' };
  for (const { kleidi } of filtra) F[kleidi] = new Set((p.get(PARAM(kleidi)) ?? '').split(',').filter(v => yparxoun[kleidi].includes(v)));
  return F;
}

/** Τα φίλτρα μέσα στις παραμέτρους μιας διεύθυνσης· οι υπόλοιπες μένουν όπως είναι. alla: επιπλέον { κλειδί: τιμή ή '' }. */
export function meFiltra(filtra, search, F, alla = {}) {
  const p = new URLSearchParams(search);
  const orise = (k, v) => (v ? p.set(k, v) : p.delete(k));
  for (const { kleidi } of filtra) orise(PARAM(kleidi), [...F[kleidi]].join(','));
  orise(ANAZITISI, F.q.trim());
  for (const [k, v] of Object.entries(alla)) orise(PARAM(k), v);
  return `?${p}`;
}

/** Όσες περνούν: μία τιμή αρκεί μέσα στο ίδιο φίλτρο, και όλα τα φίλτρα μαζί· κάθε λέξη της αναζήτησης να υπάρχει στο keimeno(εγγραφή). */
export function filtrarismena(filtra, eggrafes, F, keimeno) {
  const lexeis = kanonikopoiisi(F.q).split(' ').filter(Boolean);
  return eggrafes.filter(s => filtra.every(({ kleidi, times }) => {
    const v = times(s);
    return !F[kleidi].size || !v.length || v.some(x => F[kleidi].has(x));
  }) && (!lexeis.length || (k => lexeis.every(l => k.includes(l)))(kanonikopoiisi([keimeno(s), ...filtra.flatMap(f => f.times(s).map(f.onoma))].join(' ')))));
}

/** Πόσα φίλτρα είναι πατημένα (η αναζήτηση δεν μετρά). */
export const energa = (filtra, F) => filtra.reduce((n, f) => n + F[f.kleidi].size, 0);
