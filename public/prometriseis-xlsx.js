// Οι προμετρήσεις σε .xlsx, για να ζητηθεί προσφορά (ADR-0049): ένα φύλλο ανά συνεργείο, με ό,τι δείχνουν τα φίλτρα της σελίδας, και τα «Στοιχεία».
// Μόνο τιμές, κανένας τύπος και κανένα άθροισμα. Οι στήλες του προμηθευτή βγαίνουν ΚΕΝΕΣ: η σελίδα δεν ξέρει και δεν γράφει ποσά.
import { KATASTASEIS, SIMANSI } from './prometriseis-koina.js';
import { arithmos, grapseXlsx, keimeno, onomaFyllou } from './xlsx.js';

const E = { entono: true }, A = { anadiplosi: true };
const k = (v, alla) => (v === null || v === undefined ? null : keimeno(v, alla));
/** Οι στήλες: όνομα, πλάτος, κελί. */
const STILES = [
  ['Εργασία', 26, (g, o) => k(o.ergasia(g), A)],
  ['Υλικό', 44, g => k(g.onoma, A)],
  ['Κτίριο', 14, (g, o) => k(o.ktirio(g))],
  ['Όροφος', 16, (g, o) => k(o.orofos(g))],
  ['Μετρημένο', 13, g => (g.kathari === null ? k('λείπει') : arithmos(g.kathari))],
  ['Μονάδα', 10, g => k(g.monada)],
  ['Παραγγελία', 13, g => (g.paraggelia ? arithmos(g.paraggelia.posotita) : null)],
  ['Μονάδα παραγγελίας', 19, g => k(g.paraggelia?.monada)],
  ['Συσκευασία', 24, g => k(g.paraggelia?.syskevasia, A)],
  ['Κατάσταση', 13, g => k(KATASTASEIS[g.katastasi].etiketa)],
  ['Σημείωση', 48, g => k([g.logos, g.to_dinei && `Το δίνει: ${g.to_dinei}`].filter(Boolean).join(' ') || null, A)],
];
/** Τις συμπληρώνει ο προμηθευτής στο αρχείο που γυρίζει. */
export const STILES_PROMITHEFTI = Object.freeze(['Προϊόν που προσφέρεται', 'Τιμή ανά μονάδα', 'Χρόνος παράδοσης']);

/** Τα φύλλα ως δεδομένα. grammes: όσες δείχνει η σελίδα. onomata: { ktirio(g), orofos(g) }. */
export function fyllaPrometriseon(r, grammes, onomata, meta) {
  const piasmena = new Set(['στοιχεία']);
  const onoma = v => {   // δύο φύλλα με ίδιο όνομα χαλούν το αρχείο: το Excel δεν ξεχωρίζει πεζά και κεφαλαία
    let x = onomaFyllou(v) || 'Φύλλο';
    for (let n = 2; piasmena.has(x.toLowerCase()); n++) x = `${onomaFyllou(v).slice(0, 27)} ${n}`;
    piasmena.add(x.toLowerCase());
    return x;
  };
  const fylla = r.synergeia.flatMap(s => {
    const ergasies = new Map(s.ergasies.map(e => [e.id, e.onoma])), seira = [...ergasies.keys()], o = { ...onomata, ergasia: g => ergasies.get(g.ergasia) };
    const l = grammes.filter(g => g.synergeio === s.id).sort((a, b) => seira.indexOf(a.ergasia) - seira.indexOf(b.ergasia));
    return l.length ? [{
      onoma: onoma(s.onoma), pagomenes: 4, plati: [...STILES.map(x => x[1]), 28, 17, 18],
      grammes: [
        [keimeno(`${SIMANSI}.`, E)], [keimeno(s.onoma, E)], [...STILES.map(() => null), keimeno('Συμπληρώνει ο προμηθευτής', E)],
        [...STILES.map(x => x[0]), ...STILES_PROMITHEFTI].map(x => keimeno(x, E)),
        ...l.map(g => STILES.map(x => x[2](g, o))),
      ],
    }] : [];
  });
  const paradoxes = [...new Set(grammes.flatMap(g => g.paraggelia?.paradoxes ?? []))].map(x => r.paradoxes[x]);
  return [...fylla, {
    onoma: 'Στοιχεία', pagomenes: 1, plati: [52, 44, 68],
    grammes: [
      [keimeno(`${SIMANSI}.`, E)], [keimeno('Έκδοση'), keimeno(meta.ekdosi)], [keimeno('Ανέβηκε'), keimeno(meta.anevike)], [],
      [keimeno('Μοντέλο', E), keimeno('Αρχείο', E), keimeno('sha256', E)], ...r.montela.map(m => [keimeno(m.perigrafi), keimeno(m.arxeio), keimeno(m.sha256)]),
      ...r.montela_leipoyn.map(m => [keimeno(`Δεν έχει μετρηθεί: ${m}`, A)]), [],
      [keimeno('Τι υποθέτει η παραγγελία', E), keimeno('Τιμή', E), keimeno('Πηγή', E)],
      ...paradoxes.map(p => [keimeno(p.perigrafi, A), keimeno(`${p.timi.toLocaleString('el-GR')}${p.monada ? ` ${p.monada}` : ''}`), keimeno(p.pigi, A)]),
    ],
  }];
}

/** Το αρχείο .xlsx (Uint8Array). Ίδια δεδομένα → ίδια bytes. */
export const xlsxPrometriseon = (r, grammes, onomata, meta) => grapseXlsx(fyllaPrometriseon(r, grammes, onomata, meta));
