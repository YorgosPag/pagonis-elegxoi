// Φανταστικά υλικά για το φανταστικό μοντέλο της «3D Κατασκευής» (kataskevi_fantastika.mjs).
import { createHash } from 'node:crypto';
import { SXIMA } from '../../public/ylika_sxima.js';
import { GID } from './kataskevi_fantastika.mjs';

export const sha = k => createHash('sha256').update(k).digest('hex');
const g = (synergeio, ergasia, yliko, onoma, alla = {}) => ({
  id: `${synergeio}/${ergasia}/${yliko}/T2/00`, synergeio, ergasia, yliko, onoma, ktirio: 'T2', orofos: '00', monada: 'τεμ.', kathari: 10, paraggelia: null,
  katastasi: 'metrimeni', logos: null, to_dinei: null, kanonas: 'Μέτρημα δοκιμής.', pigi: 'πηγή δοκιμής', stoixeia: [], xrisi: 'analosimo', ...alla,
});
export const GRAMMES = [
  g('xtistis', 'toixos', 'touvlo', 'Τούβλο δοκιμής', { kathari: 1467, paraggelia: { posotita: 1541, monada: 'τεμ.', syskevasia: 'σε παλέτες', fyra_pct: 5, paradoxes: ['fyra'] }, stoixeia: [{ m: 'B', g: ['3'.repeat(22)] }] }),
  g('xtistis', 'toixos', 'kolla', 'Κόλλα', { monada: 'kg', kathari: null, katastasi: 'leipei', logos: 'Δεν γράφει κατανάλωση.', to_dinei: 'το τεχνικό φύλλο' }),
  g('xtistis', 'senaz', 'mpeto', 'Μπετό σενάζ', { monada: 'm³', kathari: 0.714, katastasi: 'endeiktiki', logos: 'Παραδοχή χωρίς πηγή.' }),
  g('kaloupatzis', 'kolones', 'panel', 'Πάνελ', { monada: 'm²', kathari: 8, xrisi: 'epanaxrisimopoieitai', stoixeia: [{ m: 'kal_T2_0', g: [GID('kal_T2_0', 0), GID('kal_T2_0', 1)] }] }),
  g('kaloupatzis', 'kolones', 'lataki', 'Λατάκι', { ekdoxi: 'lataki' }),
  g('kaloupatzis', 'kolones', 'pontidi', 'Μεταλλικό στήριγμα', { ekdoxi: 'metallika' }),
];
/** Οι ίδιες γραμμές στον πάνω όροφο: τούβλα με άλλη ποσότητα, κόλλα που εδώ μετρήθηκε, μπετό που λείπει, πάνελ μία φορά. */
export const GRAMMES_PANO = [
  { ...GRAMMES[0], kathari: 533, paraggelia: { ...GRAMMES[0].paraggelia, posotita: 560 }, stoixeia: [] },
  { ...GRAMMES[1], kathari: 40, katastasi: 'metrimeni', logos: null, to_dinei: null, paraggelia: { posotita: 2, monada: 'σακιά', syskevasia: '25 kg', fyra_pct: 0 } },
  { ...GRAMMES[2], kathari: null, monada: undefined, katastasi: 'leipei', logos: 'Δεν σχεδιάστηκε ακόμη.' },
  { ...GRAMMES[3], kathari: 4.5, stoixeia: [] }, { ...GRAMMES[4], kathari: 6 },
].map(x => ({ ...x, id: x.id.replace(/00$/, '01'), orofos: '01' }));
/** Ό,τι δίνει το arxeiaYlikonDokimis, και με αρχείο για τον 1ο. Ο 2ος του μοντέλου δεν έχει υλικά. */
export function arxeiaDyoOrofon() {
  const pano = JSON.stringify({ sxima: SXIMA, grammes: GRAMMES_PANO }), vasi = arxeiaYlikonDokimis(), index = JSON.parse(vasi['ylika_index.json']);
  index.orofoi['02'] = { onoma: '2ος', id3d: '2' };
  index.arxeia.push({ ktirio: 'T2', orofos: '01', arxeio: 'ylika_T2_01.json', sha256: sha(pano) });
  return { ...vasi, 'ylika_index.json': JSON.stringify(index), 'ylika_T2_01.json': pano };
}
/** { 'ylika_index.json': κείμενο, 'ylika_T2_00.json': κείμενο } */
export function arxeiaYlikonDokimis(grammes = GRAMMES, alla = {}) {
  const orofou = JSON.stringify({ sxima: SXIMA, grammes });
  const { orofos: _, stoixeia: __, ...synolo } = { ...GRAMMES[0], id: 'xtistis/toixos/touvlo/T2', kathari: 2934, paraggelia: { posotita: 3081, monada: 'τεμ.', fyra_pct: 5 } };
  const index = {
    sxima: SXIMA, montela: [{ id: 'B', arxeio: 'T2.ifc', sha256: 'a'.repeat(64) }], ktiria: { T1: 'Κτίριο T1', T2: 'Κτίριο T2' },
    orofoi: { SYN: { onoma: 'Χωρίς όροφο', id3d: null }, '01': { onoma: '1ος', id3d: '1' }, '00': { onoma: 'Ισόγειο', id3d: '0' } },
    synergeia: [
      { id: 'xtistis', onoma: 'Χτίστης', seira: 2, ergasies: [{ id: 'toixos', onoma: 'Τοίχοι' }, { id: 'senaz', onoma: 'Σενάζ' }] },
      { id: 'kaloupatzis', onoma: 'Καλουπατζής', seira: 1, ergasies: [{ id: 'kolones', onoma: 'Κολόνες' }] },
    ],
    paradoxes: { fyra: { timi: 5, monada: '%', perigrafi: 'φύρα τούβλων', pigi: 'χωρίς πηγή' } },
    synola: [synolo], arxeia: [{ ktirio: 'T2', orofos: '00', arxeio: 'ylika_T2_00.json', sha256: sha(orofou) }], ...alla,
  };
  return { 'ylika_index.json': JSON.stringify(index), 'ylika_T2_00.json': orofou };
}
