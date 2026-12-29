// Πώς φαίνεται ένα στοιχείο του προχείρου χωρίς τα χρώματα αλλαγών (ADR-0044): όπως η εγκεκριμένη έκδοση, όπου αυτό είναι βέβαιο.
// Τα χρώματα των όψεων (xromata_opseon.js) είναι ανά GlobalId της εγκεκριμένης έκδοσης. Χωρίς DOM και χωρίς three.js.
import { gidLista } from './logiki.js';

/** Το όνομα χωρίς αρίθμηση: «ΤΕΛΑΡΟ_3.02» → «ΤΕΛΑΡΟ». */
const xorisArithmo = n => String(n ?? '').replace(/[\d\s.,_-]+/g, ' ').trim();
/** Ίδιο επίπεδο, υλικό και ρόλος (κλάση, τύπος, όνομα χωρίς αρίθμηση). */
const rolos = f => JSON.stringify([f.ly, f.mat, f.ifc, f.typos ?? '', xorisArithmo(f.n)]);

/**
 * Η θέση χρώματος κάθε στοιχείου ενός πακέτου του προχείρου, ή null = μένει το υλικό του.
 * Άλλαξε: το χρώμα του ίδιου GlobalId, εκτός αν άλλαξε και το υλικό ή το χρώμα του στο IFC. Νέο: το χρώμα των ομοίων του στον ίδιο όροφο,
 * μόνο όταν το έχουν όλα. @param feats του πακέτου · @param allagi gid → {kat, eidi} ή null · @param xroma gid → θέση ή null ·
 * @param orofos τα στοιχεία του ορόφου του (null = δεν ήρθε ακόμη) · @param palio gid → το παλιό στοιχείο ή null · @param allaXromata υλικά με άλλο χρώμα στο νέο IFC
 */
export function xromataPaketou({ feats, allagi, xroma, orofos, palio, allaXromata }) {
  const tou = f => { for (const g of gidLista(f?.gid)) { const x = xroma(g); if (x !== null) return x; } return null; };
  const omoia = new Map();
  for (const f of orofos ?? []) {
    const r = rolos(f), x = tou(f);
    if (!omoia.has(r)) omoia.set(r, x); else if (omoia.get(r) !== x) omoia.set(r, null);
  }
  return feats.map(f => {
    const gid = gidLista(f?.gid).find(allagi), s = gid ? allagi(gid) : null;
    if (s?.kat === 'neo') return allaXromata.has(f.mat) ? null : omoia.get(rolos(f)) ?? null;
    if (s?.eidi?.includes('yliko')) { const p = palio(gid); if (!p || p.mat !== f.mat || allaXromata.has(f.mat)) return null; }
    return tou(f);
  });
}
