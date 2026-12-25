// ΓΕΦ-ΛΥΘ-01: ένδειξη «λύθηκε;» για τα θέματα 3D. Όταν δημοσιεύεται νέα έκδοση του μοντέλου (νέο sha) και ΟΛΑ τα
// GlobalId ενός ανοιχτού θέματος λείπουν από αυτήν, το issue παίρνει ένα σχόλιο και την ετικέτα ETIKETA_LYTHIKE.
// ΠΟΤΕ αυτόματο κλείσιμο και ΠΟΤΕ αλλαγή κατάστασης στη βάση: το κλείσιμο μένει απόφαση ανθρώπου.
// Αν ένα GlobalId ξαναεμφανιστεί, η ετικέτα φεύγει. Τα στοιχεία του θέματος διαβάζονται από το σώμα του issue
// (γραμμές «- `GlobalId`» της γέφυρας), όχι από τη βάση: καμία ανάγνωση Firebase ανά θέμα.

export const ETIKETA_LYTHIKE = 'lythike-ifc';
const IFC_GUID = /^[0-9A-Za-z_$]{22}$/;
const GRAMMI = /^- `([0-9A-Za-z_$]{22})`$/;

/** Τα GlobalId από το σώμα του issue. null όταν η λίστα είναι κομμένη («… και άλλα») ή δεν υπάρχει: τότε κανένα συμπέρασμα. */
export function stoixeiaApoSoma(soma) {
  const grammes = String(soma ?? '').split(/\r?\n/);
  const i = grammes.findIndex(g => g.startsWith('**Στοιχεία (GlobalId)**'));
  if (i < 0) return null;
  const st = [];
  for (const g of grammes.slice(i + 1)) {
    const m = GRAMMI.exec(g);
    if (m) { st.push(m[1]); continue; }
    if (g.startsWith('- … και άλλα')) return null;
    break;
  }
  return st.length ? st : null;
}

/**
 * Απόφαση για ένα issue. synolo = Set των GlobalId της νέας έκδοσης.
 * → 'vale' (όλα λείπουν, δεν έχει ετικέτα) · 'vgale' (έχει ετικέτα, κάποιο υπάρχει ξανά) · null (τίποτα).
 */
export function apofasi({ stoixeia, exeiEtiketa }, synolo) {
  if (!stoixeia?.length || !(synolo instanceof Set) || !synolo.size) return null;
  const ola = stoixeia.every(g => !synolo.has(g));
  if (ola && !exeiEtiketa) return 'vale';
  if (!ola && exeiEtiketa) return 'vgale';
  return null;
}

export const keimenoLythike = ({ ekdosi, stoixeia }) => [
  `Λύθηκε; Κανένα από τα στοιχεία του θέματος δεν υπάρχει στη νέα δημοσίευση του μοντέλου (${ekdosi}):`,
  ...stoixeia.map(g => `- \`${g}\``),
  '',
  'Η γέφυρα **δεν** κλείνει το issue και δεν αλλάζει την κατάσταση στη σελίδα. Αν η διόρθωση ισχύει, κλείσ’ το με το χέρι.',
].join('\n');

/**
 * Ένας γύρος. d = { pigi: { sha() → string, globalIds() → Iterable<string> }, gh: { anoixta() → [{number, body, labels:[name]}],
 *   sxolio(n, keimeno), etiketa(n, onoma, prosthese: boolean) }, mnimi: { lythikeSha() → string|null, valeLythikeSha(sha) }, log }.
 * Διαβάζει τα GlobalId ΜΟΝΟ όταν το sha άλλαξε. Επιστρέφει { mpikan, vgikan } ή null (καμία νέα έκδοση).
 */
export async function gyrosLythike(d) {
  const log = d.log || (() => {});
  const sha = await d.pigi.sha();
  if (!sha || sha === d.mnimi.lythikeSha()) return null;
  const synolo = new Set([...(await d.pigi.globalIds())].filter(g => IFC_GUID.test(g)));
  if (!synolo.size) throw new Error('η νέα έκδοση δεν έχει κανένα GlobalId: δεν βγάζω συμπέρασμα');
  let mpikan = 0, vgikan = 0;
  const ekdosi = `sha ${sha.slice(0, 12)}`;
  for (const i of await d.gh.anoixta()) {
    const stoixeia = stoixeiaApoSoma(i.body);
    const exeiEtiketa = (i.labels || []).some(l => (l?.name ?? l) === ETIKETA_LYTHIKE);
    const a = apofasi({ stoixeia, exeiEtiketa }, synolo);
    if (a === 'vale') {
      await d.gh.sxolio(i.number, keimenoLythike({ ekdosi, stoixeia }));
      await d.gh.etiketa(i.number, ETIKETA_LYTHIKE, true);
      mpikan++;
      log(`issue #${i.number}: όλα τα στοιχεία λείπουν από τη νέα έκδοση → «λύθηκε;»`);
    } else if (a === 'vgale') {
      await d.gh.etiketa(i.number, ETIKETA_LYTHIKE, false);
      vgikan++;
      log(`issue #${i.number}: στοιχείο ξαναεμφανίστηκε → χωρίς «λύθηκε;»`);
    }
  }
  d.mnimi.valeLythikeSha(sha);
  return { mpikan, vgikan };
}

/**
 * Τα GlobalId μιας δημοσιευμένης έκδοσης από τα κείμενα JSON των ορόφων (/dedomena3d/<έργο>/orofoi/*, πεδίο json):
 * τα κλειδιά του stoixeia. Σφάλμα αν κάποιος όροφος δεν διαβάζεται: μισή έκδοση θα έβγαζε ψεύτικα «λύθηκε;».
 */
export function globalIdsApoOrofous(keimena) {
  const ids = new Set();
  for (const [i, k] of [...keimena].entries()) {
    let d;
    try { d = JSON.parse(k); } catch { throw new Error(`όροφος ${i}: μη έγκυρο JSON`); }
    if (!d?.stoixeia || typeof d.stoixeia !== 'object' || Array.isArray(d.stoixeia)) throw new Error(`όροφος ${i}: λείπουν τα stoixeia`);
    for (const g of Object.keys(d.stoixeia)) if (IFC_GUID.test(g)) ids.add(g);
  }
  return ids;
}
