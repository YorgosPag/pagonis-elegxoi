// ΓΕΦ-ΛΥΘ-01: ένδειξη «λύθηκε;» για τα θέματα 3D. Όταν δημοσιεύεται νέα έκδοση του μοντέλου και ΟΛΑ τα GlobalId
// ενός ανοιχτού θέματος υπήρχαν στην προηγούμενη και λείπουν από τη νέα, το issue παίρνει ένα σχόλιο και την ετικέτα ETIKETA_LYTHIKE.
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
 * Απόφαση για ένα issue. proin / neo = Set των GlobalId της προηγούμενης και της νέας δημοσίευσης.
 * 'vale' μόνο όταν ΚΑΘΕ στοιχείο υπήρχε στην προηγούμενη και λείπει από τη νέα (στοιχείο που δεν βγήκε ποτέ στο 3D,
 * π.χ. χώρος ή κλάση που δεν εξάγεται, δεν σημαίνει τίποτα) · 'vgale' όταν έχει ετικέτα και κάποιο φαίνεται ξανά · null.
 */
export function apofasi({ stoixeia, exeiEtiketa }, proin, neo) {
  if (!stoixeia?.length || !(neo instanceof Set) || !neo.size) return null;
  if (exeiEtiketa) return stoixeia.some(g => neo.has(g)) ? 'vgale' : null;
  if (!(proin instanceof Set) || !proin.size) return null;
  return stoixeia.every(g => proin.has(g) && !neo.has(g)) ? 'vale' : null;
}

export const keimenoLythike = ({ ekdosi, stoixeia }) => [
  `Λείπει από το δημοσιευμένο 3D, ίσως λύθηκε. Κανένα από τα στοιχεία του θέματος δεν υπάρχει στη νέα δημοσίευση (${ekdosi}), ενώ υπήρχαν στην προηγούμενη:`,
  ...stoixeia.map(g => `- \`${g}\``),
  '',
  'Η γέφυρα **δεν** κλείνει το issue και δεν αλλάζει την κατάσταση στη σελίδα. Αν η διόρθωση ισχύει, κλείσ’ το με το χέρι.',
].join('\n');

/**
 * Ένας γύρος για ένα έργο.
 * d = { ergo, pigi: { sha(ergo) → string|null (ΜΟΝΟ το πεδίο sha του index), orofoi(ergo) → string[] (το JSON ΚΑΘΕ ορόφου
 *   του index· σφάλμα αν λείπει κάποιος) }, gh: { anoixta() → [{number, body, labels}], sxolio(n, k), etiketa(n, onoma, nai) },
 *   arithmoi: Set των issues του έργου, mnimi: { lythike(ergo) → {sha, ids[]}|null, valeLythike(ergo, sha, ids[]) }, log }.
 * Το sha είναι ΜΟΝΟ σήμα ότι κάτι άλλαξε· η απόφαση βγαίνει από τη σύγκριση των συνόλων. Σύνολο που διαβάστηκε ενώ άλλαζε
 * το sha απορρίπτεται (ξανά στον επόμενο γύρο). Πρώτη εκτέλεση: μόνο βάση, καμία σήμανση.
 * → null (τίποτα νέο / ασταθές) · { vasi: true } · { mpikan, vgikan }.
 */
export async function gyrosLythike(d) {
  const log = d.log || (() => {});
  const { ergo } = d;
  const sha = await d.pigi.sha(ergo);
  const proigoumeno = d.mnimi.lythike(ergo);
  if (!sha || sha === proigoumeno?.sha) return null;
  const keimena = await d.pigi.orofoi(ergo);
  if ((await d.pigi.sha(ergo)) !== sha) { log(`λύθηκε; ${ergo}: το index άλλαξε την ώρα της ανάγνωσης, ξανά στον επόμενο γύρο`); return null; }
  const neo = globalIdsApoOrofous(keimena);
  if (!neo.size) throw new Error('η νέα δημοσίευση δεν έχει κανένα GlobalId: δεν βγάζω συμπέρασμα');
  if (!proigoumeno) {
    d.mnimi.valeLythike(ergo, sha, [...neo]);
    log(`λύθηκε; ${ergo}: πρώτη δημοσίευση (${neo.size} GlobalId) ως βάση, καμία σήμανση`);
    return { vasi: true };
  }
  const proin = new Set(proigoumeno.ids || []);
  let mpikan = 0, vgikan = 0;
  const ekdosi = `sha ${sha.slice(0, 12)}`;
  for (const i of await d.gh.anoixta()) {
    if (!d.arithmoi?.has(i.number)) continue;
    const stoixeia = stoixeiaApoSoma(i.body);
    const exeiEtiketa = (i.labels || []).some(l => (l?.name ?? l) === ETIKETA_LYTHIKE);
    const a = apofasi({ stoixeia, exeiEtiketa }, proin, neo);
    if (a === 'vale') {
      await d.gh.sxolio(i.number, keimenoLythike({ ekdosi, stoixeia }));
      await d.gh.etiketa(i.number, ETIKETA_LYTHIKE, true);
      mpikan++;
      log(`issue #${i.number}: λείπει από το δημοσιευμένο 3D → «λύθηκε;»`);
    } else if (a === 'vgale') {
      await d.gh.etiketa(i.number, ETIKETA_LYTHIKE, false);
      vgikan++;
      log(`issue #${i.number}: στοιχείο ξαναφάνηκε → χωρίς «λύθηκε;»`);
    }
  }
  d.mnimi.valeLythike(ergo, sha, [...neo]);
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
