// ΘΕΜ-01 (#61): ΠΡΟΣΑΡΜΟΓΕΑΣ του viewer v3 για τα θέματα BCF (themata_bcf.js). Κάθε 3D του site δίνει τις ίδιες τέσσερις
// λειτουργίες, ώστε το module θεμάτων και το παράθυρο να είναι ΕΝΑ (Κ-099): epilegmena() · opsi() · pigaineSeOpsi() ·
// stigmiotypo(). Εδώ μόνο ανάγνωση από το v3 (επιλογή, αποθηκευμένη όψη, καμβάς)· καμία δική του κατάσταση.
import { einaiIfcGuid } from './themata.js';
import { gidLista } from './logiki.js';

export function prosarmogeasV3(v3) {
  /**
   * Τα επιλεγμένα στοιχεία: IfcGuid (GlobalId του IFC, BCF Components) μοναδικά· xoris_gid = πόσα δεν έχουν GlobalId.
   * Στοιχείο από ενωμένα κομμάτια (gid = λίστα, #147) δίνει ΟΛΑ τα GlobalId του, ένα Component το καθένα.
   */
  function epilegmena() {
    const gid = new Set();
    let xoris = 0;
    for (const { orofos, id } of v3.epilogi.epilegmena()) {
      const g = gidLista(v3.stoixeia(orofos)[id]?.gid).filter(einaiIfcGuid);
      if (g.length) g.forEach(x => gid.add(x)); else xoris++;
    }
    return { gid: [...gid], xoris_gid: xoris };
  }

  /** Η τωρινή όψη (κάμερα, τομές, ορατότητα, όροφος) σε μορφή logiki.egkyriOpsi· null αν δεν στέκει. */
  const opsi = (onoma = 'Θέμα') => v3.opsi.pare(onoma);

  /** Η κάμερα πάει ακριβώς στην όψη του θέματος (και ο όροφος, η τομή, η ορατότητα). */
  const pigaineSeOpsi = (o, omala = true) => v3.opsi.anoixe(o, omala);

  /** Στιγμιότυπο PNG (data URL) με ό,τι δείχνει ο viewer τώρα (τομή, γέμισμα, ορατότητα). */
  const stigmiotypo = () => v3.stigmiotypo('image/png');

  return { epilegmena, opsi, pigaineSeOpsi, stigmiotypo };
}
