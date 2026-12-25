// ΣΗΜΕΙΑ-HOVER-01 (#558): οι σφαίρες και οι ετικέτες του 3D της μελέτης λένε τι είναι στο πέρασμα, επιλέγονται με κλικ
// και έχουν υπόμνημα. Λαβές κουτιού τομής (tomes.js) + σημεία Η/Μ με ετικέτα ύψους (στρώσεις της σελίδας).
// Πραγματικό three (το ίδιο του v3), ψεύτικος καμβάς και ψεύτικο DOM: χωρίς WebGL, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const S = await import('../../public/v3/simeia_3d.js');
const { lavidaKoutiou } = await import('../../public/v3/tomes.js');
const { vresStoixeioStroseon, tonise, simeioEtiketas, XROMA_EPILOGIS_SIMEIOU, STROSI_YPSON } = await import('../../public/v3/epilogi_stroseon.js');

const RECT = { left: 0, top: 0, width: 200, height: 100 };

/** Σημείο όπως το dot() της σελίδας (εκ., z = −y) + η ετικέτα ύψους του (hlab: 12 εκ. πιο πάνω). */
function dot(riza, i, x, y, z, xroma, l = 'prizes') {
  const m = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: xroma }));
  m.position.set(x, y, -z); m.userData.i = i; m.userData.l = l; riza.add(m);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false }));
  sp.scale.set(22, 9, 1); sp.position.set(x, y + 12, -z); sp.userData.l = STROSI_YPSON; sp.userData.req = l; riza.add(sp);
  return { m, sp };
}
function omada() {
  const riza = new THREE.Group();
  const priza = dot(riza, 3, 0, 30, 0, '#c62828');
  const fos = dot(riza, 4, 300, 250, 0, '#8e24aa', 'fws');
  riza.scale.setScalar(0.01);
  riza.updateMatrixWorld(true);
  return { riza, priza, fos };
}
/** Κάμερα από μπροστά, να κοιτά το σημείο (0, 0.3, 0) του κόσμου: η πρίζα στο κέντρο του καμβά. */
function kamera(stoxos = [0, 0.3, 0]) {
  const c = new THREE.PerspectiveCamera(30, RECT.width / RECT.height, 0.01, 100);
  c.position.set(stoxos[0], stoxos[1], 3); c.lookAt(...stoxos); c.updateMatrixWorld(true);
  return c;
}
function lavida(i, thesi) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: S.XROMATA_LAVIDON[lavidaKoutiou(i).axonas], depthTest: false }));
  m.userData.i = i; m.userData.lavida = lavidaKoutiou(i); m.position.set(...thesi); m.updateMatrixWorld(true);
  return m;
}

test('λαβές του κουτιού τομής: η όψη και ο άξονας IFC κάθε λαβής, χρώμα όπως το σύμβολο αξόνων (Z = ύψος = μπλε)', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => lavidaKoutiou(i)).map(l => `${l.axonas} ${l.akro} ${l.onoma}`), [
    'X min αριστερή', 'X max δεξιά', 'Z min κάτω', 'Z max πάνω', 'Y max πίσω', 'Y min μπροστινή']);
  assert.equal(lavidaKoutiou(6), null);
  assert.deepEqual(S.XROMATA_LAVIDON, { X: 0xd84a4a, Y: 0x3fa34d, Z: 0x3d7bd9 });
  const p = S.perigrafiSimeiou(lavida(3, [1, 2.85, -4]));
  assert.equal(p.eidos, 'lavida');
  assert.equal(p.titlos, 'Λαβή κουτιού τομής — πάνω όψη');
  assert.equal(p.kodikos, 'Z max');
  assert.equal(p.ypsos, 2.85);
  assert.equal(p.xroma, '#3d7bd9');
  const y = S.perigrafiSimeiou(lavida(4, [1, 2, -4]));
  assert.equal(y.thesi, 'άξονας Y = 4,00 μ.', 'y του IFC = −z του 3D');
  assert.match(S.keimenoSimeiou(y), /Θέση: άξονας Y = 4,00 μ\.\nΠηγή: κουτί τομής/);
});

test('σημείο Η/Μ: τίτλος από το χρώμα (ή από την πληροφορία της σελίδας), ύψος από το δάπεδο, πηγή', () => {
  const { priza, fos } = omada();
  const p = S.perigrafiSimeiou(priza.m);
  assert.deepEqual({ ...p }, { eidos: 'simeio', titlos: 'Πρίζα ισχυρών', kodikos: 'prizes', ypsos: 0.3, thesi: null, pigi: S.PIGI_SIMEIOU, xroma: '#c62828' });
  const info = { 4: ['Φ1 — Φωτιστικό οροφής', [['Κωδικός', 'Φ1'], ['Ύψος', '2,50']]] };
  const f = S.perigrafiSimeiou(fos.m, { perigrafi: i => info[i] });
  assert.equal(f.titlos, 'Φ1 — Φωτιστικό οροφής');
  assert.equal(f.kodikos, 'Φ1');
  const k = S.keimenoSimeiou(f);
  assert.equal(k, `Φ1 — Φωτιστικό οροφής\nΚωδικός: Φ1\nΎψος: 2,50 μ. από το δάπεδο\nΠηγή: ${S.PIGI_SIMEIOU}\nΚλικ: ιδιότητες`);
  assert.equal(S.perigrafiSimeiou(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))), null, 'ό,τι δεν είναι σημάδι: τίποτα');
  assert.equal(S.keimenoSimeiou(null), '');
});

test('ετικέτα ύψους: ανήκει στο σημείο από κάτω της· η υπόδειξη και το κλικ πάνε σε εκείνο', () => {
  const { riza, priza } = omada();
  assert.equal(simeioEtiketas(priza.sp), priza.m);
  assert.equal(simeioEtiketas(priza.m), null, 'μόνο ετικέτες');
  const p = S.perigrafiSimeiou(priza.sp);
  assert.equal(p.eidos, 'etiketa');
  assert.equal(p.titlos, 'Ύψος σημείου · Πρίζα ισχυρών');
  assert.equal(p.ypsos, 0.3);
  // κλικ πάνω στην ετικέτα (που ζωγραφίζεται πάνω από όλα) = κλικ στο σημείο της
  const camera = kamera([0, 0.42, 0]);
  const h = vresStoixeioStroseon({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT });
  assert.equal(h?.i, 3);
  assert.equal(h.object, priza.m);
});

test('επιλογή σημείου (MeshBasicMaterial, χωρίς emissive): αλλάζει χρώμα και επανέρχεται', () => {
  const { riza, priza, fos } = omada();
  const ksana = tonise(riza, 3);
  assert.equal(priza.m.material.color.getHex(), XROMA_EPILOGIS_SIMEIOU);
  assert.equal(fos.m.material.color.getHexString(), '8e24aa');
  ksana();
  assert.equal(priza.m.material.color.getHexString(), 'c62828');
});

test('ακτίνα: η λαβή προηγείται (πάντα μπροστά), μετά η ετικέτα, μετά το σημείο· στο κενό ή κρυφό τίποτα', () => {
  const { riza, priza } = omada(), camera = kamera();
  assert.equal(S.vresSimeio({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT }), priza.m);
  const l = lavida(0, [0, 0.3, 0.5]);
  assert.equal(S.vresSimeio({ THREE, camera, riza, lavides: [l], clientX: 100, clientY: 50, rect: RECT }), l);
  assert.equal(S.vresSimeio({ THREE, camera, riza, clientX: 2, clientY: 2, rect: RECT }), null);
  priza.m.visible = false; priza.sp.visible = false;
  assert.equal(S.vresSimeio({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT }), null);
  assert.equal(S.vresSimeio({ THREE, camera: null, riza, clientX: 100, clientY: 50, rect: RECT }), null);
});

test('υπόμνημα: οι τρεις λαβές πάντα, και μόνο τα είδη σημείων που υπάρχουν, μαζί με την ετικέτα ύψους', () => {
  const { riza } = omada();
  const g = S.grammesYpomnimatos(riza);
  assert.deepEqual(g.map(x => x.titlos), [
    'Λαβή κουτιού τομής — άξονας X', 'Λαβή κουτιού τομής — άξονας Y', 'Λαβή κουτιού τομής — ύψος (Z)',
    'Φωτιστικό σημείο', 'Πρίζα ισχυρών', 'Λευκή ετικέτα: ύψος του σημείου από το δάπεδο (μ.)']);
  assert.deepEqual(g.slice(0, 3).map(x => x.xroma), ['#d84a4a', '#3fa34d', '#3d7bd9']);
  const alli = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(5), new THREE.MeshBasicMaterial({ color: '#ff8800' })); m.userData.i = 1; alli.add(m);
  assert.equal(S.grammesYpomnimatos(alli).at(-1).titlos, 'Άλλα σημεία Η/Μ (θερμοστάτης, ανιχνευτής κ.λπ.)');
  assert.equal(S.grammesYpomnimatos(null).length, 3);
});

function psevtikoDoc() {
  const ftiaxe = tag => {
    const e = { tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', className: '', parent: null,
      append(...x) { for (const c of x) { if (c && typeof c === 'object') c.parent = this; this.children.push(c); } },
      setAttribute(k, v) { this.attrs[k] = v; }, remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); },
      getBoundingClientRect: () => ({ width: 80, height: 30 }), addEventListener() {}, removeEventListener() {}, querySelector: () => null };
    return e;
  };
  const doc = { createElement: ftiaxe, createTextNode: t => t, documentElement: { clientWidth: 800, clientHeight: 600 },
    addEventListener() {}, removeEventListener() {} };
  doc.head = ftiaxe('head');
  return doc;
}
function psevtikosKamvas(doc) {
  const akroates = new Map(), goneas = doc.createElement('div');
  const cv = {
    ownerDocument: doc, parentElement: goneas, style: {}, steilmena: [],
    addEventListener: (t, f) => akroates.set(t, f), removeEventListener: t => akroates.delete(t),
    getBoundingClientRect: () => RECT, dispatchEvent(e) { this.steilmena.push(e.type); },
    steile(t, e) { let stamatise = false; akroates.get(t)?.({ pointerType: 'mouse', buttons: 0, ...e, stopImmediatePropagation: () => { stamatise = true; } }); return stamatise; },
    akroates,
  };
  return cv;
}

test('πέρασμα: πάνω σε σημάδι φωτίζεται, δείχνει υπόδειξη και κρύβει το πέρασμα του IFC· έξω όλα επανέρχονται', async () => {
  const { riza, priza } = omada(), camera = kamera(), doc = psevtikoDoc(), cv = psevtikosKamvas(doc);
  let sxedia = 0;
  const d = S.deseSimeia3d(cv, { pare: () => ({ THREE, camera, riza, lavides: [] }), sxediase: () => sxedia++ });
  const goneas = cv.parentElement;
  const yp = goneas.children.find(c => c.className.includes('v3-simeia-ypodeixi'));
  const ym = goneas.children.find(c => c.className === 'v3-simeia-ypomnima');
  assert.ok(yp && ym, 'υπόδειξη και υπόμνημα μέσα στο πλαίσιο του 3D');
  assert.equal(ym.tag, 'details');
  const klimaka = priza.m.scale.x;
  assert.equal(cv.steile('pointermove', { clientX: 100, clientY: 50 }), true, 'το πέρασμα του IFC δεν παίρνει το γεγονός');
  assert.equal(d.trexon(), priza.m);
  assert.equal(priza.m.scale.x, klimaka * S.MEGEFINSI);
  assert.equal(yp.hidden, false);
  assert.match(yp.textContent, /^Πρίζα ισχυρών\nΚωδικός: prizes\nΎψος: 0,30 μ\. από το δάπεδο/);
  assert.equal(cv.style.cursor, 'pointer');
  assert.deepEqual(cv.steilmena, ['pointerleave'], 'σβήνει μία φορά το πέρασμα του IFC (perasma.js)');
  assert.ok(sxedia > 0);
  await new Promise(r => setTimeout(r, S.SIMEIA_MS + 5));
  assert.equal(cv.steile('pointermove', { clientX: 3, clientY: 3 }), false, 'στο κενό: το γεγονός πάει κανονικά στο IFC');
  assert.equal(d.trexon(), null);
  assert.equal(priza.m.scale.x, klimaka);
  assert.equal(yp.hidden, true);
  assert.equal(cv.style.cursor, '');
  // περιστροφή (πατημένο κουμπί) ή αφή: καμία υπόδειξη
  await new Promise(r => setTimeout(r, S.SIMEIA_MS + 5));
  cv.steile('pointermove', { clientX: 100, clientY: 50, buttons: 1 });
  cv.steile('pointermove', { clientX: 100, clientY: 50, pointerType: 'touch' });
  assert.equal(d.trexon(), null);
  d.katastrofi();
  assert.equal(cv.akroates.size, 0);
  assert.equal(goneas.children.length, 0, 'η καταστροφή βγάζει υπόδειξη και υπόμνημα');
});

test('πέρασμα πάνω σε λαβή: τονισμός με χρώμα (το μέγεθος το ορίζει το tomes.js), δείκτης «grab»', () => {
  const { riza } = omada(), camera = kamera(), doc = psevtikoDoc(), cv = psevtikosKamvas(doc);
  const l = lavida(2, [0, 0.3, 0.5]);
  const d = S.deseSimeia3d(cv, { pare: () => ({ THREE, camera, riza, lavides: [l] }), ypomnima: false });
  cv.steile('pointermove', { clientX: 100, clientY: 50 });
  assert.equal(d.trexon(), l);
  assert.notEqual(l.material.color.getHex(), S.XROMATA_LAVIDON.Z);
  assert.equal(cv.style.cursor, 'grab');
  d.katastrofi();
  assert.equal(l.material.color.getHex(), S.XROMATA_LAVIDON.Z);
});

test('χωρίς καμβά ή pare: τίποτα δεν δένεται', () => {
  const d = S.deseSimeia3d(null, {});
  assert.equal(d.trexon(), null);
  d.katastrofi();
});

test('simeiaMs: δεύτερη κίνηση μέσα στο διάστημα δεν ρίχνει νέα ακτίνα· με 0 ρίχνει αμέσως', () => {
  for (const [epiloges, meta] of [[{}, 'priza'], [{ simeiaMs: 0 }, null]]) {
    const { riza, priza } = omada(), camera = kamera(), doc = psevtikoDoc(), cv = psevtikosKamvas(doc);
    const d = S.deseSimeia3d(cv, { pare: () => ({ THREE, camera, riza, lavides: [] }), ...epiloges });
    cv.steile('pointermove', { clientX: 100, clientY: 50 });
    assert.equal(d.trexon(), priza.m);
    cv.steile('pointermove', { clientX: 3, clientY: 3 });   // αμέσως μετά, στο κενό
    assert.equal(d.trexon(), meta && priza.m, `επιλογές ${JSON.stringify(epiloges)}`);
    d.katastrofi();
  }
});
