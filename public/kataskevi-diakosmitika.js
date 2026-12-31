// «3D Κατασκευής» (ADR-0038): τα διακοσμητικά των όψεων με τη σειρά που στήνονται. Ένα στάδιο κάθε φορά, γιατί η τσιμεντοσανίδα και η
// τελική επιφάνεια σκεπάζουν ό,τι είναι από μέσα. Ίδια πακέτα με το τελειωμένο κτίριο. Καθαρή λογική, χωρίς DOM.
import { analysiEpipedou, omadaEpipedou } from './v3/taxinomisi_epipedon.js';

const OMADA = 'M', PROTHEMA = 'ΔΙΑΚΟΣΜΗΤΙΚΑ_', SOVAS = 'ΣΟΒΑΣ', SANIDA = 'ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ';
const einai = (e, eidos) => e === eidos || e.startsWith(`${eidos}_`);   // «ΣΟΒΑΣ» ή «ΣΟΒΑΣ_<κτίριο>»
/** Κλειδί της διεύθυνσης (?diakosmitika=) → ετικέτα, και ποια είδη φαίνονται. Το πρώτο είναι η προεπιλογή. Νέο είδος φαίνεται με τον σκελετό. */
export const STADIA = Object.freeze({
  skeletos: Object.freeze({ etiketa: 'Σκελετός', deixnei: e => !einai(e, SOVAS) && !einai(e, SANIDA) }),
  sanida: Object.freeze({ etiketa: 'Τσιμεντοσανίδα', deixnei: e => !einai(e, SOVAS) }),
  teliki: Object.freeze({ etiketa: 'Τελική επιφάνεια', deixnei: e => einai(e, SOVAS) }),
  xoris: Object.freeze({ etiketa: 'Χωρίς', deixnei: () => false }),
});
export const [STADIO] = Object.keys(STADIA);

export const einaiDiakosmitiko = ly => omadaEpipedou(ly) === OMADA;
/** Συνοδό πακέτο του ευρετηρίου με διακοσμητικά, όχι με καλούπι. */
export const paketoDiakosmitikon = s => !!s.epipeda?.length && s.epipeda.every(einaiDiakosmitiko);
export const fainetaiDiakosmitiko = (ly, stadio) => STADIA[stadio].deixnei(analysiEpipedou(ly).kleidi.slice(PROTHEMA.length));
