// Φανταστικές προμετρήσεις για τα τεστ (ADR-0007): δύο κτίρια Τ1 και Τ2 που δεν υπάρχουν, όλοι οι αριθμοί επινοημένοι. Μία γραμμή για κάθε
// περίπτωση: μετρημένη με παραγγελία, μετρημένη χωρίς, ενδεικτική, λείπει, παραγγελία σε άλλη μονάδα, και σύνολο κτιρίου δίπλα σε ορόφους.
import { createHash } from 'node:crypto';

export const sha = t => createHash('sha256').update(t).digest('hex');
const g = o => ({ orofos: null, monada: 'm³', paraggelia: null, katastasi: 'metrimeni', logos: null, to_dinei: null, kanonas: null, ...o });
const p = (posotita, monada, syskevasia = null, paradoxes = ['fyra']) => ({ posotita, monada, syskevasia, paradoxes });

export const fantastiko = () => structuredClone({
  ekdosi_sximatos: 1,
  paragogi: { ergaleio: 'δοκιμαστικό script', ekdosi: 'Δ1', ora: '2030-02-01T10:00:00Z' },
  montela: [{ arxeio: 'T1.ifc', perigrafi: 'Φανταστικό κτίριο Τ1', sha256: sha('T1') }],
  montela_leipoyn: [],
  ktiria: [{ id: 'T1', onoma: 'Κτίριο Τ1' }, { id: 'T2', onoma: 'Κτίριο Τ2' }],
  orofoi: [{ id: '-1', onoma: 'Υπόγειο' }, { id: '01', onoma: '1ος' }],
  synergeia: [
    { id: 'mpeta', onoma: 'Μπετά', ergasies: [{ id: 'plaka', onoma: 'Πλάκα' }, { id: 'orthia', onoma: 'Κολόνες' }] },
    { id: 'plakas', onoma: 'Πλακάς', ergasies: [{ id: 'dapeda', onoma: 'Δάπεδα' }] },
  ],
  paradoxes: { fyra: { timi: 7, monada: '%', perigrafi: 'φανταστική φύρα', pigi: 'χωρίς πηγή' } },
  grammes: [
    g({ synergeio: 'mpeta', ergasia: 'plaka', ktirio: 'T1', onoma: 'Μπετό πλάκας', kathari: 1234.56, paraggelia: p(1321, 'm³', 'έτοιμο') }),
    g({ synergeio: 'mpeta', ergasia: 'plaka', ktirio: 'T1', orofos: '-1', onoma: 'Μπετό πλάκας', kathari: 1000.5, paraggelia: p(1071, 'm³', 'έτοιμο') }),
    g({ synergeio: 'mpeta', ergasia: 'plaka', ktirio: 'T1', orofos: '01', onoma: 'Μπετό πλάκας', kathari: 234.06, paraggelia: p(250.5, 'm³', 'έτοιμο') }),
    g({ synergeio: 'mpeta', ergasia: 'orthia', ktirio: 'T1', onoma: 'Μπετό σε κολόνες', kathari: 9.5 }),
    g({ synergeio: 'mpeta', ergasia: 'orthia', ktirio: 'T2', onoma: 'Μπετό σε κολόνες', kathari: 8.25, katastasi: 'endeiktiki', logos: 'Φανταστικός λόγος: προσωρινό σχέδιο' }),
    g({ synergeio: 'plakas', ergasia: 'dapeda', ktirio: 'T1', onoma: 'Πλακάκι', monada: 'm²', kathari: 91.5, paraggelia: p(66, 'κουτιά', 'κουτί 1,5 m²') }),
    g({ synergeio: 'plakas', ergasia: 'dapeda', ktirio: 'T1', onoma: 'Κόλλα', monada: 'kg', kathari: null, katastasi: 'leipei', logos: 'Δεν έχει επιλεγεί προϊόν', to_dinei: 'τεχνικό φύλλο' }),
  ],
});
