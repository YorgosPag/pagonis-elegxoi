// ΣΥΓ-03 (#357): πίνακας ιδιοτήτων IFC, αναζήτηση κατά ιδιότητα, αποθηκευμένες επιλογές — πάνω στη μορφή του ΣΥΓ-Δ
// (pagonis-bim #53, dedomena_3d_orofos.schema.json). ΣΥΝΘΕΤΙΚΑ δεδομένα (Κ-099: κανένα χειροποίητο αρχείο στη σελίδα).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as diataxi from '../../public/v3/diataxi.js';
import {
  KLEIDI_EPILOGON, TELESTES, anazitisi, apotelesmataEpilogis, arithmos, bcfSelection, diathesimesIdiotites, diavaseEpiloges, egkyriEpilogi,
  egkyrosKanonas, elegxosOrofou, idiotitesEpipedes, morfiTimis, neesEpiloges, pinakasIdiotiton, stoixeiaApoGid, tairiazeiKanonas,
  timiDiadromis, vresStoixeio,
} from '../../public/v3/idiotites_ifc.js';

const G = n => `0${String(n).padStart(3, '0')}AAAAAAAAAAAAAAAAAA`;   // συνθετικό GlobalId 22 χαρακτήρων
const MD5 = 'e8510cf96be225d93f50f5f594f2a721', SHA = 'a'.repeat(64);
const stoixeio = (klasi, onoma, psets = {}, qtos = {}, alla = {}) => ({ klasi, onoma, typos: null, psets, qtos, eggrafa: [], ...alla });
const OROFOS_5 = {
  ekdosi_sxhmatos: 1, pigi_ifc_md5: MD5, orofos: { id: '5', onoma: '5ΟΣ', perigrafi: null, global_id: null, stathmi_m: 15.3 },
  stoixeia: {
    [G(1)]: stoixeio('IfcWall', 'ΤΟΙΧΟΣ-Ε-25', { Pset_WallCommon: { IsExternal: true, LoadBearing: false, FireRating: 'EI 60' } },
      { Qto_WallBaseQuantities: { Width: 0.25, Length: 4.2 } },
      { typos: 'STANDARD', taxinomisi: [{ systima: 'Uniclass', ekdosi: null, kodikos: 'Ss_25_10', titlos: 'Τοίχοι' }],
        posotites: { Qto_WallBaseQuantities: { NetVolume: { timi: 2.835, monada: 'm3', pigi: 'ypologismos', methodos: 'mesh' } } } }),
    [G(2)]: stoixeio('IfcWall', 'ΤΟΙΧΟΣ-Ε-10', { Pset_WallCommon: { IsExternal: false, LoadBearing: false } }, { Qto_WallBaseQuantities: { Width: 0.1 } }),
    [G(3)]: stoixeio('IfcColumn', 'ΚΟΛΩΝΑ Κ1', { Pset_ColumnCommon: { LoadBearing: true, Reference: 'Κ1' } }, {}),
    [G(4)]: stoixeio('IfcSpace', 'Σαλόνι', { Pset_SpaceCommon: { Reference: 'K-QQ-5.02', Tags: ['α', 'β'] } }, { Qto_SpaceBaseQuantities: { NetFloorArea: 31.5 } }),
  },
};
const OROFOS_6 = {
  ekdosi_sxhmatos: 1, pigi_ifc_md5: MD5, orofos: { id: '6', onoma: '6ΟΣ', perigrafi: null, global_id: null, stathmi_m: 18.4 },
  stoixeia: { [G(9)]: stoixeio('IfcWall', 'ΤΟΙΧΟΣ-Ε-25', { Pset_WallCommon: { IsExternal: true } }, { Qto_WallBaseQuantities: { Width: 0.25 } }) },
};
const DED = { 5: OROFOS_5, 6: OROFOS_6 };
const INDEX = { pigi_ifc: { md5: MD5 }, orofoi: [{ id: '5', sha256: SHA }, { id: '6', sha256: 'b'.repeat(64) }] };

test('index.js: εξάγει το idiotitesIfc (μία γραμμή, κοινό module)', () => {
  const idx = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(idx, /export \* as idiotitesIfc from '\.\/idiotites_ifc\.js';/);
});

test('έλεγχος ορόφου: έκδοση σχήματος, md5 του IFC, όροφος στο index, sha256', () => {
  assert.deepEqual(elegxosOrofou(OROFOS_5, INDEX, SHA), { ok: true });
  assert.deepEqual(elegxosOrofou(OROFOS_5), { ok: true });
  assert.equal(elegxosOrofou(null).ok, false);
  assert.match(elegxosOrofou({ ...OROFOS_5, ekdosi_sxhmatos: 2 }).sfalma, /έκδοση σχήματος 2/);
  assert.match(elegxosOrofou({ ...OROFOS_5, stoixeia: [] }).sfalma, /stoixeia/);
  assert.match(elegxosOrofou({ ...OROFOS_5, orofos: {} }).sfalma, /όροφος/);
  assert.match(elegxosOrofou({ ...OROFOS_5, pigi_ifc_md5: 'f'.repeat(32) }, INDEX).sfalma, /άλλο IFC/);
  assert.match(elegxosOrofou({ ...OROFOS_5, orofos: { id: '7' } }, INDEX).sfalma, /δεν είναι στο index/);
  assert.match(elegxosOrofou(OROFOS_5, INDEX, 'c'.repeat(64)).sfalma, /sha256/);
  assert.match(elegxosOrofou(OROFOS_5, INDEX, 'ΧΧΧ').sfalma, /sha256/);
});

test('vresStoixeio: σε όποιον όροφο· άκυρο / άγνωστο GlobalId → null· Map, αντικείμενο ή λίστα', () => {
  assert.equal(vresStoixeio(DED, G(9)).orofos, '6');
  assert.equal(vresStoixeio(new Map([['5', OROFOS_5]]), G(3)).stoixeio.onoma, 'ΚΟΛΩΝΑ Κ1');
  assert.equal(vresStoixeio([OROFOS_5, OROFOS_6], G(9)).orofos, '6');
  assert.equal(vresStoixeio(DED, 'όχι-gid'), null);
  assert.equal(vresStoixeio(DED, G(99)), null);
});

test('morfiTimis: λογική, αριθμός με κόμμα, λίστα, κενό, ποσότητα με μονάδα', () => {
  assert.equal(morfiTimis(true), 'Ναι');
  assert.equal(morfiTimis(false), 'Όχι');
  assert.equal(morfiTimis(0.25), '0,25');
  assert.equal(morfiTimis(2.83549), '2,8355');
  assert.equal(morfiTimis(-1.5), '−1,5');
  assert.equal(morfiTimis(3), '3');
  assert.equal(morfiTimis(null), '—');
  assert.equal(morfiTimis(''), '—');
  assert.equal(morfiTimis([]), '—');
  assert.equal(morfiTimis(['α', 2.5]), 'α, 2,5');
  assert.equal(morfiTimis({ timi: 31.5, monada: 'm2' }), '31,5 m²');
  assert.equal(morfiTimis({ timi: 4, monada: '' }), '4');
  assert.equal(morfiTimis({ a: 1 }), '{"a":1}');
});

test('πίνακας ιδιοτήτων: Βασικά (+ ταξινόμηση) → Pset → Qto → ποσότητες, αλφαβητικά, μόνο η πρώτη ανοιχτή', () => {
  const p = pinakasIdiotiton(OROFOS_5.stoixeia[G(1)]);
  assert.deepEqual(p.map(o => [o.eidos, o.onoma, o.anoixti]), [
    ['vasika', 'Βασικά', true], ['pset', 'Pset_WallCommon', false], ['qto', 'Qto_WallBaseQuantities', false], ['posotites', 'Qto_WallBaseQuantities', false],
  ]);
  assert.deepEqual(p[0].grammes.map(g => [g.onoma, g.keimeno]), [['Κλάση IFC', 'IfcWall'], ['Όνομα', 'ΤΟΙΧΟΣ-Ε-25'], ['Τύπος', 'STANDARD'], ['Ταξινόμηση (Uniclass)', 'Ss_25_10 · Τοίχοι']]);
  assert.deepEqual(p[1].grammes.map(g => [g.kleidi, g.keimeno]), [['Pset_WallCommon.FireRating', 'EI 60'], ['Pset_WallCommon.IsExternal', 'Ναι'], ['Pset_WallCommon.LoadBearing', 'Όχι']]);
  assert.deepEqual(p[2].grammes.map(g => g.onoma), ['Length', 'Width']);
  assert.equal(p[3].grammes[0].keimeno, '2,835 m³');
  assert.equal(p[1].grammes[1].timi, true, 'η αρχική τιμή μένει για την αναζήτηση');
  assert.deepEqual(pinakasIdiotiton(null), []);
  assert.deepEqual(pinakasIdiotiton({ klasi: 'IfcSlab', psets: { Άδειο: {} } }).map(o => o.onoma), ['Βασικά'], 'άδεια ομάδα δεν φαίνεται');
});

test('επίπεδες ιδιότητες: δένουν με το διαταξη.omadesIdiotiton (ομάδα ανά Pset) και το φίλτρο του πάνελ', () => {
  const e = idiotitesEpipedes(OROFOS_5.stoixeia[G(4)]);
  assert.deepEqual(e[0], ['Κλάση IFC', 'IfcSpace']);
  assert.ok(e.some(([k, v]) => k === 'Pset_SpaceCommon.Tags' && v === 'α, β'));
  const om = diataxi.omadesIdiotiton(e.map(([k]) => k));
  assert.ok(om.some(o => o.onoma === 'Pset_SpaceCommon' && o.deiktes.length === 2));
  assert.ok(diataxi.tairiazei('Pset_SpaceCommon.Reference', 'K-QQ-5.02', 'reference k-qq'));
});

test('timiDiadromis: βασικά, Pset, Qto, ποσότητες (αριθμητική τιμή), ομάδα ως την ΠΡΩΤΗ τελεία, λείπει = undefined', () => {
  const s = OROFOS_5.stoixeia[G(1)];
  assert.equal(timiDiadromis(s, 'klasi'), 'IfcWall');
  assert.equal(timiDiadromis(s, 'Pset_WallCommon.IsExternal'), true);
  assert.equal(timiDiadromis(s, 'Qto_WallBaseQuantities.Width'), 0.25);
  assert.equal(timiDiadromis(s, 'Qto_WallBaseQuantities.NetVolume'), 2.835);
  assert.equal(timiDiadromis({ psets: { P: { 'a.b': 1 } } }, 'P.a.b'), 1);
  for (const d of ['', 'Pset_WallCommon', '.IsExternal', 'Pset_WallCommon.', 'Pset_WallCommon.Άγνωστη', 'Άγνωστο.X']) assert.equal(timiDiadromis(s, d), undefined, d);
  assert.equal(timiDiadromis(null, 'klasi'), undefined);
});

test('arithmos / egkyrosKanonas: κόμμα, μείον, άκυροι τελεστές και αριθμητικοί χωρίς αριθμό', () => {
  assert.equal(arithmos('1,20'), 1.2);
  assert.equal(arithmos(' −3 '), -3);
  assert.equal(arithmos('.5'), 0.5);
  assert.equal(arithmos('1e3'), 1000);
  assert.equal(arithmos('12α'), null);
  assert.equal(arithmos(''), null);
  assert.equal(arithmos(Infinity), null);
  assert.equal(TELESTES.length, 10);
  assert.deepEqual(egkyrosKanonas({ idiotita: ' klasi ', telestis: 'isa', timi: ' IfcWall ' }), { idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' });
  assert.deepEqual(egkyrosKanonas({ idiotita: 'x.y', telestis: 'yparxei', timi: 'αγνοείται' }), { idiotita: 'x.y', telestis: 'yparxei', timi: '' });
  assert.equal(egkyrosKanonas({ idiotita: '', telestis: 'isa', timi: 1 }), null);
  assert.equal(egkyrosKanonas({ idiotita: 'x', telestis: 'like', timi: 1 }), null);
  assert.equal(egkyrosKanonas({ idiotita: 'x', telestis: 'megalytero', timi: 'πολύ' }), null);
  assert.equal(egkyrosKanonas({ idiotita: 'x'.repeat(201), telestis: 'isa', timi: 1 }), null);
  assert.equal(egkyrosKanonas(null), null);
});

test('κανόνες: κάθε τελεστής, λογική / αριθμός / κείμενο χωρίς τόνους, λίστα, ιδιότητα που λείπει', () => {
  const t = OROFOS_5.stoixeia[G(1)], k = OROFOS_5.stoixeia[G(3)], x = OROFOS_5.stoixeia[G(4)];
  const T = (s, idiotita, telestis, timi) => tairiazeiKanonas(s, { idiotita, telestis, timi });
  assert.ok(T(t, 'Pset_WallCommon.IsExternal', 'isa', 'ναι'));
  assert.ok(T(t, 'Pset_WallCommon.IsExternal', 'isa', 'TRUE'));
  assert.ok(!T(t, 'Pset_WallCommon.IsExternal', 'isa', 'όχι'));
  assert.ok(T(t, 'Qto_WallBaseQuantities.Width', 'isa', '0,25'));
  assert.ok(!T(t, 'Qto_WallBaseQuantities.Width', 'isa', '0,2501'));
  assert.ok(T(t, 'onoma', 'isa', 'τοίχος-ε-25'), 'χωρίς τόνους / κεφαλαία');
  assert.ok(T(x, 'Pset_SpaceCommon.Tags', 'isa', 'Β'), 'λίστα: κάποιο μέλος');
  assert.ok(T(t, 'Pset_WallCommon.FireRating', 'periexei', 'ei'));
  assert.ok(T(t, 'Pset_WallCommon.FireRating', 'den_periexei', 'REI'));
  assert.ok(!T(t, 'Pset_WallCommon.FireRating', 'den_periexei', '60'));
  assert.ok(T(k, 'Pset_WallCommon.FireRating', 'den_periexei', '60'), 'λείπει → «δεν περιέχει»');
  assert.ok(!T(k, 'Pset_WallCommon.FireRating', 'periexei', ''), 'λείπει → όχι «περιέχει»');
  assert.ok(T(t, 'klasi', 'diaforo', 'IfcColumn'));
  assert.ok(!T(t, 'klasi', 'diaforo', 'ifcwall'));
  assert.ok(T(k, 'Pset_WallCommon.IsExternal', 'diaforo', 'ναι'), 'λείπει → «≠» (Navisworks)');
  assert.ok(T(t, 'Qto_WallBaseQuantities.Width', 'megalytero', '0,2'));
  assert.ok(!T(t, 'Qto_WallBaseQuantities.Width', 'megalytero', '0,25'));
  assert.ok(T(t, 'Qto_WallBaseQuantities.Width', 'megalytero_isa', '0,25'));
  assert.ok(T(t, 'Qto_WallBaseQuantities.Width', 'mikrotero', '0,3'));
  assert.ok(!T(t, 'Qto_WallBaseQuantities.Width', 'mikrotero', '0,25'));
  assert.ok(T(t, 'Qto_WallBaseQuantities.Width', 'mikrotero_isa', '0,25'));
  assert.ok(!T(t, 'Qto_WallBaseQuantities.Width', 'mikrotero_isa', '0,24'));
  assert.ok(T({ psets: { P: { a: '12,5' } } }, 'P.a', 'megalytero', 12), 'κείμενο-αριθμός του IFC');
  assert.ok(!T(t, 'onoma', 'megalytero', 1), 'κείμενο που δεν είναι αριθμός → όχι');
  assert.ok(!T(k, 'Qto_WallBaseQuantities.Width', 'mikrotero', 1), 'λείπει → όχι «<»');
  assert.ok(T(t, 'Pset_WallCommon.FireRating', 'yparxei'));
  assert.ok(!T(k, 'Pset_WallCommon.FireRating', 'yparxei'));
  assert.ok(T(k, 'Pset_WallCommon.FireRating', 'den_yparxei'));
  assert.ok(!T({ psets: { P: { a: null } } }, 'P.a', 'yparxei'), 'null = δεν υπάρχει');
  assert.ok(!T(t, 'klasi', 'xxx', 'IfcWall'), 'άκυρος κανόνας → όχι');
  assert.ok(!tairiazeiKanonas(null, { idiotita: 'klasi', telestis: 'yparxei' }));
});

test('αναζήτηση: ΚΑΙ / Ή, σε όλους τους ορόφους ή σε κάποιους, σταθερή σειρά, χωρίς κανόνα = τίποτα', () => {
  const ext = { idiotita: 'Pset_WallCommon.IsExternal', telestis: 'isa', timi: 'Ναι' };
  assert.deepEqual(anazitisi(DED, { kanones: [ext] }), [{ orofos: '5', gid: G(1) }, { orofos: '6', gid: G(9) }]);
  assert.deepEqual(anazitisi(DED, { kanones: [ext], orofoi: ['6'] }), [{ orofos: '6', gid: G(9) }]);
  const fero = { idiotita: 'Pset_ColumnCommon.LoadBearing', telestis: 'isa', timi: 'ναι' };
  assert.deepEqual(anazitisi(DED, { kanones: [ext, fero] }), [], 'ΚΑΙ');
  assert.deepEqual(anazitisi(DED, { kanones: [ext, fero], syndesmos: 'i' }).map(a => a.gid), [G(1), G(3), G(9)], 'Ή');
  assert.deepEqual(anazitisi(DED, { kanones: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }, { idiotita: 'Qto_WallBaseQuantities.Width', telestis: 'mikrotero', timi: '0,2' }] }), [{ orofos: '5', gid: G(2) }]);
  assert.deepEqual(anazitisi(DED, {}), []);
  assert.deepEqual(anazitisi(DED, { kanones: [{ idiotita: '', telestis: 'yparxei' }] }), [], 'άκυρος κανόνας ≠ «όλα»');
  assert.deepEqual(anazitisi(null, { kanones: [ext] }), []);
});

test('διαθέσιμες ιδιότητες: βασικά πρώτα, μετά αλφαβητικά, με πλήθος και είδος τιμής', () => {
  const d = diathesimesIdiotites(DED);
  assert.deepEqual(d.slice(0, 3).map(x => x.diadromi), ['klasi', 'onoma', 'typos']);
  const pin = Object.fromEntries(d.map(x => [x.diadromi, x]));
  assert.equal(pin.klasi.plithos, 5);
  assert.equal(pin['Pset_WallCommon.IsExternal'].eidos, 'logiki');
  assert.equal(pin['Pset_WallCommon.IsExternal'].plithos, 3);
  assert.equal(pin['Qto_WallBaseQuantities.Width'].eidos, 'arithmos');
  assert.equal(pin['Qto_WallBaseQuantities.NetVolume'].eidos, 'arithmos', 'ποσότητες: η αριθμητική τιμή');
  assert.equal(pin['Pset_WallCommon.FireRating'].eidos, 'keimeno');
  assert.equal(pin['Pset_WallCommon.FireRating'].omada, 'Pset_WallCommon');
  const meta = d.slice(3).map(x => x.diadromi);
  assert.deepEqual(meta, [...meta].sort((a, b) => (a < b ? -1 : 1)));
  assert.deepEqual(diathesimesIdiotites(null), []);
});

test('από GlobalId σε στοιχεία του 3D: gid = λίστα (#46), διπλά μία φορά, χωρίς όροφο σε όλους, όσα λείπουν', () => {
  const FEATS = {
    5: [{ gid: G(1) }, { gid: [G(2), G(3)] }, { gid: 'άλλο' }, {}],
    6: [{ gid: G(9) }],
  };
  const fo = o => FEATS[o] ?? [];
  assert.deepEqual(stoixeiaApoGid(fo, [{ orofos: '5', gid: G(1) }, { orofos: '6', gid: G(9) }]), { stoixeia: [{ orofos: '5', id: 0 }, { orofos: '6', id: 0 }], xoris3d: [] });
  assert.deepEqual(stoixeiaApoGid(fo, [{ orofos: '5', gid: G(2) }, { orofos: '5', gid: G(3) }]).stoixeia, [{ orofos: '5', id: 1 }], 'ένα στοιχείο με δύο GlobalId');
  assert.deepEqual(stoixeiaApoGid(fo, [{ orofos: '5', gid: G(4) }, { orofos: 5, gid: 'άκυρο' }]), { stoixeia: [], xoris3d: [G(4)] });
  assert.deepEqual(stoixeiaApoGid(fo, [G(9)], ['5', '6']).stoixeia, [{ orofos: '6', id: 0 }], 'χωρίς όροφο');
  assert.deepEqual(stoixeiaApoGid(fo, [G(9)]).xoris3d, [G(9)], 'χωρίς όροφο και χωρίς λίστα ορόφων');
  assert.deepEqual(stoixeiaApoGid(fo, [{ orofos: '5', gid: G(1) }, G(1)], ['5', '6']).stoixeia, [{ orofos: '5', id: 0 }], 'ίδιος όροφος δύο φορές → μία');
  assert.deepEqual(stoixeiaApoGid(null, null), { stoixeia: [], xoris3d: [] });
});

test('αποθηκευμένη επιλογή: αναζήτηση (δυναμική) ή σταθερή (GlobalId), όριο ονόματος, άκυροι κανόνες', () => {
  const k = [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }];
  assert.deepEqual(egkyriEpilogi({ onoma: ' Τοίχοι ', eidos: 'anazitisi', kanones: k }), { onoma: 'Τοίχοι', eidos: 'anazitisi', kanones: k, syndesmos: 'kai', imerominia: null });
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'anazitisi', kanones: k, syndesmos: 'i' }).syndesmos, 'i');
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'anazitisi', kanones: [] }), null);
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'anazitisi', kanones: [...k, { idiotita: '', telestis: 'isa' }] }), null, 'όλοι οι κανόνες έγκυροι');
  assert.deepEqual(egkyriEpilogi({ onoma: 'Σ', eidos: 'statheri', gids: [G(3), G(1), G(3), 'άκυρο'] }).gids, [G(1), G(3)]);
  assert.equal(egkyriEpilogi({ onoma: 'Σ', eidos: 'statheri', gids: ['άκυρο'] }), null);
  assert.equal(egkyriEpilogi({ onoma: 'Σ', eidos: 'statheri', gids: Array.from({ length: 5001 }, (_, i) => `${String(i).padStart(22, '0')}`) }), null);
  assert.equal(egkyriEpilogi({ onoma: '', eidos: 'statheri', gids: [G(1)] }), null);
  assert.equal(egkyriEpilogi({ onoma: 'x'.repeat(81), eidos: 'statheri', gids: [G(1)] }), null);
  assert.ok(egkyriEpilogi({ onoma: 'x'.repeat(80), eidos: 'statheri', gids: [G(1)] }));
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'allo' }), null);
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'statheri', gids: [G(1)], imerominia: '2026-12-22T10:00:00Z' }).imerominia, '2026-12-22T10:00:00Z');
  assert.equal(egkyriEpilogi({ onoma: 'x', eidos: 'statheri', gids: [G(1)], imerominia: 'χθες' }).imerominia, null);
  // η αναζήτηση ξανατρέχει πάνω στα τρέχοντα δεδομένα· η σταθερή βρίσκει τον όροφο
  assert.deepEqual(apotelesmataEpilogis({ onoma: 'Τ', eidos: 'anazitisi', kanones: k }, DED).map(a => a.gid), [G(1), G(2), G(9)]);
  assert.deepEqual(apotelesmataEpilogis({ onoma: 'Σ', eidos: 'statheri', gids: [G(9), G(77)] }, DED), [{ orofos: '6', gid: G(9) }, { orofos: null, gid: G(77) }]);
  assert.deepEqual(apotelesmataEpilogis(null, DED), []);
});

test('BCF 3.0 Components/Selection: ifc_guid μοναδικά, ταξινομημένα, μόνο έγκυρα', () => {
  assert.deepEqual(bcfSelection([G(3), { gid: G(1) }, G(3), 'x', null]), [{ ifc_guid: G(1) }, { ifc_guid: G(3) }]);
  assert.deepEqual(bcfSelection(null), []);
});

test('αποθήκη επιλογών: αποθήκευση / αντικατάσταση ίδιου ονόματος / μετονομασία / διαγραφή, ακροατές, αποθήκη που αρνείται', () => {
  const mnimi = new Map(), apothiki = { getItem: k => mnimi.get(k) ?? null, setItem: (k, v) => mnimi.set(k, v) };
  const e = neesEpiloges({ apothiki, tora: () => '2026-12-22T10:00:00.000Z' }), kliseis = [];
  const off = e.on(l => kliseis.push(l.length));
  assert.equal(e.apothikefse({ onoma: 'Τοίχοι', eidos: 'anazitisi', kanones: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }] }).imerominia, '2026-12-22T10:00:00.000Z');
  assert.ok(e.apothikefse({ onoma: 'Άλφα', eidos: 'statheri', gids: [G(1)] }));
  assert.deepEqual(e.lista().map(x => x.onoma), ['Άλφα', 'Τοίχοι'], 'ελληνική αλφαβητική σειρά');
  assert.ok(e.apothikefse({ onoma: 'ΤΟΙΧΟΙ', eidos: 'statheri', gids: [G(2)] }), 'ίδιο όνομα χωρίς τόνους / κεφαλαία = αντικατάσταση');
  assert.equal(e.lista().length, 2);
  assert.equal(e.pare('τοιχοι').eidos, 'statheri');
  assert.equal(e.apothikefse({ onoma: '', eidos: 'statheri', gids: [G(1)] }), null);
  assert.deepEqual(JSON.parse(mnimi.get(KLEIDI_EPILOGON)).map(x => x.onoma), ['Άλφα', 'ΤΟΙΧΟΙ'], 'γράφτηκε στην αποθήκη');
  assert.equal(e.metonomasia('Άλφα', 'ΤΟΙΧΟΙ'), false, 'όνομα που υπάρχει');
  assert.equal(e.metonomasia('Άγνωστο', 'Β'), false);
  assert.ok(e.metonomasia('Άλφα', 'Βήτα'));
  assert.deepEqual(e.lista().map(x => x.onoma), ['Βήτα', 'ΤΟΙΧΟΙ']);
  assert.equal(e.diagrafi('άγνωστο'), false);
  assert.ok(e.diagrafi('βήτα'));
  assert.deepEqual(kliseis, [1, 2, 2, 2, 1]);
  off();
  // αντίγραφα: αλλαγή στη λίστα που επέστρεψε δεν αλλάζει την κατάσταση
  e.lista()[0].gids.push('x'); assert.deepEqual(e.lista()[0].gids, [G(2)]);
  // νέα παρουσία διαβάζει την ίδια αποθήκη· άκυρες εγγραφές πετιούνται
  mnimi.set(KLEIDI_EPILOGON, JSON.stringify([...JSON.parse(mnimi.get(KLEIDI_EPILOGON)), { onoma: 'κακό' }]));
  assert.deepEqual(diavaseEpiloges(apothiki).map(x => x.onoma), ['ΤΟΙΧΟΙ']);
  const e2 = neesEpiloges();
  assert.deepEqual(e2.lista(), []);
  e2.syndeseApothiki(apothiki);
  assert.deepEqual(e2.lista().map(x => x.onoma), ['ΤΟΙΧΟΙ']);
  // αποθήκη που αρνείται (ιδιωτική περιήγηση) / χαλασμένο JSON = κενή, ποτέ σφάλμα
  const arneitai = { getItem() { throw new Error('όχι'); }, setItem() { throw new Error('όχι'); } };
  assert.deepEqual(diavaseEpiloges(arneitai), []);
  const e3 = neesEpiloges({ apothiki: arneitai });
  assert.ok(e3.apothikefse({ onoma: 'Μόνο μνήμη', eidos: 'statheri', gids: [G(1)] }));
  assert.equal(e3.lista().length, 1);
  assert.deepEqual(diavaseEpiloges({ getItem: () => '{χαλασμένο' }), []);
  assert.deepEqual(diavaseEpiloges({ getItem: () => '{"a":1}' }), []);
});
