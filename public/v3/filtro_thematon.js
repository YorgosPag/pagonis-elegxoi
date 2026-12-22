// ΘΕΜ-BCF (Γιώργος 21/12/2026, «με βάση τα πρότυπα»): ΦΙΛΤΡΟ ΚΑΤΑΣΤΑΣΗΣ των θεμάτων, όπως το φίλτρο του BIMcollab / ACC Issues:
//   · τα «Κλειστό» ΚΡΥΒΟΝΤΑΙ από προεπιλογή (καρφίτσες 2D και 3D, λίστα)· «Εμφάνιση κλειστών» τα φέρνει πίσω·
//   · κουμπιά-εναλλαγές ανά ανοιχτή κατάσταση (Ανοιχτό / Σε εξέλιξη / Προς έλεγχο)· κανένα πατημένο = όλες·
//   · τα «Προς έλεγχο» (διορθώθηκαν, περιμένουν επαλήθευση) μένουν ΠΑΝΤΑ ορατά, εκτός αν ο χρήστης διαλέξει ρητά άλλες καταστάσεις.
// ΜΙΑ κατάσταση φίλτρου για όλη τη σελίδα (κάτοψη 2D, 3D, πάνελ): το module φορτώνεται μία φορά (ίδιο URL), οπότε ο
// filtroThematon είναι κοινός. Οι καθαρές συναρτήσεις παίρνουν το φίλτρο ως όρισμα· ο κοινός μόνο κρατά και ειδοποιεί.
import { KATASTASEIS } from './themata.js';

export const KLEISTO = 'Κλειστό';
export const PROS_ELEGXO = 'Προς έλεγχο';
/** Οι καταστάσεις με κουμπί-εναλλαγή (οι ανοιχτές· το «Κλειστό» έχει το δικό του «Εμφάνιση κλειστών»). */
export const KATASTASEIS_FILTROU = Object.freeze(KATASTASEIS.filter(k => k !== KLEISTO));
/** Προεπιλογή: όλες οι ανοιχτές, χωρίς τα κλειστά. */
export const FILTRO_PROEPILOGI = Object.freeze({ emfanisiKleiston: false, katastaseis: Object.freeze([]) });

/** Καθαρό αντίγραφο φίλτρου: άγνωστες καταστάσεις φεύγουν, σειρά = σειρά του BCF. */
export function kanonikoFiltro(f = {}) {
  const ep = new Set(Array.isArray(f?.katastaseis) || f?.katastaseis instanceof Set ? [...f.katastaseis] : []);
  return { emfanisiKleiston: f?.emfanisiKleiston === true, katastaseis: KATASTASEIS_FILTROU.filter(k => ep.has(k)) };
}

/** Οι καταστάσεις που φαίνονται με αυτό το φίλτρο (λίστα για karfitsesApoThemata / karfitsesKatopsis). */
export function oratesKatastaseis(f = FILTRO_PROEPILOGI) {
  const x = kanonikoFiltro(f);
  const anoixtes = x.katastaseis.length ? x.katastaseis : KATASTASEIS_FILTROU;
  return x.emfanisiKleiston ? [...anoixtes, KLEISTO] : [...anoixtes];
}

const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);

/** Μετρητές ανά κατάσταση (σε ΟΛΑ τα θέματα, όχι μόνο στα ορατά), όπως οι μετρητές του φίλτρου σοβαρότητας. */
export function metrisiKatastaseon(themata) {
  const m = Object.fromEntries(KATASTASEIS.map(k => [k, 0]));
  for (const x of themata || []) { const k = themaTou(x)?.katastasi; if (k in m) m[k]++; }
  return m;
}

/** «n προς έλεγχο» (κενό όταν δεν υπάρχει κανένα). */
export const keimenoProsElegxo = n => (n > 0 ? `${n} προς έλεγχο` : '');

/** Φιλτράρισμα θεμάτων (θέματα ΣΥΝ-01 ή θέματα 3D) με το φίλτρο κατάστασης. */
export function filtroKatastasis(themata, f = FILTRO_PROEPILOGI) {
  const orates = new Set(oratesKatastaseis(f));
  return (themata || []).filter(x => orates.has(themaTou(x)?.katastasi));
}

// ΘΕΜ-ΚΛΕΙΣΤΑ-01 (#333, Γιώργος 22/12/2026: «να εξαφανίζεται η πινέζα»): ο διακόπτης «Εμφάνιση κλειστών» θυμάται την επιλογή
// στον browser (localStorage), ΜΕΣΑ στο ίδιο κοινό φίλτρο: ένα κλειδί, μόνο αυτό το boolean (οι καταστάσεις δεν κρατιούνται).
// Το module δεν αγγίζει καθολικά της σελίδας (ΟΡΟΣ του v3): η σελίδα δίνει την αποθήκη μία φορά,
// filtroThematon.syndeseApothiki(localStorage). Αποθήκη που λείπει ή αρνείται (ιδιωτική περιήγηση) = προεπιλογή, ποτέ σφάλμα.
export const KLEIDI_KLEISTON = 'v3-themata-emfanisi-kleiston';

/** Η αποθηκευμένη επιλογή «Εμφάνιση κλειστών» (true / false) ή null (τίποτα αποθηκευμένο / άγνωστη τιμή / χωρίς αποθήκη). */
export function diavaseKleista(apothiki) {
  try {
    const v = apothiki?.getItem?.(KLEIDI_KLEISTON);
    return v === '1' ? true : v === '0' ? false : null;
  } catch { return null; }
}

/** Γράφει την επιλογή· σιωπηλά τίποτα αν η αποθήκη λείπει ή αρνείται. */
export function grapseKleista(apothiki, emfanisi) {
  try { apothiki?.setItem?.(KLEIDI_KLEISTON, emfanisi ? '1' : '0'); } catch { /* χωρίς μνήμη: απλώς δεν θυμάται */ }
}

/** Μια κοινή κατάσταση φίλτρου με ακροατές. apothiki = {getItem, setItem}: θυμάται το «Εμφάνιση κλειστών». */
export function neoFiltro(arxi = FILTRO_PROEPILOGI, { apothiki: arxikiApothiki = null } = {}) {
  let apothiki = arxikiApothiki;
  const mnimi = diavaseKleista(apothiki);
  let f = kanonikoFiltro(mnimi == null ? arxi : { ...arxi, emfanisiKleiston: mnimi });
  const akroates = new Set();
  const api = {
    pare: () => ({ emfanisiKleiston: f.emfanisiKleiston, katastaseis: [...f.katastaseis] }),
    orates: () => oratesKatastaseis(f),
    /** Αλλάζει μέρος του φίλτρου· ειδοποιεί τους ακροατές μόνο αν άλλαξε κάτι. */
    orise(meros = {}) {
      const neo = kanonikoFiltro({ ...f, ...meros });
      if (neo.emfanisiKleiston === f.emfanisiKleiston && neo.katastaseis.join('|') === f.katastaseis.join('|')) return false;
      if (neo.emfanisiKleiston !== f.emfanisiKleiston) grapseKleista(apothiki, neo.emfanisiKleiston);
      f = neo;
      for (const a of [...akroates]) { try { a(api.pare()); } catch (e) { console.error(e); } }
      return true;
    },
    /** Εναλλαγή μίας κατάστασης στα κουμπιά. */
    enallagi(k) {
      if (!KATASTASEIS_FILTROU.includes(k)) return false;
      const s = new Set(f.katastaseis); if (s.has(k)) s.delete(k); else s.add(k);
      return api.orise({ katastaseis: [...s] });
    },
    epanafora() { return api.orise(FILTRO_PROEPILOGI); },
    /** Η σελίδα δίνει την αποθήκη (localStorage): εφαρμόζεται η αποθηκευμένη επιλογή (ακροατές ειδοποιούνται αν άλλαξε). */
    syndeseApothiki(a) {
      apothiki = a ?? null;
      const m = diavaseKleista(apothiki);
      return m == null ? false : api.orise({ emfanisiKleiston: m });
    },
    /** Ακροατής αλλαγών· επιστρέφει συνάρτηση αποσύνδεσης. */
    on(fn) { akroates.add(fn); return () => akroates.delete(fn); },
  };
  return api;
}

/** Το ΚΟΙΝΟ φίλτρο της σελίδας (2D, 3D, πάνελ). */
export const filtroThematon = neoFiltro();
