// ΔΙΑΓ-02 (#431): εντολή «Διαγραφή» ως θέμα BCF (entoles.js, themata_bcf.themaEntolis) και το κουμπί (diagrafi_ui.js).
// Ψεύτικο DOM (EventTarget της node), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ENTOLES, KLASEIS_FERON, KATASTASI_EFARMOGIS, PROEIDOPOIISI_FEROU, egkyriEntoli, einaiFero, entoliApoStoixeio, keimenoEpivevaiosis,
  metaEfarmogi, mporeiNaZitisei, pediaThematos, pliktroDiagrafis,
} from '../../public/v3/entoles.js';
import { egkyroThema3d, themaEntolis, arxeiaThematos } from '../../public/v3/themata_bcf.js';
import { TYPOI, TYPOI_XEIROKINITON, KATASTASEIS, extensionsXml } from '../../public/v3/themata.js';
import { diagrafiUI, KEIMENA_DIAGRAFIS } from '../../public/v3/diagrafi_ui.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G2 = '0K7w_3XnL1qB9sZ2yV4mTa';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '1', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [],
    components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const TOIXOS = { gid: G1, ifc: 'IfcWall', n: 'Τοίχος 10', ly: '1' };
const DOKOS = { gid: [G2, G1], ifc: 'IfcBeam.BEAM', n: 'Δ1', ly: '2' };
const neo = (f = TOIXOS, allagi = {}) => themaEntolis({
  entoli: entoliApoStoixeio(f, { orofos: '1ος όροφος' }), opsi: opsi(), stigmiotypo: PNG, syggrafeas: 'Γιώργος',
  guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-23T10:00:00.000Z', ...allagi,
});

test('φέρον: LoadBearing = true ή IfcBeam / IfcFooting (+ κολόνα, πάσσαλος)· ρητό false μετρά', () => {
  assert.deepEqual([...KLASEIS_FERON].sort(), ['IfcBeam', 'IfcColumn', 'IfcFooting', 'IfcPile']);
  assert.equal(einaiFero({ ifc: 'IfcWall', fero: true }), true);
  assert.equal(einaiFero({ ifc: 'IfcWall' }), false);
  assert.equal(einaiFero({ ifc: 'IfcBeam.BEAM' }), true, 'με PredefinedType');
  assert.equal(einaiFero({ ifc: 'IfcFooting' }), true);
  assert.equal(einaiFero({ ifc: 'IfcBeam', fero: false }), false, 'ρητό LoadBearing = false');
  assert.equal(einaiFero(null), false);
});

test('εντολή: γενική μορφή { entoli, guid, guids, klasi, onoma, orofos, fero }· gid λίστα = όλα τα κομμάτια', () => {
  assert.deepEqual(entoliApoStoixeio(TOIXOS), { entoli: 'diagrafi', guid: G1, guids: [G1], klasi: 'IfcWall', onoma: 'Τοίχος 10', orofos: '1', fero: false });
  const d = entoliApoStoixeio(DOKOS, { orofos: '2ος' });
  assert.deepEqual([d.guid, d.guids, d.orofos, d.fero], [G2, [G2, G1], '2ος', true]);
  // μεταλλάξεις
  assert.equal(entoliApoStoixeio({ ...TOIXOS, gid: 'ΟΧΙ_GUID' }), null);
  assert.equal(entoliApoStoixeio({ ...TOIXOS, ifc: undefined }), null);
  assert.equal(entoliApoStoixeio(TOIXOS, { entoli: 'metakinisi' }), null, 'μετακίνηση χωρίς μετατόπιση');
  assert.equal(egkyriEntoli({ ...entoliApoStoixeio(TOIXOS), guids: [G2] }), null, 'guid πρέπει να είναι το πρώτο των guids');
  assert.equal(egkyriEntoli({ ...entoliApoStoixeio(TOIXOS), fero: 'ναι' }), null);
  assert.equal(egkyriEntoli({ ...entoliApoStoixeio(TOIXOS), entoli: 'toString' }), null, 'μόνο δικά του κλειδιά του ENTOLES');
  assert.equal(egkyriEntoli({ ...entoliApoStoixeio(TOIXOS), guids: [G1, G1] }), null);
});

test('«Διαγραφή» είναι τύπος BCF, αλλά ΟΧΙ στη φόρμα «Νέο θέμα»', () => {
  assert.ok(TYPOI.includes(ENTOLES.diagrafi.typos));
  assert.ok(!TYPOI_XEIROKINITON.includes('Διαγραφή'));
  assert.ok(extensionsXml().includes('<TopicType>Διαγραφή</TopicType>'));
});

test('θέμα εντολής: «Διαγραφή», «Ανοιχτό», GUID + κλάση + όροφος, όψη με Selection, στιγμιότυπο', () => {
  const t = neo();
  assert.ok(t);
  assert.equal(t.thema.typos, 'Διαγραφή');
  assert.equal(t.thema.katastasi, 'Ανοιχτό');
  assert.equal(t.thema.kanonas.kodikos, 'ΔΙΑΓ-01');
  assert.equal(t.thema.titlos, 'Διαγραφή: IfcWall · Τοίχος 10 · 1ος όροφος');
  assert.deepEqual(t.thema.stoixeia, [G1]);
  assert.equal(t.thema.sovarotita, 'Σημαντικό');
  assert.equal(t.thema.ypefthynos, 'Α');
  assert.match(t.thema.perigrafi, new RegExp(`GlobalId: ${G1.replace('$', '\\$')}`));
  assert.equal(t.entoli.entoli, 'diagrafi');
  assert.equal(t.opseis[0].stigmiotypo, PNG);
  const vp = arxeiaThematos(t).find(a => a.onoma.endsWith('.bcfv')).keimeno;
  assert.match(vp, /<Selection>\s*<Component IfcGuid="2O2Fr\$t4X7Zf8NOew3FLOH"\/>\s*<\/Selection>/, 'BCF 3.0 component selection');
  const mk = arxeiaThematos(t).find(a => a.onoma.endsWith('markup.bcf')).keimeno;
  assert.match(mk, /TopicType="Διαγραφή" TopicStatus="Ανοιχτό"/);
  // ταξίδι από τη βάση: η εντολή μένει
  assert.deepEqual(egkyroThema3d(JSON.parse(JSON.stringify(t))).entoli, t.entoli);
});

test('φέρον: Κρίσιμο, υπεύθυνη η Στατική, προειδοποίηση στην περιγραφή και ΠΡΩΤΗ στην επιβεβαίωση· το αίτημα επιτρέπεται', () => {
  const t = neo(DOKOS);
  assert.ok(t, 'φέρον ΔΕΝ εμποδίζεται');
  assert.equal(t.thema.sovarotita, 'Κρίσιμο');
  assert.equal(t.thema.ypefthynos, 'S');
  assert.ok(t.thema.perigrafi.includes(PROEIDOPOIISI_FEROU));
  assert.deepEqual(t.thema.stoixeia, [G2, G1]);
  assert.equal(keimenoEpivevaiosis(entoliApoStoixeio(DOKOS)).split('\n')[0], PROEIDOPOIISI_FEROU);
  assert.ok(!keimenoEpivevaiosis(entoliApoStoixeio(TOIXOS)).includes(PROEIDOPOIISI_FEROU));
  assert.equal(pediaThematos({ entoli: 'x' }), null);
});

test('μεταλλάξεις: η εντολή πρέπει να δείχνει ακριβώς τα στοιχεία του θέματος', () => {
  const t = neo();
  assert.equal(egkyroThema3d({ ...t, entoli: { ...t.entoli, guid: G2, guids: [G2] } }), null);
  assert.equal(egkyroThema3d({ ...t, entoli: { entoli: 'diagrafi' } }), null);
  const { entoli, ...xoris } = t;
  assert.ok(egkyroThema3d(xoris), 'θέμα χωρίς εντολή περνά όπως πριν');
  assert.equal(egkyroThema3d(xoris).entoli, undefined);
  assert.equal(neo(TOIXOS, { opsi: null }), null, 'χωρίς όψη δεν γράφεται');
});

test('μετά την εφαρμογή (ΔΙΑΓ-01): «Προς έλεγχο» + «Εφαρμόστηκε στο vN.»· ΠΟΤΕ «Κλειστό»', () => {
  const t = neo();
  const m = metaEfarmogi(t, { ekdosi: 7, imerominia: '2026-12-24T09:00:00.000Z' });
  assert.deepEqual(m, { katastasi: 'Προς έλεγχο', sxolio: { keimeno: 'Εφαρμόστηκε στο v7.', syggrafeas: 'ΔΙΑΓ-01', imerominia: '2026-12-24T09:00:00.000Z' } });
  assert.equal(metaEfarmogi(t, { ekdosi: 'v12' }).sxolio.keimeno, 'Εφαρμόστηκε στο v12.');
  assert.ok(KATASTASEIS.includes(KATASTASI_EFARMOGIS) && KATASTASI_EFARMOGIS !== 'Κλειστό');
  for (const k of KATASTASEIS) {
    const r = metaEfarmogi({ ...t, thema: { ...t.thema, katastasi: k } }, { ekdosi: 3 });
    assert.notEqual(r?.katastasi, 'Κλειστό', k);
    if (k === 'Προς έλεγχο' || k === 'Κλειστό') assert.equal(r, null, `από «${k}» καμία αλλαγή`);
  }
  assert.equal(metaEfarmogi(t, {}), null, 'χωρίς έκδοση');
  const { entoli, ...xoris } = t;
  assert.equal(metaEfarmogi(xoris, { ekdosi: 1 }), null, 'μόνο θέματα εντολής');
});

test('πότε επιτρέπεται: σύνδεση + ΕΝΑ στοιχείο με GlobalId', () => {
  assert.deepEqual(mporeiNaZitisei({ syndedemenos: false, epilegmena: [TOIXOS] }), { ok: false, logos: 'Χρειάζεται σύνδεση.' });
  assert.equal(mporeiNaZitisei({ syndedemenos: true, epilegmena: [] }).ok, false);
  assert.equal(mporeiNaZitisei({ syndedemenos: true, epilegmena: [TOIXOS, DOKOS] }).logos, 'Ένα στοιχείο τη φορά.');
  assert.equal(mporeiNaZitisei({ syndedemenos: true, epilegmena: [{ ifc: 'IfcWall' }] }).ok, false);
  assert.deepEqual(mporeiNaZitisei({ syndedemenos: true, epilegmena: [TOIXOS] }), { ok: true, logos: null });
});

test('πλήκτρο Delete: όχι σε πεδίο κειμένου, όχι με Ctrl / Alt / Meta, όχι repeat', () => {
  assert.equal(pliktroDiagrafis({ key: 'Delete', target: { tagName: 'CANVAS' } }), true);
  assert.equal(pliktroDiagrafis({ key: 'Backspace' }), false);
  assert.equal(pliktroDiagrafis({ key: 'Delete', ctrlKey: true }), false);
  assert.equal(pliktroDiagrafis({ key: 'Delete', repeat: true }), false);
  assert.equal(pliktroDiagrafis({ key: 'Delete', target: { tagName: 'input' } }), false);
  assert.equal(pliktroDiagrafis({ key: 'Delete', target: { tagName: 'DIV', isContentEditable: true } }), false);
});

// --- ψεύτικο DOM
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, parentElement: null, className: '', textContent: '', title: '', type: '' }); }
  append(...c) { for (const x of c) { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
}
const neoEggrafo = () => { const egg = { defaultView: null, createElement: t => new Stoixeio(egg, t) }; return egg; };
const perimene = () => new Promise(r => setImmediate(r));

test('κουμπί: ανενεργό με λόγο, φέρον από πριν, επιβεβαίωση → grapse(εντολή), Delete, «Όχι» = τίποτα', async () => {
  const egg = neoEggrafo(), doxeio = egg.createElement('div');
  let ep = [], syn = false, rotiseis = [], apantisi = true;
  const grammena = [], minimata = [];
  const ui = diagrafiUI(doxeio, {
    epilegmena: () => ep, syndedemenos: () => syn, orofos: () => '1ος όροφος',
    grapse: async e => { grammena.push(e); return true; }, epivevaiosi: k => { rotiseis.push(k); return apantisi; }, minima: m => minimata.push(m),
  });
  const k = ui.koumpi;
  assert.equal(doxeio.paidia[0], k);
  assert.equal(k.textContent, KEIMENA_DIAGRAFIS.koumpi);
  assert.equal(k.getAttribute('aria-disabled'), 'true');
  assert.equal(k.title, 'Χρειάζεται σύνδεση.');
  k.dispatchEvent(new Event('click')); await perimene();
  assert.equal(rotiseis.length, 0, 'ανενεργό: καμία ερώτηση');

  syn = true; ep = [DOKOS]; ui.ananeosi();
  assert.equal(k.getAttribute('aria-disabled'), 'false');
  assert.equal(k.dataset.fero, '1');
  assert.ok(k.title.includes(PROEIDOPOIISI_FEROU), 'φέρον: φαίνεται από πριν');

  apantisi = false;
  assert.equal(await ui.zitise(), false);
  assert.equal(grammena.length, 0, '«Όχι» = τίποτα');

  apantisi = true; ep = [TOIXOS]; ui.ananeosi();
  assert.equal(k.dataset.fero, undefined);
  k.dispatchEvent(new Event('click')); await perimene();
  assert.equal(grammena.length, 1);
  assert.deepEqual(grammena[0], entoliApoStoixeio(TOIXOS, { orofos: '1ος όροφος' }));
  assert.deepEqual(minimata, [KEIMENA_DIAGRAFIS.egine]);

  let prevented = false;
  assert.equal(ui.pliktro({ key: 'Delete', target: { tagName: 'CANVAS' }, preventDefault() { prevented = true; } }), true);
  await perimene();
  assert.ok(prevented);
  assert.equal(grammena.length, 2);
  assert.equal(ui.pliktro({ key: 'Delete', target: { tagName: 'INPUT' } }), false);

  ui.katastrofi();
  assert.equal(doxeio.paidia.length, 0);
});

test('κουμπί: αποτυχία εγγραφής = μήνυμα αποτυχίας, το κουμπί ξαναενεργό', async () => {
  const egg = neoEggrafo(), doxeio = egg.createElement('div'), minimata = [];
  const ui = diagrafiUI(doxeio, {
    epilegmena: () => [TOIXOS], syndedemenos: () => true, grapse: async () => { throw new Error('βάση'); }, epivevaiosi: () => true, minima: m => minimata.push(m),
  });
  assert.equal(await ui.zitise(), false);
  assert.deepEqual(minimata, [KEIMENA_DIAGRAFIS.apetyxe]);
  assert.equal(ui.koumpi.getAttribute('aria-disabled'), 'false');
});
