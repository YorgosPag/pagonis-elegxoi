// ΣΕΛ-MOD-05 (σπάσιμο του ενιαίου script, βήμα 5): η επιλογή εκδοχής, ορόφου και επιπέδων (layers) της σελίδας ελέγχων, έξω από το ενιαίο script.
// Strangler fig (Martin Fowler, StranglerFigApplication, 2004): ίδια λογική με τα C / vk / V / FO / hasData / allLayers /
// isOn / layerOf / items / ypIds του `ΕΛΕΓΧΟΙ.html` (→ public/index.html). Η μόνη διαφορά: η κατάσταση που η σελίδα διαβάζει
// από καθολικές μεταβλητές (E, K, CH, st) περνά ρητά ως πλαίσιο `x = {E, K, CH, st}` (dependency injection).
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς αποθήκευση του browser, δεν αλλάζουν το πλαίσιο.

/** Ο τρέχων έλεγχος (C της σελίδας): ο έλεγχος του CH με id = st.c. */
export const C = x => x.CH.find(c => c.id === x.st.c);

/** Το κλειδί της εκδοχής του ελέγχου c (vk): η επιλογή του χρήστη αν υπάρχει, αλλιώς η προεπιλογή c.defv. */
export const vk = (c, x) => { const v = x.st.v[c.id]; return c.V[v] ? v : c.defv; };

/** Η εκδοχή του ελέγχου c (V). */
export const V = (c, x) => c.V[vk(c, x)];

/** Τα στοιχεία του τρέχοντος ορόφου στην εκδοχή του c (FO)· κενά όταν ο όροφος δεν έχει. */
export const FO = (c, x) => V(c, x).orofoi[String(x.st.f)] || {items: {}};

/** Έχει το επίπεδο l δεδομένα; κοινό (l.sh) από K.floors, αλλιώς από τα κοινά ή τους ορόφους του τρέχοντος ελέγχου. */
export const hasData = (l, x) => l.sh ? Object.values(x.K.floors).some(f => (f[l.data || l.id] || []).length)
  : Object.values(C(x).koina || {}).some(k => (k[l.id] || []).length) || Object.values(V(C(x), x).orofoi).some(o => ((o.items || {})[l.id] || []).length);

/** Όλα τα επίπεδα με δεδομένα (κοινά + του ελέγχου), ταξινομημένα κατά z. */
export const allLayers = x => [...x.K.layers.map(l => Object.assign({sh: 1}, l)), ...C(x).layers].filter(l => hasData(l, x)).sort((a, b) => (a.z || 0) - (b.z || 0));

/** Είναι αναμμένο το επίπεδο l; επιλογή του χρήστη, αλλιώς αναμμένο εκτός αν l.off (σβηστό αρχικά). */
export const isOn = (l, x) => x.st.on[l.id] === undefined ? !l.off : x.st.on[l.id] !== false;

/** Το επίπεδο με id (ή {id} όταν δεν υπάρχει / δεν έχει δεδομένα). */
export const layerOf = (id, x) => allLayers(x).find(l => l.id === id) || {id};

/** Τα στοιχεία του επιπέδου lid στον τρέχοντα όροφο: πρώτα τα κοινά του ελέγχου, μετά της εκδοχής. */
export function items(lid, x) { const c = C(x), k = (c.koina || {})[String(x.st.f)] || {}; return [...(k[lid] || []), ...((FO(c, x).items || {})[lid] || [])]; }

/** Οι όροφοι (f) που έχουν υπόβαθρο στο K.floors, με τη σειρά των ορόφων του έργου (e.orofoi). */
export const ypIds = ({E: e, K}) => e.orofoi.map(o => o.f).filter(f => K.floors[String(f)]);
