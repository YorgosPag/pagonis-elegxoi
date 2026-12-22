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

const STYL_OMADA = 'display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap';
const STYL_KOUMPI = 'font:inherit;padding:2px 8px;border-radius:12px;border:1px solid #5f6368;cursor:pointer';
const STYL_PATIMENO = ';background:#0b57d0;color:#ffffff;border-color:#0b57d0';   // 7,0:1 (WCAG 1.4.3)
const STYL_APLO = ';background:#ffffff;color:#1a1a1a';

/**
 * Τα κουμπιά μέσα στο `doxeio`. Επιστρέφει {riza, ananeosi(), katastrofi()}.
 * oratotita = η κοινή κατάσταση (προεπιλογή oratotitaKarfitson)· keimena = αλλαγή κειμένων.
 */
export function oratotitaKarfitsonUI(doxeio, { oratotita = oratotitaKarfitson, keimena = {} } = {}) {
  const K = { ...KEIMENA_ORATOTITAS, ...keimena, titloi: { ...KEIMENA_ORATOTITAS.titloi, ...(keimena.titloi || {}) } };
  const egg = doxeio.ownerDocument;
  const styl = (e, c) => { if (e.style) e.style.cssText = c; };
  const riza = egg.createElement('div');
  riza.className = 'v3-karf-oratotita';
  riza.setAttribute('role', 'group'); riza.setAttribute('aria-label', K.omada);
  styl(riza, STYL_OMADA);
  const etiketa = egg.createElement('span');
  etiketa.className = 'v3-karf-oratotita-etiketa'; etiketa.textContent = `${K.omada}:`; etiketa.setAttribute('aria-hidden', 'true');
  const koumpia = TROPOI.map(t => {
    const b = egg.createElement('button');
    b.type = 'button'; b.className = 'v3-karf-tropos'; b.dataset.tropos = t;
    b.textContent = ETIKETES_TROPON[t]; b.title = K.titloi[t];
    b.addEventListener('click', () => oratotita.orise(t));
    return b;
  });
  riza.append(etiketa, ...koumpia);
  doxeio.append(riza);

  function ananeosi() {
    const t = oratotita.tropos();
    for (const b of koumpia) {
      const p = b.dataset.tropos === t;
      b.setAttribute('aria-pressed', String(p));
      styl(b, STYL_KOUMPI + (p ? STYL_PATIMENO : STYL_APLO));
    }
  }
  const off = oratotita.on(ananeosi);
  ananeosi();
  return {
    riza,
    ananeosi,
    katastrofi() { off(); riza.remove(); },
  };
}
