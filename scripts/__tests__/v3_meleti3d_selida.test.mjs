// ΜΕΛ-3D, φάση 3: η σελίδα μελέτης βρίσκει τον όροφο του ακινήτου από το GLB των χώρων και ανοίγει τον v3 με κουτί
// τομής. Δεδομένα στη ΜΟΡΦΗ του πραγματικού μοντέλου: οι όροφοι χωρίς `ifc` (κλάση στη διαδρομή `p`), οι χώροι μόνο στο
// GLB χώρων με `IfcSpace.INTERNAL`, `kod`, `f`. Ψεύτικος v3 (χωρίς WebGL), ψεύτικη βάση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { anoixeMeletiSelida, domatiaOrofou, fortosiMeMnimi, plaisioMeleti3d, dokariaOrofou, MNIMI_STYL, MNIMI_PROVOLI, provoliProepilogis, STYL_MELETIS, vresOrofoAkinitou, xoroiAnaOrofo, MINIMATA, XROMATA_EKDOSIS } from '../../public/v3/meleti3d_selida.js';
import { featuresGlb, seBytes } from '../../public/v3/bytes_glb.js';
import { einaiKlasi, klaseisIfc } from '../../public/v3/akinito.js';

function glb(features) {
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, meshes: [{ extras: { features } }] }), 'utf8');
  if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - (j.length % 4), 0x20)]);
  const h = Buffer.alloc(20);
  h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length, 8);
  h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  return Buffer.concat([h, j]);
}
const sha = b => createHash('sha256').update(b).digest('hex');

const XOROI = [
  { kod: 'K-QQ-2.03', n: 'Διαμέρισμα Α2.3', ly: 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', ifc: 'IfcSpace.INTERNAL', f: '2', bb: [-45.217, 3, 22.806, -38.667, 5.85, 30.031] },
  { kod: 'K-QQ-2.01 ΗΜ-1', ifc: 'IfcSpace.USERDEFINED', f: '2', bb: [-30, 3, 20, -28, 5.85, 22] },
  { kod: 'K-QQ-1.01', ifc: 'IfcSpace.INTERNAL', f: '1', bb: [-45, 0, 22, -38, 2.85, 30] },
];
const OROFOS_2 = [
  { n: 'ΠΛΑΚΑ_ΔΑΠΕΔΟΥ_2', p: 'ΟΡΟΦΟΣ_2/IfcSlab/ΠΛΑΚΑ_ΔΑΠΕΔΟΥ_2', bb: [-50, 2.85, 15, -20, 3, 35] },
  { n: 'ΤΟΙΧΟΣ', p: 'ΟΡΟΦΟΣ_2/IfcWall/Τ1', bb: [-45, 3, 22, -44.8, 5.85, 30] },
];
const XB = glb(XOROI);
const euretirio = {
  orofoi: [{ id: '1', stathmes: { L: 0 } }, { id: '2', stathmes: { L: 3, FFL: 3, tomi: 4 } }, { id: '3', stathmes: { L: 6 } }],
  xoroi: { arxeio: 'montelo_3d_xoroi.glb', sha256: sha(XB) },
};
const apoB64 = b => ({ sha: sha(b), b64: b.toString('base64') });

function piges(log, { idx = euretirio, xb = XB } = {}) {
  return {
    index: async () => idx,
    pigi: async id => { log.push(['pigi', id]); if (id === 'xoroi') return apoB64(xb); throw new Error(`άγνωστο ${id}`); },
  };
}
function psevtikos(log) {
  return (canvas, r) => {
    log.push(['dimiourgia', r.orofos, r.leitourgia]);
    return {
      euretirio: r.euretirio,
      orofos: async (id, m) => { log.push(['orofos', id, m]); },
      stoixeia: () => OROFOS_2,
      tomi: { orizontia: v => log.push(['orizontia', v]), kouti: (on, k) => log.push(['kouti', on, k]) },
      katastrofi: () => log.push(['katastrofi']),
      fortosi: r.fortosi,
    };
  };
}

test('κλάση IFC: από το `ifc` (με υποτύπο) ή από τη διαδρομή `p` του GLB ορόφου', () => {
  assert.deepEqual(klaseisIfc(OROFOS_2[0]), ['IfcSlab']);
  assert.ok(einaiKlasi(OROFOS_2[0], 'IfcSlab'));
  assert.ok(einaiKlasi(XOROI[0], 'IfcSpace'));
  assert.ok(!einaiKlasi(XOROI[0], 'IfcSpa'), 'όχι πρόθεμα χωρίς τελεία');
  assert.ok(!einaiKlasi({ n: 'IfcSlab' }, 'IfcSlab'), 'το όνομα δεν είναι κλάση');
});

test('GLB: features από το τμήμα JSON· ό,τι δεν είναι GLB απορρίπτεται', async () => {
  const { u } = await seBytes(apoB64(XB));
  assert.equal(featuresGlb(u).length, 3);
  assert.throws(() => featuresGlb(new Uint8Array(40)), /GLB/);
});

test('χώροι ανά όροφο (πεδίο f, με fid)', () => {
  const m = xoroiAnaOrofo(XOROI);
  assert.deepEqual([...m.keys()], ['2', '1']);
  assert.equal(m.get('2')[1].fid, 1);
});

test('βρίσκει τον όροφο του ακινήτου με ακριβή κωδικό (όχι τον ημιυπαίθριο)', async () => {
  const o = await vresOrofoAkinitou({ euretirio, fortosi: async () => apoB64(XB), kwd: ' K-QQ-2.03 ' });
  assert.equal(o.ok, true);
  assert.equal(o.orofos, '2');
  assert.equal(o.xoroiFeats.length, 2);
  const x = await vresOrofoAkinitou({ euretirio, fortosi: async () => apoB64(XB), kwd: 'K-QQ-9.99' });
  assert.deepEqual(x, { ok: false, minima: MINIMATA.xorisAkinito('K-QQ-9.99') });
});

test('sha256 διαφορετικό από του ευρετηρίου ⇒ τίποτα (κλειστό)', async () => {
  const idx = { ...euretirio, xoroi: { sha256: '0'.repeat(64) } };
  const o = await vresOrofoAkinitou({ euretirio: idx, fortosi: async () => apoB64(XB), kwd: 'K-QQ-2.03' });
  assert.deepEqual(o, { ok: false, minima: MINIMATA.akeraio });
});

test('ανοίγει ΜΟΝΟ τον όροφο 2 με κουτί από τον χώρο του GLB χώρων και πλάκα δαπέδου από τον όροφο', async () => {
  const log = [];
  const a = await anoixeMeletiSelida({}, { piges: piges(log), kwd: 'K-QQ-2.03', dimiourgia: psevtikos(log) });
  assert.equal(a.ok, true, a.minima);
  assert.equal(a.orofos, '2');
  assert.deepEqual(log.find(x => x[0] === 'dimiourgia'), ['dimiourgia', '2', 'one']);
  const k = log.find(x => x[0] === 'kouti')[2];
  const r3 = v => Math.round(v * 1000) / 1000;
  assert.deepEqual(k.min.map(r3), [-46.217, 2.5, 21.806]);
  assert.deepEqual(k.max.map(r3), [-37.667, 6, 31.031], 'χωρίς πλάκα οροφής στον όροφο: ως την επόμενη στάθμη');
  assert.ok(log.some(x => x[0] === 'orizontia' && x[1] === false));
});

// ψεύτικο GLB δωματίων (ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ): δύο δωμάτια στον όροφο 2, ένα στον 1
const DOMATIA = [
  { kod: 'Δ-1', eidos: 'ΔΩΜΑΤΙΟ', ly: 'ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ', zoni: 'ΔΩΜΑΤΙΑ K-QQ-2.03', gid: 'R1', f: '2', bb: [-45, 3, 26, -42, 5.85, 30] },
  { kod: 'Δ-2', eidos: 'ΔΩΜΑΤΙΟ', ly: 'ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ', zoni: 'ΔΩΜΑΤΙΑ K-QQ-2.03', gid: 'R2', f: '2', bb: [-42, 3, 26, -39, 5.85, 30] },
  { kod: 'Δ-3', eidos: 'ΔΩΜΑΤΙΟ', ly: 'ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ', gid: 'R3', f: '1', bb: [-45, 0, 26, -42, 2.85, 30] },
];
const DB = glb(DOMATIA);

test('δωμάτια του ορόφου από το GLB δωματίων· χωρίς αυτό, με άλλο sha256 ή με σφάλμα ⇒ [] (το 3D δεν σταματά)', async () => {
  const idx = { ...euretirio, domatia: { arxeio: 'montelo_3d_domatia.glb', sha256: sha(DB) } };
  const log = [];
  const fortosi = async id => { log.push(id); return apoB64(DB); };
  const d = await domatiaOrofou({ euretirio: idx, fortosi, orofos: '2' });
  assert.deepEqual(d.map(f => f.gid), ['R1', 'R2']);
  assert.deepEqual(log, ['domatia']);
  assert.deepEqual(await domatiaOrofou({ euretirio, fortosi, orofos: '2' }), [], 'χωρίς κλειδί στο ευρετήριο');
  assert.equal(log.length, 1, 'και χωρίς λήψη από τη βάση (όριο του Spark)');
  assert.deepEqual(await domatiaOrofou({ euretirio: { domatia: { sha256: '0'.repeat(64) } }, fortosi, orofos: '2' }), [], 'άλλο sha256');
  const w = console.warn; console.warn = () => {};
  try {
    assert.deepEqual(await domatiaOrofou({ euretirio: idx, fortosi: async () => { throw new Error('λείπει'); }, orofos: '2' }), []);
  } finally { console.warn = w; }
});

test('η σελίδα φορτώνει τα δωμάτια του ορόφου του ακινήτου και τα δίνει στο πλαίσιο (ταύτιση δωματίων)', async () => {
  const log = [];
  const idx = { ...euretirio, domatia: { sha256: sha(DB) } };
  const pg = { index: async () => idx, pigi: async id => { log.push(['pigi', id]); return apoB64(id === 'domatia' ? DB : XB); } };
  const a = await anoixeMeletiSelida({}, { piges: pg, kwd: 'K-QQ-2.03', dimiourgia: psevtikos(log) });
  assert.equal(a.ok, true, a.minima);
  assert.deepEqual(a.domatiaFeats.map(f => f.gid), ['R1', 'R2']);
  const doc = psevtikoDoc(), goneas = doc.createElement('div');
  const meleti = { rooms: [{ global_id: 'R1', p: [[0, 0], [300, 0], [300, 400], [0, 400]] }, { global_id: 'R2', p: [[300, 0], [600, 0], [600, 400], [300, 400]] }] };
  let pl = null;
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'K-QQ-2.03', meleti, three: async () => ({}),
    stroseis: ({ plaisio }) => { pl = plaisio; return { position: { set() {} }, scale: { setScalar() {} } }; },
    anoixe: async () => ({ ok: true, v3: { ...psevtikosV3([]), stroseis: { vale: () => () => {} } }, xoroiFeats: XOROI.slice(0, 2), domatiaFeats: a.domatiaFeats, euretirio: idx, orofos: '2' }) });
  await p.deixe(true);
  assert.equal(pl?.pigi, 'domatia');
  assert.deepEqual([Math.round(pl.x0 * 1000) / 1000, Math.round(pl.y0 * 1000) / 1000, pl.zevgi], [-45, -30, 2]);
});

test('ΜΕΣΑ-ΜΕΛ-01: ο viewer παίρνει το ακίνητο της μελέτης και τα δωμάτιά του από το GLB δωματίων', async () => {
  const idx = { ...euretirio, domatia: { sha256: sha(DB) } };
  const pg = { index: async () => idx, pigi: async id => apoB64(id === 'domatia' ? DB : XB) };
  let epiloges = null, stoAnoigma = null;
  const ftiaxe = psevtikos([]);
  const a = await anoixeMeletiSelida({}, { piges: pg, kwd: 'K-QQ-2.03', dimiourgia: (c, r) => { epiloges = r; stoAnoigma = r.akinito?.domatia(); return ftiaxe(c, r); } });
  assert.equal(a.ok, true, a.minima);
  assert.equal(epiloges.akinito?.kwd, 'K-QQ-2.03');
  assert.deepEqual(stoAnoigma, [], 'τα δωμάτια δεν έχουν έρθει ακόμη');
  assert.deepEqual(epiloges.akinito.domatia().map(f => f.gid), ['R1', 'R2']);
});

test('το GLB χώρων διαβάζεται μία φορά από τη βάση (μνήμη), οι όροφοι περνούν όπως είναι', async () => {
  const log = [];
  const f = fortosiMeMnimi(async id => { log.push(id); return id; });
  await f('xoroi'); await f('xoroi'); await f('2'); await f('2');
  assert.deepEqual(log, ['xoroi', '2', '2']);
});

test('#580: μία υλοποίηση της μνήμης GLB χώρων (xoroi3d.js) για το 3D και για τη σελίδα μελέτης', async () => {
  const { fortosiMeMnimi: apoXorous } = await import('../../public/v3/xoroi3d.js');
  assert.equal(fortosiMeMnimi, apoXorous);
  const { readFileSync } = await import('node:fs');
  const fortotis = readFileSync(new URL('../../public/meleti-fortotis.js', import.meta.url), 'utf8');
  assert.match(fortotis, /import \{ fortosiMeMnimi \} from '\.\/v3\/xoroi3d\.js'/);
  assert.match(fortotis, /window\.MELETI3D\.pigi = fortosiMeMnimi\(window\.MELETI3D\.pigi\)/);
  assert.doesNotMatch(fortotis, /function mnimiXoron/);
  let n = 0;
  const f = fortosiMeMnimi(async () => { if (++n === 1) throw new Error('δίκτυο'); return 'ok'; });
  await assert.rejects(f('xoroi'));
  assert.equal(await f('xoroi'), 'ok', 'σε αποτυχία ξαναδοκιμάζει');
});

test('χωρίς πηγές / μοντέλο / χώρους: μήνυμα, κανένας viewer', async () => {
  const log = [];
  assert.deepEqual(await anoixeMeletiSelida({}, { kwd: 'K-QQ-2.03' }), { ok: false, minima: MINIMATA.xorisPiges });
  assert.deepEqual(await anoixeMeletiSelida({}, { piges: piges(log, { idx: null }), kwd: 'K-QQ-2.03', dimiourgia: psevtikos(log) }),
    { ok: false, minima: MINIMATA.xorisMontelo });
  const xoris = { orofoi: euretirio.orofoi };
  assert.deepEqual(await anoixeMeletiSelida({}, { piges: piges(log, { idx: xoris }), kwd: 'K-QQ-2.03', dimiourgia: psevtikos(log) }),
    { ok: false, minima: MINIMATA.xorisXorous });
  assert.ok(!log.some(x => x[0] === 'dimiourgia'));
});

function psevtikoDoc() {
  const ftiaxe = tag => {
    const e = { tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {},
      append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; } };
    return e;
  };
  return { createElement: ftiaxe };
}

test('πλαίσιο: τίποτα πριν το «3D»· ένα άνοιγμα, μετά μόνο εμφάνιση / απόκρυψη', async () => {
  const doc = psevtikoDoc(), goneas = doc.createElement('div'), klisis = [];
  const p = plaisioMeleti3d(doc, { goneas, piges: {}, kwd: 'K-QQ-2.03',
    anoixe: async (c, r) => { klisis.push(r.kwd); return { ok: true } } });
  assert.equal(goneas.children.length, 0);
  assert.equal(p.katastasi(), 'adrano');
  await p.deixe(true);
  assert.equal(p.katastasi(), 'etoimo');
  p.deixe(false); p.deixe(true);
  assert.deepEqual(klisis, ['K-QQ-2.03'], 'ένα άνοιγμα');
  const pl = goneas.children[0];
  assert.equal(pl.hidden, false);
  assert.ok(!pl.children.some(x => x.tag === 'button'), 'κανένα κουμπί έξω από την ομάδα στυλ');
  assert.equal(p.ekdosi(), null, 'χωρίς μελέτη: κανένας έλεγχος έκδοσης');
});

test('πλαίσιο: αποτυχία ⇒ το μήνυμα στην οθόνη', async () => {
  const doc = psevtikoDoc(), goneas = doc.createElement('div');
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', anoixe: async () => ({ ok: false, minima: 'όχι' }) });
  await p.deixe(true);
  assert.equal(p.katastasi(), 'sfalma');
  assert.equal(goneas.children[0].children.find(x => x.tag === 'p').textContent, 'όχι');
});

// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (διόρθωση 23/12): στυλ προβολής με κουμπί και οι λειτουργίες της μελέτης στον v3, με ψεύτικο v3.
function psevtikosV3(log) {
  return {
    styl: (s, par) => { log.push(['styl', s, par]); return s; },
    tomi: { orizontia: on => log.push(['orizontia', on]), ypsos: (h, apol) => { log.push(['ypsos', h, apol]); return { ok: true }; } },
    kamera: { orise: o => log.push(['orise', o]), estiasi: () => log.push(['estiasi']) },
    ilios: { tropos: t => { log.push(['tropos', t]); return t; }, stigmi: s => log.push(['stigmi', s]) },
  };
}
const ANOIGMA = v3 => async () => ({ ok: true, v3, xoroiFeats: [] });

/** Η ενιαία ομάδα (.k-seg) «styl» ή «provoli» μέσα στη στήλη των ομάδων του πλαισίου. */
const omadaKoumpion = (g, k) => g.children[0].children.find(x => x.className === 'meleti-v3-omades')
  .children.find(x => x.className === `meleti-v3-${k} k-seg`);

test('στυλ: προεπιλογή «Σχηματικό» με τις παραμέτρους του· κουμπί «Ρεαλιστικό / IFC» με aria-pressed', async () => {
  const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div'), par = { akmes: { adiafaneia: 0.5 } };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', parametroiStyl: par, anoixe: ANOIGMA(psevtikosV3(log)) });
  assert.equal(p.styl(), 'sxhmatiko');
  await p.deixe(true);
  assert.deepEqual(log[0], ['styl', 'sxhmatiko', par], 'το στυλ εφαρμόζεται μόλις ανοίξει');
  const omada = omadaKoumpion(goneas, 'styl');
  const [sx, re] = omada.children;
  assert.equal(sx.textContent, 'Σχηματικό'); assert.equal(re.textContent, 'Ρεαλιστικό / IFC');
  assert.equal(sx.attrs['aria-pressed'], 'true'); assert.equal(re.attrs['aria-pressed'], 'false');
  re.onclick();
  assert.deepEqual(log.at(-1), ['styl', 'realistiko', par]);
  assert.equal(p.styl(), 'realistiko');
  assert.equal(re.attrs['aria-pressed'], 'true'); assert.equal(sx.attrs['aria-pressed'], 'false');
  assert.equal(p.styl('άγνωστο'), 'realistiko', 'άγνωστο στυλ: καμία αλλαγή');
});

test('ΦΕΡ-ΜΕΛ-01 (#532): κανένα κουμπί «Παλιό σχηματικό (αντίγραφο)», ούτε όταν παλιά σελίδα δίνει otanAntigrafo / otanSxhmatiko', async () => {
  const doc = psevtikoDoc(), g = doc.createElement('div');
  await plaisioMeleti3d(doc, { goneas: g, kwd: 'X', otanAntigrafo: () => {}, otanSxhmatiko: () => {}, anoixe: ANOIGMA(psevtikosV3([])) }).deixe(true);
  const omada = omadaKoumpion(g, 'styl');
  assert.equal(omada.children.length, 2, 'μόνο τα δύο στυλ του IFC');
  assert.ok(!omada.children.some(x => x.className === 'meleti-v3-antigrafo'));
});

test('στυλ: θυμάται την επιλογή του χρήστη (localStorage)· χωρίς μνήμη ή με άκυρη τιμή, η προεπιλογή «Σχηματικό»', async () => {
  const apothiki = new Map();
  const mnimi = { getItem: k => apothiki.get(k) ?? null, setItem: (k, v) => apothiki.set(k, String(v)) };
  const doc = psevtikoDoc();
  const p1 = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi, anoixe: ANOIGMA(psevtikosV3([])) });
  assert.equal(p1.styl(), STYL_MELETIS);
  await p1.deixe(true);
  p1.styl('realistiko');
  assert.equal(apothiki.get(MNIMI_STYL), 'realistiko');
  const log = [];
  const p2 = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi, anoixe: ANOIGMA(psevtikosV3(log)) });
  assert.equal(p2.styl(), 'realistiko', 'η επόμενη φόρτωση ανοίγει με την επιλογή του χρήστη');
  await p2.deixe(true);
  assert.equal(log[0][1], 'realistiko');
  apothiki.set(MNIMI_STYL, 'κάτι');
  assert.equal(plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi }).styl(), 'sxhmatiko');
  const kleisti = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };
  const p3 = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi: kleisti, anoixe: ANOIGMA(psevtikosV3([])) });
  assert.equal(p3.styl(), 'sxhmatiko');
  await p3.deixe(true);
  assert.equal(p3.styl('realistiko'), 'realistiko', 'κλειστή μνήμη: το στυλ αλλάζει, χωρίς σφάλμα');
});


test('λειτουργίες: τομή στο ύψος (εκ. → μ. από τη στάθμη), όψη τοίχου, γενική, ήλιος / νύχτα· ίδιες σε κάθε στυλ', async () => {
  for (const styl of ['sxhmatiko', 'realistiko']) {
    const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div');
    const plaisio = { x0: 10, y0: 20, ana_metro: 100, stathmi: 6 };
    const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', styl, plaisio, meleti: { mono: 1 }, three: async () => ({}),
      stroseis: () => ({ position: { set() {} }, scale: { setScalar() {} } }),
      anoixe: async () => ({ ok: true, v3: { ...psevtikosV3(log), stroseis: { vale: () => () => {} } }, xoroiFeats: [], euretirio: {} }) });
    assert.equal(p.tomi(150), false, 'πριν ανοίξει: τίποτα');
    await p.deixe(true);
    log.length = 0;
    assert.equal(p.tomi(150), true);
    assert.deepEqual(log.splice(0), [['orizontia', true], ['ypsos', 1.5, undefined]]);
    assert.equal(p.tomi(300), true);
    assert.deepEqual(log.splice(0), [['orizontia', false]], 'στα 3,00 μ. η τομή σβήνει');
    assert.equal(p.opsi([100, 200, 150], [100, 400, 135]), true);
    const [[k, o]] = log.splice(0);
    assert.equal(k, 'orise');
    assert.deepEqual(o, { thesi: [11, 7.5, -22], stoxos: [11, 7.35, -24], provoli: 'prooptiki' });
    assert.equal(p.geniki(), true);
    assert.deepEqual(log.splice(0), [['estiasi']]);
    assert.equal(p.ilios('ilios', '2026-12-21T12:00'), 'ilios');
    assert.deepEqual(log.splice(0), [['stigmi', '2026-12-21T12:00'], ['tropos', 'ilios']]);
    assert.equal(p.ilios('nyxta'), 'nyxta');
    assert.equal(p.styl(), styl);
  }
});

test('ΜΕΛ-ΕΚΔ-02: μελέτη χωρίς paragogi ⇒ μήνυμα «χειροποίητη» με role=status και data-katastasi=xeiropoiiti', async () => {
  const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div');
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', meleti: { mono: 1 }, three: async () => ({}),
    anoixe: async () => ({ ok: true, v3: psevtikosV3(log), xoroiFeats: [], euretirio: { pigi: { sha256: 'a'.repeat(64) } } }) });
  await p.deixe(true);
  assert.equal(p.ekdosi()?.katastasi, 'xeiropoiiti');
  const e = goneas.children[0].children.find(x => x.dataset?.katastasi);
  assert.ok(e, 'το στοιχείο του μηνύματος έκδοσης');
  assert.equal(e.dataset.katastasi, 'xeiropoiiti');
  assert.equal(e.attrs.role, 'status', 'πληροφορία, όχι alert');
  assert.equal(e.hidden, false);
  assert.match(e.textContent, /^Η μελέτη είναι ακόμη χειροποίητη/);
});

test('δοκάρια του ορόφου από τα IfcBeam του GLB: κάτω / πάνω παρειά σε εκ. από τη στάθμη (κείμενο σελίδας από το μοντέλο)', () => {
  const feats = [
    { ifc: 'IfcBeam', bb: [0, 8.6, 0, 4, 8.95, 0.3] },
    { p: 'Κτίριο/2ος/IfcBeam/Δ2', bb: [0, 8.65, 0, 4, 8.9, 0.3] },
    { ifc: 'IfcWall', bb: [0, 6.1, 0, 4, 8.95, 0.2] },
    { ifc: 'IfcBeam' },
  ];
  assert.deepEqual(dokariaOrofou(feats, 6.1), { kato_ek: 250, pano_ek: 285, kato_apol: 8.6 });
  assert.equal(dokariaOrofou(feats.slice(2), 6.1), null, 'χωρίς δοκάρια: τίποτα');
  assert.equal(dokariaOrofou(feats, null), null, 'χωρίς στάθμη: τίποτα');
});

// ΗΛΙΟΣ-ΜΕΛ-01 (αναφορά Γιώργου 23/12): στη μελέτη ο Ήλιος δεν έκανε τίποτα, γιατί η θέση του έργου (IfcSite) δεν έφτανε
// ποτέ στον v3 (το «dedomena3d» το έστελνε μόνο το kanavos.vale της σελίδας ελέγχων). Τώρα: από το index των δεδομένων
// 3D του IFC, με τον κοινό φορτωτή (sha256). Ψεύτικος Ήλιος που, όπως ο αληθινός, αρνείται χωρίς θέση.
function psevtikosIlios(log) {
  let geo = null, tropos = 'kanoniko';
  return {
    geo: g => { if (g !== undefined) { geo = g; log.push(['geo', g]); } return geo; },
    stigmi: s => log.push(['stigmi', s]),
    tropos: t => { if (t === 'ilios' && !geo) { log.push(['arnisi']); return tropos; } tropos = t; log.push(['tropos', t]); return t; },
  };
}
const INDEX_IFC = { oikopedo: { geo_platos: 40.5, geo_mikos: 22.5 }, voras: { pigi: 'TrueNorth', gonia_moires: -12 } };
const eggrafi = d => { const json = JSON.stringify(d); return { sha: sha(Buffer.from(json, 'utf8')), json }; };

test('Ήλιος στη μελέτη: θέση έργου και βορράς από το index του IFC· αίτημα πριν φτάσει η θέση ⇒ μπαίνει μόλις φτάσει', async () => {
  const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div');
  let dose; const anamoni = new Promise(r => { dose = r; });
  const diadromes = [];
  const piges = { index: async () => ({}), pigi: async () => null,
    dedomena3d: async d => { diadromes.push(d); await anamoni; return eggrafi(INDEX_IFC); },
    vorras: ix => -ix.voras.gonia_moires };
  const v3 = { ilios: psevtikosIlios(log), kyvos: { vorras: d => log.push(['vorras', d]) } };
  const p = plaisioMeleti3d(doc, { goneas, piges, kwd: 'X', themata: false, anoixe: ANOIGMA(v3) });
  await p.deixe(true);
  assert.equal(p.ilios('ilios', '2026-12-21T12:00'), 'kanoniko', 'η θέση δεν έφτασε ακόμη');
  assert.deepEqual(log.splice(0), [['stigmi', '2026-12-21T12:00'], ['arnisi']]);
  dose();
  await p.thesiErgou();
  assert.deepEqual(diadromes, ['index']);
  assert.deepEqual(log.splice(0), [['vorras', 12], ['geo', { lat: 40.5, lon: 22.5 }],
    ['stigmi', '2026-12-21T12:00'], ['tropos', 'ilios']], 'το αίτημα του χρήστη ξαναμπαίνει');
  v3.ilios.katastasi = () => ({ tropos: 'ilios', minima: '' });
  assert.deepEqual(p.iliosKatastasi(), { tropos: 'ilios', minima: '' });
  p.ilios('ilios', '2026-12-21T15:30');   // ο ολισθητής της ώρας (sunt)
  assert.deepEqual(log.splice(0), [['stigmi', '2026-12-21T15:30'], ['tropos', 'ilios']]);
});

test('Ήλιος στη μελέτη: index με αλλοιωμένο sha256 ή χωρίς IfcSite ⇒ geo(null) (μήνυμα του ilios_ui), όχι σιωπηλά', async () => {
  for (const eg of [{ ...eggrafi(INDEX_IFC), sha: 'f'.repeat(64) }, eggrafi({ oikopedo: {} }), null]) {
    const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div');
    const piges = { index: async () => ({}), pigi: async () => null, dedomena3d: async () => eg };
    const p = plaisioMeleti3d(doc, { goneas, piges, kwd: 'X', themata: false, anoixe: ANOIGMA({ ilios: psevtikosIlios(log) }) });
    await p.deixe(true); await p.thesiErgou();
    assert.deepEqual(log.splice(0), [['geo', null]]);
    assert.equal(p.ilios('ilios'), 'kanoniko');
  }
});

test('Ήλιος στη μελέτη: πηγές χωρίς dedomena3d (π.χ. παλιός φορτωτής) ⇒ geo(null), καμία ανάγνωση', async () => {
  const log = [], doc = psevtikoDoc(), goneas = doc.createElement('div');
  const p = plaisioMeleti3d(doc, { goneas, piges: { index: async () => ({}), pigi: async () => null }, kwd: 'X', themata: false,
    anoixe: ANOIGMA({ ilios: psevtikosIlios(log) }) });
  await p.deixe(true); await p.thesiErgou();
  assert.deepEqual(log, [['geo', null]]);
});

// ΠΡΟΒΟΛΗ-01: διακόπτης Προοπτικό ↔ Αξονομετρικό (kamera.js / ploigisi.provoli), μνήμη, προεπιλογή ανά στυλ.
function v3Kameras(log) {
  const v = psevtikosV3(log); let t = 'orthografiki';
  v.kamera.provoli = p => { if (p) { t = p; log.push(['provoli', p]); } return t; };
  return v;
}
test('ΠΡΟΒΟΛΗ-01: δύο κουμπιά· «Σχηματικό» ανοίγει αξονομετρικό, «Ρεαλιστικό» προοπτικό· η εναλλαγή καλεί την κάμερα και κρατιέται', async () => {
  assert.equal(provoliProepilogis('sxhmatiko'), 'orthografiki'); assert.equal(provoliProepilogis('realistiko'), 'prooptiki');
  const apothiki = new Map(), mnimi = { getItem: k => apothiki.get(k) ?? null, setItem: (k, v) => apothiki.set(k, String(v)) };
  const doc = psevtikoDoc(), log = [], goneas = doc.createElement('div');
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', mnimi, styl: 'realistiko', anoixe: ANOIGMA(v3Kameras(log)) });
  assert.equal(p.provoli(), 'prooptiki', 'ρεαλιστικό ⇒ προοπτικό χωρίς επιλογή χρήστη');
  await p.deixe(true);
  assert.deepEqual(log.find(x => x[0] === 'provoli'), ['provoli', 'prooptiki'], 'εφαρμόζεται μόλις ανοίξει');
  const q = omadaKoumpion(goneas, 'provoli');
  const [pr, ax] = q.children;
  assert.equal(pr.textContent, 'Προοπτικό'); assert.equal(ax.textContent, 'Αξονομετρικό');
  assert.equal(pr.attrs['aria-pressed'], 'true'); assert.equal(ax.attrs['aria-pressed'], 'false');
  ax.onclick();
  assert.deepEqual(log.at(-1), ['provoli', 'orthografiki']);
  assert.equal(p.provoli(), 'orthografiki'); assert.equal(apothiki.get(MNIMI_PROVOLI), 'orthografiki');
  assert.equal(ax.attrs['aria-pressed'], 'true'); assert.equal(pr.attrs['aria-pressed'], 'false');
  assert.equal(p.provoli('άγνωστο'), 'orthografiki', 'άγνωστο: καμία αλλαγή');
  // επόμενη φόρτωση: η επιλογή του χρήστη νικά την προεπιλογή του στυλ
  const log2 = [], p2 = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi, styl: 'realistiko', anoixe: ANOIGMA(v3Kameras(log2)) });
  assert.equal(p2.provoli(), 'orthografiki');
  await p2.deixe(true);
  assert.deepEqual(log2.find(x => x[0] === 'provoli'), ['provoli', 'orthografiki']);
});
test('ΠΡΟΒΟΛΗ-01: κλειστή μνήμη ή άκυρη τιμή ⇒ προεπιλογή στυλ, χωρίς σφάλμα· χωρίς v3.kamera δεν σπάει', async () => {
  const doc = psevtikoDoc();
  const kleisti = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  const p = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi: kleisti, anoixe: ANOIGMA({ styl: s => s }) });
  assert.equal(p.provoli(), 'orthografiki');
  await p.deixe(true);
  assert.equal(p.provoli('prooptiki'), 'prooptiki');
  const a = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', mnimi: { getItem: () => 'τίποτα', setItem() {} } });
  assert.equal(a.provoli(), 'orthografiki');
});
test('ΠΡΟΒΟΛΗ-01: χωρίς μνήμη, αλλαγή Σχηματικό → Ρεαλιστικό γίνεται προοπτικό· το γεγονός provoli του v3 ενημερώνει τα κουμπιά', async () => {
  const doc = psevtikoDoc(), log = [], goneas = doc.createElement('div'), ak = [];
  const v = v3Kameras(log); v.on = (ev, f) => { ak.push([ev, f]); return () => {}; };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', mnimi: { getItem: () => null, setItem() {} }, styl: 'sxhmatiko', anoixe: ANOIGMA(v) });
  await p.deixe(true);
  assert.equal(p.provoli(), 'orthografiki');
  const st = omadaKoumpion(goneas, 'styl');
  st.children.find(b => b.dataset.styl === 'realistiko').onclick();
  assert.deepEqual(log.at(-1), ['provoli', 'prooptiki']);
  assert.equal(p.provoli(), 'prooptiki');
  const g = ak.find(x => x[0] === 'provoli'); assert.ok(g, 'εγγραφή στο γεγονός provoli');
  g[1]('orthografiki'); assert.equal(p.provoli(), 'orthografiki');
});

test('ADR-0017 (εισιτήριο 658): χρώματα έκδοσης από τα ζεύγη κατάστασης του koino.css, η «άλλη» ξεχωρίζει και χωρίς χρώμα', () => {
  assert.match(XROMATA_EKDOSIS.idia, /background:var\(--okb\);color:var\(--okc\)/);
  assert.match(XROMATA_EKDOSIS.alli, /background:var\(--fab\);color:var\(--fac\)/);
  assert.match(XROMATA_EKDOSIS.agnosti, /background:var\(--wab\);color:var\(--wac\)/);
  assert.match(XROMATA_EKDOSIS.xeiropoiiti, /background:var\(--inb\);color:var\(--inc\)/, 'ΜΕΛ-ΕΚΔ-02: πληροφορία');
  assert.doesNotMatch(XROMATA_EKDOSIS.xeiropoiiti, /--wa|--fa/, 'ΜΕΛ-ΕΚΔ-02: ποτέ κίτρινο ή κόκκινο');
  assert.match(XROMATA_EKDOSIS.alli, /border:2px solid/);
  assert.match(XROMATA_EKDOSIS.alli, /font-weight:600/);
  for (const v of Object.values(XROMATA_EKDOSIS)) assert.doesNotMatch(v, /#[0-9a-f]{3,8}\b/i);
});
