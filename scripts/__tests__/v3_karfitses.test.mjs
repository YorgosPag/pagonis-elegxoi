// ΘΕΜ-01 (#61), βήμα 3: καρφίτσες θεμάτων στο 3D (karfitses.js). Θέση μόνο από τα στοιχεία του θέματος (IfcGuid → κουτί),
// χρώμα + γράμμα κατάστασης, φίλτρα, κλικ → άνοιγμα, κρυφές πίσω από την κάμερα / έξω από την οθόνη / κομμένες από τομή.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { thesiKarfitsas, karfitsesApoThemata, karfitses, XROMATA_KATASTASIS, GRAMMA_KATASTASIS, KEIMENO_KATASTASIS, antithesi } = await import('../../public/v3/karfitses.js');
const { KATASTASEIS } = await import('../../public/v3/themata.js');
const { filtroThematon } = await import('../../public/v3/filtro_thematon.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');

test('κάθε κατάσταση του ΣΥΝ-01 έχει χρώμα και γράμμα (όχι μόνο χρώμα, WCAG 1.4.1)', () => {
  assert.deepEqual(Object.keys(XROMATA_KATASTASIS), [...KATASTASEIS]);
  assert.deepEqual(Object.keys(GRAMMA_KATASTASIS), [...KATASTASEIS]);
  assert.equal(new Set(Object.values(XROMATA_KATASTASIS)).size, KATASTASEIS.length);
});

test('αντίθεση γράμματος / φόντου ≥ 4,5:1 σε κάθε κατάσταση (WCAG 1.4.3)', () => {
  assert.equal(antithesi('#000000', '#ffffff').toFixed(0), '21');
  assert.equal(antithesi('#777777', '#777777'), 1);
  assert.deepEqual(Object.keys(KEIMENO_KATASTASIS), [...KATASTASEIS]);
  for (const k of KATASTASEIS) {
    const l = antithesi(XROMATA_KATASTASIS[k], KEIMENO_KATASTASIS[k]);
    assert.ok(l >= 4.5, `${k}: ${l.toFixed(2)}:1`);
  }
  assert.ok(antithesi(XROMATA_KATASTASIS['Προς έλεγχο'], '#ffffff') < 4.5, 'το λευκό στο κίτρινο θα αποτύγχανε (η αιτία της αλλαγής)');
});

test('θέση: κέντρο των κουτιών, πάνω από την κορυφή· κανένα έγκυρο κουτί = null', () => {
  assert.deepEqual(thesiKarfitsas([[0, 0, 0, 2, 3, 4]]), [1, 3.3, 2]);
  assert.deepEqual(thesiKarfitsas([[0, 0, 0, 2, 3, 4], [4, 1, 0, 6, 5, 2]], 0), [3, 5, 2]);
  assert.equal(thesiKarfitsas([null, [1, 2], [0, 0, 0, NaN, 1, 1]]), null);
  assert.equal(thesiKarfitsas([]), null);
  assert.equal(thesiKarfitsas(null), null);
});

const BB = { '1#0': [0, 3, 0, 1, 6, 1], '1#1': [4, 3, 4, 5, 6, 5], '2#0': [0, 6, 0, 1, 9, 1] };
const GID = { G0: [{ orofos: '1', id: 0 }], G1: [{ orofos: '1', id: 1 }], G2: [{ orofos: '2', id: 0 }] };
const vres = g => GID[g] ?? [];
const bbGia = s => BB[`${s.orofos}#${s.id}`] ?? null;
const thema = (guid, katastasi, stoixeia, akinito = null) => ({ v: 1, thema: { guid, titlos: `Θέμα ${guid}`, katastasi, stoixeia }, akinito });

test('καρφίτσες από θέματα: μόνο με στοιχεία που βρίσκονται· φίλτρα ορόφων, ακινήτου, κατάστασης· gid λίστα', () => {
  const th = [
    thema('a', 'Ανοιχτό', ['G0', 'G1']), thema('b', 'Κλειστό', ['G2'], 'A-DI-2.03'), thema('c', 'Προς έλεγχο', ['ΑΓΝΩΣΤΟ']),
    thema('d', 'Άγνωστη', ['G0']), { guid: 'e', titlos: 'σκέτο θέμα ΣΥΝ-01', katastasi: 'Σε εξέλιξη', stoixeia: [['G1', 'G2']] },
  ];
  const ola = karfitsesApoThemata(th, vres, bbGia);
  assert.deepEqual(ola.map(k => [k.guid, k.xroma, k.gramma]), [['a', '#d62d20', 'Α'], ['b', '#2e9d4f', '✓'], ['e', '#e8731a', 'Ε']]);
  assert.deepEqual(ola[0].thesi, [2.5, 6.3, 2.5]);
  assert.deepEqual(ola[2].orofoi, ['1', '2']);
  assert.deepEqual(karfitsesApoThemata(th, vres, bbGia, { orofoi: ['1'] }).map(k => k.guid), ['a', 'e'], 'ο όροφος 2 δεν φαίνεται');
  assert.deepEqual(karfitsesApoThemata(th, vres, bbGia, { orofoi: ['1'] })[1].thesi, [4.5, 6.3, 4.5], 'μόνο τα στοιχεία των ορατών ορόφων');
  assert.deepEqual(karfitsesApoThemata(th, vres, bbGia, { akinito: 'A-DI-2.03' }).map(k => k.guid), ['a', 'b', 'e'], 'θέμα χωρίς ακίνητο φαίνεται παντού');
  assert.deepEqual(karfitsesApoThemata(th, vres, bbGia, { akinito: 'Β' }).map(k => k.guid), ['a', 'e']);
  assert.deepEqual(karfitsesApoThemata(th, vres, bbGia, { katastaseis: ['Κλειστό'] }).map(k => k.guid), ['b']);
  assert.deepEqual(karfitsesApoThemata(null, vres, bbGia), []);
});

// --- ο viewer, με ψεύτικο έγγραφο
function eggrafo() {
  const doc = { defaultView: { matchMedia: () => ({ matches: false }) } };
  doc.createElement = tag => {
    const e = new EventTarget();
    Object.assign(e, { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, paidia: [], goneas: null, hidden: false, textContent: '', title: '' });
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => e.attrs[k] ?? null;
    e.append = (...p) => { for (const x of p) { if (x.goneas) x.remove(); x.goneas = e; e.paidia.push(x); } };
    e.remove = () => { if (e.goneas) e.goneas.paidia = e.goneas.paidia.filter(x => x !== e); e.goneas = null; };
    Object.defineProperty(e, 'firstChild', { get: () => e.paidia[0] ?? null });
    return e;
  };
  return doc;
}
function neoCtx() {
  const doc = eggrafo(), goneas = doc.createElement('div');
  const canvas = { ownerDocument: doc, parentElement: goneas, clientWidth: 800, clientHeight: 600, offsetLeft: 0, offsetTop: 0 };
  const k = kameres(); valeAnalogia(k, 4 / 3);
  const camera = k.orthografiki; camera.position.set(2.5, 50, 2.5); camera.lookAt(2.5, 0, 2.5); camera.zoom = 1 / 10; camera.updateProjectionMatrix();
  const akroates = new Map(), gegonota = [];
  const ctx = {
    THREE, canvas, camera, renderer: { clippingPlanes: [] }, metaSxediasi: [], anaFortosi: [], zitaSxediasi() {},
    ev: { on: (t, f) => { akroates.set(t, f); return () => akroates.delete(t); }, emit: (t, x) => gegonota.push([t, x]) },
    FL: new Map([['1', { feats: [{ bb: BB['1#0'] }, { bb: BB['1#1'] }] }], ['2', { feats: [{ bb: BB['2#0'] }] }]]),
    oratoi: () => ['1', '2'], epilogi: { api: { vres } },
  };
  return { ctx, goneas, akroates, gegonota };
}

test('viewer: κουμπιά με χρώμα, γράμμα και aria-label· προβολή σε κάθε καρέ· κλικ → anoixe· τομή / πίσω = κρυφή', () => {
  const t = neoCtx(), k = karfitses(t.ctx);
  const anoixtike = [];
  assert.equal(k.vale([thema('a', 'Ανοιχτό', ['G0']), thema('b', 'Προς έλεγχο', ['G1'])], { anoixe: x => anoixtike.push(x.thema.guid) }), 2);
  const strosi = t.goneas.paidia[0], [styl, a, b] = strosi.paidia;
  assert.equal(styl.tagName, 'STYLE');
  assert.match(styl.textContent, /\.v3-karfitsa:focus-visible\{outline:3px solid/);
  assert.equal(strosi.getAttribute('aria-label'), 'Θέματα στο 3D');
  assert.deepEqual([a.style.background, a.style.color, a.firstChild.textContent, a.getAttribute('aria-label')], ['#d62d20', '#ffffff', 'Α', 'Θέμα: Θέμα a · Ανοιχτό']);
  assert.deepEqual([b.style.background, b.style.color], ['#d4a106', '#1a1a1a']);
  assert.deepEqual([a.className, b.className], ['v3-karfitsa', 'v3-karfitsa v3-karfitsa-elegxos'], 'ΘΕΜ-BCF: η «Προς έλεγχο» ξεχωρίζει (δαχτυλίδι)');
  assert.match(styl.textContent, /\.v3-karfitsa\.v3-karfitsa-elegxos\{box-shadow:/);
  t.ctx.metaSxediasi.forEach(f => f());
  assert.equal(a.hidden, false);
  assert.ok(parseFloat(a.style.left) < parseFloat(b.style.left) && parseFloat(a.style.top) < parseFloat(b.style.top), 'από πάνω: το a βορειοδυτικά του b');
  a.dispatchEvent(Object.assign(new Event('click'), { stopPropagation() {} }));
  assert.deepEqual(anoixtike, ['a']);
  assert.deepEqual(t.gegonota.map(([e]) => e), ['karfitsa']);
  t.ctx.renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2)];   // κρατά x ≤ 2: κόβει το b (x = 4,5)
  k.provoli();
  assert.deepEqual([a.hidden, b.hidden], [false, true]);
  t.ctx.renderer.clippingPlanes = [];
  t.ctx.camera.position.set(2.5, -50, 2.5); t.ctx.camera.lookAt(2.5, -100, 2.5);   // κοιτάζει αλλού: πίσω από την κάμερα
  k.provoli();
  assert.deepEqual([a.hidden, b.hidden], [true, true]);
  // όροφος που κρύβεται → η καρφίτσα του φεύγει· νέο σύνολο θεμάτων → παλιά κουμπιά φεύγουν
  t.ctx.oratoi = () => ['2'];
  t.akroates.get('orofoi')();
  assert.equal(strosi.paidia.length, 1, 'μόνο το <style>');
  t.ctx.oratoi = () => ['1', '2'];
  k.vale([thema('c', 'Κλειστό', ['G2'])]);
  assert.equal(strosi.paidia.length, 1, 'ΘΕΜ-BCF: τα «Κλειστό» κρυφά από προεπιλογή (κοινό φίλτρο)');
  filtroThematon.orise({ emfanisiKleiston: true });   // «Εμφάνιση κλειστών» → ξαναϋπολογίζεται χωρίς νέο vale
  assert.deepEqual(strosi.paidia.slice(1).map(x => x.dataset.guid), ['c']);
  assert.deepEqual(k.lista().map(x => x.guid), ['c']);
  filtroThematon.epanafora();
  assert.equal(strosi.paidia.length, 1, 'πίσω στην προεπιλογή: κρυφό ξανά');
  k.katastrofi();
  filtroThematon.orise({ emfanisiKleiston: true });   // μετά την καταστροφή: κανένας ακροατής, τίποτα δεν ξαναζωγραφίζεται
  assert.equal(t.goneas.paidia.length, 0);
  filtroThematon.epanafora();
  assert.equal(t.goneas.paidia.length, 0);
  assert.equal(t.ctx.metaSxediasi.length + t.ctx.anaFortosi.length + t.akroates.size, 0, 'καθαρή καταστροφή');
});

test('ΘΕΜ-ΑΡ: η καρφίτσα δείχνει τον αριθμό του issue στο tooltip και στο aria-label (όταν υπάρχει)', () => {
  filtroThematon.orise({ emfanisiKleiston: false, katastaseis: [] });
  const t = neoCtx(), k = karfitses(t.ctx);
  k.vale([thema('a', 'Ανοιχτό', ['G0']), thema('b', 'Ανοιχτό', ['G1'])], { arithmos: g => (g === 'a' ? 336 : undefined) });
  const [, a, b] = t.goneas.paidia[0].paidia;
  assert.deepEqual([a.title, a.getAttribute('aria-label')], ['#336 · Θέμα a · Ανοιχτό', 'Θέμα #336: Θέμα a · Ανοιχτό']);
  assert.deepEqual([b.title, b.getAttribute('aria-label')], ['Θέμα b · Ανοιχτό', 'Θέμα: Θέμα b · Ανοιχτό']);
  k.katastrofi();
});
