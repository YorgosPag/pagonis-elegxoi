// Φανταστικά στατικά για τα τεστ (ADR-0007): δύο κτίρια Τ1 και Τ2 που δεν υπάρχουν, όλοι οι αριθμοί επινοημένοι. Μέλη για κάθε περίπτωση:
// κόκκινο από τιμή, κόκκινο μόνο από κωδικό, προσοχή, δεν ελέγχθηκε, τιμή χωρίς όριο, άγνωστα πεδία, βοηθητικό κομμάτι, πλάκα που μοιράζεται στοιχείο.
// Τα sha256 και τα GlobalId φτιάχνονται εδώ, δεν κρατιούνται γραμμένα στο repo (ADR-0003, ADR-0007).
import { createHash } from 'node:crypto';

export const sha = t => createHash('sha256').update(t).digest('hex');
/** Έγκυρο GlobalId με $ και _, που δεν μοιάζει με αληθινό. */
export const gid = n => `2$_${String(n).padStart(19, '0')}`;

const e = (kodikos, timi, orio, katastasi, { monada = 'λόγος', syndyasmos = null, paradoxi = null } = {}) => ({ kodikos, timi, orio, monada, syndyasmos, katastasi, paradoxi });
const kolonas = (nd = 0.41, orio = 0.65) => [e('nd', nd, orio, nd > orio ? 'ektos' : 'entaxei', { syndyasmos: 'Σ:+x' }), e('kampsi', 0.72, 1, 'entaxei', { syndyasmos: 'Σ:-z' }), e('temnousa', 0.18, 1, 'entaxei')];
const dokou = (k = 0.81) => [e('kampsi', k, 1, 'entaxei'), e('temnousa_strepsi', 0.35, 1, 'entaxei')];
const melos = (o, i) => ({
  id: `${o.ktirio}.${o.melos}.${o.stathmi}`, voithitiko: false, diatomi_cm: '40/40', skyrodema: 'C25/30', oplismos: [{ thesi: 'Διαμήκης', keimeno: '4Φ20' }, { thesi: 'Συνδετήρες', keimeno: 'Φ8/10' }],
  minymata: [], katastasi: 'entaxei', logos: null, tairiasma: 'nai', kalypsi: 0.97, global_id: [gid(100 + i)], ...o,
});
const kaneMeli = () => [
  { ktirio: 'T1', melos: 'Κ91', eidos: 'kolona', stathmi: 0, elegxoi: kolonas(0.72), katastasi: 'ektos' },
  { ktirio: 'T1', melos: 'Κ92', eidos: 'kolona', stathmi: 0, elegxoi: kolonas() },
  // κόκκινο μόνο από κωδικό του προγράμματος: όλες οι τιμές μέσα στο όριο
  { ktirio: 'T1', melos: 'Κ93', eidos: 'toixio', stathmi: 0, elegxoi: kolonas(0.31, 0.4), minymata: [{ kodikos: 'E9001', keimeno: 'Φανταστικό λάθος: ο κορμός δεν επαρκεί' }], katastasi: 'ektos' },
  { ktirio: 'T1', melos: 'Κ94', eidos: 'toixio', stathmi: 1, elegxoi: [e('nd', null, 0.4, 'den_elegxthike'), e('kampsi', null, 1, 'den_elegxthike'), e('temnousa', null, 1, 'den_elegxthike')], minymata: [{ kodikos: 'E9002', keimeno: 'Φανταστικό: η διατομή δεν ελέγχεται' }], katastasi: 'den_elegxthike', logos: 'Το πρόγραμμα δεν έλεγξε αυτή τη διατομή' },
  { ktirio: 'T1', melos: 'Κ95', eidos: 'kolona', stathmi: 1, elegxoi: kolonas(), diatomi_cm: null, skyrodema: null, oplismos: [{ thesi: 'Διαμήκης', keimeno: null }], tairiasma: 'meriko', kalypsi: 0.7 },
  { ktirio: 'T1', melos: 'Δ91.1', eidos: 'dokos', stathmi: 0, elegxoi: dokou(), diatomi_cm: '25/60', minymata: [{ kodikos: 'W9001', keimeno: 'Φανταστική προειδοποίηση' }], katastasi: 'prosoxi' },
  { ktirio: 'T1', melos: 'Δ92.1', eidos: 'dokos', stathmi: 1, elegxoi: dokou(1), diatomi_cm: '25/60', tairiasma: 'oxi', kalypsi: 0.2, global_id: [] },
  { ktirio: 'T1', melos: 'Π91', eidos: 'plaka', stathmi: 0, diatomi_cm: 'h 20', elegxoi: [e('temnousa', 0.6, 1, 'entaxei'), e('velos', 26.5, 24, 'ektos', { monada: 'mm' })], katastasi: 'ektos', global_id: [gid(1)] },
  { ktirio: 'T1', melos: 'Π92', eidos: 'plaka', stathmi: 0, diatomi_cm: 'h 20', elegxoi: [e('temnousa', 0.5, 1, 'entaxei'), e('velos_ld', 1.05, 1, 'prosoxi')], katastasi: 'prosoxi', global_id: [gid(1)] },
  { ktirio: 'T1', melos: 'Δ1.1', eidos: 'themeliosi', stathmi: -1, diatomi_cm: '40/80', elegxoi: [e('tasi_edafous', 180, null, 'den_elegxthike', { monada: 'kPa' }), e('fer_ikanotita', 1.4, 1, 'ektos')], katastasi: 'ektos', logos: 'Η τάση εδάφους δεν έχει όριο', tairiasma: 'oxi', kalypsi: null, global_id: [] },
  { ktirio: 'T1', melos: 'Δ1.2', eidos: 'themeliosi', stathmi: -1, voithitiko: true, diatomi_cm: '40/80', elegxoi: [e('tasi_edafous', null, null, 'den_elegxthike', { monada: 'kPa' }), e('fer_ikanotita', 1.2, 1, 'ektos')], katastasi: 'ektos', logos: 'Η τάση εδάφους δεν διαβάστηκε', tairiasma: 'oxi', kalypsi: null, global_id: [] },
  { ktirio: 'T2', melos: 'Κ91', eidos: 'kolona', stathmi: 0, elegxoi: kolonas() },
  { ktirio: 'T2', melos: 'Δ91.1', eidos: 'dokos', stathmi: 0, elegxoi: dokou(), diatomi_cm: '25/50' },
].map(melos);

const ktirio = (onoma, lysi) => ({
  ktirio: onoma,
  lysi: { onoma: lysi, programma: 'Φανταστικό', ekdosi_programmatos: null, epilythike: '2030-02-01T10:00:00Z', pigi_oras: 'ora_arxeiou', tek_sha256: sha(`${onoma} λύση`), apotelesmata_sha256: sha(`${onoma} αποτελέσματα`) },
  montelo: { arxeio: `${onoma}.ifc`, sha256: sha(`${onoma} μοντέλο`) },
  stathmes: [{ stathmi: -1, onoma: 'Θεμελίωση', z_kato_m: -1, z_ano_m: 0 }, { stathmi: 0, onoma: 'Ισόγειο', z_kato_m: 0, z_ano_m: 3 }, { stathmi: 1, onoma: '1ος όροφος', z_kato_m: 3, z_ano_m: 6 }],
});
const p = (timi, monada, pigi) => ({ timi, monada, pigi });

/** Ένα καινούριο, έγκυρο αρχείο κάθε φορά· το τεστ το χαλάει όπως θέλει. */
export const fantastiko = () => ({
  ekdosi_sximatos: 1,
  paragogi: { ergaleio: 'φανταστικό εργαλείο', ekdosi: '0.0.0', ora: '2030-02-01T10:05:00Z' },
  parametroi: {
    kalypsi_nai: p(0.9, 'λόγος', 'χωρίς πηγή'), kalypsi_min: p(0.5, 'λόγος', 'χωρίς πηγή'), kodikoi_xoris_elegxo: p(['E9002'], 'κωδικοί', 'μήνυμα του προγράμματος'),
    nd_kolona: p(0.65, 'λόγος', 'φανταστική διάταξη'), klaseis: p({ kolona: ['IfcColumn'] }, 'κλάσεις IFC', 'χωρίς πηγή'),
  },
  paradoxes: { edafos: 'Προσωρινά στοιχεία εδάφους, χωρίς γεωτεχνική μελέτη' },
  ktiria: [ktirio('T1', 'L1'), ktirio('T2', 'L2')],
  meli: kaneMeli(),
});
/** Το σύνολο PGE_Statika ενός στοιχείου, όπως το γράφει το IFC (ADR-0041). */
export const psetStatika = (alla = {}) => ({
  Melos: 'Κ92', Eidos: 'Κολόνα', Diatomi_cm: '40/40', Oplismos: 'Διαμήκης 4Φ20 | Συνδετήρες Φ8/10', Katastasi: 'πράσινο', Vathmos: 0.64, Elegxos: 'διάτμηση', Lysi: 'L1.tek 0a0a0a0a', ...alla,
});
/** Από ποιο IFC βγήκε το 3D (pigi.ktiria), ίδιο με των στατικών. */
export const KTIRIA_3D = ['T1', 'T2'].map(k => ({ ktirio: k, arxeio: `${k}.ifc`, sha256: sha(`${k} μοντέλο`) }));
