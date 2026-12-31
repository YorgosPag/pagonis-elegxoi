// ADR-0028, ADR-0038: τα επίπεδα της σελίδας «3D Κατασκευής» σε ομάδες για το epipeda_ui.js, με τα λόγια του μπετατζή. Μία γραμμή ανά είδος, για
// κάθε κτίριο και στήριξη μαζί. Ομάδες από το OMADES (πεδίο ergasies), ονόματα από το PROTHEMATA: εδώ δεν γράφεται κανένα είδος. Χωρίς DOM.
import { idioKtirio } from './idio_ktirio.js';
import { PROTHEMATA } from './prothemata_epipedon.js';
import { OMADES, analysiEpipedou, omadaEpipedou } from './taxinomisi_epipedon.js';

const KALOUPI = 'ΚΑΛΟΥΠΙ_', METALLIKA = 'ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_', DIAKOSMITIKA = 'ΔΙΑΚΟΣΜΗΤΙΚΑ_';
export const SKYRODEMA = Object.freeze({ id: 'A', titlos: 'Σκυρόδεμα', grammi: 'Φέρων οργανισμός' });
/** Είδος που δεν γράφει καμία ομάδα: φαίνεται χωριστά, δεν κρύβεται στα «Λοιπά». */
export const AGNOSTA = Object.freeze({ id: 'K-agnosta', titlos: 'Χωρίς ομάδα ακόμη' });
const ERGASIES = OMADES.flatMap(o => (o.ergasies ?? []).map(e => ({ ...e, omada: o.id })));
const ONOMATA = Object.fromEntries([KALOUPI, DIAKOSMITIKA].map(x => [x, PROTHEMATA.find(p => p.prothema === x).eidi]));

/**
 * Επίπεδο → { omada: 'K' | 'M' | 'A', eidos: χωρίς πρόθεμα, στήριξη και κτίριο, id: το ίδιο για κάθε κτίριο και στήριξη, metallika }.
 * Ό,τι δεν είναι καλούπι ή διακοσμητικό όψης είναι εδώ σκυρόδεμα: η σελίδα κρατά από αυτό μόνο τον φέροντα.
 */
export function eidosKataskevis(ly, ktiria = []) {
  const omada = omadaEpipedou(ly);
  if (omada !== 'K' && omada !== 'M') return { omada: SKYRODEMA.id, eidos: '', id: SKYRODEMA.id, metallika: false };
  const { kleidi } = analysiEpipedou(ly), prothema = omada === 'M' ? DIAKOSMITIKA : KALOUPI, metallika = kleidi.startsWith(METALLIKA);
  let eidos = kleidi.slice((metallika ? METALLIKA : prothema).length);
  const i = eidos.lastIndexOf('_');
  if (ktiria.some(k => idioKtirio(k, eidos.slice(i + 1)))) eidos = eidos.slice(0, Math.max(i, 0));
  return { omada, eidos, id: prothema + eidos, metallika };
}

/** Τα επίπεδα → [{ id, titlos, eikonidio, epipeda, grammes: [{ id, onoma, epipeda }] }], μόνο ομάδες και είδη που υπάρχουν. */
export function omadesKataskevis(epipeda, ktiria = []) {
  const eidi = new Map();
  for (const ly of epipeda) {
    const e = eidosKataskevis(ly, ktiria);
    if (!eidi.has(e.id)) eidi.set(e.id, { ...e, metallika: new Set(), epipeda: [], onoma: ONOMATA[e.omada === 'M' ? DIAKOSMITIKA : KALOUPI][e.eidos] ?? analysiEpipedou(ly)?.eidos ?? ly });
    const x = eidi.get(e.id);
    x.epipeda.push(ly); x.metallika.add(e.metallika);
  }
  const pare = f => { const l = [...eidi.values()].filter(f); for (const x of l) eidi.delete(x.id); return l; };
  const omada = (id, titlos, eikonidio, l) => ({ id, titlos, eikonidio, epipeda: l.flatMap(x => x.epipeda), grammes: l.map(({ id: g, onoma, epipeda: e }) => ({ id: g, onoma, epipeda: e })) });
  const [skyrodema] = pare(x => x.omada === SKYRODEMA.id);
  const l = ERGASIES.map(o => {
    const dika = pare(x => x.omada === o.omada && o.eidi.includes(x.eidos)).sort((a, b) => o.eidi.indexOf(a.eidos) - o.eidi.indexOf(b.eidos));
    if (o.omada === 'M') dika.push(...pare(x => x.omada === 'M'));
    const stirixeis = new Set(dika.flatMap(x => [...x.metallika]));   // τα στηρίγματα λένε με τι είναι, αν είναι όλα από το ίδιο
    const me = o.id === 'K-stirigmata' && stirixeis.size === 1 ? (stirixeis.has(true) ? ' (μεταλλικά)' : ' (λατάκια)') : '';
    return { kaloupi: o.omada === 'K', ...omada(o.id, o.onoma + me, o.eikonidio, dika) };
  });
  const agnosta = omada(AGNOSTA.id, AGNOSTA.titlos, 'box', pare(() => true));
  const skyr = skyrodema && { ...omada(SKYRODEMA.id, SKYRODEMA.titlos, 'building-monument', [{ ...skyrodema, onoma: SKYRODEMA.grammi }]) };
  return [...l.filter(o => o.kaloupi), agnosta, skyr, ...l.filter(o => !o.kaloupi)].filter(o => o?.grammes.length).map(({ kaloupi: _, ...o }) => o);
}
