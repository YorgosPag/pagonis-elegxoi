// «3D Κατασκευής» (ADR-0038): ποιοι όροφοι φαίνονται μαζί. Η τιμή του ?orofos= είναι ένας όροφος («1»), πολλοί («0,1») ή όλοι («ola»). Χωρίς DOM.
// orofoi: οι όροφοι ενός κτιρίου [{ id }], από κάτω προς τα πάνω (orofoiKataskevis).
export const OLOI = 'ola';

/** Η τιμή της διεύθυνσης → οι όροφοι του κτιρίου που λέει, με τη σειρά του κτιρίου. Όποιος δεν υπάρχει εδώ αγνοείται. */
export function epilegmenoiOrofoi(orofoi, timi) {
  const l = String(timi ?? '').split(',');
  return orofoi.map(o => o.id).filter(id => timi === OLOI || l.includes(id));
}

/** Όροφοι → η τιμή της διεύθυνσης: «ola» όταν είναι όλοι, null όταν δεν είναι κανένας. */
export function timiOrofon(orofoi, ids) {
  const l = orofoi.map(o => o.id).filter(id => ids.includes(id));
  return l.length > 1 && l.length === orofoi.length ? OLOI : l.join(',') || null;
}

/** Η επιλογή αφού πατηθεί ο όροφος id: προστίθεται ή βγαίνει. Ένας τουλάχιστον μένει πάντα. */
export function meTonOrofo(orofoi, timi, id) {
  const l = epilegmenoiOrofoi(orofoi, timi);
  return timiOrofon(orofoi, l.includes(id) ? l.filter(x => x !== id) : [...l, id]) ?? timi;
}
