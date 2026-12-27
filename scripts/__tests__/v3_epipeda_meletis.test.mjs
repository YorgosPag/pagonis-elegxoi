// ADR-0023: τα επίπεδα μιας μεζονέτας στη σελίδα μελέτης. Συνθετικά δεδομένα, ψεύτικος v3 και ψεύτικο DOM (χωρίς WebGL).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  diefthynsiEpipedou, epilexeEpipedo, epilogeasEpipedou, epipedaMeletis, idiosOrofos, KEIMENA, OLA, omadaEpipedon, onomaEpipedou,
} from '../../public/v3/epipeda_meletis.js';
import { orofoiOratoi } from '../../public/v3/logiki.js';
import { diefthynsiAkinitou } from '../../public/v3/lista_akiniton.js';
import { anoixeMeletiSelida, plaisioMeleti3d, vresOrofoAkinitou } from '../../public/v3/meleti3d_selida.js';

const PANO = { arithmos: 'Σ-ΚΜ-02', paragogi: { orofos: '03', plaisio: { x0: 0, y0: 0, ana_metro: 100 } } };
const MEZONETA = {
  arithmos: 'Σ-ΚΜ-01', paragogi: { orofos: '02' },
  epipeda: [{ orofos: '02', onoma: '2ος', stathmi_m: 3 }, { orofos: '03', onoma: '3ος', stathmi_m: 6, meleti: PANO }],
};

test('ίδιος όροφος με άλλη γραφή: «05» του IFC = «5» του ευρετηρίου', () => {
  assert.ok(idiosOrofos('05', '5') && idiosOrofos(5, '05') && idiosOrofos('Ι', 'Ι') && idiosOrofos('00', '0'));
  assert.ok(!idiosOrofos('5', '6') && !idiosOrofos('', '0') && !idiosOrofos(null, null) && !idiosOrofos('5Α', '5'));
});

test('μελέτη του επιπέδου: το ζητούμενο, αλλιώς το κατώτερο· χωρίς epipeda μένει όπως ήταν', () => {
  assert.equal(epilexeEpipedo(MEZONETA, '3').meleti.arithmos, 'Σ-ΚΜ-02');
  const { epipeda: _, ...KATO } = MEZONETA;
  assert.deepEqual(epilexeEpipedo(MEZONETA, '03').meleti.epipeda, [{ orofos: '02', onoma: '2ος', meleti: KATO }, { orofos: '03', onoma: '3ος' }], 'μαζί με τη μελέτη του άλλου επιπέδου, για το 3D (ADR-0024)');
  for (const z of [null, '', '2', '99']) {
    const r = epilexeEpipedo(MEZONETA, z);
    assert.equal(r.meleti, MEZONETA); assert.equal(r.trexon, '02');
  }
  const palia = { arithmos: 'Π' };
  assert.deepEqual(epilexeEpipedo(palia, '03'), { meleti: palia, epipeda: [], trexon: null });
  assert.deepEqual(epipedaMeletis({ epipeda: [{ orofos: '02' }] }), []);
  for (const epipeda of [{}, 'x', 7, null, [null, null], [...MEZONETA.epipeda, null]]) {
    const xalasmeni = { arithmos: 'Χ', epipeda };
    assert.deepEqual(epilexeEpipedo(xalasmeni, '03'), { meleti: xalasmeni, epipeda: [], trexon: null }, `χαλασμένο epipeda ${JSON.stringify(epipeda)}: όπως μονώροφο`);
  }
});

test('διεύθυνση: αλλαγή επιπέδου κρατά τα υπόλοιπα και την καρτέλα· αλλαγή ακινήτου ξεχνά το επίπεδο', () => {
  const h = 'https://x.test/meleti.html?ergo=e&akinito=K-QQ-2.03';
  const a = new URL(diefthynsiEpipedou(h, '03', 'v4')).searchParams;
  assert.deepEqual([a.get('ergo'), a.get('akinito'), a.get('epipedo'), a.get('kartela')], ['e', 'K-QQ-2.03', '03', 'v4']);
  const b = new URL(diefthynsiEpipedou(`${h}&kartela=v4`, '02', 'v2')).searchParams;
  assert.deepEqual([b.get('epipedo'), b.has('kartela')], ['02', false]);
  const c = new URL(diefthynsiAkinitou(`${h}&epipedo=03&kartela=v4`, 'K-QQ-2.01')).searchParams;
  assert.deepEqual([c.get('akinito'), c.has('epipedo'), c.has('kartela'), c.get('ergo')], ['K-QQ-2.01', false, false, 'e']);
});

function psevtikoDoc() {
  return { createElement: tag => ({
    tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {}, meta: null,
    append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; }, after(x) { this.meta = x; },
  }) };
}
const patimeno = om => om.children.filter(b => b.attrs['aria-pressed'] === 'true').map(b => b.textContent);

test('επιλογέας της κάτοψης: τρέχον πατημένο, μετάβαση μόνο σε άλλο επίπεδο· με ένα επίπεδο τίποτα', () => {
  const doc = psevtikoDoc(), meta = doc.createElement('div'), pige = [];
  const s = epilogeasEpipedou(doc, { meta, epipeda: epipedaMeletis(MEZONETA), trexon: '02', metavasi: o => pige.push(o) });
  assert.equal(meta.meta, s);
  assert.equal(s.attrs['aria-label'], KEIMENA.omada);
  assert.deepEqual(patimeno(s), ['2ος']);
  s.children[0].onclick(); s.children[1].onclick();
  assert.deepEqual(pige, ['03']);
  const monos = doc.createElement('div');
  assert.equal(epilogeasEpipedou(doc, { meta: monos, epipeda: [], trexon: null, metavasi() {} }), null);
  assert.equal(monos.meta, null);
  const om = omadaEpipedon(doc, { epiloges: [{ timi: 'a', onoma: 'Α' }, { timi: 'b', onoma: 'Β' }], trexon: 'a', otan() {} });
  om.orise('b');
  assert.deepEqual(patimeno(om.stoixeio), ['Β']);
});

test('όνομα επιπέδου: της μελέτης, αλλιώς του ευρετηρίου, αλλιώς ο κωδικός', () => {
  const euretirio = { orofoi: [{ id: '3', onoma: 'Γ όροφος' }] };
  assert.equal(onomaEpipedou('3', { epipeda: epipedaMeletis(MEZONETA), euretirio }), '3ος');
  assert.equal(onomaEpipedou('3', { euretirio }), 'Γ όροφος');
  assert.equal(onomaEpipedou('4', { euretirio }), '4');
});

test('viewer: με «one» σε επίπεδο του συνόλου φαίνονται όλα τα επίπεδα, αλλιώς μόνο ο όροφος', () => {
  const s = ['1', '2', '3', '4'];
  assert.deepEqual(orofoiOratoi(s, '3', 'one', ['3', '2']), ['2', '3']);
  assert.deepEqual(orofoiOratoi(s, '4', 'one', ['2', '3']), ['4']);
  assert.deepEqual(orofoiOratoi(s, '3', 'upto', ['2', '3']), ['1', '2', '3']);
});

// ---- 3D: δύο όροφοι από το GLB χώρων
function glb(features) {
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, meshes: [{ extras: { features } }] }), 'utf8');
  if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - (j.length % 4), 0x20)]);
  const h = Buffer.alloc(20);
  h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length, 8);
  h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  return Buffer.concat([h, j]);
}
const KWD = 'K-QQ-2.05';
const xoros = (kod, f, bb) => ({ kod, ifc: 'IfcSpace.INTERNAL', f, bb });
const XB = glb([
  xoros(KWD, '3', [0, 6, 0, 6, 8.85, 5]), xoros(KWD, '2', [0, 3, 0, 8, 5.85, 5]), xoros('K-QQ-2.01', '2', [20, 3, 0, 28, 5.85, 5]),
]);
const SHA = createHash('sha256').update(XB).digest('hex');
const euretirio = {
  orofoi: ['1', '2', '3', '4'].map((id, i) => ({ id, stathmes: { L: 3 * i } })), xoroi: { sha256: SHA },
};
const fortosi = async () => ({ sha: SHA, b64: XB.toString('base64') });
const piges = { index: async () => euretirio, pigi: fortosi };
function psevtikos(log) {
  return (canvas, r) => ({
    euretirio: r.euretirio,
    mazi: l => log.push(['mazi', ...l]),
    orofos: async (id, m) => { log.push(['orofos', id, m]); },
    stoixeia: () => [],
    tomi: { orizontia() {}, kouti: (on, k) => log.push(['kouti', k.min[1], k.max[1], k.max[0]]) },
    kamera: { estiasi: () => log.push(['estiasi']) },
    katastrofi: () => log.push(['katastrofi']),
  });
}

test('3D: όλοι οι όροφοι του ακινήτου από το IFC, και με μελέτη χωρίς epipeda· τρέχων ο όροφος της μελέτης', async () => {
  const a = await vresOrofoAkinitou({ euretirio, fortosi, kwd: KWD });
  assert.deepEqual([a.orofos, a.epipeda.map(e => e.orofos)], ['2', ['2', '3']]);
  assert.equal((await vresOrofoAkinitou({ euretirio, fortosi, kwd: KWD, orofos: '03' })).orofos, '3');
  assert.deepEqual((await vresOrofoAkinitou({ euretirio, fortosi, kwd: 'K-QQ-2.01', orofos: '03' })).epipeda.map(e => e.orofos), ['2']);
});

test('3D: ένα κουτί τομής για όλο το ακίνητο· ένα επίπεδο και πάλι όλα', async () => {
  const log = [];
  const a = await anoixeMeletiSelida({}, { piges, kwd: KWD, dimiourgia: psevtikos(log) });
  assert.equal(a.ok, true, a.minima);
  assert.deepEqual(log, [['mazi', '2', '3'], ['orofos', '2', 'one'], ['kouti', 2.5, 9, 9]], 'από κάτω από το δάπεδο του 2ου ως την οροφή του 3ου');
  log.length = 0;
  assert.equal((await a.deixeEpipeda('3')).ok, true);
  assert.deepEqual(log, [['mazi'], ['orofos', '3', 'one'], ['kouti', 5.5, 9, 7]]);
  log.length = 0;
  await a.diakoptis(true);
  assert.deepEqual(log[1], ['orofos', '3', 'one'], 'η οροφή δεν αλλάζει το επίπεδο που φαίνεται');
  log.length = 0;
  await a.deixeEpipeda(null);
  assert.deepEqual(log.slice(0, 2), [['mazi', '2', '3'], ['orofos', '2', 'one']]);
});

test('3D: μονώροφο ακίνητο όπως πριν, κανένα σύνολο ορόφων', async () => {
  const log = [];
  await anoixeMeletiSelida({}, { piges, kwd: 'K-QQ-2.01', dimiourgia: psevtikos(log) });
  assert.deepEqual(log.slice(0, 2), [['mazi'], ['orofos', '2', 'one']]);
});

test('πλαίσιο 3D: ομάδα «Όλα τα επίπεδα» και ένα κουμπί ανά επίπεδο, μόνο σε μεζονέτα· λέει πού είναι τα έπιπλα', async () => {
  const anoigma = async kwd => {
    const doc = psevtikoDoc(), goneas = doc.createElement('div'), log = [];
    const p = plaisioMeleti3d(doc, { goneas, kwd, piges, meleti: PANO, themata: false, stroseis: () => null, three: async () => ({}),
      anoixe: (c, r) => anoixeMeletiSelida(c, { ...r, dimiourgia: psevtikos(log) }) });
    await p.deixe(true);
    const pl = goneas.children[0];
    return { p, log, minima: pl.children.find(x => x.className === 'meleti-v3-minima')?.textContent,
      om: pl.children.find(x => x.className === 'meleti-v3-omades').children.find(x => x.className.startsWith('meleti-v3-epipeda')) };
  };
  const m = await anoigma(KWD);
  assert.equal(m.p.apotelesma().orofos, '3', 'ο όροφος της μελέτης που φαίνεται');
  assert.deepEqual(m.om.children.map(b => [b.dataset.epipedo, b.textContent]), [[OLA, KEIMENA.ola], ['2', '2'], ['3', '3']]);
  assert.deepEqual(patimeno(m.om), [KEIMENA.ola]);
  assert.match(m.minima, /«3»/);
  assert.doesNotMatch(m.minima, /διάλεξε επίπεδο/, 'μελέτη χωρίς epipeda: δεν υπάρχει επιλογέας στην κάτοψη');
  assert.match(KEIMENA.stroseis('3ος', true), /διάλεξε επίπεδο/);
  await m.om.children[1].onclick();
  await new Promise(r => setTimeout(r));
  assert.deepEqual(patimeno(m.om), ['2']);
  assert.deepEqual(m.log.at(-1), ['estiasi']);
  assert.equal((await anoigma('K-QQ-2.01')).om, undefined);
});

test('ο φορτωτής δίνει στο κέλυφος το επίπεδο της διεύθυνσης', () => {
  const k = readFileSync(new URL('../../public/meleti-fortotis.js', import.meta.url), 'utf8');
  assert.match(k, /const meleti = meletiEpipedou\(json\);\s+resolve\(meleti\);/);
  assert.match(k, /epilexeEpipedo\(JSON\.parse\(json\), q\.get\(PARAM_EPIPEDO\)\)/);
});
