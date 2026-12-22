// ΔΙΑΓ-02 (#431): ΕΝΤΟΛΕΣ ΜΟΝΤΕΛΟΥ από τη σελίδα, ως θέματα BCF (BCF round-trip, όπως τα issues του Autodesk ACC / BIMcollab
// που εφαρμόζονται μετά στο Revit / ArchiCAD). Η σελίδα ΔΕΝ αλλάζει το μοντέλο (μία πηγή αλήθειας, Κ-099): γράφει ένα θέμα
// «Ανοιχτό» με την εντολή, και το εφαρμόζει το script ΔΙΑΓ-01 (pagonis-bim#302) στο Blender / Bonsai.
// Η εντολή είναι ΓΕΝΙΚΗ: { entoli: 'diagrafi', guid, guids, klasi, onoma, orofos, fero }. Η διαγραφή είναι η πρώτη· η
// μετακίνηση θα μπει ως νέα γραμμή στο ENTOLES (με τα δικά της πεδία) πάνω στην ίδια βάση, χωρίς αλλαγή στη ροή.
// Καθαρή λογική, χωρίς DOM και χωρίς three: ελέγχεται με `node --test`. Το κουμπί είναι στο diagrafi_ui.js.
import { einaiIfcGuid, EKDOSI_THEMATOS } from './themata.js';

/** Οι εντολές που ξέρει η σελίδα: τύπος θέματος (BCF TopicType), κανόνας (Labels) και ρήμα για τα κείμενα. */
export const ENTOLES = Object.freeze({
  diagrafi: Object.freeze({
    typos: 'Διαγραφή',
    rima: 'Διαγραφή',
    kanonas: Object.freeze({ kodikos: 'ΔΙΑΓ-01', arthro: 'Εντολή μοντέλου: διαγραφή στοιχείου', syndesmoi: Object.freeze([]) }),
  }),
});
/** Τύποι θέματος που ανήκουν σε εντολές (για φίλτρα / εμφάνιση). */
export const TYPOI_ENTOLON = Object.freeze(Object.values(ENTOLES).map(e => e.typos));

/** Κλάσεις που είναι φέρουσες ΚΑΙ χωρίς Pset (ΔΙΑΓ-02: IfcBeam / IfcFooting, και τα αντίστοιχα της στατικής: κολόνα, πάσσαλος). */
export const KLASEIS_FERON = Object.freeze(['IfcBeam', 'IfcFooting', 'IfcColumn', 'IfcPile']);
export const PROEIDOPOIISI_FEROU = 'Φέρον στοιχείο: θα χρειαστεί απόφαση στατικού.';
/** Κατάσταση μετά την εφαρμογή στο μοντέλο. ΠΟΤΕ «Κλειστό» αυτόματα: το κλείνει μόνο όποιος εγκρίνει (themata_bcf). */
export const KATASTASI_EFARMOGIS = 'Προς έλεγχο';

const keimeno = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
const vasikiKlasi = k => (typeof k === 'string' ? k.split('.')[0] : '');

/** Φέρον στοιχείο; feature του GLB { ifc, fero? }: LoadBearing = true ή κλάση της KLASEIS_FERON. Ρητό fero = false μετρά. */
export function einaiFero(f) {
  if (!f) return false;
  if (f.fero === true) return true;
  if (f.fero === false) return false;
  return KLASEIS_FERON.includes(vasikiKlasi(f.ifc ?? f.klasi));
}

/** Εντολή → καθαρό αντίγραφο ή null (άγνωστη εντολή, χωρίς IfcGuid, χωρίς κλάση …). */
export function egkyriEntoli(e) {
  if (!e || !Object.hasOwn(ENTOLES, e.entoli) || !einaiIfcGuid(e.guid)) return null;
  const guids = e.guids ?? [e.guid];
  if (!Array.isArray(guids) || guids.length === 0 || guids.length > 100 || !guids.every(einaiIfcGuid) || guids[0] !== e.guid) return null;
  if (new Set(guids).size !== guids.length) return null;
  if (!keimeno(e.klasi, 80) || !/^Ifc[A-Za-z]+(\.[A-Z_]+)?$/.test(e.klasi.trim())) return null;
  if (e.onoma != null && !keimeno(e.onoma, 120)) return null;
  if (e.orofos != null && !keimeno(e.orofos, 40)) return null;
  if (typeof e.fero !== 'boolean') return null;
  return { entoli: e.entoli, guid: e.guid, guids: [...guids], klasi: e.klasi.trim(), onoma: e.onoma?.trim() ?? null, orofos: e.orofos?.trim() ?? null, fero: e.fero };
}

/**
 * Εντολή από το επιλεγμένο στοιχείο (feature του GLB { gid, ifc, n?, fero?, ly? }). gid = ένα GlobalId ή λίστα (ενωμένα
 * κομμάτια, #46/#147: η εντολή πάει σε όλα). orofos = όνομα ορόφου από τη σελίδα (αλλιώς το ly του στοιχείου).
 */
export function entoliApoStoixeio(f, { entoli = 'diagrafi', orofos = null } = {}) {
  if (!f) return null;
  const guids = [...new Set((Array.isArray(f.gid) ? f.gid : [f.gid]).filter(g => typeof g === 'string'))];
  const o = orofos ?? f.ly;
  return egkyriEntoli({
    entoli, guid: guids[0], guids, klasi: f.ifc ?? f.klasi, onoma: keimeno(f.n, 120) ? f.n : null,
    orofos: o == null || o === '' ? null : String(o), fero: einaiFero(f),
  });
}

/** Περιγραφή του στοιχείου: «IfcWall · Τοίχος 25 · Ισόγειο». */
export const keimenoStoixeiou = e => [e.klasi, e.onoma, e.orofos].filter(Boolean).join(' · ');

/** Το κείμενο της επιβεβαίωσης (πριν γραφτεί το θέμα). Φέρον ⇒ η προειδοποίηση ΜΠΡΟΣΤΑ. */
export function keimenoEpivevaiosis(e) {
  const x = egkyriEntoli(e);
  if (!x) return null;
  const rima = ENTOLES[x.entoli].rima;
  return [
    ...(x.fero ? [PROEIDOPOIISI_FEROU] : []),
    `${rima} του στοιχείου ${keimenoStoixeiou(x)};`,
    'Δεν σβήνεται τίποτα τώρα: γράφεται αίτημα (θέμα «Ανοιχτό») και το εφαρμόζει ο μελετητής στο μοντέλο.',
  ].join('\n');
}

/**
 * Πότε επιτρέπεται το αίτημα: χρειάζεται σύνδεση και ΕΝΑ επιλεγμένο στοιχείο με IfcGuid.
 * @returns {{ok: boolean, logos: string|null}} logos = γιατί όχι (για title / aria-disabled του κουμπιού)
 */
export function mporeiNaZitisei({ syndedemenos = false, epilegmena = [] } = {}) {
  if (!syndedemenos) return { ok: false, logos: 'Χρειάζεται σύνδεση.' };
  const n = Array.isArray(epilegmena) ? epilegmena.length : 0;
  if (n === 0) return { ok: false, logos: 'Διάλεξε ένα στοιχείο.' };
  if (n > 1) return { ok: false, logos: 'Ένα στοιχείο τη φορά.' };
  if (!entoliApoStoixeio(epilegmena[0])) return { ok: false, logos: 'Το στοιχείο δεν έχει GlobalId του IFC.' };
  return { ok: true, logos: null };
}

/**
 * Τα πεδία του θέματος (για themata_bcf.themaEntolis): τύπος, κανόνας, τίτλος, σοβαρότητα, υπεύθυνος, περιγραφή, στοιχεία.
 * Φέρον ⇒ «Κρίσιμο» και υπεύθυνος η Στατική (S), με την προειδοποίηση στην περιγραφή· το αίτημα ΔΕΝ εμποδίζεται.
 */
export function pediaThematos(e, { ypefthynos = 'Α' } = {}) {
  const x = egkyriEntoli(e);
  if (!x) return null;
  const E = ENTOLES[x.entoli];
  return {
    typos: E.typos,
    kanonas: { ...E.kanonas, syndesmoi: [] },
    titlos: `${E.rima}: ${keimenoStoixeiou(x)}`.slice(0, 200),
    sovarotita: x.fero ? 'Κρίσιμο' : 'Σημαντικό',
    ypefthynos: x.fero ? 'S' : ypefthynos,
    perigrafi: [
      `Εντολή: ${E.rima.toLocaleLowerCase('el')} (${x.entoli})`,
      `GlobalId: ${x.guids.join(', ')}`,
      ...(x.fero ? [PROEIDOPOIISI_FEROU] : []),
    ].join('\n'),
    stoixeia: x.guids,
    entoli: x,
  };
}

/**
 * Το θέμα μετά την εφαρμογή στο μοντέλο (ΔΙΑΓ-01): «Προς έλεγχο» + σχόλιο «Εφαρμόστηκε στο vN.». ΠΟΤΕ «Κλειστό».
 * Μόνο για θέμα εντολής που είναι ακόμα «Ανοιχτό» / «Σε εξέλιξη»· αλλιώς null (καμία αλλαγή).
 * @returns {{katastasi, sxolio: {keimeno, syggrafeas, imerominia}}|null}
 */
export function metaEfarmogi(thema3d, { ekdosi, syggrafeas = 'ΔΙΑΓ-01', imerominia = new Date().toISOString() } = {}) {
  const t = thema3d?.thema;
  if (!t || t.v !== EKDOSI_THEMATOS || !egkyriEntoli(thema3d.entoli) || !TYPOI_ENTOLON.includes(t.typos)) return null;
  if (!['Ανοιχτό', 'Σε εξέλιξη'].includes(t.katastasi)) return null;
  if (!(Number.isInteger(ekdosi) && ekdosi > 0) && !keimeno(ekdosi, 20)) return null;
  const v = String(ekdosi).replace(/^v/i, '');
  return { katastasi: KATASTASI_EFARMOGIS, sxolio: { keimeno: `Εφαρμόστηκε στο v${v}.`, syggrafeas, imerominia } };
}

/**
 * Το πλήκτρο Delete ζητά εντολή διαγραφής; Όχι μέσα σε πεδίο κειμένου, όχι με Ctrl / Alt / Meta (ανήκουν σε άλλα), όχι repeat.
 * ev = KeyboardEvent ή { key, ctrlKey, altKey, metaKey, repeat, target: { tagName, isContentEditable } }.
 */
export function pliktroDiagrafis(ev) {
  if (!ev || ev.key !== 'Delete' || ev.ctrlKey || ev.altKey || ev.metaKey || ev.repeat) return false;
  const t = ev.target;
  if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(t.tagName || '').toUpperCase()))) return false;
  return true;
}
