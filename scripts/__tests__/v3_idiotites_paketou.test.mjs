// ΙΔΙΟΤ-ΔΙΚΤ-01 (ADR-0031): ιδιότητες των στοιχείων συνοδού πακέτου. ΣΥΝΘΕΤΙΚΑ στοιχεία, χωρίς Firebase.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
import { PEDIA_DIKTYON } from './pedia_diktyon.mjs';

const { dilosePaketo, stoixeioPaketou } = await import('../../public/v3/mitroo_paketon.js');
const { morfiMeMonada, pinakasPaketou } = await import('../../public/v3/idiotites_paketou.js');
const { idiotitesDedomena } = await import('../../public/v3/idiotites_dedomena.js');
const { OMADES_DIKTYON, einaiTexnikiDiktyou, monadaDiktyou, onomaDiktyou } = await import('../../public/v3/onomata_diktyon.js');
const { onomaKlasis, onomataPinaka } = await import('../../public/v3/onomata_ifc.js');

const G = n => `1${String(n).padStart(3, '0')}BBBBBBBBBBBBBBBBBB`;
const NB = '\u00a0';
const SOLINAS = {
  gid: G(1), n: 'Σωλήνας Σ1', ifc: 'IfcPipeSegment.RIGIDSEGMENT', typos: 'PVC-U', mat: 'PVC-U',
  idiotites: {
    perigrafi: 'Οριζόντιος κλάδος',
    psets: { PGE_Diktyo: { Diatomi: 'DN100 (Ø110)', D_exoteriki_mm: 110, Klisi: 0.02, Klisi_keimeno: '1:50', Pythmenas_ananti_m: 98.8724, Katastasi: 'Προμελέτη· ελέγχει και υπογράφει μηχανολόγος', Egkrisi: 'Πρόταση, περιμένει απόφαση', Neo_pedio_mm: 12.5, Agnosto: 'κάτι' } },
    qtos: { Qto_PipeSegmentBaseQuantities: { Length: 2.3600000000000003, GrossCrossSectionArea: 0.009503317777 } },
  },
};
const KALODIO = {
  gid: [G(2)], n: 'Καλώδιο Κ1', ifc: 'IfcCableSegment.CABLESEGMENT', typos: '',
  idiotites: { psets: { PGE_Hlektrologika: { Kykloma: 'Κ1', Kalodio: 'NYY 5×10 mm²', Isxys_sxediasmou_W: '25000', Ptosi_tasis_pct: 0.7, Orio_90m_ok: true } } },
};
const XORIS = { gid: G(3), n: 'Κόμβος', typos: '' };
const GYMNO = { gid: G(4) };

/** Φορτωτής ορόφων που μετρά τι του ζητήθηκε. */
function dedomena() {
  const zitiseis = [];
  const stoixeia = { [G(9)]: { klasi: 'IfcWall', onoma: 'Τ9', psets: {}, qtos: {} } };
  return { zitiseis, api: idiotitesDedomena({ index: async () => { zitiseis.push('index'); return { orofoi: [{ id: '1', sha256: 'a' }, { id: '2', sha256: 'b' }] }; }, orofos: async id => { zitiseis.push(id); return id === '2' ? { stoixeia } : { stoixeia: {} }; } }) };
}
const kartes = f => Object.fromEntries(onomataPinaka(pinakasPaketou(f)).map(o => [o.titlosOmadas, o]));
const times = o => Object.fromEntries(o.grammes.map(g => [g.onoma, g.keimeno]));

test('στοιχείο συνοδού πακέτου: η κάρτα απαντά χωρίς καμία λήψη, και όταν δεν έχει ιδιότητες', async () => {
  dilosePaketo('hm', [SOLINAS, KALODIO, XORIS, GYMNO]);
  const { api, zitiseis } = dedomena();
  for (const n of [1, 2, 3]) { const r = await api.pinakas(G(n)); assert.deepEqual([r.ok, r.orofos, r.gid], [true, 'hm', G(n)]); }
  assert.deepEqual(await api.pinakas(G(4)), { ok: false, minyma: 'το στοιχείο δεν έχει ιδιότητες IFC' });
  const e = await api.epipedes(G(1));
  assert.ok(e.idiotites.some(([k, v]) => k === 'PGE_Diktyo.Klisi_keimeno' && v === '1:50') && e.idiotites.some(([k]) => k === 'Κατάσταση'));
  assert.deepEqual(zitiseis, []);
});

test('στοιχείο κτιρίου: όπως πριν, από τα δεδομένα ορόφου', async () => {
  const { api, zitiseis } = dedomena();
  assert.equal((await api.pinakas(G(9))).orofos, '2');
  assert.ok(zitiseis.includes('1') && zitiseis.includes('2'));
  assert.equal((await api.pinakas(G(9), '1')).ok, false);
});

test('νέα φόρτωση του ίδιου πακέτου αντικαθιστά την παλιά', () => {
  dilosePaketo('neo', [{ gid: G(20) }]);
  assert.equal(stoixeioPaketou(G(20)).paketo, 'neo');
  dilosePaketo('neo', [{ gid: G(21) }]);
  assert.equal(stoixeioPaketou(G(20)), null);
  assert.equal(stoixeioPaketou(G(21)).paketo, 'neo');
  dilosePaketo('neo', null);
  assert.equal(stoixeioPaketou(G(21)), null);
});

test('σωλήνας: κατάσταση και έγκριση πρώτες, ελληνικά ονόματα, μονάδες, ολόκληρες τιμές', () => {
  const k = kartes(SOLINAS);
  assert.deepEqual(k['Βασικά'].grammes.map(g => g.onoma), ['Κατάσταση', 'Έγκριση', 'Κλάση IFC', 'Όνομα', 'Τύπος', 'Περιγραφή']);
  assert.equal(times(k['Βασικά'])['Έγκριση'], 'Πρόταση, περιμένει απόφαση');
  assert.equal(k['Βασικά'].grammes[0].titlos, 'PGE_Diktyo.Katastasi');
  assert.deepEqual(times(k.PGE_Diktyo), {
    Agnosto: 'κάτι', 'Εξωτερική διάμετρος': `110${NB}χιλ.`, 'Διατομή': 'DN100 (Ø110)', 'Κλίση, ποσοστό': `2${NB}%`, 'Κλίση': '1:50', Neo_pedio_mm: `12,5${NB}χιλ.`, 'Πυθμένας ανάντη': `98,872${NB}μ.`,
  });
  assert.deepEqual(times(k.Qto_PipeSegmentBaseQuantities), { 'Μικτό εμβαδό διατομής': `0,0095${NB}μ²`, 'Μήκος': `2,36${NB}μ.` });
  assert.deepEqual([k.PGE_Diktyo.onoma, k.Qto_PipeSegmentBaseQuantities.onoma], ['Δίκτυο · PGE_Diktyo', 'Σωλήνες · Qto_PipeSegmentBaseQuantities']);
  assert.ok(Object.values(k).every(o => o.anoixti));
  assert.equal(k.PGE_Diktyo.grammes.find(g => g.onoma === 'Κλίση').titlos, 'PGE_Diktyo · Klisi_keimeno');
});

test('καλώδιο: κύκλωμα, διατομή καλωδίου, ισχύς γραμμένη ως κείμενο, πτώση τάσης, λογική τιμή', () => {
  assert.deepEqual(times(kartes(KALODIO).PGE_Hlektrologika), {
    'Ισχύς σχεδιασμού': `25000${NB}W`, 'Καλώδιο': 'NYY 5×10 mm²', 'Κύκλωμα': 'Κ1', 'Μέσα στο όριο των 90 μ.': 'Ναι', 'Πτώση τάσης': `0,7${NB}%`,
  });
});

test('ρευματοδότης: κωδικός, διαφορικός διακόπτης, παρατήρηση, πάχος τοίχου με τη μονάδα στην τιμή', () => {
  const f = { gid: G(8), n: 'Ρ1', idiotites: { psets: { PGE_Hlektrologika: { Kodikos: 'Ρ1', Diaforikos: '4P 40 A 30 mA τύπος A', Paratirisi: 'σε γυψοσανίδα', Pachos_toixou_m: 0.1 } } } };
  assert.deepEqual(times(kartes(f).PGE_Hlektrologika), { 'Διαφορικός διακόπτης': '4P 40 A 30 mA τύπος A', 'Κωδικός': 'Ρ1', 'Παρατήρηση': 'σε γυψοσανίδα', 'Πάχος τοίχου': `0,1${NB}μ.` });
});

test('σωλήνας μέσα σε αποθήκη: ποια αποθήκη και πόσο ύψος μένει από κάτω', () => {
  const f = { gid: G(8), n: 'Σ1', idiotites: { psets: { PGE_Diktyo: { Apothiki: 'Α1', Ypsos_kato_apo_solina_m: 2.415 } } } };
  assert.deepEqual(times(kartes(f).PGE_Diktyo), { 'Αποθήκη': 'Α1', 'Ύψος κάτω από τον σωλήνα': `2,415${NB}μ.` });
});

test('ύδρευση: σωλήνας με μόνωση, συλλέκτης και θερμοσίφωνας, με τη μονάδα στην τιμή', () => {
  const f = { gid: G(9), n: 'Υ1', idiotites: { psets: { PGE_Diktyo: { Ypsos_apo_dapedo_m: 0.55, Exypiretei_kai: 'Χ2', Monosi_mm: 9, D_me_monosi_mm: 34, Metrites: 3, Exodoi: 6, Diametros_m: 0.45, Ekroi_asfalistikis: 'σε σιφώνι' } } } };
  assert.deepEqual(times(kartes(f).PGE_Diktyo), { 'Ύψος από το δάπεδο': `0,55${NB}μ.`, 'Εξυπηρετεί και': 'Χ2', 'Πάχος μόνωσης': `9${NB}χιλ.`, 'Διάμετρος με τη μόνωση': `34${NB}χιλ.`,
    'Μετρητές': '3', 'Έξοδοι συλλέκτη': '6', 'Διάμετρος': `0,45${NB}μ.`, 'Εκροή ασφαλιστικής βαλβίδας': 'σε σιφώνι' });
});

test('ενδοδαπέδια: φύλλο, βήμα, θερμοκρασίες, παροχή και πτώση πίεσης, με τη μονάδα στην τιμή', () => {
  const f = { gid: G(8), n: 'Κ1', idiotites: { psets: { PGE_Diktyo: { Fyllo: 'Θ-1', Vima_cm: 15, Thermokrasia_prosagogis_C: 35, Thermokrasia_epistrofis_C: 29.5, Thermokrasia_dapedou_C: 26, Paroxi_l_min: 1.8, Ptosi_piesis_kPa: 12.4 } } } };
  assert.deepEqual(times(kartes(f).PGE_Diktyo), { 'Φύλλο': 'Θ-1', 'Βήμα': `15${NB}εκ.`, 'Θερμοκρασία προσαγωγής': `35${NB}°C`, 'Θερμοκρασία επιστροφής': `29,5${NB}°C`, 'Θερμοκρασία δαπέδου': `26${NB}°C`,
    'Παροχή': `1,8${NB}l/min`, 'Πτώση πίεσης': `12,4${NB}kPa` });
  assert.deepEqual(monadaDiktyou('Paroxi_l_h'), ['l/h', 1]);
});

test('κάθε πεδίο που γράφουν τα δίκτυα έχει ελληνικό όνομα', () => {
  const xoris = Object.entries(PEDIA_DIKTYON).flatMap(([o, l]) => l.filter(k => !einaiTexnikiDiktyou(o, k) && !/[Α-Ωα-ω]/.test(onomaDiktyou(o, k) ?? '')).map(k => `${o}.${k}`));
  assert.deepEqual(xoris, [], 'λείπει ετικέτα στο onomata_diktyon.js');
  assert.deepEqual(Object.keys(PEDIA_DIKTYON).filter(o => !Object.hasOwn(OMADES_DIKTYON, o)), []);
});

test('τεχνικά πεδία: κρυμμένα, και φαίνονται όταν ζητηθούν', () => {
  const f = { gid: G(5), n: 'Φ1', idiotites: { psets: { PGE_Typos: { cct: 3000 }, PGE_Strosi: { Etiketa: 'Α: 1 μ²', Paxos_m: 0.1 } } } };
  assert.deepEqual(Object.keys(kartes(f)), ['Βασικά', 'PGE_Strosi']);
  assert.deepEqual(times(kartes(f).PGE_Strosi), { 'Πάχος': `0,1${NB}μ.` });
  assert.deepEqual(onomataPinaka(pinakasPaketou(f), { texnika: true }).map(o => o.grammes.length), [1, 2, 1]);
});

test('έλεγχος κλίσης υπό όρο: ονόματα, ποσοστό, και το GlobalId άλλου στοιχείου κρυμμένο', () => {
  const f = { gid: G(6), n: 'Σ1', idiotites: { psets: { PGE_Diktyo: { Klisi_yp_oro_ok: true, Paroxi_pros_pliri: 0.47, Apaiteitai_7_5_1: 'εφεδρεία', Feron_toixio: 'Τ1', Feron_toixio_GlobalId: G(7) } } } };
  assert.deepEqual(times(kartes(f).PGE_Diktyo), { 'Απαίτηση §7.5.1': 'εφεδρεία', 'Ο όρος της κλίσης καλύπτεται': 'Ναι', 'Παροχή προς πλήρη': `47${NB}%`, 'Φέρον τοιχίο': 'Τ1' });
});

test('τιμές με μονάδα: στρογγύλεμα, μικροί αριθμοί, κείμενο, κενό', () => {
  for (const [v, m, s, t] of [[1.23456, 'μ.', 1, `1,235${NB}μ.`], [0.0095033, 'μ²', 1, `0,0095${NB}μ²`], [0, 'μ.', 1, `0${NB}μ.`], [-0, 'μ.', 1, `0${NB}μ.`],
    [0.0012345, 'μ.', 1, `0,00123${NB}μ.`], [0.0000312, 'l/s', 1, `0,0000312${NB}l/s`], [-0.0000004, 'μ.', 1, `−0,0000004${NB}μ.`], [0.00002, '%', 100, `0,002${NB}%`], [25000, 'W', 1, `25000${NB}W`], [-3.15, 'μ.', 1, `−3,15${NB}μ.`], [0.811, '%', 100, `81,1${NB}%`],
    [45, '°', 1, '45°'], ['16', 'A', 1, `16${NB}A`], ['θέση 3', 'μ.', 1, 'θέση 3'], ['16', '', 1, '16'], [null, 'μ.', 1, '—'], [true, 'μ.', 1, 'Ναι']]) assert.equal(morfiMeMonada(v, m, s), t);
});

test('μονάδα από την κατάληξη: το mm² δεν διαβάζεται ως m² ή mm', () => {
  assert.deepEqual(['Anoigma_min_mm2', 'Neo_m2', 'Neo_mm', 'Paroxi_antlias_l_s', 'Neo'].map(k => monadaDiktyou(k)[0]), ['χιλ²', 'μ²', 'χιλ.', 'l/s', '']);
});

test('ονόματα κλάσεων δικτύου και εκσκαφών', () => {
  assert.deepEqual(['IfcPipeSegment.RIGIDSEGMENT', 'IfcCableCarrierSegment.CONDUITSEGMENT', 'IfcDistributionChamberElement.INSPECTIONCHAMBER', 'IfcEarthworksCut.TRENCH', 'IfcCableSegment.CABLESEGMENT'].map(k => onomaKlasis(k)),
    ['Σωλήνας', 'Όδευση καλωδίων · Σωλήνας', 'Φρεάτιο · Επίσκεψης', 'Εκσκαφή · Χαντάκι', 'Καλώδιο']);
});
