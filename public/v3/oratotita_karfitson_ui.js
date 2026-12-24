// ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ: κουμπιά-εναλλαγές «Καρφίτσες: Όλα / Μόνο επιλεγμένο / Κανένα» (aria-pressed), για το πάνελ της λίστας
// θεμάτων, όπως το «Show pins» του ACC Issues. Οδηγούν την ΚΟΙΝΗ ορατότητα (oratotita_karfitson.js) που ακούνε οι καρφίτσες
// 2D και 3D. Το module δεν αγγίζει καθολικά της σελίδας: φτιάχνει στοιχεία μόνο με doxeio.ownerDocument.
import { oratotitaKarfitson, TROPOI, ETIKETES_TROPON } from './oratotita_karfitson.js';

export const KEIMENA_ORATOTITAS = Object.freeze({
  omada: 'Καρφίτσες θεμάτων',
  titloi: Object.freeze({
    ola: 'Δείξε τις καρφίτσες όλων των θεμάτων του φίλτρου',
    epilegmeno: 'Δείξε μόνο την καρφίτσα του θέματος που διάλεξες',
    kanena: 'Κρύψε όλες τις καρφίτσες',
  }),
});

// ADR-0017: τα κουμπιά-εναλλαγές γίνονται το ήδη υπάρχον .k-seg/.k-seg-epilogi (ίδιο μοτίβο με κάθε άλλη ομάδα
// αμοιβαία αποκλειόμενων προβολών) αντί για χειροποίητα χρώματα/γωνία· το [aria-pressed] του .k-seg-epilogi δίνει
// ήδη το ίδιο οπτικό αποτέλεσμα (--sea/--on-sea, ήδη ελεγμένη αντίθεση) χωρίς δεύτερο χρωματικό ζευγάρι.
const STYL_OMADA = 'gap:4px;flex-wrap:wrap';

/**
 * Τα κουμπιά μέσα στο `doxeio`. Επιστρέφει {riza, ananeosi(), katastrofi()}.
 * oratotita = η κοινή κατάσταση (προεπιλογή oratotitaKarfitson)· keimena = αλλαγή κειμένων.
 */
export function oratotitaKarfitsonUI(doxeio, { oratotita = oratotitaKarfitson, keimena = {} } = {}) {
  const K = { ...KEIMENA_ORATOTITAS, ...keimena, titloi: { ...KEIMENA_ORATOTITAS.titloi, ...(keimena.titloi || {}) } };
  const egg = doxeio.ownerDocument;
  const riza = egg.createElement('div');
  riza.className = 'v3-karf-oratotita k-seg';
  riza.setAttribute('role', 'group'); riza.setAttribute('aria-label', K.omada);
  if (riza.style) riza.style.cssText = STYL_OMADA;
  const etiketa = egg.createElement('span');
  etiketa.className = 'v3-karf-oratotita-etiketa'; etiketa.textContent = `${K.omada}:`; etiketa.setAttribute('aria-hidden', 'true');
  const koumpia = TROPOI.map(t => {
    const b = egg.createElement('button');
    b.type = 'button'; b.className = 'v3-karf-tropos k-seg-epilogi'; b.dataset.tropos = t;
    b.textContent = ETIKETES_TROPON[t]; b.title = K.titloi[t];
    b.addEventListener('click', () => oratotita.orise(t));
    return b;
  });
  riza.append(etiketa, ...koumpia);
  doxeio.append(riza);

  function ananeosi() {
    const t = oratotita.tropos();
    for (const b of koumpia) b.setAttribute('aria-pressed', String(b.dataset.tropos === t));
  }
  const off = oratotita.on(ananeosi);
  ananeosi();
  return {
    riza,
    ananeosi,
    katastrofi() { off(); riza.remove(); },
  };
}
