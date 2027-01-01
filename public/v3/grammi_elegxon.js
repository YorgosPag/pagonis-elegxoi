// Η γραμμή εργαλείων του 3D στη σελίδα ελέγχων: η ίδια της μελέτης (grammi_3d.js), με δική της λίστα εργαλείων. Εδώ υπάρχει μόνο
// ό,τι διαφέρει: ποια στοιχεία της σελίδας μπαίνουν στο πλαίσιο και το μήνυμα φόρτωσης. Κανένα χειριστήριο δεν ξαναφτιάχνεται:
// μετακινούνται τα ίδια στοιχεία, άρα ακροατές, τιμές και #id της σελίδας μένουν. Η πηγή της σελίδας δεν αλλάζει.
// - Τα «Πάνω / 3D / Εστίαση / Κάναβος» ήταν στήλη κάτω από τον κύβο, πάνω στο μοντέλο.
// - Ρολά, έπιπλα, φύλλα, ανελκυστήρας και ζώνες ήταν σειρές πάντα ανοιχτές πάνω από το 3D και του έτρωγαν ύψος.
// - Τα μενού της .v3bar (Όροφοι, Τομή, Εμφάνιση …) μένουν: είναι έξω από το μοντέλο και ανοίγουν ήδη ένα τη φορά.
import { fyllaKinitou, KLASI as FYLLA, YPSOS_GRAMMIS_PX } from './fylla_kinitou.js';
import { valeStiGonia } from './gonia_elegxon.js';
import { ERGALEIA, syndeseErgaleia } from './grammi_3d.js';

const KINISEIS = 'v3-kiniseis', ID_STYL = 'v3-grammi-elegxon-styl';
/** Οι κινήσεις της σελίδας, με τη σειρά τους στο πλαίσιο· όποια λείπει, αγνοείται. */
export const SEIRES_KINISIS = Object.freeze(['#kinRola', '#kinEpipla', '#zonesLeit', '#kinFylla', '#kinAnelk']);
const koino = id => ERGALEIA.find(e => e.id === id);

/** Τα εργαλεία της σελίδας ελέγχων. Ό,τι είναι ίδιο με τη μελέτη έρχεται από τη λίστα της. */
export const ERGALEIA_ELEGXON = Object.freeze([
  Object.freeze({ id: 'kamera', etiketa: 'Προβολή', mera: Object.freeze(['.v3z']) }),
  Object.freeze({ ...koino('kinisi'), stoCut: false, mera: Object.freeze([`.${KINISEIS}`]) }),
  koino('fos'), koino('xartis'), koino('fosaeras'), koino('voitheia'),
]);

/** Το μήνυμα («Φόρτωση … ορόφων…», σφάλμα): μικρή γραμμή στην κάτω άκρη, δίπλα στους άξονες, όχι πλαίσιο στη μέση του κτιρίου. */
export const CSS_MINIMATOS = `.${FYLLA}>#v3msg{left:auto;right:8px;top:auto;bottom:${YPSOS_GRAMMIS_PX + 8}px;transform:none;max-width:calc(100% - 108px);max-height:30%;overflow:auto;box-sizing:border-box;padding:4px 10px;border-radius:var(--r-sm,6px);font-size:var(--fs-xs);line-height:1.4;text-align:start;z-index:2}`;

/**
 * @param {Element} plaisio το #v3p της σελίδας· ο καμβάς και ό,τι τον σκεπάζει είναι μέσα στο .v3c
 * @returns {ReturnType<typeof syndeseErgaleia>|null}
 */
export function grammiElegxon(plaisio) {
  const pl = plaisio?.querySelector('.v3c');
  if (!pl || pl.classList.contains(FYLLA)) return null;
  const doc = pl.ownerDocument;
  const st = doc.createElement('style');
  st.id = ID_STYL; st.textContent = CSS_MINIMATOS;
  doc.head.append(st);
  // WCAG 4.1.3: ο αναγνώστης οθόνης ακούει τη φόρτωση χωρίς να πάρει την εστίαση
  pl.querySelector('#v3msg')?.setAttribute('role', 'status');

  const kiniseis = doc.createElement('div');
  kiniseis.className = KINISEIS;
  kiniseis.append(...SEIRES_KINISIS.map(s => plaisio.querySelector(s)).filter(Boolean));
  valeStiGonia(pl, kiniseis, 5);
  const koumpia = pl.querySelector('.v3z');
  if (koumpia) valeStiGonia(pl, koumpia, 4);
  fyllaKinitou(pl);
  return syndeseErgaleia(pl, { ergaleia: ERGALEIA_ELEGXON });
}
