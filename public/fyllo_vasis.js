// Ένα φύλλο σχεδίου στη βάση (ADR-0040). Κάτω από το /sxedia/<έργο>:
//   gz_<αρχή του sha256>   { sha: sha256 του SVG, svg: gzip του SVG σε base64 }. Το κλειδί βγαίνει από το περιεχόμενο, άρα δεν αλλάζει ποτέ στη θέση του
//   <id>                   { sha, svg: το SVG ως κείμενο }: η παλιά μορφή. Διαβάζεται μόνο όταν λείπει η νέα
// Ποιο φύλλο ισχύει το λέει μόνο το ευρετήριο, με το sha256 κάθε σχεδίου. Το γράφει τελευταίο το scripts/sxedia.mjs.
const PROTHEMA = 'gz_', PSIFIA = 56;   // μαζί 59 χαρακτήρες: το κλειδί της βάσης έχει έως 60

export const kleidiFyllou = sha => `${PROTHEMA}${sha.slice(0, PSIFIA)}`;
/** Μοιάζει με κλειδί νέας μορφής; Τέτοιο id δεν επιτρέπεται σε σχέδιο. */
export const einaiKleidiFyllou = k => new RegExp(`^${PROTHEMA}[0-9a-f]{${PSIFIA}}$`).test(k);

const AKERAIO = 'τα δεδομένα δεν ήρθαν ακέραια (sha256)· δοκίμασε ανανέωση της σελίδας';

/** gzip σε base64 → κείμενο, αυτούσιο (και το BOM, αλλιώς δεν βγαίνει το sha256 του αρχείου). */
async function aposympiese(b64) {
  // κάθε browser με import maps, που η σελίδα χρειάζεται ήδη, το έχει· εξαίρεση ο Firefox 108 ως 112
  if (typeof DecompressionStream !== 'function') throw new Error('τα σχέδια θέλουν νεότερη έκδοση του browser');
  let bytes;
  try {
    const s = atob(b64), t = Uint8Array.from(s, x => x.charCodeAt(0));
    bytes = await new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } catch { throw new Error(AKERAIO); }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
}

/**
 * Το SVG του σχεδίου id με αυτό το sha256, από όποια μορφή έχει η βάση, ελεγμένο. null = δεν υπάρχει.
 * fere(κλειδί) → { sha, svg } | null· apotypoma(κείμενο) → sha256, ή null όπου ο browser δεν το υπολογίζει.
 */
export async function diavaseFyllo({ fere, apotypoma }, id, sha) {
  const neo = await fere(kleidiFyllou(sha)), t = neo ?? await fere(id);
  if (t == null) return null;
  if (typeof t.svg !== 'string' || t.sha !== sha) throw new Error(AKERAIO);
  const svg = neo ? await aposympiese(t.svg) : t.svg, metrimeno = await apotypoma(svg);
  if (metrimeno !== null && metrimeno !== sha) throw new Error(AKERAIO);
  return svg;
}
