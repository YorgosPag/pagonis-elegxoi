// ΥΠΟΔ-03: δρομολόγηση υπερχείλισης του CI. Όταν η ουρά των runners του γραφείου γεμίζει, οι φορητές δουλειές των PR
// πηγαίνουν στους runners του GitHub (ubuntu-latest). Η ΙΔΙΑ λογική τρέχει σε bash στο job «dromologisi» των workflows
// (εκεί δεν γίνεται checkout, άρα δεν μπορεί να εισαγάγει αυτό το αρχείο). Το τεστ τρέχει το bash του workflow και το
// συγκρίνει με την apofasi() σε όλες τις περιπτώσεις, ώστε τα δύο να μη διαφέρουν ποτέ.

/** Το runs-on των runners του GitHub, ως JSON (όπως το περιμένει το fromJSON του workflow). */
export const HOSTED = '"ubuntu-latest"';
/** Προεπιλεγμένο όριο: πάνω από τόσα τρεξίματα στην ουρά ⇒ υπερχείλιση. */
export const ORIO_PROEPILOGI = 3;

const akeraios = x => (/^[0-9]+$/.test(String(x ?? '').trim()) ? Number(String(x).trim()) : null);

/**
 * Πού τρέχουν οι φορητές δουλειές.
 * @param {{energo?: unknown, oura?: unknown, orio?: unknown, runsOn?: string}} o
 *   energo: η repo variable YPERXEILISI (ενεργό ΜΟΝΟ αν είναι ακριβώς '1')·
 *   oura: πόσα τρεξίματα περιμένουν (κενό/άκυρο = το API απέτυχε)·
 *   orio: η YPERXEILISI_ORIO (κενό/άκυρο = 3)·
 *   runsOn: η RUNS_ON ως JSON (κενό = '"ubuntu-latest"', όπως σήμερα).
 * @returns {string} JSON για το fromJSON του runs-on.
 */
export function apofasi({ energo, oura, orio, runsOn } = {}) {
  const grafeio = String(runsOn ?? '').trim() ? String(runsOn) : HOSTED;
  if (String(energo ?? '') !== '1') return grafeio;
  const n = akeraios(oura);
  if (n === null) return grafeio;   // το API απέτυχε ⇒ πάντα στο γραφείο
  const o = akeraios(orio) ?? ORIO_PROEPILOGI;
  return n > o ? HOSTED : grafeio;
}
