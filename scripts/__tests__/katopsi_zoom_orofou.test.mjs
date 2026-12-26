// ΚΑΤ-ΖΟΥΜ-ΟΡ-01 (#949): η αλλαγή ορόφου ή πηγής κρατά το ζουμ και τη θέση της κάτοψης· στο πρώτο άνοιγμα και όταν πηδάμε
// σε στοιχείο ή όψη άλλου ορόφου φαίνεται όλος ο όροφος. Τρέχει ο ίδιος ο κώδικας του public/index.html, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');

/** Το κομμάτι της σελίδας από το `apo` ως πριν από το `os` (το `apo` υπάρχει ακριβώς μία φορά). */
function kommati(apo, os) {
  assert.equal(SELIDA.split(apo).length, 2, `μία φορά στη σελίδα: ${apo}`);
  const a = SELIDA.indexOf(apo), t = SELIDA.indexOf(os, a + apo.length);
  assert.ok(t > a, `τέλος κομματιού: ${os}`);
  return SELIDA.slice(a, t);
}

const OLOS = { 1: '-1 -11 22 12', 2: '-1 -21 32 22' };   // bbox + 1 μ. γύρω γύρω
const ZOUM = [3, -7, 4, 2.5];

function selida() {
  const x = { viewBox: null, akolouthoi: [], sync: 0, polla: 0 };
  const ekkinisi = SELIDA.match(/\n((?:fit\(\);[^\n]*\n)?all\(\);)\n\};\n<\/script>/);
  assert.ok(ekkinisi, 'η εκκίνηση της σελίδας');
  const api = new Function('x', `
    const E = {orofoi: [{f: 1, name: 'Α', bbox: [0, 0, 20, 10]}, {f: 2, name: 'Β', bbox: [0, 0, 30, 20]}]};
    const st = {f: 1, c: 'c', v: {}, on: {}, sel: null}, koumpia = {}, $ = s => koumpia[s] ||= {textContent: '', innerHTML: ''};
    const svg = {setAttribute: (k, v) => { if (k === 'viewBox') x.viewBox = v; }}, G = {innerHTML: '', querySelectorAll: () => []};
    const document = {querySelectorAll: () => []}, console = globalThis.console;
    const keno = () => {}, ovsum = keno, ypov = keno, notes = keno, layers = keno, table = keno, slist = keno, tabs = keno, barh = keno,
      info = keno, header = keno, overview = keno, totals = keno, save = keno, pressAll = keno, pes = keno, select = keno;
    const allLayers = () => [], drawLayer = () => '', V3 = {sync: () => { x.sync++; }}, sioph = f => f();
    const v3 = {on: (g, f) => { x[g] = f; }, opsi: {anoixe: async () => ({ok: true})}, epilogi: {polla: () => { x.polla++; }}, stoixeia: () => ({})};
    const flo = () => null, fid = () => String(st.f), perioxesKatopsis = () => [], SO = {orofosKatopsis: f => +f, perioxesGiaEpilogi: () => []};
    ${kommati('function draw() {', 'function notes() {')}
    ${kommati('function all() {', '// ---')}
    ${kommati('let vb = [0, 0, 1, 1];', 'const toSvg')}
    metaVB.push(() => x.akolouthoi.push(st.f));
    ${kommati('function pickV(v) {', '\n')}
    ${kommati("$('#floors').onclick =", '\n')}
    ${kommati("v3.on('fantasma', ", '// leitourgia')}
    ${kommati('async function anoixeOpsi(', 'function apothikeyse')}
    ${kommati('function katopsiApo3d(', "v3.on('epilogi'")}
    ${ekkinisi[1]}
    return {st, setVB, fit, pickV, anoixeOpsi, katopsiApo3d,
      koumpiOrofou: f => $('#floors').onclick({target: {closest: () => ({dataset: {f: String(f)}})}})};`)(x);
  return { ...api, x };
}

test('ΚΑΤ-ΖΟΥΜ-ΟΡ-01 πρώτο άνοιγμα: όλος ο όροφος', () => {
  assert.equal(selida().x.viewBox, OLOS[1]);
});

test('ΚΑΤ-ΖΟΥΜ-ΟΡ-01 αλλαγή ορόφου (κουμπί, όροφος στο 3D) ή πηγής: ίδιο ζουμ και θέση, το 3D ακολουθεί', () => {
  for (const [ti, kane, f] of [
    ['κουμπί ορόφου', s => s.koumpiOrofou(2), 2],
    ['όροφος-φάντασμα στο 3D', s => s.x.fantasma({ orofos: '2' }), 2],
    ['πηγή', s => s.pickV('b'), 1],
  ]) {
    const s = selida();
    s.setVB(...ZOUM);
    const prin = s.x.sync;
    kane(s);
    assert.equal(s.st.f, f, ti);
    assert.equal(s.x.viewBox, ZOUM.join(' '), ti);
    assert.equal(s.x.sync, prin + 1, ti);
  }
});

test('ΚΑΤ-ΖΟΥΜ-ΟΡ-01 καρφίτσες, μέτρηση και κλίμακα μαθαίνουν τον νέο όροφο, αν και το παράθυρο δεν άλλαξε', () => {
  const s = selida();
  s.setVB(...ZOUM);
  s.x.akolouthoi.length = 0;
  s.koumpiOrofou(2);
  assert.deepEqual(s.x.akolouthoi, [2]);
});

test('ΚΑΤ-ΖΟΥΜ-ΟΡ-01 «όλος ο όροφος» μετά την αλλαγή: τα όρια του νέου ορόφου', () => {
  const s = selida();
  s.setVB(...ZOUM);
  s.koumpiOrofou(2);
  s.fit();
  assert.equal(s.x.viewBox, OLOS[2]);
});

test('ΚΑΤ-ΖΟΥΜ-ΟΡ-01 άλμα σε στοιχείο ή αποθηκευμένη όψη άλλου ορόφου: κερδίζει η εστίαση· στον ίδιο όροφο μένει το ζουμ', async () => {
  const s = selida();
  s.setVB(...ZOUM);
  s.katopsiApo3d({ orofos: '1', id: 7 });
  assert.equal(s.x.viewBox, ZOUM.join(' '), 'ίδιος όροφος');
  s.katopsiApo3d({ orofos: '2', id: 7 });
  assert.equal(s.x.viewBox, OLOS[2]);
  assert.equal(s.x.polla, 1);

  const o = selida();
  o.setVB(...ZOUM);
  await o.anoixeOpsi({ orofos: '1' });
  assert.equal(o.x.viewBox, ZOUM.join(' '), 'ίδιος όροφος');
  await o.anoixeOpsi({ orofos: '2' });
  assert.equal(o.x.viewBox, OLOS[2]);
});
