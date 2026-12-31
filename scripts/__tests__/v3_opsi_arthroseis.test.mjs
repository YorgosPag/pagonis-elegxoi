// Εισιτήριο 513, βήμα 5: κατάσταση αρθρώσεων (φύλλα, ρολά, έπιπλα, ανελκυστήρας) στις αποθηκευμένες όψεις και στο BCF.
// Συνθετικά δεδομένα (ADR-0007). Το πεδίο `arthroseis` είναι δικό μας προαιρετικό· ο πυρήνας του BCF 3.0 δεν αλλάζει.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { egkyriOpsi, kathariArthroseis, logosAkyrisOpsis, opsiSeKeimeno, opsiApoKeimeno, ORIO_ARTHROSEON } from '../../public/v3/logiki.js';
import { viewpointXml, themaDiorthosis, egkyroThema3d } from '../../public/v3/themata_bcf.js';
import { opsiApoViewpoint, diavaseXml } from '../../public/v3/bcf_eisagogi.js';
import { opseis } from '../../public/v3/opseis.js';

const G1 = '2aBcDeFgHiJkLmNoPq$T_3', G2 = '0aBcDeFgHiJkLmNoPq_RsT', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GV = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const opsi = (extra = {}) => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: false, ypsos: null, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: null, apostasi_stoxou: 12,
  bcf: {
    perspective_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 1, z: 0 }, camera_up_vector: { x: 0, y: 0, z: 1 }, field_of_view: 50, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
  ...extra,
});
const ARTH = [{ ifc_guid: G1, timi: 1 }, { ifc_guid: G2, timi: 0.5 }];

test('όψη χωρίς το πεδίο: δεν βγαίνει πεδίο (ίδια όψη με πριν)', () => {
  const o = egkyriOpsi(opsi());
  assert.ok(o); assert.equal('arthroseis' in o, false);
});

test('όψη με αρθρώσεις: κρατά μόνο τις ανοιχτές, χωρίς πλεονάζοντα πεδία', () => {
  const o = egkyriOpsi(opsi({ arthroseis: [...ARTH, { ifc_guid: G3, timi: 0, extra: 1 }] }));
  assert.deepEqual(o.arthroseis, ARTH);
  assert.equal('arthroseis' in egkyriOpsi(opsi({ arthroseis: [{ ifc_guid: G3, timi: 0 }] })), false);
});

test('χαλασμένες εγγραφές φιλτράρονται ανά εγγραφή: η όψη δεν χάνεται', () => {
  const kakes = [{ ifc_guid: '', timi: 1 }, { ifc_guid: G1, timi: 1.5 }, { ifc_guid: G1, timi: -0.1 }, { ifc_guid: G1, timi: NaN }, { ifc_guid: G1 }, null, 7];
  for (const x of [...kakes, {}, 'α']) {
    const o = egkyriOpsi(opsi({ arthroseis: [...ARTH, x] }));
    assert.ok(o, JSON.stringify(x));
    assert.deepEqual(o.arthroseis, ARTH);
  }
  for (const x of [{}, 'α', kakes]) { const o = egkyriOpsi(opsi({ arthroseis: x })); assert.ok(o); assert.equal('arthroseis' in o, false); assert.equal(logosAkyrisOpsis(opsi({ arthroseis: x })), null); }
});

test('άκυρο IfcGuid με έγκυρη τιμή: δεν μπαίνει, και η εξαγωγή του θέματος δεν σπάει', () => {
  const kaka = ['x'.repeat(23), 'ΟΧΙ', 'a"b<c&d', G1 + 'x', G1.slice(1)];
  const o = egkyriOpsi(opsi({ arthroseis: [...kaka.map(g => ({ ifc_guid: g, timi: 0.5 })), ...ARTH] }));
  assert.deepEqual(o.arthroseis, ARTH);
  const t = themaDiorthosis({ titlos: 'Θέμα', entoli: 'Έλεγξε.', stoixeia: [G1], opsi: opsi({ arthroseis: kaka.map(g => ({ ifc_guid: g, timi: 1 })).concat(ARTH) }), stigmiotypo: null, syggrafeas: 'Γ', ypefthynos: 'Α', akinito: 'K-1', guid: GV, guidOpsis: GV.replace('9', '8'), dimiourgia: '2026-12-20T10:00:00.000Z' });
  assert.ok(t); assert.deepEqual(egkyroThema3d(t).opseis[0].opsi.arthroseis, ARTH);
  const x = viewpointXml({ guid: GV, opsi: opsi({ arthroseis: kaka.map(g => ({ ifc_guid: g, timi: 1 })).concat(ARTH) }) });
  assert.equal((x.match(/<Arthrosi /g) || []).length, 2);
  assert.equal(/[<&"]/.test(x.split('<ArthroseisPagonis>')[1].replace(/<\/?[A-Za-z][^>]*>/g, '').replace(/&amp;|&lt;|&quot;/g, '')), false);
});

test('GlobalId πάνω από 64 χαρακτήρες δεν χαλά την όψη', () => {
  const o = egkyriOpsi(opsi({ arthroseis: [{ ifc_guid: 'x'.repeat(65), timi: 1 }, ...ARTH] }));
  assert.deepEqual(o.arthroseis, ARTH);
});

test('πάνω από το όριο εγγραφών: κόβεται, δεν χάνεται η όψη', () => {
  const ch = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  const gid = n => ch[Math.floor(n / 64 ** 2) % 64] + ch[Math.floor(n / 64) % 64] + ch[n % 64] + 'a'.repeat(19);
  const polla = Array.from({ length: ORIO_ARTHROSEON + 5 }, (_, n) => ({ ifc_guid: gid(n), timi: 1 }));
  const o = egkyriOpsi(opsi({ arthroseis: polla }));
  assert.ok(o); assert.equal(o.arthroseis.length, ORIO_ARTHROSEON);
  assert.equal(o.arthroseis[0].ifc_guid, gid(0));
});

test('διπλό GlobalId: κρατιέται η τελευταία τιμή· η τελευταία 0 σημαίνει κλειστό', () => {
  assert.deepEqual(egkyriOpsi(opsi({ arthroseis: [{ ifc_guid: G1, timi: 1 }, { ifc_guid: G2, timi: 0.5 }, { ifc_guid: G1, timi: 0.25 }] })).arthroseis, [{ ifc_guid: G1, timi: 0.25 }, { ifc_guid: G2, timi: 0.5 }]);
  assert.deepEqual(kathariArthroseis([{ ifc_guid: G1, timi: 1 }, { ifc_guid: G1, timi: 0 }]), []);
});

test('σύνδεσμος ?opsi=: γύρος με αρθρώσεις', () => {
  assert.deepEqual(opsiApoKeimeno(opsiSeKeimeno(egkyriOpsi(opsi({ arthroseis: ARTH })))).arthroseis, ARTH);
  assert.equal('arthroseis' in opsiApoKeimeno(opsiSeKeimeno(egkyriOpsi(opsi()))), false);
});

test('BCF: GlobalId ανά στοιχείο σε δικό μας στοιχείο, μετά τον πυρήνα· χωρίς αρθρώσεις το αρχείο δεν αλλάζει', () => {
  const x = viewpointXml({ guid: GV, opsi: opsi({ arthroseis: ARTH }) });
  assert.match(x, /<ArthroseisPagonis>\n  <Arthrosi IfcGuid="2aBcDeFgHiJkLmNoPq\$T_3" Timi="1"\/>\n  <Arthrosi IfcGuid="0aBcDeFgHiJkLmNoPq_RsT" Timi="0.5"\/>\n <\/ArthroseisPagonis>\n<\/VisualizationInfo>/);
  const r = diavaseXml(x);
  const onomata = r.c.map(c => c.n);
  assert.ok(onomata.indexOf('ArthroseisPagonis') > onomata.indexOf('PerspectiveCamera'), 'μετά τον πυρήνα');
  const xoris = viewpointXml({ guid: GV, opsi: opsi() });
  assert.equal(/Arthrosi/.test(xoris), false);
  assert.equal(xoris, viewpointXml({ guid: GV, opsi: opsi({ arthroseis: [{ ifc_guid: G1, timi: 0 }] }) }));
});

test('BCF: εξαγωγή → εισαγωγή δίνει τις ίδιες αρθρώσεις· παλιό viewpoint ανοίγει χωρίς πεδίο', () => {
  const x = viewpointXml({ guid: GV, opsi: opsi({ arthroseis: ARTH }) });
  assert.deepEqual(opsiApoViewpoint(x, { orofos: '5' }).opsi.arthroseis, ARTH);
  const palio = opsiApoViewpoint(viewpointXml({ guid: GV, opsi: opsi() }), { orofos: '5' }).opsi;
  assert.ok(palio); assert.equal('arthroseis' in palio, false);
});

test('BCF: χαλασμένες εγγραφές αγνοούνται, η όψη δεν χάνεται', () => {
  const x = viewpointXml({ guid: GV, opsi: opsi({ arthroseis: ARTH }) })
    .replace('</ArthroseisPagonis>', '  <Arthrosi IfcGuid="" Timi="1"/>\n  <Arthrosi IfcGuid="Z" Timi="αχ"/>\n  <Arthrosi IfcGuid="Y" Timi="7"/>\n  <Arthrosi IfcGuid="' + 'x'.repeat(70) + '" Timi="1"/>\n  <Arthrosi IfcGuid="' + G3 + '" Timi=""/>\n </ArthroseisPagonis>');
  assert.deepEqual(opsiApoViewpoint(x, { orofos: '5' }).opsi.arthroseis, ARTH);
});

test('opseis: η όψη γράφει την τωρινή κατάσταση και το άνοιγμα την εφαρμόζει· παλιά όψη κλείνει όλα', async () => {
  let kat = ARTH.map(a => ({ ...a })), orise = null;
  const ctx = {
    orofos: '5', leitourgia: 'upto', SEIRA: ['5'], oria: () => ({ isEmpty: () => true }),
    tomes: { api: { katastasi: () => ({ orizontia: false, ypsos: null, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null, bcf: { clipping_planes: [] } }), orise() {} } },
    ploigisi: { katastasi: () => ({ thesi: [0, 0, 0], stoxos: [0, 1, 0], bcf: opsi().bcf }), orise() {} },
    oratotita: { api: { katastasi: () => ({ visibility: { default_visibility: true, exceptions: [] } }), orise() {} } },
    arthroseis: { katastasi: () => kat, orise: l => { orise = l; } },
    valeOrofo: async () => {}, ev: { emit() {} },
  };
  const { api } = opseis(ctx);
  const o = api.pare('Θέμα');
  assert.deepEqual(o.arthroseis, ARTH);
  await api.anoixe(o); assert.deepEqual(orise, ARTH);
  await api.anoixe(egkyriOpsi(opsi())); assert.deepEqual(orise, [], 'όψη χωρίς το πεδίο ⇒ όλα κλειστά');
  kat = [{ ifc_guid: 'ΟΧΙ', timi: 1 }, ...ARTH];
  assert.deepEqual(api.pare('Θέμα').arthroseis, ARTH, 'άκυρη λίστα του katastasi() φιλτράρεται');
  kat = [];
  assert.equal('arthroseis' in api.pare('Θέμα'), false);
  delete ctx.arthroseis; orise = 'αμετάβλητο';
  await api.anoixe(o); assert.equal(orise, 'αμετάβλητο', 'χωρίς ctx.arthroseis δεν σπάει');
});
