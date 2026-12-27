// ΟΜΑΔ-09: πού φαίνεται το χρώμα ενός δικτύου (xroma_systimatos.js): όψεις στα «Υλικά», ακμές και τομή, χωρίς νέα κλήση
// σχεδίασης. Τα ΙΔΙΑ modules της σελίδας, χωρίς browser· τα pixel ελέγχονται στο selida_xromata_diktyon.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { SKIA_GRAMMIS, systimataPlegmaton, xromaSystimatos } = await import('../../public/v3/xroma_systimatos.js');
const { XROMATA_DIKTYON } = await import('../../public/v3/xromata_diktyon.js');
const { KatastasiStoixeion, meKatastasi, xromaAkmonAnaKoryfi } = await import('../../public/v3/ylika.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { gemisma, xromaYlikou } = await import('../../public/v3/gemisma.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

const PRIZES = 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', NERO = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', ASPRO = '#f8f8f8', TOIXOS = '#cc0000';
const grammiko = hex => new THREE.Color(hex).toArray();
const konta = (a, b, orio = 1 / 255) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= orio), `${a} ≠ ${b}`);
/** Τιμές ενός χαρακτηριστικού στις κορυφές ενός στοιχείου, χωρίς διπλές. */
const timesTou = (geo, onoma, id) => {
  const f = geo.getAttribute('fid'), a = geo.getAttribute(onoma), ap = new Map();
  for (let i = 0; i < f.count; i++) if (f.getX(i) === id) { const t = Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)); ap.set(t.join(), t); }
  return [...ap.values()];
};

/** Κουτί ενός στοιχείου, όπως το αφήνει ο πυρήνας· anoixto = χωρίς κάτω όψη (το στερεό δεν κλείνει). */
function plegma(id, x, layer, yliko_rgb, anoixto = false) {
  const geo = new THREE.BoxGeometry(1, 2, 1).translate(x, 1, 0), n = geo.getAttribute('position').count;
  if (anoixto) { const ix = Array.from(geo.index.array); geo.setIndex([...ix.slice(0, 18), ...ix.slice(24)]); }
  geo.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
  geo.setAttribute('_feature_id_0', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
  const vasiko = new THREE.MeshLambertMaterial(), o = new THREE.Mesh(geo, vasiko);
  vasiko.userData = { layer, layer_rgb: yliko_rgb, yliko_rgb };
  o.userData = { kleisto: true, orofos: '0', ids: [id], ly: layer, vasiko };
  o.updateMatrixWorld(true);
  return o;
}
const XORIS_DIKTYA = () => [plegma(0, 0, 'ΤΟΙΧΟΠΟΙΙΕΣ', TOIXOS)];
const ME_DIKTYA = () => [...XORIS_DIKTYA(), plegma(1, 3, PRIZES, ASPRO), plegma(2, 6, NERO, ASPRO, true)];
function orofos(meshes) {
  const rec = { id: '0', group: new THREE.Group(), meshes, kat: new KatastasiStoixeion(3), feats: [0, 3, 6].map(x => ({ bb: [x - 0.5, 0, -0.5, x + 0.5, 2, 0.5] })) };
  rec.group.add(...meshes);
  return rec;
}
const tomi = y => new THREE.Plane(new THREE.Vector3(0, -1, 0), y);

test('όψη: το δίκτυο παίρνει το χρώμα του καταλόγου ό,τι υλικό κι αν γράφει το μοντέλο· εκσκαφή, στρώση και τοίχος όχι', () => {
  assert.equal(xromaSystimatos({ layer: PRIZES, layer_rgb: ASPRO, yliko_rgb: ASPRO }), XROMATA_DIKTYON[PRIZES]);
  assert.equal(xromaSystimatos({ layer: 'ΗΜ_ΙΣΧΥΡΑ_ΔΟΚΙΜΗ', layer_rgb: '#c44848' }), '#c44848', 'είδος εκτός καταλόγου: του μοντέλου');
  for (const layer of ['ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α', 'ΣΤΡΩΣΗ_ΔΟΚΙΜΗ_Α', 'ΤΟΙΧΟΠΟΙΙΕΣ', 'ΑΓΝΩΣΤΟ', undefined]) assert.equal(xromaSystimatos({ layer, layer_rgb: ASPRO }), null, layer);
  assert.equal(xromaSystimatos(undefined), null);
  assert.deepEqual([...systimataPlegmaton(ME_DIKTYA())], [[1, XROMATA_DIKTYON[PRIZES]], [2, XROMATA_DIKTYON[NERO]]]);
});

test('ακμές: μία γεωμετρία και ένα υλικό ανά όροφο· οι κορυφές του δικτύου έχουν το χρώμα του, του τοίχου κανένα', () => {
  const neo = meshes => {
    const rec = orofos(meshes);
    const ctx = { r: { emfanisi: 'skiasi' }, FL: new Map([['0', rec]]), oratotita: { apomonosi: false }, ev: new Gegonota(), zitaSxediasi() {}, xromaEpilogis: { value: new THREE.Color() }, styl: null, realistiki: { energi: false, energo() {} } };
    const e = emfanisi(ctx);
    e.efarmogi();
    return { rec, ctx, e };
  };
  const { rec, ctx, e } = neo(ME_DIKTYA()), geo = rec.akmes.geometry;
  assert.equal(rec.group.children.filter(o => o.isLineSegments).length, 1, 'μία κλήση σχεδίασης');
  assert.ok(!Array.isArray(rec.akmes.material) && geo.groups.length === 0);
  for (const [id, ly] of [[1, PRIZES], [2, NERO]]) {
    const t = timesTou(geo, 'sys', id);
    assert.equal(t.length, 1);
    konta(t[0], [...grammiko(XROMATA_DIKTYON[ly]), 1]);
  }
  assert.deepEqual(timesTou(geo, 'sys', 0), [[0, 0, 0, 0]]);

  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  rec.akmes.material.onBeforeCompile(sh);
  assert.match(sh.vertexShader, /vSys = sys;/);
  assert.match(sh.fragmentShader, /diffuseColor\.rgb = vSys\.rgb \* uSystima;/);
  assert.ok(SKIA_GRAMMIS > 0 && SKIA_GRAMMIS < 1);
  assert.equal(sh.uniforms.uSystima.value, SKIA_GRAMMIS, 'σκίαση: πιο σκούρο από την όψη');
  e.api('grammes');
  assert.equal(sh.uniforms.uSystima.value, 1, 'γραμμές: χωρίς χρωματιστή όψη από κάτω, ολόκληρο το χρώμα');
  ctx.styl = { akmes: { xroma: '#555555', adiafaneia: 1 }, tzami: { adiafaneia: 0.3 } }; e.api('skiasi');
  assert.equal(sh.uniforms.uSystima.value, 0, '«Σχηματικό»: όπως πριν');

  const xoris = neo(XORIS_DIKTYA()).rec.akmes;
  assert.ok(!xoris.geometry.hasAttribute('sys'), 'όροφος χωρίς δίκτυα: τίποτα παραπάνω');
  assert.notEqual(xoris.material.customProgramCacheKey(), rec.akmes.material.customProgramCacheKey());
  assert.throws(() => meKatastasi(new THREE.MeshBasicMaterial(), new KatastasiStoixeion(1), { value: new THREE.Color() }, { systima: { value: 1 } }));
  konta(Array.from(xromaAkmonAnaKoryfi(Float32Array.of(7, 0), new Map([[7, '#ffffff']])).array), [255, 255, 255, 255, 0, 0, 0, 0]);
});

test('τομή: το γέμισμα και το περίγραμμα του δικτύου στο χρώμα του, και με «ενιαίο» χρώμα τομής· ο τοίχος μένει όπως ήταν', () => {
  const rec = orofos(ME_DIKTYA());
  const g = gemisma({ r: {}, xromaEpilogis: { value: new THREE.Color() }, camera: new THREE.OrthographicCamera(), emfanisi: { api: () => 'skiasi' } });
  g.vale(rec);
  assert.equal(xromaYlikou(rec.meshes[1]), XROMATA_DIKTYON[PRIZES]);
  assert.equal(xromaYlikou(rec.meshes[0]), TOIXOS);
  assert.equal(g.xromaTomis(), 'poche');
  g.kommena(rec, [tomi(1)]);

  const [x] = rec.perigramma.ana, gem = x.gemisma.geometry, gr = x.grammes.geometry;
  assert.equal(rec.perigramma.ana.length, 1);
  assert.deepEqual([...new Set(gem.getAttribute('fid').array)].sort(), [1, 2], 'δύο δίκτυα, ένα πλέγμα γεμίσματος');
  for (const [id, ly] of [[1, PRIZES], [2, NERO]]) {
    const c = grammiko(XROMATA_DIKTYON[ly]);
    assert.deepEqual(timesTou(gem, 'sys', id), [[1]], 'σημαία: το χρώμα του, όχι το ενιαίο');
    konta(timesTou(gem, 'xr', id)[0], c);
    konta(timesTou(gr, 'sys', id)[0], [...c, 1]);
  }
  assert.deepEqual(timesTou(gr, 'sys', 0), [[0, 0, 0, 0]], 'ο τοίχος: μελάνι');
  assert.match(x.gemisma.material.fragmentShader, /meSystima\(vSys, k\) \? vXr : uPoche/);

  assert.deepEqual([...rec.gemisma.klista.keys()], [0], 'stencil: μόνο ο τοίχος, κανένα πέρασμα ανά χρώμα δικτύου');
  assert.deepEqual([...rec.gemisma.kommena].sort(), [0, 1], 'το κλειστό δίκτυο παραμένει κομμένο στερεό για το κλικ');
  const trigonaToixou = rec.meshes[0].geometry.index.count;
  assert.equal(rec.gemisma.ola, trigonaToixou);
  assert.equal(rec.perigramma.nEsoterika, rec.meshes[2].geometry.index.count, 'εσωτερικές όψεις: μόνο το ανοιχτό');
  g.katastrofi();
});

test('τομή χωρίς δίκτυα: καμία σημαία, κανένα γέμισμα με πολύγωνα', () => {
  const rec = orofos(XORIS_DIKTYA());
  const g = gemisma({ r: {}, xromaEpilogis: { value: new THREE.Color() }, camera: new THREE.OrthographicCamera(), emfanisi: { api: () => 'skiasi' } });
  g.vale(rec); g.kommena(rec, [tomi(1)]);
  assert.ok(!rec.gemisma.geo.hasAttribute('sys'));
  assert.ok(!rec.perigramma.ana[0].gemisma);
  assert.deepEqual([...rec.gemisma.kommena], [0]);
  g.katastrofi();
});
