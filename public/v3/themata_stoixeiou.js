// ΕΠΙΛ-ΘΕΜ-01 (#463): επιλογή στοιχείου → τα θέματά του + πρόταση διόρθωσης, όπως το «Topics by component» του Solibri και
// τα θέματα BCF ανά στοιχείο του Navisworks / BIMcollab (BCF 3.0: θέμα δεμένο με IfcGuid). Κλειδί = το GlobalId του IFC (Κ-099).
// Καθαρή λογική, χωρίς DOM και χωρίς three (ελέγχεται με `node --test`)· το ίδιο module για τη σελίδα ελέγχων και τη σελίδα μελέτης.
// Η πρόταση ΔΕΝ αλλάζει το μοντέλο: γίνεται εντολή (entoles.js, ΔΙΑΓ-01 / ΜΕΤ-01) που γράφεται ως θέμα «Ανοιχτό» και εφαρμόζεται
// ΜΟΝΟ μετά από έγκριση (WIP → SHARED, ISO 19650)· εδώ δίνεται μόνο το περιεχόμενο της πρότασης και η εντολή που θα γραφτεί.
import { einaiIfcGuid } from './themata.js';
import { KLEISTO } from './filtro_thematon.js';
import { entoliApoStoixeio, keimenoEpivevaiosis } from './entoles.js';
import { xreiazetaiEpivevaiosi } from './metakinisi.js';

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

export const KEIMENA_EFARMOGIS = Object.freeze({
  koumpi: 'Αίτημα εφαρμογής', xorisSyndesi: 'Χρειάζεται σύνδεση.', xorisEntoli: 'Η πρόταση δεν μπορεί να γίνει εντολή για αυτό το στοιχείο.',
  akyro: 'Ακυρώθηκε· δεν γράφτηκε τίποτα.', egine: 'Γράφτηκε το αίτημα (θέμα «Ανοιχτό»)· στο μοντέλο εφαρμόζεται μόνο μετά την έγκριση.', apetyxe: 'Το αίτημα δεν γράφτηκε.',
});

/**
 * Εφαρμογή πρότασης ΜΕ ΕΓΚΡΙΣΗ (ISO 19650: WIP → SHARED). Εδώ δεν αλλάζει ποτέ το μοντέλο: μετά από ρητή επιβεβαίωση του χρήστη
 * γράφεται μόνο η εντολή ως θέμα «Ανοιχτό» (grapse), που εφαρμόζει ο μελετητής και εγκρίνει ο Γιώργος. Καμία εγγραφή χωρίς επιβεβαίωση.
 * @param r {syndedemenos, orofos, zitaMetatopisi: async feature => {dx,dy,dz}|null (μόνο για μετακίνηση), epivevaiosi: async κείμενο => boolean,
 *   grapse: async entoli => boolean, orio_epivevaiosis_m}
 * @returns {Promise<{ok: boolean, logos: string}>}
 */
export async function efarmoseProtasi(p, feature, { syndedemenos = false, orofos = null, zitaMetatopisi = async () => null, epivevaiosi, grapse, ...orioi } = {}) {
  if (!syndedemenos) return { ok: false, logos: KEIMENA_EFARMOGIS.xorisSyndesi };
  if (!p?.entoli || !feature || typeof epivevaiosi !== 'function' || typeof grapse !== 'function') return { ok: false, logos: KEIMENA_EFARMOGIS.xorisEntoli };
  let metatopisi;
  if (p.entoli === 'metakinisi') {
    metatopisi = await zitaMetatopisi(feature);
    if (!metatopisi) return { ok: false, logos: KEIMENA_EFARMOGIS.akyro };
  }
  let e = entoliProtasis(p, feature, { orofos, metatopisi });
  if (!e) return { ok: false, logos: KEIMENA_EFARMOGIS.xorisEntoli };
  if (e.metatopisi && xreiazetaiEpivevaiosi(e.metatopisi, orioi)) e = { ...e, epivevaiothike: true };
  if (!(await epivevaiosi(keimenoEpivevaiosis(e)))) return { ok: false, logos: KEIMENA_EFARMOGIS.akyro };
  let ok = false; try { ok = (await grapse(e)) === true; } catch { ok = false; }
  return { ok, logos: ok ? KEIMENA_EFARMOGIS.egine : KEIMENA_EFARMOGIS.apetyxe };
}

/**
 * Το πλαίσιο «Θέματα επιλογής» μέσα στο δοχείο `kouti` (DOM): κρύβεται χωρίς θέματα, αλλιώς γράφει μία γραμμή ανά θέμα και στοιχείο
 * (σοβαρότητα · τίτλος, πρόταση). Δεν αλλάζει τίποτα στο μοντέλο: μόνο εμφάνιση.
 * @param omades  το αποτέλεσμα της themataStoixeion
 * @param efarmogi προαιρετικό (pr, gid, thema) => void: με αυτό κάθε πρόταση-εντολή παίρνει κουμπί «Αίτημα εφαρμογής» (μόνο με πάτημα του χρήστη)
 * @returns {number} πόσα διαφορετικά θέματα φαίνονται
 */
export function zografiseEpilogi(doc, kouti, omades, { anaTypo, anaKanona, efarmogi = null } = {}) {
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
    if (efarmogi && pr.entoli) {
      const b = doc.createElement('button'); b.type = 'button'; b.textContent = KEIMENA_EFARMOGIS.koumpi; b.dataset.entoli = pr.entoli;
      b.onclick = () => efarmogi(pr, o.gid, t); g.append(b);
    }
    g.dataset.gid = o.gid; g.dataset.thema = t.guid; kouti.append(g);
  }
  return n;
}
