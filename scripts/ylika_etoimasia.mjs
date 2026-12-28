// Τα υλικά των συνεργείων (ADR-0038) δίπλα στο μοντέλο 3D: ylika_index.json και όσα ylika_<κτίριο>_<όροφος>.json δηλώνει. Ανεβαίνουν στην ίδια
// εγγραφή με το μοντέλο: /montela/<έργο>/ylika_index και /montela/<έργο>/ylika_<κτίριο>_<όροφος> = κείμενο JSON {"sha", "json"}.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KLEIDI_YLIKON, SXIMA } from '../public/kataskevi-ylika.js';
import { OROFOS_3D } from '../public/montela_piges.js';

export const INDEX_YLIKON = `${KLEIDI_YLIKON}.json`;
const ONOMA = /^ylika_[A-Za-z0-9]+_-?[A-Za-z0-9]+\.json$/;
const KATASTASEIS = ['metrimeni', 'endeiktiki', 'leipei'];
const hash = k => createHash('sha256').update(k).digest('hex');
const keimeno = (fakelos, a) => readFileSync(join(fakelos, a), 'utf8').replace(/^\uFEFF/, '');

/** Τα αρχεία υλικών του φακέλου, για το αποτύπωμα του αυτόματου ανεβάσματος: το ευρετήριο και όσα δηλώνει και υπάρχουν. */
export function arxeiaYlikon(fakelos) {
  if (!existsSync(join(fakelos, INDEX_YLIKON))) return [];
  let l = [];
  try { l = JSON.parse(keimeno(fakelos, INDEX_YLIKON)).arxeia.map(a => a.arxeio); } catch { /* χαλασμένο ευρετήριο: το λέει το etoimaseYlika */ }
  return [INDEX_YLIKON, ...l.filter(a => ONOMA.test(a) && existsSync(join(fakelos, a)))];
}

/** Γραμμή με νούμερο που δεν μετρήθηκε, ή χωρίς λόγο, θα έμοιαζε με σωστή. */
function elegxeGrammi(g, pou) {
  const pes = t => { throw new Error(`${pou}, ${g?.id ?? 'γραμμή χωρίς id'}: ${t}`); };
  if (!g?.id || !g.synergeio || !g.ergasia || !g.onoma) pes('λείπει id, synergeio, ergasia ή onoma');
  if (!KATASTASEIS.includes(g.katastasi)) pes(`άγνωστη κατάσταση «${g.katastasi}»`);
  if ((g.katastasi === 'leipei') !== (g.kathari == null)) pes('null και μόνο null όταν η ποσότητα λείπει');
  if (g.kathari != null && !(Number.isFinite(g.kathari) && g.monada)) pes('η ποσότητα θέλει αριθμό και μονάδα');
  if (g.katastasi !== 'metrimeni' && !g.logos) pes('λείπει ο λόγος');
}

/**
 * ΠΟΤΕ σφάλμα: υλικά με λάθος μένουν όλα έξω και το μοντέλο ανεβαίνει. orio(όνομα, κείμενο) → bytes ή σφάλμα.
 * → { ylika: null | { dedomena: κλειδί → κείμενο, sha, bytes, arxeia }, minymata }
 */
export function etoimaseYlika(fakelos, orio) {
  if (!existsSync(join(fakelos, INDEX_YLIKON))) return { ylika: null, minymata: [] };
  try {
    const json = keimeno(fakelos, INDEX_YLIKON), index = JSON.parse(json), dedomena = {};
    if (index.sxima !== SXIMA) throw new Error(`${INDEX_YLIKON}: άγνωστη μορφή «${index.sxima}»`);
    for (const k of ['ktiria', 'orofoi']) if (!index[k] || typeof index[k] !== 'object') throw new Error(`${INDEX_YLIKON}: λείπει το ${k}`);
    if (!Array.isArray(index.arxeia)) throw new Error(`${INDEX_YLIKON}: λείπει η λίστα arxeia`);
    for (const g of index.synola ?? []) elegxeGrammi(g, `${INDEX_YLIKON}, synola`);
    let bytes = 0;
    const vale = (a, k) => { const v = JSON.stringify({ sha: hash(k), json: k }); bytes += orio(a, v); dedomena[a.replace(/\.json$/, '')] = v; };
    for (const { arxeio, ktirio, orofos, sha256 } of index.arxeia) {
      const kleidi = String(arxeio).replace(/\.json$/, '');
      if (!ONOMA.test(arxeio) || !OROFOS_3D.test(kleidi) || kleidi === KLEIDI_YLIKON || Object.hasOwn(dedomena, kleidi)) throw new Error(`${INDEX_YLIKON}: μη έγκυρο ή διπλό αρχείο «${arxeio}»`);
      if (!Object.hasOwn(index.ktiria, ktirio) || !Object.hasOwn(index.orofoi, orofos)) throw new Error(`${arxeio}: άγνωστο κτίριο ή όροφος`);
      if (!existsSync(join(fakelos, arxeio))) throw new Error(`λείπει το ${arxeio}`);
      const k = keimeno(fakelos, arxeio), d = JSON.parse(k);
      if (hash(k) !== sha256) throw new Error(`${arxeio}: άλλο sha256 από το ευρετήριο`);
      if (d.sxima !== SXIMA || !Array.isArray(d.grammes)) throw new Error(`${arxeio}: άγνωστη μορφή`);
      for (const g of d.grammes) elegxeGrammi(g, arxeio);
      vale(arxeio, k);
    }
    vale(INDEX_YLIKON, json);
    return { ylika: { dedomena, sha: hash(json), bytes, arxeia: index.arxeia.length }, minymata: [] };
  } catch (e) {
    return { ylika: null, minymata: [`⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ υλικά συνεργείων: ${String(e.message).replace(/\s+/g, ' ').trim()}. Το μοντέλο 3D ανεβαίνει χωρίς αυτά.`] };
  }
}
