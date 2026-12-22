// ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ (Γιώργος 22/12/2026: >100 ανοιχτά θέματα γεμίζουν την οθόνη): ΟΡΑΤΟΤΗΤΑ ΚΑΡΦΙΤΣΩΝ, όπως το «Show pins» του
// ACC Issues / BIMcollab / Revizto. Τρεις τρόποι:
//   · «Όλα»: κάθε καρφίτσα που περνά το φίλτρο κατάστασης (filtro_thematon.js)·
//   · «Μόνο επιλεγμένο» (ΠΡΟΕΠΙΛΟΓΗ): μόνο η καρφίτσα του θέματος που διάλεξες από τη λίστα / την καρφίτσα·
//   · «Κανένα»: καμία καρφίτσα.
// ΜΙΑ κατάσταση για όλη τη σελίδα (κάτοψη 2D, 3D, πάνελ), όπως ο filtroThematon: το module φορτώνεται μία φορά (ίδιο URL).
// Ο τρόπος θυμάται στον browser (η σελίδα δίνει την αποθήκη: oratotitaKarfitson.syndeseApothiki(localStorage))· αποθήκη που
// λείπει ή αρνείται (ιδιωτική περιήγηση) = προεπιλογή, ποτέ σφάλμα. Το επιλεγμένο θέμα ΔΕΝ αποθηκεύεται.

export const TROPOI = Object.freeze(['ola', 'epilegmeno', 'kanena']);
export const ETIKETES_TROPON = Object.freeze({ ola: 'Όλα', epilegmeno: 'Μόνο επιλεγμένο', kanena: 'Κανένα' });
export const TROPOS_PROEPILOGI = 'epilegmeno';
export const KLEIDI_ORATOTITAS = 'v3-themata-karfitses-oratotita';

const egkyros = t => TROPOI.includes(t);

/** Ο αποθηκευμένος τρόπος ή null (τίποτα / άγνωστη τιμή / χωρίς αποθήκη / άρνηση). */
export function diavaseOratotita(apothiki) {
  try { const v = apothiki?.getItem?.(KLEIDI_ORATOTITAS); return egkyros(v) ? v : null; } catch { return null; }
}

/** Γράφει τον τρόπο· σιωπηλά τίποτα αν η αποθήκη λείπει ή αρνείται. */
export function grapseOratotita(apothiki, tropos) {
  try { if (egkyros(tropos)) apothiki?.setItem?.(KLEIDI_ORATOTITAS, tropos); } catch { /* χωρίς μνήμη: απλώς δεν θυμάται */ }
}

const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);
const guidTou = k => (typeof k?.guid === 'string' ? k.guid : themaTou(k)?.guid);

/**
 * Οι καρφίτσες (ή τα θέματα) που φαίνονται με τον τρόπο: {tropos, epilegmeno: guid | null}. Καθαρή συνάρτηση.
 * Άγνωστος τρόπος = προεπιλογή («Μόνο επιλεγμένο»).
 */
export function oratesKarfitses(karfitses, { tropos = TROPOS_PROEPILOGI, epilegmeno = null } = {}) {
  const t = egkyros(tropos) ? tropos : TROPOS_PROEPILOGI, l = karfitses || [];
  if (t === 'ola') return [...l];
  if (t === 'kanena' || epilegmeno == null) return [];
  return l.filter(k => guidTou(k) === epilegmeno);
}

/** Κοινή κατάσταση ορατότητας με ακροατές. apothiki = {getItem, setItem}: θυμάται τον τρόπο. */
export function neaOratotita({ tropos: arxi = TROPOS_PROEPILOGI, apothiki: arxikiApothiki = null } = {}) {
  let apothiki = arxikiApothiki;
  let tropos = diavaseOratotita(apothiki) ?? (egkyros(arxi) ? arxi : TROPOS_PROEPILOGI), epilegmeno = null;
  const akroates = new Set();
  const eidopoiise = () => { for (const a of [...akroates]) { try { a(api.pare()); } catch (e) { console.error(e); } } };
  const api = {
    pare: () => ({ tropos, epilegmeno }),
    tropos: () => tropos,
    epilegmeno: () => epilegmeno,
    /** Αλλάζει τρόπο (και τον γράφει στην αποθήκη)· true αν άλλαξε. */
    orise(t) {
      if (!egkyros(t) || t === tropos) return false;
      tropos = t; grapseOratotita(apothiki, t); eidopoiise();
      return true;
    },
    /** Το θέμα που διάλεξε ο χρήστης (guid ή null)· true αν άλλαξε. */
    epilexe(guid) {
      const g = typeof guid === 'string' && guid ? guid : null;
      if (g === epilegmeno) return false;
      epilegmeno = g; eidopoiise();
      return true;
    },
    /** Η σελίδα δίνει την αποθήκη (localStorage): εφαρμόζεται ο αποθηκευμένος τρόπος. */
    syndeseApothiki(a) {
      apothiki = a ?? null;
      const m = diavaseOratotita(apothiki);
      if (m == null || m === tropos) return false;
      tropos = m; eidopoiise();
      return true;
    },
    /** Ακροατής αλλαγών· επιστρέφει συνάρτηση αποσύνδεσης. */
    on(fn) { akroates.add(fn); return () => akroates.delete(fn); },
  };
  return api;
}

/** Η ΚΟΙΝΗ ορατότητα καρφίτσων της σελίδας (2D, 3D, πάνελ). */
export const oratotitaKarfitson = neaOratotita();
