// ΜΕΛ-ΕΠΙΛ-02: «Δείξε στο 3D» πάνω στο v3 (το στοιχείο έντονο, τα άλλα ημιδιάφανα, επιστροφή με κουμπί ή Esc)
// και πέρασμα / ορατός τονισμός των επίπλων. Πραγματικό three (το ίδιο του v3), ψεύτικος καμβάς και ψεύτικο DOM.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { fantasma3d, fantasmaStroseon, vresStoxous, XROMATA_FANTASMATOS, LEITOURGIA_IFC, ADIAFANEIA_ALLON } from '../../public/v3/fantasma_meletis.js';

const RECT = { left: 0, top: 0, width: 200, height: 100 };

/**
 * Στρώσεις όπως της σελίδας (εκ., z = −y, κλίμακα 1/100). Τραπέζι (i 7) και καρέκλα (i 8) μοιράζονται το ΙΔΙΟ υλικό,
 * όπως στη σελίδα (ένα υλικό ανά στρώση)· ένας τοίχος (l 'toixoi', i 9) και ένα δεύτερο κομμάτι του τραπεζιού (i 10).
 */
function omada() {
  const riza = new THREE.Group();
  const koino = new THREE.MeshLambertMaterial({ color: '#c8b49a' });
  const kouti = (i, x, z, l = 'epipla', mat = koino) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), mat);
    m.position.set(x, 50, z); m.userData.i = i; m.userData.l = l; riza.add(m); return m;
  };
  const trapezi = kouti(7, 0, 0), karekla = kouti(8, 300, 0), podi = kouti(10, 0, -120);
  const toixos = kouti(9, -300, 0, 'toixoi', new THREE.MeshLambertMaterial({ color: '#999999' }));
  riza.scale.setScalar(0.01);
  riza.updateMatrixWorld(true);
  return { riza, koino, trapezi, karekla, podi, toixos };
}
const TITLOI = { 7: 'Τραπέζι', 8: 'Καρέκλα', 9: 'Τοίχος', 10: 'Τραπέζι' };
const titlos = j => TITLOI[j];

test('στόχοι: ίδιο i, ή ίδιος τίτλος μέσα στο κουτί· όχι ο ίδιος τίτλος έξω από το κουτί, όχι κρυφό', () => {
  const { riza, trapezi, podi } = omada();
  assert.deepEqual(vresStoxous({ THREE, riza, i: 7, titlos }), [trapezi, podi], 'χωρίς κουτί: ό,τι έχει τον ίδιο τίτλο');
  const geo = { bb: [-50, -50, 50, 50], y0: 0, y1: 100 };
  assert.deepEqual(vresStoxous({ THREE, riza, i: 7, titlos, geo }), [trapezi], 'το «πόδι» είναι έξω από το κουτί');
  trapezi.visible = false;
  assert.deepEqual(vresStoxous({ THREE, riza, i: 7, titlos, geo }), [], 'κρυφό (φίλτρο στρώσης) δεν δείχνεται');
});

test('στόχοι: χωρίς ταίριασμα, ό,τι ορατό πέφτει στο κουτί, εκτός από τοίχους· τίποτα χωρίς κουτί', () => {
  const { riza, karekla } = omada();
  assert.deepEqual(vresStoxous({ THREE, riza, i: 99, titlos, geo: { bb: [250, -50, 350, 50] } }), [karekla]);
  assert.deepEqual(vresStoxous({ THREE, riza, i: 99, titlos, geo: { bb: [-350, -50, -250, 50] } }), [], 'ο τοίχος δεν είναι στόχος');
  assert.deepEqual(vresStoxous({ THREE, riza, i: 99, titlos }), []);
});

test('φάντασμα: ο στόχος έντονος με περίγραμμα, τα άλλα ημιδιάφανα· το κοινό υλικό δεν αλλάζει· επαναφορά', () => {
  const { riza, koino, trapezi, karekla, toixos } = omada();
  const arxikoToixou = toixos.material;
  const f = fantasmaStroseon({ THREE, riza, stoxoi: [trapezi] });
  assert.equal(trapezi.material.color.getHex(), XROMATA_FANTASMATOS.stoxos);
  assert.equal(trapezi.material.transparent, false);
  assert.equal(karekla.material.transparent, true);
  assert.ok(karekla.material.opacity <= ADIAFANEIA_ALLON);
  assert.notEqual(trapezi.material, koino, 'αντίγραφο, όχι το κοινό υλικό της στρώσης');
  assert.equal(koino.transparent, false, 'το κοινό υλικό μένει ανέγγιχτο');
  assert.equal(koino.color.getHexString(), 'c8b49a');
  const perigramma = trapezi.children.find(c => c.isLineSegments);
  assert.ok(perigramma, 'περίγραμμα στον στόχο');
  assert.deepEqual(f.kouti.map(Math.round), [-50, -50, 50, 50, 0, 100]);
  f.epanafora();
  assert.equal(trapezi.material, koino);
  assert.equal(karekla.material, koino);
  assert.equal(toixos.material, arxikoToixou);
  assert.equal(trapezi.children.length, 0, 'το περίγραμμα φεύγει');
});

function psevtikoDoc() {
  const akroates = new Map();
  return {
    addEventListener: (t, f) => akroates.set(t, f),
    removeEventListener: t => akroates.delete(t),
    plikro: (key, target = { tagName: 'CANVAS' }) => akroates.get('keydown')?.({ key, target, defaultPrevented: false }),
    akroates,
  };
}
function psevtikoV3(leitourgia = 'skiasi') {
  const k = { emfanisi: [], orise: [], sxediase: 0 };
  return {
    k,
    emfanisi(t) { if (t === undefined) return leitourgia; leitourgia = t; k.emfanisi.push(t); return t; },
    kamera: { katastasi: () => null, orise: s => k.orise.push(s) },
    sxediase: () => { k.sxediase++; },
  };
}
const PLAISIO = { x0: 0, y0: 0, k: 100, stathmi: 0 };

test('Δείξε στο 3D: ακτινογραφία του IFC, εστίαση της κάμερας· Esc επαναφέρει υλικά, λειτουργία και ειδοποιεί', () => {
  const { riza, koino, trapezi } = omada(), doc = psevtikoDoc(), v3 = psevtikoV3('skiasi');
  let katharistike = 0;
  const f = fantasma3d({ THREE, v3, plaisio: PLAISIO, omada: riza, doc, otanKatharistei: () => katharistike++ });
  assert.equal(f.deixe({ i: 7, titlos, geo: { bb: [-50, -50, 50, 50], y0: 0, y1: 100 } }), 1);
  assert.equal(f.energo, true);
  assert.deepEqual(v3.k.emfanisi, [LEITOURGIA_IFC]);
  assert.equal(v3.k.orise.length, 1);
  assert.ok(v3.k.orise[0].thesi && v3.k.orise[0].stoxos, 'η κάμερα πάει στο στοιχείο');
  doc.plikro('Escape', { tagName: 'INPUT' });
  assert.equal(f.energo, true, 'το Esc μέσα σε πεδίο φόρμας δεν καθαρίζει');
  doc.plikro('Escape');
  assert.equal(f.energo, false);
  assert.equal(trapezi.material, koino);
  assert.deepEqual(v3.k.emfanisi, [LEITOURGIA_IFC, 'skiasi'], 'πίσω στη λειτουργία που είχε ο χρήστης');
  assert.equal(katharistike, 1);
  f.katastrofi();
  assert.equal(doc.akroates.size, 0);
});

test('Δείξε στο 3D: χωρίς στοιχείο μόνο εστίαση στο κουτί (0)· χωρίς κουτί τίποτα (null)· ήδη ακτινογραφία μένει', () => {
  const { riza } = omada(), v3 = psevtikoV3(LEITOURGIA_IFC);
  const f = fantasma3d({ THREE, v3, plaisio: PLAISIO, omada: riza, doc: psevtikoDoc() });
  assert.equal(f.deixe({ i: 99, titlos, geo: { bb: [1000, 1000, 1100, 1100] } }), 0);
  assert.equal(v3.k.orise.length, 1);
  assert.equal(f.energo, false);
  assert.equal(f.deixe({ i: 99, titlos }), null);
  assert.equal(f.deixe({ i: 8, titlos }), 1);
  f.katharise();
  assert.deepEqual(v3.k.emfanisi, [], 'ο χρήστης ήταν ήδη σε ακτινογραφία: καμία αλλαγή');
});

test('φάντασμα: το αντίγραφο του υλικού κρατά τον shader της κατάστασης, ώστε ό,τι έκρυψε ο θεατής να μένει κρυφό', () => {
  const { riza, koino, trapezi, karekla } = omada();
  koino.onBeforeCompile = () => {}; koino.customProgramCacheKey = () => 'v3-stoixeia';   // όπως το ylika.meKatastasi
  const f = fantasmaStroseon({ THREE, riza, stoxoi: [trapezi] });
  for (const o of [trapezi, karekla]) {
    assert.notEqual(o.material, koino);
    assert.equal(o.material.onBeforeCompile, koino.onBeforeCompile);
    assert.equal(o.material.customProgramCacheKey(), 'v3-stoixeia');
  }
  f.epanafora();
});
