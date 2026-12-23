// ΣΥΝ-01 (#56), φάση 1: ΘΕΜΑΤΑ (ευρήματα) σε μορφή BCF 3.0 (buildingSMART BCF-XML, markup.xsd / extensions.xsd).
// Καθαρή λογική, χωρίς DOM και χωρίς three: ελέγχεται με `node --test`. Ένα θέμα = ένα εύρημα (έλεγχος, IDS, θέμα μοντέλου),
// με ΣΟΒΑΡΟΤΗΤΑ (Topic Priority), ΚΑΝΟΝΑ (Labels + ReferenceLinks), ΥΠΕΥΘΥΝΟ ειδικότητας (AssignedTo ως ρόλος) και
// ΚΑΤΑΣΤΑΣΗ (TopicStatus), όπως οι βαθμίδες σοβαρότητας ανά κανόνα του Solibri. Οι επιτρεπτές τιμές δηλώνονται στο
// extensions.xml του BCF (extensionsXml) — ΜΙΑ πηγή: οι ίδιοι πίνακες εδώ για έλεγχο, εξαγωγή και φίλτρο του 3D.
// Η όψη (viewpoint) του θέματος είναι η ΟΨΗ του logiki.egkyriOpsi· συνδέεται με τη γραμμή (l) 3D Φ2, όχι εδώ.

export const EKDOSI_THEMATOS = 1;

/** BCF Priority, από το πιο σοβαρό στο λιγότερο (Solibri: Critical / Moderate / Low). */
export const SOVAROTITES = Object.freeze(['Κρίσιμο', 'Σημαντικό', 'Μικρό']);
/** BCF TopicStatus. */
export const KATASTASEIS = Object.freeze(['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο', 'Κλειστό']);
/** BCF AssignedTo ως ρόλος ειδικότητας: Αρχιτεκτονικά / Στατικά / Ηλεκτρομηχανολογικά. */
export const EIDIKOTITES = Object.freeze(['Α', 'S', 'Η/Μ']);
/** ΘΕΜ-ΕΙΔ (Γιώργος 22/12/2026): ΟΝΟΜΑ που βλέπει ο χρήστης για κάθε κωδικό· ο κωδικός μένει ίδιος στη βάση και στο BCF AssignedTo. */
export const ONOMATA_EIDIKOTITON = Object.freeze({ 'Α': 'Αρχιτεκτονικό', S: 'Στατικό', 'Η/Μ': 'Η/Μ' });
/** Κωδικός → όνομα («S» → «Στατικό»)· άγνωστος κωδικός → ο ίδιος. */
export const onomaEidikotitas = k => ONOMATA_EIDIKOTITON[k] ?? k;
/** BCF TopicType. */
export const TYPOI = Object.freeze(['Σύγκρουση', 'Έλεγχος', 'IDS', 'Θέμα μοντέλου', 'Πρόβλημα', 'Αίτημα', 'Παρατήρηση', 'Διαγραφή', 'Μετακίνηση']);
// ΔΙΑΓ-02 (#431) / ΜΕΤ-ΣΕΛ (pagonis-bim#305): «Διαγραφή» και «Μετακίνηση» = εντολές μοντέλου (entoles.js)· ΔΕΝ είναι στη φόρμα «Νέο θέμα», τις γράφουν μόνο τα κουμπιά τους.
/** ΘΕΜ-ΤΥΠΟΣ-01 (#390): οι τύποι που διαλέγει ο χρήστης στη φόρμα «Νέο θέμα» (BCF TopicType: Issue / Clash / Request / Remark). Πρώτος = προεπιλογή. */
export const TYPOI_XEIROKINITON = Object.freeze(['Πρόβλημα', 'Σύγκρουση', 'Αίτημα', 'Παρατήρηση']);
/** Ο κωδικός κανόνα που γράφουν ΟΛΑ τα θέματα με το χέρι από το 3D (themata_bcf.KANONAS_DIORTHOSIS): δεν λέει τίποτα στον χρήστη. */
export const KODIKOS_XEIROKINITOU = 'ΘΕΜ-01';
/** Το παλιό «Θέμα μοντέλου» (θέματα πριν το #390) εμφανίζεται και εξάγεται ως «Πρόβλημα»· οι άλλοι τύποι όπως είναι. */
export const typosEmfanisis = typos => (typos === 'Θέμα μοντέλου' ? 'Πρόβλημα' : typos);
/** Κείμενο του badge στην κάρτα: «Πρόβλημα · #382»· ο κωδικός κανόνα (Κ-101 …) μόνο όταν το θέμα βγήκε από αυτόματο έλεγχο. */
export function etiketaThematos(t, arithmos = '') {
  const meri = [typosEmfanisis(t.typos)];
  if (arithmos) meri.push(arithmos);
  if (t.kanonas?.kodikos && t.kanonas.kodikos !== KODIKOS_XEIROKINITOU) meri.push(t.kanonas.kodikos);
  return meri.join(' · ');
}

/**
 * ΣΤΑΘΕΡΗ αντιστοίχιση από τα σημερινά είδη ευρημάτων (σελίδα μελέτης: ΣΥΓΚΡΟΥΣΗ / ΠΡΟΣΟΧΗ / ΘΕΜΑ) σε σοβαρότητα και
 * τύπο θέματος. Σύγκρουση = Κρίσιμο (όπως η σκληρή σύγκρουση του Solibri), προσοχή = Σημαντικό, θέμα μοντέλου = Μικρό.
 */
const ANTISTOIXISI = Object.freeze({
  'ΣΥΓΚΡΟΥΣΗ': { sovarotita: 'Κρίσιμο', typos: 'Σύγκρουση' },
  'ΠΡΟΣΟΧΗ': { sovarotita: 'Σημαντικό', typos: 'Έλεγχος' },
  'ΘΕΜΑ': { sovarotita: 'Μικρό', typos: 'Θέμα μοντέλου' },
});
const KANONIKO = Object.freeze({ 'σύγκρουση': 'ΣΥΓΚΡΟΥΣΗ', 'προσοχή': 'ΠΡΟΣΟΧΗ', 'θέμα μοντέλου': 'ΘΕΜΑ', 'θέμα': 'ΘΕΜΑ' });

/** Είδος ευρήματος («ΣΥΓΚΡΟΥΣΗ», «προσοχή», «θέμα μοντέλου» …) → { sovarotita, typos } ή null αν είναι άγνωστο. */
export function apoEidos(eidos) {
  if (typeof eidos !== 'string') return null;
  const e = eidos.trim();
  const k = ANTISTOIXISI[e] ? e : KANONIKO[e.toLocaleLowerCase('el')];
  return k ? { ...ANTISTOIXISI[k] } : null;
}

/** Μόνο η σοβαρότητα (Priority) του είδους, ή null. */
export const sovarotitaApoEidos = eidos => apoEidos(eidos)?.sovarotita ?? null;

export const GUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;   // shared-types.xsd: Guid (πεζά)
const IFC_GUID_RE = /^[0-9A-Za-z_$]{22}$/;                                             // shared-types.xsd: IfcGuid
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;  // xs:dateTime με ζώνη ώρας
const keimeno = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;   // NonEmptyOrBlankString
const imerominia = s => typeof s === 'string' && DATETIME_RE.test(s) && !Number.isNaN(Date.parse(s));
/** Έγκυρο BCF Guid / IfcGuid / xs:dateTime (για τα modules που χτίζουν πάνω στα θέματα: themata_bcf.js). */
export const einaiGuid = g => typeof g === 'string' && GUID_RE.test(g);
export const einaiIfcGuid = g => typeof g === 'string' && IFC_GUID_RE.test(g);
export const einaiImerominia = imerominia;
const syndesmos = s => { try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };

/** Νέο GUID για θέμα (BCF: πεζά, με παύλες). */
export const neoGuid = () => crypto.randomUUID().toLowerCase();

/**
 * Έλεγχος εγκυρότητας θέματος (από αποθήκη, από σύνδεσμο ή πριν την εξαγωγή): καθαρό αντίγραφο ή null.
 * Υποχρεωτικά: guid, τύπος, κατάσταση, τίτλος, σοβαρότητα, ΚΑΝΟΝΑΣ (κωδικός + άρθρο / πρότυπο), υπεύθυνος, δημιουργία.
 * Θέμα χωρίς κανόνα ή με άγνωστη σοβαρότητα / κατάσταση / ειδικότητα ΔΕΝ περνά.
 */
export function egkyroThema(t) {
  if (!t || t.v !== EKDOSI_THEMATOS || typeof t.guid !== 'string' || !GUID_RE.test(t.guid)) return null;
  if (!TYPOI.includes(t.typos) || !KATASTASEIS.includes(t.katastasi) || !SOVAROTITES.includes(t.sovarotita)) return null;
  if (!EIDIKOTITES.includes(t.ypefthynos) || !keimeno(t.titlos, 200)) return null;
  const k = t.kanonas;
  if (!k || !keimeno(k.kodikos, 40) || !keimeno(k.arthro, 120)) return null;
  const links = k.syndesmoi ?? [];
  if (!Array.isArray(links) || links.length > 10 || !links.every(syndesmos)) return null;
  if (!keimeno(t.syggrafeas, 80) || !imerominia(t.dimiourgia)) return null;
  if (t.perigrafi != null && !keimeno(t.perigrafi, 4000)) return null;
  const st = t.stoixeia ?? [];
  if (!Array.isArray(st) || st.length > 1000 || !st.every(g => typeof g === 'string' && IFC_GUID_RE.test(g))) return null;
  return {
    v: EKDOSI_THEMATOS, guid: t.guid, typos: t.typos, katastasi: t.katastasi, titlos: t.titlos.trim(), sovarotita: t.sovarotita,
    kanonas: { kodikos: k.kodikos.trim(), arthro: k.arthro.trim(), syndesmoi: [...links] },
    ypefthynos: t.ypefthynos, syggrafeas: t.syggrafeas.trim(), dimiourgia: t.dimiourgia,
    perigrafi: t.perigrafi == null ? null : t.perigrafi.trim(), stoixeia: [...st],
  };
}

/**
 * Θέμα από εύρημα: η σοβαρότητα και ο τύπος βγαίνουν ΜΟΝΟ από τη σταθερή αντιστοίχιση του είδους. Νέο θέμα = «Ανοιχτό».
 * @returns έγκυρο θέμα ή null (άγνωστο είδος, χωρίς κανόνα, χωρίς υπεύθυνο …)
 */
export function themaApoEvrima({ eidos, titlos, kanonas, ypefthynos, syggrafeas, perigrafi = null, stoixeia = [], guid = neoGuid(), dimiourgia = new Date().toISOString() }) {
  const a = apoEidos(eidos);
  if (!a) return null;
  return egkyroThema({ v: EKDOSI_THEMATOS, guid, ...a, katastasi: 'Ανοιχτό', titlos, kanonas, ypefthynos, syggrafeas, dimiourgia, perigrafi, stoixeia });
}

/** Σειρά λίστας: πρώτα το πιο σοβαρό, μετά ανοιχτά πριν από κλειστά, μετά κατά τίτλο. Δεν αλλάζει τον πίνακα. */
export function taxinomisi(themata) {
  const s = t => SOVAROTITES.indexOf(t.sovarotita), k = t => KATASTASEIS.indexOf(t.katastasi);
  return [...themata].sort((a, b) => s(a) - s(b) || k(a) - k(b) || a.titlos.localeCompare(b.titlos, 'el'));
}

/**
 * Φίλτρο της λίστας ευρημάτων του 3D κατά σοβαρότητα. epiloges = οι σοβαρότητες που φαίνονται (κενό / null = όλες).
 * @returns { themata (ταξινομημένα), metrisi: { Κρίσιμο: n, … } για όλα, πριν το φίλτρο }
 */
export function filtroSovarotitas(themata, epiloges = null) {
  const s = epiloges && [...epiloges].length ? new Set(epiloges) : null;
  const metrisi = Object.fromEntries(SOVAROTITES.map(x => [x, 0]));
  for (const t of themata) if (t.sovarotita in metrisi) metrisi[t.sovarotita]++;
  return { themata: taxinomisi(themata.filter(t => !s || s.has(t.sovarotita))), metrisi };
}

// ---- Εξαγωγή BCF 3.0 (XML). Η σειρά των στοιχείων είναι η xs:sequence του markup.xsd και δεν αλλάζει. ----

// Χαρακτήρες που απαγορεύει το XML 1.0 (π.χ. \v, \f από επικόλληση Word, μοναχικά surrogates) φεύγουν: αλλιώς Revit / Solibri /
// BIMcollab απορρίπτουν το markup.bcf. Εξαγόμενο, για να το χρησιμοποιεί και το visinfo (themata_bcf.js).
export const xmlKatharo = s => String(s).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '');
const xml = s => xmlKatharo(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const lista = (exo, mesa, times) => times.length ? [`  <${exo}>`, ...times.map(x => `   <${mesa}>${xml(x)}</${mesa}>`), `  </${exo}>`] : [];

/** Labels του θέματος: ο κωδικός του ελέγχου και το άρθρο / πρότυπο (μοναδικά). */
export const etiketes = t => [...new Set([t.kanonas.kodikos, t.kanonas.arthro])];

/**
 * markup.xml ενός θέματος (BCF 3.0). Δέχεται μόνο έγκυρο θέμα (egkyroThema)· αλλιώς ρίχνει σφάλμα, ώστε να μη βγει
 * ποτέ αρχείο που δεν περνά το σχήμα. ΘΕΜ-01 (#61): προαιρετικά η συζήτηση (Comments) και οι όψεις (Viewpoints), που στο
 * BCF 3.0 ζουν ΜΕΣΑ στο Topic· τα ονόματα αρχείων <guid>.bcfv / <guid>.png είναι του φακέλου του θέματος στο .bcfzip.
 * @param sxolia [{guid, syggrafeas, imerominia, keimeno, opsi: guid όψης | null}] (ήδη ελεγμένα: themata_bcf.egkyroSxolio)
 * @param opseis [{guid, stigmiotypo: true/false}]
 */
export function markupXml(thema, { sxolia = [], opseis = [] } = {}) {
  const t = egkyroThema(thema);
  if (!t) throw new Error('ΣΥΝ-01: μη έγκυρο θέμα BCF');
  const gOpseon = new Set(opseis.map(o => o.guid));
  if (opseis.some(o => !GUID_RE.test(o.guid)) || gOpseon.size !== opseis.length) throw new Error('ΘΕΜ-01: μη έγκυρη όψη θέματος');
  if (sxolia.some(c => !GUID_RE.test(c.guid) || !imerominia(c.imerominia) || !keimeno(c.syggrafeas, 80) || !keimeno(c.keimeno, 4000) || (c.opsi != null && !gOpseon.has(c.opsi)))) {
    throw new Error('ΘΕΜ-01: μη έγκυρο σχόλιο θέματος');
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Markup>',
    ` <Topic Guid="${t.guid}" TopicType="${xml(typosEmfanisis(t.typos))}" TopicStatus="${xml(t.katastasi)}">`,
    ...lista('ReferenceLinks', 'ReferenceLink', t.kanonas.syndesmoi),
    `  <Title>${xml(t.titlos)}</Title>`,
    `  <Priority>${xml(t.sovarotita)}</Priority>`,
    ...lista('Labels', 'Label', etiketes(t)),
    `  <CreationDate>${t.dimiourgia}</CreationDate>`,
    `  <CreationAuthor>${xml(t.syggrafeas)}</CreationAuthor>`,
    `  <AssignedTo>${xml(t.ypefthynos)}</AssignedTo>`,
    ...(t.perigrafi ? [`  <Description>${xml(t.perigrafi)}</Description>`] : []),
    ...(sxolia.length ? ['  <Comments>', ...sxolia.flatMap(c => [
      `   <Comment Guid="${c.guid}">`,
      `    <Date>${c.imerominia}</Date>`,
      `    <Author>${xml(c.syggrafeas.trim())}</Author>`,
      `    <Comment>${xml(c.keimeno.trim())}</Comment>`,
      ...(c.opsi ? [`    <Viewpoint Guid="${c.opsi}"/>`] : []),
      '   </Comment>',
    ]), '  </Comments>'] : []),
    ...(opseis.length ? ['  <Viewpoints>', ...opseis.flatMap((o, i) => [
      `   <ViewPoint Guid="${o.guid}">`,
      `    <Viewpoint>${o.guid}.bcfv</Viewpoint>`,
      ...(o.stigmiotypo ? [`    <Snapshot>${o.guid}.png</Snapshot>`] : []),
      `    <Index>${i}</Index>`,
      '   </ViewPoint>',
    ]), '  </Viewpoints>'] : []),
    ' </Topic>',
    '</Markup>',
    '',
  ].join('\n');
}

/**
 * extensions.xml (BCF 3.0): οι επιτρεπτές τιμές του έργου. Labels = οι κανόνες των θεμάτων που δίνονται (ή κανένας).
 */
export function extensionsXml(themata = []) {
  const ok = themata.map(egkyroThema).filter(Boolean);
  const labels = [...new Set(ok.flatMap(etiketes))];
  const omada = (exo, mesa, times) => times.length ? [` <${exo}>`, ...times.map(x => `  <${mesa}>${xml(x)}</${mesa}>`), ` </${exo}>`] : [];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Extensions>',
    ...omada('TopicTypes', 'TopicType', [...new Set(TYPOI.map(typosEmfanisis))]),
    ...omada('TopicStatuses', 'TopicStatus', KATASTASEIS),
    ...omada('Priorities', 'Priority', SOVAROTITES),
    ...omada('TopicLabels', 'TopicLabel', labels),
    ...omada('Users', 'User', EIDIKOTITES),
    '</Extensions>',
    '',
  ].join('\n');
}
