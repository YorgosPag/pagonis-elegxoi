// ADR-0024: έπιπλα και Η/Μ όλων των επιπέδων της μεζονέτας στο 3D. Ο αληθινός κώδικας στρώσεων της meleti.html, το αληθινό
// three.js και η αληθινή εγγραφή επιλογής· ψεύτικος μόνο ο υπόλοιπος viewer. Συνθετικά δεδομένα.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kelyfosStroseon } from './stroseis_kelyfous.mjs';
import { readFileSync } from 'node:fs';
import { epilexeEpipedo, KEIMENA, OLA } from '../../public/v3/epipeda_meletis.js';
import { OROFOS_STROSEON } from '../../public/v3/orofos_stroseon.js';
const THREE = await import('three');
const { eggrafiStroseon } = await import('../../public/v3/eggrafi_stroseon.js');
const { einaiOrato } = await import('../../public/v3/epilogi_stroseon.js');
const { plaisioMeleti3d } = await import('../../public/v3/meleti3d_selida.js');

const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const epiplo = (kwd, perigrafh, x, y) => ({ kwd, n: 'ΤΡΑΠΕΖΙ', perigrafh, xwros: 'Σ', p: R(x, y, x + 100, y + 60), y0: 0, y1: 75 });
/** Μελέτη ενός επιπέδου: ένας χώρος, έπιπλα, ένας διακόπτης (ίδιο σημείο του κτιρίου σε κάθε επίπεδο), μία πόρτα ντουλάπας. x0, y0 = η αρχή του πλαισίου του. */
const epipedo = (orofos, x0, y0, epipla) => ({
  paragogi: { orofos, plaisio: { x0, y0, ana_metro: 100 } },
  rooms: [{ id: 'Σ', name: `Χώρος ${orofos}`, p: R(0, 0, 500, 400), fill: '#ffffff', area: 20, zwnh: 'ημέρας', hk: '2,70' }],
  epipla, symvola: [{ t: 'switch', x: 150 - 100 * x0, z: 50 }], anoigmata: [], koufwmata: [], zwnes: [], diadromh: [], themata: [],
  metopes: [{ t: 'door', l: 'fylla_ntoul', n: 'ΝΤΟΥΛΑΠΑ', kwd: 'Ε9', per: 'Ντουλάπα', ax: 'y', fc: 300, a0: 10, a1: 60, y0: 10, y1: 200, out: 1, hg: 0 }],
});
const KATO = () => epipedo('02', 1, 2, [epiplo('Ε1', 'Τραπέζι', 100, 100)]);
const PANO = () => epipedo('03', 1.5, 2, [epiplo('Ε1', 'Τραπέζι', 100, 100), epiplo('Ε2', 'Γραφείο', 300, 200)]);
const mezoneta = () => ({ ...KATO(), epipeda: [{ orofos: '02', onoma: '2ος' }, { orofos: '03', onoma: '3ος', meleti: PANO() }] });
const FFL = { 2: 3.1, 3: 6.2 };

const stoixeio = tag => ({
  tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {},
  append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; },
});
/** Ανοίγει το 3D της μελέτης D. palio = κέλυφος χωρίς stroseisAllou. */
async function anoixe(D, { palio = false, orofoi = ['2', '3'] } = {}) {
  const k = kelyfosStroseon(D), log = [];
  let rec = null, epilegmena = [];
  const v3 = {
    stroseis: { vale: (o, r) => { rec = eggrafiStroseon(o, r); return () => { rec.apothesi(); log.push('vgale'); }; } },
    kamera: { orise() {}, estiasi: () => log.push('estiasi') }, sxediase() {}, stoixeia: () => [],
    epilogi: { epilegmena: () => epilegmena, katharise() { epilegmena = []; log.push('katharise'); }, vres: () => [] },
  };
  const doc = { createElement: stoixeio, addEventListener() {}, removeEventListener() {} }, goneas = stoixeio('div');
  const warn = console.warn, konsola = [];
  console.warn = (...x) => konsola.push(x.map(String).join(' '));
  const p = plaisioMeleti3d(doc, {
    goneas, kwd: 'K-QQ-2.05', meleti: D, themata: false, three: async () => THREE, stroseis: k.stroseis,
    ...(palio ? {} : { stroseisAllou: k.stroseisAllou }), perigrafi: i => k.INFO[i],
    anoixe: async () => ({
      ok: true, v3, orofos: String(Number(D.paragogi.orofos)), epipeda: orofoi.map(orofos => ({ orofos, xoroiFeats: [] })), xoroiFeats: [],
      euretirio: { orofoi: ['2', '3'].map(id => ({ id, stathmes: { FFL: FFL[id] } })) },
      deixeEpipeda: async id => { log.push(['epipeda', id]); return { ok: true }; },
    }),
  });
  try { await p.deixe(true); } finally { console.warn = warn; }
  const pl = goneas.children[0], riza = p.apotelesma().stroseis;
  const klasi = c => pl.children.find(x => x.className?.startsWith(c));
  riza?.updateMatrixWorld(true);
  const vres = (titlos, l) => { const a = []; riza.traverse(o => { if (o.isMesh && (l ? o.userData.l === l : k.INFO[o.userData.i]?.[0] === titlos)) a.push(o); }); return a; };
  return {
    p, k, log, rec, riza, vres, konsola, minima: klasi('meleti-v3-minima').textContent,
    epilexe: l => { epilegmena = l; },
    koumpi: async t => { klasi('meleti-v3-omades').children.find(x => x.className.startsWith('meleti-v3-epipeda')).children.find(b => b.dataset.epipedo === t).onclick(); await new Promise(r => setTimeout(r)); },
    orata: titlos => vres(titlos).map(einaiOrato),
  };
}
const kentro = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).toArray().map(v => Math.round(v * 1000) / 1000);
const TRAPEZI = 'Ε1 — Τραπέζι', GRAFEIO = 'Ε2 — Γραφείο';

test('και τα δύο επίπεδα μαζί: κάθε έπιπλο και σημείο Η/Μ στη στάθμη και στη θέση του επιπέδου του', async () => {
  const s = await anoixe(mezoneta());
  // κέντρο = αρχή του πλαισίου + (150, 130) εκ., ύψος = FFL + 1 εκ. (DY_STROSEON) + 37,5 εκ.
  assert.deepEqual(s.vres(TRAPEZI).map(kentro), [[2.5, 3.485, -3.3], [3, 6.585, -3.3]]);
  assert.deepEqual(s.vres('Διακόπτης').map(kentro), [[1.5, 4.16, -2.5], [1.5, 7.26, -2.5]], 'ο ένας ακριβώς πάνω από τον άλλο');
  assert.equal(s.minima, '', 'δεν λέει πια ότι τα έπιπλα είναι σε ένα μόνο επίπεδο');
  assert.equal(new Set(s.vres(null, 'fylla_ntoulapes').map(o => o.userData.i).filter(i => i != null)).size, 2, 'ίδια στρώση για τις ντουλάπες και των δύο: τα φίλτρα τις πιάνουν μαζί');
  assert.equal(s.k.OPN.length, 2, 'και τα φύλλα των δύο επιπέδων ανοίγουν');
});

test('από τη σελίδα του πάνω επιπέδου: το ίδιο 3D, με το κάτω στη δική του στάθμη', async () => {
  const s = await anoixe(epilexeEpipedo(mezoneta(), '3').meleti);
  assert.deepEqual(s.vres(TRAPEZI).map(kentro), [[3, 6.585, -3.3], [2.5, 3.485, -3.3]]);
});

test('ένα επίπεδο: μόνο τα δικά του έπιπλα, και στην ακτίνα της επιλογής· «Όλα» τα ξαναφέρνει', async () => {
  const s = await anoixe(mezoneta());
  assert.deepEqual(s.orata(TRAPEZI), [true, true]);
  s.epilexe([{ orofos: OROFOS_STROSEON, id: 0 }]);
  await s.koumpi('3');
  assert.deepEqual([s.orata(TRAPEZI), s.orata(GRAFEIO)], [[false, true], [true]]);
  assert.deepEqual(s.log, [['epipeda', '3'], 'katharise', 'estiasi']);
  const orata = s.rec.koutia().filter(Boolean);
  assert.ok(orata.length && orata.every(b => b[1] > 6), 'κανένα στοιχείο του κρυφού επιπέδου δεν επιλέγεται');
  await s.koumpi('2');
  assert.deepEqual([s.orata(TRAPEZI), s.orata(GRAFEIO)], [[true, false], [false]]);
  await s.koumpi(OLA);
  assert.deepEqual(s.orata(TRAPEZI), [true, true]);
});

test('επιλογή: κάθε στοιχείο περιγράφεται από τη μελέτη του επιπέδου του, τα σύνολα δεν μπλέκονται', async () => {
  const s = await anoixe(mezoneta());
  const f = s.rec.feats.filter(x => x.n === TRAPEZI || x.n === GRAFEIO);
  assert.deepEqual(f.map(x => [x.n, x.kleidi, x.diastaseis]), [
    [TRAPEZI, 'meleti:0', '100 × 60 × 75 εκ.'], [TRAPEZI, '3/meleti:0', '100 × 60 × 75 εκ.'], [GRAFEIO, '3/meleti:1', '100 × 60 × 75 εκ.']]);
  assert.deepEqual(f.map(x => s.k.INFO[x.i][1].find(([k]) => k === 'Επίπεδο')?.[1]), [undefined, '3ος', '3ος']);
});

test('«Δείξε στο 3D»: ο ίδιος τίτλος στο άλλο επίπεδο δεν τονίζεται· στοιχείο κρυφού επιπέδου το ξαναφέρνει', async () => {
  const s = await anoixe(mezoneta()), titlos = j => s.k.INFO[j]?.[0];
  s.k.INFO.push(['Διακόπτης', []]);   // η γραμμή της κάτοψης: δικός της δείκτης, κουτί χωρίς ύψος (getBBox)
  assert.equal(s.p.fantasma({ i: s.k.INFO.length - 1, titlos, geo: { bb: [40, 40, 60, 60] } }), 1, 'μόνο ο διακόπτης του επιπέδου της κάτοψης');
  s.p.fantasma(null);
  const pano = s.vres(GRAFEIO)[0].userData.i;
  await s.koumpi('2');
  assert.equal(s.p.fantasma({ i: pano, titlos, geo: s.k.GEO[pano] }), 1, 'το γραφείο του πάνω, ενώ φαινόταν μόνο το κάτω');
  await new Promise(r => setTimeout(r));
  assert.deepEqual(s.log.at(-1), ['epipeda', null]);
  assert.deepEqual(s.orata(TRAPEZI), [true, true]);
});

test('αφαίρεση: ελευθερώνεται κάθε γεωμετρία, υλικό και εικόνα ετικέτας όλων των επιπέδων', async () => {
  const s = await anoixe(mezoneta()), menoun = new Set();
  s.riza.traverse(o => { for (const x of [o.geometry, o.material, o.material?.map]) if (x) { menoun.add(x); x.addEventListener('dispose', () => menoun.delete(x)); } });
  assert.ok(menoun.size > 20);
  s.p.apotelesma().vgaleStroseis();
  assert.equal(menoun.size, 0);
  assert.ok(s.log.includes('vgale'));
});

test('μονώροφο και παλιά μελέτη: ίδιες στρώσεις με πριν· παλιό κέλυφος ή μελέτη χωρίς epipeda το λέει', async () => {
  const mono = await anoixe(KATO(), { orofoi: ['2'] });
  assert.equal(mono.riza.children.length, 1);
  assert.deepEqual([mono.vres(TRAPEZI).map(kentro), mono.minima], [[[2.5, 3.485, -3.3]], '']);
  assert.equal((await anoixe(KATO())).minima, KEIMENA.stroseis('2', false));
  const palio = await anoixe(mezoneta(), { palio: true });
  assert.deepEqual([palio.vres(TRAPEZI).length, palio.minima], [1, KEIMENA.stroseis('2ος', true)]);
  await palio.koumpi('3');
  assert.deepEqual(palio.orata(TRAPEZI), [false], 'στο άλλο επίπεδο δεν μένουν τα έπιπλα της κάτοψης');
});

test('κλίμακα ανά επίπεδο: μελέτη με άλλες μονάδες μπαίνει στο ίδιο μέγεθος και στη στάθμη της', async () => {
  const D = mezoneta(), pano = D.epipeda[1].meleti;
  pano.paragogi.plaisio.ana_metro = 50;
  const s = await anoixe(D), b = new THREE.Box3().setFromObject(s.vres(GRAFEIO)[0]), r = v => Math.round(v * 1000) / 1000;
  assert.deepEqual([r(b.max.x - b.min.x), r(b.min.y), r(b.min.x)], [2, 6.22, 7.5], '100 μονάδες = 2 μ., αρχή στο FFL + 1 μονάδα');
  const x = s.rec.feats.find(f => f.n === GRAFEIO);
  assert.equal(x.kleidi, '3/meleti:1', 'το κουτί γυρίζει στις μονάδες της μελέτης του, αλλιώς δεν ταυτίζεται');
});

test('«Δείξε στο 3D» στο πάνω επίπεδο: το κουτί μετρά στο σύστημα του επιπέδου του', async () => {
  const D = mezoneta();
  D.epipeda[1].meleti.epipla.push({ ...epiplo('Ε2', 'Γραφείο', 300, 270) }, { ...epiplo('Ε2', 'Γραφείο', 0, 0) });
  const s = await anoixe(D), i = s.vres(GRAFEIO)[0].userData.i;
  assert.equal(s.p.fantasma({ i, titlos: j => s.k.INFO[j]?.[0], geo: { bb: [300, 200, 400, 330], y0: 0, y1: 75 } }), 2, 'και το δεύτερο ίδιο μέσα στο κουτί, όχι το τρίτο έξω');
});

test('εύρημα με κρυφό το επίπεδο της κάτοψης: ξαναφαίνονται όλα, και από το 3D και από τη λίστα της σελίδας', async () => {
  const f = { k: 'x', refs: [{ polys: [R(100, 100, 100, 60)], y0: 0, y1: 75 }] };
  const s = await anoixe(mezoneta());
  for (const deixe of [() => s.p.evrima(f), () => goFinding(s.p)]) {
    await s.koumpi('3');
    assert.deepEqual(s.orata(TRAPEZI), [false, true]);
    s.log.length = 0;
    deixe();
    assert.deepEqual([s.orata(TRAPEZI), s.log[0]], [[true, true], ['epipeda', null]]);
    await new Promise(r => setTimeout(r));
  }
  s.log.length = 0;
  s.p.fanerose();
  assert.deepEqual(s.log, [], 'όλα φαίνονται ήδη: καμία νέα φόρτωση');
});
/** Το κλικ σε εύρημα, ο αληθινός κώδικας της σελίδας με ανοιχτό το 3D του v3. */
function goFinding(V3P) {
  const html = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const kodikas = html.slice(html.indexOf('function goFinding(j){'), html.indexOf("document.getElementById('chk').addEventListener('click'"));
  const doc = { querySelectorAll: () => [], getElementById: () => ({ hidden: true }) };
  new Function('V3P', 'document', `const FND=[{i:0,refs:[{t:'e'}]}],show=()=>{},clrHL=()=>{},FBB=()=>[0,0,1,1],mode3=true,naiV3=()=>true;${kodikas};goFinding(0)`)(V3P, doc);
}

test('χαλασμένη μελέτη ενός επιπέδου: μπαίνουν τα υγιή, μήνυμα και κονσόλα λένε ποιο λείπει', async () => {
  const VLAVES = {
    'σκάει το χτίσιμο': d => { d.epipla = [null]; }, 'λείπει ο πίνακας': d => { d.symvola = undefined; },
    'μετώπη null': d => { d.metopes = [null]; }, 'χωρίς πλαίσιο': d => { d.rooms = null; delete d.paragogi.plaisio; },
  };
  for (const [ti, xalase] of Object.entries(VLAVES)) {
    const D = mezoneta();
    xalase(D.epipeda[1].meleti);
    const s = await anoixe(D);
    assert.deepEqual([s.vres(TRAPEZI).map(kentro), s.minima], [[[2.5, 3.485, -3.3]], KEIMENA.xalasmena(['3ος'])], ti);
    assert.ok(s.konsola.length === 1 && s.konsola[0].includes('3ος'), ti);
    assert.equal(s.k.OPN.length, 1, `${ti}: δεν μένουν κινητά μισοχτισμένου επιπέδου`);
    await s.koumpi('3');
    assert.deepEqual(s.orata(TRAPEZI), [false]);
  }
  const D = mezoneta();
  D.symvola = undefined;   // το επίπεδο της κάτοψης
  const s = await anoixe(D);
  assert.deepEqual([s.vres(TRAPEZI).map(kentro), s.minima], [[[3, 6.585, -3.3]], KEIMENA.xalasmena(['2ος'])]);
  assert.ok(s.konsola[0].includes('2'));
  const mono = await anoixe({ ...KATO(), symvola: undefined }, { orofoi: ['2'] });
  assert.match(mono.minima, /^Οι στρώσεις της μελέτης δεν μπήκαν:/, 'μονώροφο: όπως πριν');
});

test('χαλασμένο epipeda: το 3D ανοίγει με τη μελέτη της κάτοψης', async () => {
  for (const epipeda of [{}, 'x', [null, null], [null, { orofos: '03', onoma: '3ος', meleti: PANO() }]]) {
    const s = await anoixe({ ...KATO(), epipeda });
    assert.deepEqual([s.vres(TRAPEZI).length, s.minima, s.konsola], [1, KEIMENA.stroseis('2', false), []], JSON.stringify(epipeda).slice(0, 20));
  }
});
