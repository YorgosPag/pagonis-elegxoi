// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466): οι στρώσεις της μελέτης πάνω στο 3D του IFC (θέση, κλίμακα) και ο έλεγχος έκδοσης του μοντέλου.
// Μόνο συνθετικά δεδομένα· ψεύτικος v3 και ψεύτικο THREE (χωρίς WebGL).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bbAkinitou, elegxosEkdosis, oriaXoron, plaisioMeletis, prosartise, seV3, stathmiDapedou, taytisiDomation, thesiOmadas } from '../../public/v3/stroseis_meletis.js';
import { plaisioMeleti3d, XROMATA_EKDOSIS } from '../../public/v3/meleti3d_selida.js';

const A = 'a'.repeat(64), B = 'b'.repeat(64);
const r3 = v => Math.round(v * 1000) / 1000;

test('έλεγχος έκδοσης: ίδιο sha256 ⇒ «ίδια»· άλλο ⇒ ορατή προειδοποίηση· χωρίς sha ⇒ «άγνωστη»', () => {
  const par = { ifc: 'SYNTH.ifc', sha256_ifc: A };
  assert.equal(elegxosEkdosis(par, { pigi: { eggrafo: 'SYNTH.ifc', sha256: A.toUpperCase() } }).katastasi, 'idia');
  const alli = elegxosEkdosis(par, { pigi: { eggrafo: 'ALLO.ifc', sha256: B } });
  assert.equal(alli.katastasi, 'alli');
  assert.match(alli.minima, /η μελέτη βγήκε από άλλη έκδοση του μοντέλου/);
  assert.match(alli.minima, /ALLO\.ifc/);
  // ΑΝΕΒ-ΑΡΘ-01: το pigi_ifc είναι το IFC του εμπλουτισμού, όχι της γεωμετρίας: ποτέ «ίδια» από αυτό
  assert.equal(elegxosEkdosis(par, { pigi_ifc: { sha256: A } }).katastasi, 'agnosti', 'όχι από το pigi_ifc');
  assert.equal(elegxosEkdosis(par, { pigi: { sha256: A }, pigi_ifc: { sha256: B } }).katastasi, 'idia', 'άλλο IFC εμπλουτισμού');
  const ag = elegxosEkdosis(par, { pigi: { eggrafo: 'ALLO.ifc' } });
  assert.equal(ag.katastasi, 'agnosti');
  assert.match(ag.minima, /Δεν επιβεβαιώνεται η έκδοση/);
  assert.equal(elegxosEkdosis({ sha256_ifc: 'όχι-sha' }, { pigi: { sha256: A } }).katastasi, 'agnosti', 'δηλωμένο αλλά άκυρο');
});

test('ΜΕΛ-ΕΚΔ-02 (#713): μελέτη χωρίς πηγή IFC ⇒ «χειροποίητη», μήνυμα πληροφορίας, όχι «δεν επιβεβαιώνεται»', () => {
  for (const par of [null, undefined, {}, { ifc: 'SYNTH.ifc' }, { sha256_ifc: null }, { sha256_ifc: '  ' }]) {
    const r = elegxosEkdosis(par, { pigi: { sha256: A } });
    assert.equal(r.katastasi, 'xeiropoiiti', JSON.stringify(par));
    assert.match(r.minima, /^Η μελέτη είναι ακόμη χειροποίητη/);
    assert.match(r.minima, /ΜΕΛ-IFC/);
    assert.doesNotMatch(r.minima, /Δεν επιβεβαιώνεται|Προσοχή/);
  }
  assert.equal(elegxosEkdosis(null, null).katastasi, 'xeiropoiiti', 'και χωρίς ευρετήριο 3D');
  assert.equal(elegxosEkdosis({ sha256_ifc: A }, { pigi: { sha256: A } }).katastasi, 'idia', 'έγκυρο sha ⇒ όπως πριν');
  assert.equal(elegxosEkdosis({ sha256_ifc: A }, {}).katastasi, 'agnosti', 'το 3D χωρίς πηγή ⇒ όπως πριν');
});

const XOROI = [
  { kod: 'X-1', gid: 'GID1', bb: [10, 3, -20, 16, 5.85, -14] },
  { kod: 'X-1', gid: 'GID2', bb: [16, 3, -20, 17, 5.85, -18] },
  { kod: 'X-2', gid: 'GID3', bb: [0, 0, 0, 1, 1, 1] },
  { kod: 'X-3', bb: null },
];
// μελέτη 6 × 6 μ. σε εκ. σελίδας: ο χώρος (x 100..700, y 200..800)
const D = { paragogi: { global_id: 'GID1', sha256_ifc: A }, rooms: [{ p: [[100, 200], [700, 200], [700, 800], [100, 800]] }] };

test('bb του ακινήτου: πρώτα με GlobalId, αλλιώς ένωση των χώρων με τον κωδικό', () => {
  assert.deepEqual(bbAkinitou(XOROI, { gid: 'GID1' }), [10, 3, -20, 16, 5.85, -14]);
  assert.deepEqual(bbAkinitou(XOROI, { gid: 'κανένα', kwd: 'X-1' }), [10, 3, -20, 17, 5.85, -14]);
  assert.equal(bbAkinitou(XOROI, { kwd: 'X-3' }), null);
  assert.deepEqual(oriaXoron(D), [100, 200, 700, 800]);
  assert.equal(oriaXoron({}), null);
});

test('πλαίσιο: δοσμένο (παράμετρος) ⇒ x = x0 + x/k, z = −(y0 + y/k), ύψος = στάθμη + h/k', () => {
  const pl = plaisioMeletis({ ...D, paragogi: { global_id: 'GID1' } }, XOROI, { plaisio: { x0: 9, y0: 13, ana_metro: 100 } });
  assert.deepEqual([pl.ok, pl.pigi, pl.x0, pl.y0, pl.k, pl.stathmi], [true, 'parametros', 9, 13, 100, 3], 'στάθμη από το bb του χώρου');
  assert.deepEqual(seV3(pl, 100, 200, 150).map(r3), [10, 4.5, -15]);
  assert.deepEqual(thesiOmadas(pl), { position: [9, 3, -13], scale: 0.01 });
  const m = plaisioMeletis({ ...D, paragogi: { global_id: 'GID1', plaisio: { x0: 1, y0: 2, stathmi: 7.5 } } }, XOROI, { plaisio: { x0: 9, y0: 13 } });
  assert.deepEqual([m.pigi, m.x0, m.y0, m.k, m.stathmi], ['meleti', 1, 2, 100, 7.5], 'η μελέτη υπερισχύει της παραμέτρου');
});

test('πλαίσιο χωρίς δοσμένο: ευθυγράμμιση του κέντρου των χώρων της μελέτης με το κέντρο του IfcSpace', () => {
  const pl = plaisioMeletis(D, XOROI, {});
  assert.equal(pl.pigi, 'eythygrammisi');
  // κέντρο IfcSpace: X 13, Y = −(−17) = 17· κέντρο μελέτης (4, 5) μ. ⇒ x0 = 9, y0 = 12
  assert.deepEqual([r3(pl.x0), r3(pl.y0), pl.stathmi], [9, 12, 3]);
  assert.deepEqual(seV3(pl, 400, 500).map(r3), [13, 3, -17], 'το κέντρο της μελέτης στο κέντρο του χώρου');
  const no = plaisioMeletis({ rooms: [] }, XOROI, {});
  assert.equal(no.ok, false);
  assert.match(no.minima, /δεν τοποθετούνται/);
});

// ψεύτικο GLB χώρων με δωμάτια: ακίνητο που φτάνει ως τη μέση της μεσοτοιχίας και περιέχει ημιυπαίθριο, άρα το κέντρο
// του δεν είναι το κέντρο των δωματίων. Μελέτη: δύο δωμάτια 3 × 4 μ. (x 0..300 και 300..600, y 0..400 εκ.)· στο μοντέλο
// βρίσκονται με x0 = 20, y0 = 30 (μ.), z glTF = −Y.
const DOM = {
  paragogi: { global_id: 'AK' },
  rooms: [
    { global_id: 'R1', p: [[0, 0], [300, 0], [300, 400], [0, 400]] },
    { global_id: 'R2', p: [[300, 0], [600, 0], [600, 400], [300, 400]] },
    { p: [[600, 0], [700, 0], [700, 100], [600, 100]] },
  ],
};
const XOROI_DOM = [
  { kod: 'AK-1', gid: 'AK', bb: [19.875, 3, -34.25, 28.5, 5.85, -29.75] },   // ως τη μέση της μεσοτοιχίας + ημιυπαίθριος δεξιά
  { kod: 'AK-1 ΔΩΜ-1', eidos: 'ΔΩΜΑΤΙΟ', zoni: 'AK-1', gid: 'R1', bb: [20, 3, -34, 23, 5.85, -30] },
  { kod: 'AK-1 ΔΩΜ-2', eidos: 'ΔΩΜΑΤΙΟ', zoni: 'AK-1', gid: 'R2', bb: [23, 3, -34, 26, 5.85, -30] },
];

test('πλαίσιο με δωμάτια στο GLB χώρων: ταύτιση δωματίου με δωμάτιο, όχι κέντρο του ακινήτου', () => {
  const pl = plaisioMeletis(DOM, XOROI_DOM, {});
  assert.deepEqual([pl.ok, pl.pigi, pl.zevgi, r3(pl.x0), r3(pl.y0), pl.stathmi], [true, 'domatia', 2, 20, 30, 3]);
  assert.deepEqual(seV3(pl, 300, 200).map(r3), [23, 3, -32], 'ο κοινός τοίχος των δύο δωματίων στη θέση του');
  const pal = plaisioMeletis(DOM, XOROI_DOM.slice(0, 1), {});
  assert.equal(pal.pigi, 'eythygrammisi', 'χωρίς δωμάτια στο GLB: η παλιά ευθυγράμμιση');
  assert.notEqual(r3(pal.x0), 20, 'και η παλιά απέχει, γιατί το ακίνητο έχει ημιυπαίθριο');
  assert.equal(plaisioMeletis(DOM, XOROI_DOM, { plaisio: { x0: 1, y0: 2 } }).pigi, 'parametros', 'δοσμένο πλαίσιο υπερισχύει');
});

test('ταύτιση δωματίων: η διάμεσος αγνοεί ένα δωμάτιο εκτός θέσης· στάθμη από τα δωμάτια αν λείπει το ακίνητο', () => {
  const lathos = { kod: 'AK-1 ΔΩΜ-3', eidos: 'ΔΩΜΑΤΙΟ', gid: 'R3', bb: [26.55, 3, -31, 27.55, 5.85, -30] };   // 55 εκ. έξω
  const D3 = { ...DOM, rooms: [...DOM.rooms.slice(0, 2), { global_id: 'R3', p: [[600, 0], [700, 0], [700, 100], [600, 100]] }] };
  const t = taytisiDomation(D3, [...XOROI_DOM, lathos], 100);
  assert.deepEqual([t.zevgi, r3(t.x0), r3(t.y0)], [3, 20, 30]);
  const pl = plaisioMeletis({ rooms: DOM.rooms }, XOROI_DOM.slice(1), { ffl: null });
  assert.deepEqual([pl.pigi, pl.stathmi], ['domatia', 3]);
  assert.equal(plaisioMeletis(DOM, XOROI_DOM, { ffl: 3.1 }).stathmi, 3.1, 'η FFL του ορόφου όπως πριν');
  assert.equal(taytisiDomation({ rooms: [{ global_id: 'R1' }] }, XOROI_DOM, 100), null, 'δωμάτιο χωρίς πολύγωνο');
  assert.equal(taytisiDomation(DOM, [], 100), null);
});

test('προσάρτηση: η ομάδα παίρνει θέση / κλίμακα και μπαίνει μέσω v3.stroseis.vale', () => {
  const log = [];
  const omada = { name: '', position: { set: (...a) => log.push(['pos', a]) }, scale: { setScalar: s => log.push(['scale', s]) } };
  const v3 = { stroseis: { vale: o => { log.push(['vale', o === omada]); return () => log.push(['vgale']); } } };
  const vgale = prosartise(v3, omada, { x0: 9, y0: 13, k: 100, stathmi: 3 });
  vgale();
  assert.deepEqual(log, [['pos', [9, 3, -13]], ['scale', 0.01], ['vale', true], ['vgale']]);
  assert.equal(omada.name, 'meleti-stroseis');
});

function psevtikoDoc() {
  const ftiaxe = tag => ({ tag, children: [], hidden: false, style: { cssText: '' }, attrs: {}, textContent: '', dataset: {},
    append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; } });
  return { createElement: ftiaxe };
}
const psevtikoThree = () => ({ Group: class { constructor() { this.position = { set: () => {} }; this.scale = { setScalar: () => {} }; } } });

test('πλαίσιο v3: άλλη έκδοση ⇒ ορατή προειδοποίηση (role alert)· οι στρώσεις μπαίνουν με το THREE του v3', async () => {
  const doc = psevtikoDoc(), goneas = doc.createElement('div'), mpikan = [];
  const v3 = { stroseis: { vale: o => { mpikan.push(o); return () => {}; } } };
  let dothike = null;
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X-1', meleti: D, plaisio: { x0: 9, y0: 13 }, three: async () => psevtikoThree(),
    stroseis: arg => { dothike = arg; return new arg.THREE.Group(); },
    anoixe: async () => ({ ok: true, v3, euretirio: { pigi: { eggrafo: 'ALLO.ifc', sha256: B } }, xoroiFeats: XOROI }) });
  await p.deixe(true);
  assert.equal(p.katastasi(), 'etoimo');
  const e = goneas.children[0].children.find(x => x.className === 'meleti-v3-ekdosi');
  assert.equal(e.hidden, false);
  assert.equal(e.attrs.role, 'alert');
  assert.equal(e.dataset.katastasi, 'alli');
  assert.match(e.textContent, /άλλη έκδοση του μοντέλου/);
  assert.ok(e.style.cssText.includes(XROMATA_EKDOSIS.alli));
  assert.equal(p.ekdosi().katastasi, 'alli');
  assert.equal(mpikan.length, 1);
  assert.equal(dothike.v3, v3);
  assert.equal(dothike.plaisio.pigi, 'parametros');
  assert.equal(p.apotelesma().plaisio.x0, 9);
});

test('πλαίσιο v3: ίδια έκδοση ⇒ ήπια ένδειξη (role status)· χωρίς χώρο ⇒ μήνυμα, καμία στρώση', async () => {
  const doc = psevtikoDoc(), goneas = doc.createElement('div'), mpikan = [];
  const v3 = { stroseis: { vale: o => { mpikan.push(o); return () => {}; } } };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X-9', meleti: { paragogi: { sha256_ifc: A }, rooms: [] }, three: async () => psevtikoThree(),
    stroseis: ({ THREE }) => new THREE.Group(),
    anoixe: async () => ({ ok: true, v3, euretirio: { pigi: { sha256: A } }, xoroiFeats: XOROI }) });
  await p.deixe(true);
  const pl = goneas.children[0];
  const e = pl.children.find(x => x.className === 'meleti-v3-ekdosi');
  assert.equal(e.attrs.role, 'status');
  assert.equal(e.dataset.katastasi, 'idia');
  assert.equal(mpikan.length, 0);
  assert.match(pl.children.find(x => x.className === 'meleti-v3-minima').textContent, /δεν τοποθετούνται/);
});

// ΦΕΡ-ΜΕΛ-01 (#532): το IfcSpace κάθεται στη στάθμη L (πάνω στην πλάκα)· η μελέτη μετρά από το τελικό δάπεδο (FFL, +0,10).
// Με το κάτω άκρο του IfcSpace οι στρώσεις έπεφταν 10 εκ. χαμηλά, μέσα στις επενδύσεις δαπέδου (z-fighting).
test('ΦΕΡ-ΜΕΛ-01: στάθμη = FFL του ορόφου όταν υπάρχει· η στάθμη της μελέτης / παραμέτρου υπερισχύει· αλλιώς το IfcSpace', () => {
  assert.equal(stathmiDapedou({ stathmes: { L: 3, FFL: 3.1 } }), 3.1);
  for (const fo of [null, {}, { stathmes: {} }, { stathmes: { FFL: null } }, { stathmes: { FFL: '' } }, { stathmes: { FFL: 'x' } }])
    assert.equal(stathmiDapedou(fo), null);
  const pl = plaisioMeletis(D, XOROI, { ffl: 3.1 });
  assert.equal(pl.stathmi, 3.1, 'από την FFL, όχι από το bb του IfcSpace (3)');
  assert.deepEqual(seV3(pl, 400, 500).map(r3), [13, 3.1, -17]);
  assert.equal(plaisioMeletis(D, XOROI, { ffl: null }).stathmi, 3, 'χωρίς FFL: το IfcSpace, όπως πριν');
  assert.equal(plaisioMeletis(D, XOROI, { plaisio: { x0: 9, y0: 13, stathmi: 7 }, ffl: 3.1 }).stathmi, 7, 'ρητή στάθμη υπερισχύει');
});

test('ΦΕΡ-ΜΕΛ-01: ο v3 της μελέτης παίρνει τη στάθμη FFL του ορόφου του ακινήτου από το ευρετήριο του μοντέλου', async () => {
  const doc = psevtikoDoc(), goneas = doc.createElement('div');
  const v3 = { stroseis: { vale: () => () => {} } };
  const euretirio = { orofoi: [{ id: 0, stathmes: { L: -3, FFL: -2.9 } }, { id: 1, stathmes: { L: 3, FFL: 3.1 } }] };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X-1', meleti: D, three: async () => psevtikoThree(),
    stroseis: ({ THREE }) => new THREE.Group(),
    anoixe: async () => ({ ok: true, v3, orofos: '1', euretirio, xoroiFeats: XOROI }) });
  await p.deixe(true);
  assert.equal(p.apotelesma().plaisio.stathmi, 3.1);
});
