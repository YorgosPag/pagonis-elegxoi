// ΕΠΙΛ-02 (#134): σύνολο και μέρη (IfcRelAggregates), όπως το Revit / Navisworks: κλικ = το ΣΥΝΟΛΟ (όλο το κάγκελο),
// Tab ή διπλό κλικ = κατέβασμα στο ΜΕΡΟΣ (μία ράβδος, ένα κομμάτι μάρμαρο), Esc = πίσω στο σύνολο, ξανά Esc = τίποτα.
// Καθαρή λογική, χωρίς three.js και χωρίς DOM: η σχέση γονέα–μέρους θα έρθει στα GLB από το pagonis-bim (#151, ΚΑΤ-01).
// Ως τότε το πεδίο του γονέα το δίνει ο καλών (`synoloTou`, προεπιλογή `f.synolo` = GlobalId του συνόλου)· τίποτα δεν
// μαντεύεται από το όνομα (Κ-099). Ένα feature με gid ίσο με το κλειδί του συνόλου είναι η «κεφαλή» του (π.χ. IfcRailing με γεωμετρία).
import { kyklosTab } from './logiki.js';

export const synoloApoPedio = f => (typeof f?.synolo === 'string' && f.synolo ? f.synolo : null);

/**
 * Σύνολα ενός ορόφου: Map κλειδί → {kleidi, kefali: id | null, meri: [id…]} (μέρη με σειρά δείκτη, χωρίς την κεφαλή).
 * Σύνολο χωρίς κανένα μέρος δεν είναι σύνολο. Κύκλος (μέρος που είναι και κεφαλή άλλου) δεν σπάει τίποτα: μετρά ένα επίπεδο.
 */
export function synola(feats, synoloTou = synoloApoPedio) {
  const m = new Map();
  if (!Array.isArray(feats)) return m;
  const kefales = new Map();
  feats.forEach((f, id) => { if (typeof f?.gid === 'string' && f.gid && !kefales.has(f.gid)) kefales.set(f.gid, id); });
  feats.forEach((f, id) => {
    const k = synoloTou(f);
    if (k == null || k === f?.gid) return;
    if (!m.has(k)) m.set(k, { kleidi: k, kefali: kefales.get(k) ?? null, meri: [] });
    m.get(k).meri.push(id);
  });
  return m;
}

/** Το σύνολο στο οποίο ανήκει το id (ως μέρος ή ως κεφαλή)· null αν είναι μόνο του. */
export function synoloStoixeiou(s, id) {
  for (const x of s.values()) if (x.kefali === id || x.meri.includes(id)) return x;
  return null;
}

const ola = x => (x.kefali == null ? [...x.meri] : [x.kefali, ...x.meri]);

/**
 * Κατάσταση επιλογής: {ids, synolo, meros}. ids = ό,τι φωτίζεται ως επιλογή· synolo = κλειδί ή null· meros = id ή null.
 * Κάθε κίνηση επιστρέφει ΝΕΑ κατάσταση· null = τίποτα επιλεγμένο.
 */
export function klik(s, id) {
  if (!Number.isInteger(id) || id < 0) return null;
  const x = synoloStoixeiou(s, id);
  return x ? { ids: ola(x), synolo: x.kleidi, meros: null } : { ids: [id], synolo: null, meros: null };
}

/**
 * Κατέβασμα στο μέρος (Tab / διπλό κλικ). Με `id` (κάτω από τον δείκτη) → αυτό το μέρος, αν ανήκει στο σύνολο που έχει
 * επιλεγεί· αλλιώς ξεκινά από το κλικ σε αυτό. Χωρίς `id` (Tab): το επόμενο μέρος κυκλικά (Shift+Tab: vima = −1).
 * Στοιχείο χωρίς σύνολο: μένει όπως είναι.
 */
export function katevasma(s, katastasi, { id = null, vima = 1 } = {}) {
  let k = katastasi;
  if (id != null && (!k?.synolo || !s.get(k.synolo) || !ola(s.get(k.synolo)).includes(id))) k = klik(s, id);
  if (!k?.synolo) return k ?? null;
  const x = s.get(k.synolo);
  if (!x) return null;
  const meri = x.meri;
  if (id != null && meri.includes(id)) return { ids: [id], synolo: x.kleidi, meros: id };
  const i = kyklosTab(k.meros == null ? -1 : meri.indexOf(k.meros), meri.length, vima);
  return i < 0 ? k : { ids: [meri[i]], synolo: x.kleidi, meros: meri[i] };
}

/** Esc: από το μέρος πίσω στο σύνολο· από το σύνολο (ή μόνο του στοιχείο) → null (καμία επιλογή). */
export function piso(s, katastasi) {
  if (!katastasi) return null;
  if (katastasi.meros != null && s.get(katastasi.synolo)) return { ids: ola(s.get(katastasi.synolo)), synolo: katastasi.synolo, meros: null };
  return null;
}

/**
 * Δέντρο ορόφου: τα στοιχεία με σειρά, όπου τα μέρη μπαίνουν ΚΑΤΩ από το σύνολό τους (στη θέση του πρώτου του).
 * → [{eidos: 'stoixeio', id} | {eidos: 'synolo', kleidi, kefali, onoma, meri: [id…]}].
 */
export function dentroMeron(feats, s) {
  const ap = [], eginan = new Set();
  (feats || []).forEach((f, id) => {
    const x = synoloStoixeiou(s, id);
    if (!x) { ap.push({ eidos: 'stoixeio', id }); return; }
    if (eginan.has(x.kleidi)) return;
    eginan.add(x.kleidi);
    const kef = x.kefali == null ? null : feats[x.kefali];
    ap.push({ eidos: 'synolo', kleidi: x.kleidi, kefali: x.kefali, onoma: kef?.kod || kef?.n || x.kleidi, meri: [...x.meri] });
  });
  return ap;
}
