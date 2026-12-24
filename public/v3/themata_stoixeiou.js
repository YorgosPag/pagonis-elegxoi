// ΕΠΙΛ-ΘΕΜ-01 (#463): επιλογή στοιχείου → τα θέματά του + πρόταση διόρθωσης, όπως το «Topics by component» του Solibri και
// τα θέματα BCF ανά στοιχείο του Navisworks / BIMcollab (BCF 3.0: θέμα δεμένο με IfcGuid). Κλειδί = το GlobalId του IFC (Κ-099).
// Καθαρή λογική, χωρίς DOM και χωρίς three (ελέγχεται με `node --test`)· το ίδιο module για τη σελίδα ελέγχων και τη σελίδα μελέτης.
// Η πρόταση ΔΕΝ αλλάζει το μοντέλο: γίνεται εντολή (entoles.js, ΔΙΑΓ-01 / ΜΕΤ-01) που γράφεται ως θέμα «Ανοιχτό» και εφαρμόζεται
// ΜΟΝΟ μετά από έγκριση (WIP → SHARED, ISO 19650)· εδώ δίνεται μόνο το περιεχόμενο της πρότασης και η εντολή που θα γραφτεί.
import { einaiIfcGuid } from './themata.js';
import { KLEISTO } from './filtro_thematon.js';
import { entoliApoStoixeio } from './entoles.js';

/** Πρόταση ανά τύπο θέματος (BCF TopicType). `entoli` = εντολή του entoles.js που μπορεί να γραφτεί μετά από έγκριση, αλλιώς null.
 *  Παράμετρος: η σελίδα μπορεί να δώσει δικό της πίνακα (π.χ. άλλες προεπιλογές) στην `protasi`. */
export const PROTASEIS_ANA_TYPO = Object.freeze({
  'Σύγκρουση': Object.freeze({ id: 'metakinisi', keimeno: 'Μετακίνηση του στοιχείου ώστε να μη συγκρούεται', entoli: 'metakinisi' }),
  'Μετακίνηση': Object.freeze({ id: 'metakinisi', keimeno: 'Μετακίνηση του στοιχείου (εκκρεμεί η εντολή)', entoli: 'metakinisi' }),
  'Διαγραφή': Object.freeze({ id: 'diagrafi', keimeno: 'Διαγραφή του στοιχείου (εκκρεμεί η εντολή)', entoli: 'diagrafi' }),
  'IDS': Object.freeze({ id: 'idiotita', keimeno: 'Συμπλήρωση της ιδιότητας που λείπει στο IFC (στην εφαρμογή μοντελοποίησης)', entoli: null }),
  'Έλεγχος': Object.freeze({ id: 'elegxos', keimeno: 'Έλεγχος και διόρθωση στο μοντέλο', entoli: null }),
});
/** Πρόταση όταν ο κωδικός του κανόνα το ορίζει ρητά (προτεραιότητα έναντι του τύπου): π.χ. διπλό στοιχείο → διαγραφή. */
export const PROTASEIS_ANA_KANONA = Object.freeze({
  'ΔΙΠΛΟ': Object.freeze({ id: 'diagrafi', keimeno: 'Διαγραφή του διπλού στοιχείου', entoli: 'diagrafi' }),
});
const GENIKI = Object.freeze({ id: 'anoigma', keimeno: 'Άνοιγμα του θέματος και απόφαση για τη διόρθωση', entoli: null });

const gidsEpilogis = g => [...new Set((Array.isArray(g) ? g : [g]).filter(einaiIfcGuid))];

/**
 * Τα θέματα ενός συνόλου στοιχείων.
 * @param themata  [{thema, opseis}] (apothikiThematon.themata()) ή απλά θέματα {guid, stoixeia, …}
 * @param gids     GlobalId των επιλεγμένων στοιχείων
 * @param o        {kleista: false}: αν θα μπουν και τα «Κλειστό» (προεπιλογή όχι)
 * @returns {{ gid: string, themata: object[] }[]}  ένα στοιχείο ανά γραμμή, με σειρά της επιλογής· στοιχείο χωρίς θέματα = themata []
 */
export function themataStoixeion(themata, gids, { kleista = false } = {}) {
  const ids = gidsEpilogis(gids), apo = new Map(ids.map(g => [g, []]));
  for (const x of themata || []) {
    const t = x?.thema ?? x;
    if (!t || !Array.isArray(t.stoixeia) || (!kleista && t.katastasi === KLEISTO)) continue;
    for (const g of new Set(t.stoixeia)) apo.get(g)?.push(t);
  }
  return ids.map(g => ({ gid: g, themata: apo.get(g) }));
}

/** Πόσα διαφορετικά θέματα αγγίζει η επιλογή (ένα θέμα που αφορά δύο επιλεγμένα στοιχεία μετρά μία φορά). */
export const plithosThematon = omades => new Set((omades || []).flatMap(o => o.themata.map(t => t.guid))).size;

/**
 * Η πρόταση διόρθωσης για ένα θέμα. Σειρά: ρητός κωδικός κανόνα → τύπος θέματος → γενική.
 * @returns {{id, keimeno, entoli: 'diagrafi'|'metakinisi'|null, thema: string (guid)}}
 */
export function protasi(thema, { anaTypo = PROTASEIS_ANA_TYPO, anaKanona = PROTASEIS_ANA_KANONA } = {}) {
  const kod = String(thema?.kanonas?.kodikos ?? '');
  const apoKanona = Object.entries(anaKanona).find(([k]) => kod.includes(k))?.[1];
  const p = apoKanona ?? anaTypo[thema?.typos] ?? GENIKI;
  return { id: p.id, keimeno: p.keimeno, entoli: p.entoli ?? null, thema: thema?.guid ?? null };
}

/**
 * Η εντολή που θα γραφτεί ΜΕΤΑ την έγκριση, για ένα στοιχείο και μια πρόταση. Η μετακίνηση χρειάζεται μετατόπιση
 * ({dx, dy, dz} μ.): χωρίς αυτήν δεν υπάρχει εντολή (null), η σελίδα ζητά πρώτα την τιμή. Καμία αλλαγή στο μοντέλο εδώ.
 * @param feature  { gid, ifc, n?, fero?, ly? } του στοιχείου
 */
export function entoliProtasis(p, feature, { orofos = null, metatopisi } = {}) {
  if (!p?.entoli || !feature) return null;
  return entoliApoStoixeio(feature, { entoli: p.entoli, orofos, ...(p.entoli === 'metakinisi' ? { metatopisi } : {}) });
}

/**
 * Το πλαίσιο «Θέματα επιλογής» μέσα στο δοχείο `kouti` (DOM): κρύβεται χωρίς θέματα, αλλιώς γράφει μία γραμμή ανά θέμα και στοιχείο
 * (σοβαρότητα · τίτλος, πρόταση). Δεν αλλάζει τίποτα στο μοντέλο: μόνο εμφάνιση.
 * @param omades  το αποτέλεσμα της themataStoixeion
 * @returns {number} πόσα διαφορετικά θέματα φαίνονται
 */
export function zografiseEpilogi(doc, kouti, omades, { anaTypo, anaKanona } = {}) {
  const me = (omades || []).filter(o => o.themata.length);
  kouti.hidden = me.length === 0;
  kouti.replaceChildren?.();
  if (!me.length) return 0;
  const n = plithosThematon(me), el = (tag, txt) => { const e = doc.createElement(tag); e.textContent = txt; return e; };
  kouti.append(el('strong', `Θέματα επιλογής: ${n}`));
  for (const o of me) for (const t of o.themata) {
    const pr = protasi(t, { ...(anaTypo ? { anaTypo } : {}), ...(anaKanona ? { anaKanona } : {}) }), g = doc.createElement('div');
    g.style.cssText = 'margin-top:4px';
    g.append(el('div', `${t.sovarotita} · ${t.titlos}`), el('div', `Πρόταση: ${pr.keimeno}${pr.entoli ? ' (εφαρμόζεται μόνο μετά από έγκριση)' : ''}`));
    g.dataset.gid = o.gid; g.dataset.thema = t.guid; kouti.append(g);
  }
  return n;
}
