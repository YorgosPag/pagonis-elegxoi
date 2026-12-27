// ΦΩΣ-ΑΕΡΑΣ-01: χρωματισμός των χώρων στο 3D (fos_aeras_3d.js): lazy, χρώμα ανά χώρο, X-ray και επαναφορά, φίλτρο, κλικ,
// άλλος χρωματισμός. Συνθετικά κουτιά, χωρίς browser· η εμφάνιση στη σελίδα ελέγχεται στο selida_fos_aeras.test.mjs.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SHA_PSI, SHA_X, aerismos, fotismos, gid } from './fos_aeras_pseytika.mjs';
import { glb } from './selida_pseytika.mjs';

const THREE = await import('three');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { fosAeras3d } = await import('../../public/v3/fos_aeras_3d.js');
const { xoroi3d } = await import('../../public/v3/xoroi3d.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { iliosUI } = await import('../../public/v3/ilios_ui.js');
const { enose, KATASTASEIS } = await import('../../public/v3/fos_aeras.js');

const S = gid('SALONI'), L = gid('LOUTRO'), K = gid('SKALA'), A = gid('APOTHIKI'), X = gid('XORIS');
// 1ος: σαλόνι και λουτρό δίπλα δίπλα (x), δωμάτιο χωρίς εγγραφή ΠΙΣΩ από το σαλόνι (z)· αποθήκη και σκάλα στον 2ο
const DOMATIA = [{ gid: S, f: '1', n: 'Σαλόνι', bb: [0, 0, 0, 1, 1, 1] }, { gid: L, f: '1', n: 'Λουτρό', bb: [2, 0, 0, 3, 1, 1] }, { gid: X, f: '1', n: 'Άλλο', bb: [0, 0, -3, 1, 1, -2] }, { gid: A, f: '2', n: 'Αποθήκη', bb: [0, 3, 0, 1, 4, 1] }];
const XOROI = [{ gid: gid('AKINITO'), f: '1', n: 'Ακίνητο', bb: [0, 0, 0, 5, 1, 1] }, { gid: K, f: '2', n: 'Σκάλα', bb: [2, 3, 0, 3, 4, 1] }];

/** Όπως η εξαγωγή: ένα πλέγμα ανά όροφο, με _feature_id_0 ανά κορυφή. */
function gltf(feats) {
  const scene = new THREE.Group();
  for (const f of new Set(feats.map(x => x.f))) {
    const thesi = [], fid = [], ix = [];
    feats.forEach((x, i) => {
      if (x.f !== f) return;
      const [a, b, c, d, e, g] = x.bb, k = new THREE.BoxGeometry(d - a, e - b, g - c).translate((a + d) / 2, (b + e) / 2, (c + g) / 2), n0 = thesi.length / 3;
      thesi.push(...k.attributes.position.array); fid.push(...Array(k.attributes.position.count).fill(i)); ix.push(...[...k.index.array].map(v => v + n0));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(thesi, 3)); g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.material.userData = { layer: 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ' };
    scene.add(m);
  }
  return { scene, parser: { json: { meshes: [{ extras: { features: feats } }] } } };
}

/** Αληθινό GLB (GLTFLoader) όπως της εξαγωγής: κβαντισμένες κορυφές, translation και scale στον κόμβο, ένα primitive ανά όροφο. */
function gltfKvantismeno(feats) {
  const b = glb(feats.map(x => ({ ...x, y: Number(x.f) - 1 })), ['1', '2'].map(() => ({ layer: 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ' })), { kvantismeno: true });
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
}

function neo({ dilosi = true, pigi = null, stoixeio = null, meletes = [fotismos(), aerismos()], fortose = gltf, ilios = null } = {}) {
  const enomena = enose(...meletes).dedomena, json = JSON.stringify(enomena), sha = createHash('sha256').update(json).digest('hex');
  const ev = new Gegonota(), log = [], FL = new Map([['1', { group: new THREE.Group() }], ['2', { group: new THREE.Group() }]]);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100); camera.position.set(0.5, 0.5, 20); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  let emf = 'skiasi', xristi = null, oratoi = ['1', '2'];
  ev.on('fantasma', e => log.push(`fantasma:${e.orofos}`));
  const ctx = {
    THREE, ev, FL, camera, log, renderer: { clippingPlanes: [] }, oratoi: () => oratoi, zitaSxediasi() {}, xromaEpilogis: { value: new THREE.Color('#ff8800') },
    leitourgia: 'upto', ndc: (x, y) => new THREE.Vector2(x / PX, y / PX), aktina: () => (stoixeio ? [stoixeio] : []),
    idx: { xoroi: { sha256: 'x', layers: { ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: '#5aa0e6' } }, domatia: { sha256: 'd' }, pigi: { ktiria: [{ ktirio: 'Χ', sha256: SHA_X }, { ktirio: 'Ψ', sha256: SHA_PSI }] },
      ...(dilosi ? { fos_aeras: { sha256: sha, meletes: enomena.meletes, xoroi: 4 } } : {}) },
    r: { fortosi: pigi ?? (async id => { log.push(id); return { sha, json }; }) },
    fortoseXorous: async (s, k = 'xoroi') => { log.push(k); return fortose(k === 'xoroi' ? XOROI : DOMATIA, k); },
    emfanisi: { api: t => { if (t) { emf = t; xristi = null; log.push(`emfanisi:${t}`); } return emf; }, get diafanes() { return emf === 'xray'; },   // όπως το emfanisi.js (v3_emfanisi_prosorini)
      prosorini: t => { const x = xristi !== null; if (t === null) { if (x) { emf = xristi; xristi = null; } return x; } xristi ??= emf; emf = t; return true; } },
    kanones: { api: { katharise: () => log.push('kanones:katharise') } },
    valeOrofo: async (f, l) => { log.push(`orofos:${f}:${l}`); oratoi = [f]; ev.emit('orofoi', {}); },
    ploigisi: { estiasi: (o, omala, b) => log.push(`estiasi:${b.min.x}:${b.max.y}`) },
  };
  const skini = new THREE.Scene(); for (const r of FL.values()) skini.add(r.group);
  if (ilios) ctx.ilios = ilios(ctx, log);
  ctx.xoroi = xoroi3d(ctx); ctx.fosAeras = fosAeras3d(ctx);
  return { ctx, fa: ctx.fosAeras, log, skini, emf: () => emf, ndcTou: (x, y) => [(x - 0.5) / 10 * PX, (y - 0.5) / 10 * PX] };
}
const PX = 500;   // μισή οθόνη σε px: τα κλικ του τεστ έρχονται σε px, όπως στη σελίδα
const strogg = m => Object.fromEntries([...m].map(([k, v]) => [k, Math.round(v * 100) / 100]));

test('χωρίς μελέτη στο ευρετήριο: κανένα σχήμα, καμία ανάγνωση, τα κλικ μένουν στην επιλογή', async () => {
  const { fa, log } = neo({ dilosi: false });
  assert.deepEqual([fa.energo, fa.sximata(), await fa.vale('ola'), fa.klik(0, 0), log], [false, [], false, false, []]);
});

test('lazy: τα σχήματα φαίνονται χωρίς φόρτωση· με την επιλογή βάφονται οι χώροι και των δύο GLB, σε X-ray', async () => {
  const { ctx, fa, log, emf } = neo(), gegonota = [];
  ctx.ev.on('fos_aeras', e => gegonota.push([e.sxima, e.ypomnima.length]));
  assert.equal(fa.sximata().length, 7); assert.deepEqual(log, []);
  assert.equal(await fa.vale('ola'), true);
  assert.deepEqual(log.sort(), ['domatia', 'fos_aeras', 'kanones:katharise', 'xoroi']);
  assert.equal(emf(), 'xray');
  assert.deepEqual(gegonota, [['ola', 0], ['ola', 5]]);
  assert.deepEqual(fa.ypomnima().map(g => [g.thesi, g.plithos]), [['ektos', 1], ['prosoxi', 1], ['den_elegxthike', 1], ['entaxei', 1], ['xoris_stoixeia', 1]]);
  // το δωμάτιο χωρίς εγγραφή γκρίζο· ο χώρος του ακινήτου (που περιέχει τα δωμάτια) δεν ζωγραφίζεται
  assert.deepEqual(strogg(fa.adiafaneies()), Object.fromEntries([[K, 'entaxei'], [S, 'ektos'], [L, 'prosoxi'], [X, 'xoris_stoixeia'], [A, 'den_elegxthike']].map(([g, k]) => [g, KATASTASEIS[k].adiafaneia])));
  const m = ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').children[0], t = m.geometry.getAttribute('color'), c = new THREE.Color(KATASTASEIS.ektos.xroma);
  assert.deepEqual([t.itemSize, ...[t.getX(0), t.getY(0), t.getZ(0), t.getW(0)].map(v => v.toFixed(3))], [4, ...[c.r, c.g, c.b, 0.7].map(v => v.toFixed(3))]);
  assert.ok(m.material.vertexColors && m.material.transparent && !m.material.depthWrite);
});

test('άλλο σχήμα χωρίς νέα φόρτωση· το κλείσιμο γυρίζει την προβολή και κρύβει τους χώρους', async () => {
  const { ctx, fa, log, emf } = neo();
  await fa.vale('ola'); log.length = 0;
  await fa.vale('fysiko_fos');
  assert.deepEqual(log, ['kanones:katharise']);
  assert.deepEqual(fa.ypomnima().map(g => [g.thesi, g.plithos]), [['ektos', 1], ['entaxei', 1], ['den_apaiteitai', 2], ['xoris_stoixeia', 1]]);
  fa.katharise();
  assert.deepEqual([fa.sxima(), emf(), fa.ypomnima(), ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').visible], [null, 'skiasi', [], false]);
  await fa.vale('ola'); ctx.emfanisi.api('grammes'); fa.katharise();
  assert.equal(emf(), 'grammes', 'προβολή που διάλεξε ο χρήστης στο μεταξύ μένει');
});

test('φίλτρο κατάστασης: οι άλλοι σβήνουν· δεύτερο πάτημα το αναιρεί· το επίπεδο «Χώροι» δεν ζωγραφίζεται από πάνω', async () => {
  const { ctx, fa } = neo();
  const xoroi = () => ctx.FL.get('1').group.children.find(g => g.name === 'xoroi_1').visible;
  ctx.xoroi.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true); await ctx.xoroi.fortose(); assert.equal(xoroi(), true);
  await fa.vale('ola'); assert.equal(xoroi(), false);
  fa.filtro('ektos');
  assert.deepEqual([fa.adiafaneies().get(S), fa.adiafaneies().get(L)], [KATASTASEIS.ektos.adiafaneia, 0.12]);
  fa.filtro('ektos');
  assert.equal(fa.adiafaneies().get(L), KATASTASEIS.prosoxi.adiafaneia);
  fa.katharise(); assert.equal(xoroi(), true, 'και ξαναφαίνεται μετά');
});

test('κλικ: σε X-ray ο χώρος, με δεύτερο κλικ ο επόμενος από πίσω· με Ctrl ή στο κενό πάει στην επιλογή στοιχείων', async () => {
  const { ctx, fa, skini, ndcTou } = neo({ stoixeio: { apostasi: 1 } });
  await fa.vale('ola'); skini.updateMatrixWorld(true);
  const p = ndcTou(0.5, 0.5);
  assert.equal(fa.klik(...p), true); assert.equal(fa.epilegmenos(), S);
  assert.ok(ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').children.some(o => o.isLineSegments), 'περίγραμμα, όχι μόνο χρώμα');
  fa.klik(...p); assert.equal(fa.epilegmenos(), X, 'ο επόμενος σε βάθος');
  fa.klik(...p); assert.equal(fa.epilegmenos(), S, 'και πάλι από την αρχή');
  fa.klik(...ndcTou(0.7, 0.5)); assert.equal(fa.epilegmenos(), S, 'κλικ πιο πέρα στον ίδιο χώρο: ο κοντινότερος, όχι ο από πίσω');
  await fa.epilexe(S); fa.klik(...ndcTou(0.3, 0.5)); assert.equal(fa.epilegmenos(), S, 'και μετά από επιλογή στη λίστα');
  assert.equal(fa.klik(...p, { ctrlKey: true }), false);
  assert.equal(fa.klik(...ndcTou(9, 9)), false); assert.equal(fa.epilegmenos(), null, 'στο κενό καθαρίζει');
  ctx.emfanisi.api('skiasi');
  assert.equal(fa.klik(...p), false, 'χωρίς X-ray το στοιχείο που είναι μπροστά κερδίζει');
  ctx.emfanisi.api('xray'); ctx.renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -2)];
  assert.equal(fa.klik(...p), false, 'ό,τι έκοψε η τομή δεν πατιέται');
  ctx.renderer.clippingPlanes = []; fa.filtro('prosoxi');
  assert.equal(fa.klik(...p), false, 'χώρος εκτός φίλτρου δεν πατιέται');
});

test('από τη λίστα: πάει στον όροφο του χώρου αν δεν φαίνεται, και εστιάζει', async () => {
  const { ctx, fa, log } = neo();
  await fa.vale('ola'); ctx.valeOrofo('1', 'one'); log.length = 0;
  assert.equal(await fa.epilexe(A, { estiase: true }), true);
  assert.deepEqual(log, ['fantasma:2', 'orofos:2:upto', 'estiasi:-2:6'], 'η σελίδα το μαθαίνει (όπως με το κλικ σε όροφο-φάντασμα), η λειτουργία μένει');
  assert.equal(await fa.epilexe('άγνωστο'), false);
  log.length = 0; await fa.epilexe(K, { estiase: true });
  assert.deepEqual(log, ['estiasi:0:6'], 'όροφος που ήδη φαίνεται: μόνο εστίαση');
});

test('άλλος χρωματισμός (κανόνες, IDS) κλείνει τον χρωματισμό χώρων· το άδειο υπόμνημα όχι', async () => {
  const { ctx, fa } = neo();
  await fa.vale('ola');
  ctx.ev.emit('kanones', { ypomnima: [] }); assert.equal(fa.sxima(), 'ola');
  ctx.ev.emit('kanones', { ypomnima: [{}] }); assert.equal(fa.sxima(), null);
});

test('αληθινό κβαντισμένο GLB (θέση και κλίμακα στον κόμβο, πολλά primitives): κάθε χώρος στη θέση του, πατιέται, με περίγραμμα', async () => {
  const { ctx, fa, skini, ndcTou } = neo({ fortose: gltfKvantismeno });
  const G = await gltfKvantismeno(DOMATIA), arxika = []; G.scene.traverse(o => { if (o.isMesh) arxika.push(o); });
  assert.equal(arxika.length, 2); assert.ok(arxika[0].parent.scale.x > 1 && arxika[0].scale.x === 1, 'η κλίμακα είναι στον γονέα: το λάθος που έγινε');
  assert.equal(await fa.vale('ola'), true);
  ctx.xoroi.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true); await ctx.xoroi.fortose();
  skini.updateMatrixWorld(true);
  const kouti = (onoma, f, i) => {   // το κουτί ενός χώρου σε συντεταγμένες κόσμου, από τις κορυφές που ζωγραφίζονται
    const b = new THREE.Box3(), v = new THREE.Vector3();
    ctx.FL.get(f).group.children.find(g => g.name === onoma).traverse(o => {
      const th = o.isMesh && o.geometry.getAttribute('position'), fid = o.isMesh && o.geometry.getAttribute('_feature_id_0');
      for (let j = 0; j < (th?.count ?? 0); j++) if (Math.round(fid.getX(j)) === i) b.expandByPoint(v.fromBufferAttribute(th, j).applyMatrix4(o.matrixWorld));
    });
    return [...b.min.toArray(), ...b.max.toArray()].map(x => Math.round(x * 100) / 100 + 0);
  };
  assert.deepEqual(kouti('xoroi_1', '1', 0), XOROI[0].bb, 'και στο επίπεδο «Χώροι» (xoroi3d.js)');
  DOMATIA.forEach((x, i) => { if (x.f === '1') assert.deepEqual(kouti('fos_aeras_1', '1', i), x.bb, x.n); });
  assert.equal(fa.klik(...ndcTou(2.5, 0.5)), true); assert.equal(fa.epilegmenos(), L);
  skini.updateMatrixWorld(true);
  const p = ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').children.find(o => o.isLineSegments), b = new THREE.Box3().setFromObject(p);
  assert.deepEqual([...b.min.toArray(), ...b.max.toArray()].map(x => Math.round(x * 100) / 100 + 0), DOMATIA[1].bb, 'το περίγραμμα πάνω στον χώρο');
});

test('λείπει ολόκληρη η μία μελέτη: κανένας χώρος πράσινος στο «ola», και στο υπόμνημα γράφεται τι λείπει', async () => {
  const { fa } = neo({ meletes: [fotismos(), null] });
  await fa.vale('ola');
  assert.deepEqual(fa.ypomnima().map(g => [g.thesi, g.plithos]), [['ektos', 1], ['prosoxi', 1], ['den_elegxthike', 1], ['leipei_aerismos', 1], ['xoris_stoixeia', 1]]);
  assert.equal(fa.ypomnima().find(g => g.thesi === 'leipei_aerismos').etiketa, 'Λείπει ο αερισμός');
});

test('λείπει ένα από τα δύο GLB: οι υπόλοιποι χώροι βάφονται, και στην επόμενη επιλογή ξαναδοκιμάζεται μόνο αυτό που λείπει', async () => {
  let kako = true;
  const { fa, log } = neo({ fortose: (f, k) => { if (k === 'xoroi' && kako) throw new Error('404'); return gltf(f); } });
  assert.equal(await fa.vale('ola'), true);
  assert.deepEqual([fa.sfalma(), fa.adiafaneies().has(S), fa.adiafaneies().has(K)], [null, true, false]);
  assert.equal(fa.ypomnima().reduce((n, g) => n + g.plithos, 0), 5, 'στο υπόμνημα μετρούν όλοι');
  kako = false; log.length = 0;
  await fa.vale('fysiko_fos');
  assert.deepEqual(log, ['kanones:katharise', 'xoroi']); assert.equal(fa.adiafaneies().has(K), true);
  log.length = 0; await fa.vale('ola'); assert.deepEqual(log, ['kanones:katharise'], 'και μετά καμία άλλη ανάγνωση');
});

test('με αναμμένο Ήλιο: κλείνει πρώτα, και στο τέλος γυρίζουν και η προβολή και ο Ήλιος', async () => {
  // Όπως το ilios_ui.js: ο Ήλιος θέλει ρεαλιστική προβολή, και όταν κλείνει γυρίζει στην προηγούμενη
  const ilios = (ctx, log) => { let t = 'ilios'; ctx.emfanisi.api('realistiki');
    return { api: { tropos: n => { if (n) { t = n; log.push(`ilios:${n}`); ctx.emfanisi.api(n === 'ilios' ? 'realistiki' : 'skiasi'); } return t; } } }; };
  const { ctx, fa, log, emf } = neo({ ilios });
  await fa.vale('ola'); assert.deepEqual([emf(), ctx.ilios.api.tropos()], ['xray', 'kanoniko']);
  await fa.vale('fysiko_fos'); fa.katharise();
  assert.deepEqual([emf(), ctx.ilios.api.tropos(), log.filter(x => /^ilios/.test(x))], ['realistiki', 'ilios', ['ilios:kanoniko', 'ilios:ilios']]);
  await fa.vale('ola'); ctx.emfanisi.api('grammes'); fa.katharise();
  assert.deepEqual([emf(), ctx.ilios.api.tropos()], ['grammes', 'kanoniko'], 'προβολή που διάλεξε ο χρήστης στο μεταξύ μένει');
});

test('Νύχτα που άναψε ο χρήστης με ανοιχτό χρωματισμό: το κλείσιμο δεν τη σβήνει, ούτε για τον Ήλιο ούτε για τη ρεαλιστική', async () => {
  // Όπως το ilios_ui.js: η ρεαλιστική προβολή σβήνει τη Νύχτα, και με τη Νύχτα αναμμένη ο Ήλιος την αντικαθιστά
  const ilios = arxi => (ctx, log) => {
    let t = arxi; const emfanisi = ctx.emfanisi.api;
    ctx.emfanisi.api = x => { const r = emfanisi(x); if (x === 'realistiki' && t === 'nyxta') t = 'kanoniko'; return r; };
    ctx.emfanisi.api('realistiki');
    return { api: { tropos: n => { if (n) { const prin = t; t = n; log.push(`ilios:${n}`); if (n === 'ilios') emfanisi('realistiki'); else if (prin === 'ilios') emfanisi('skiasi'); } return t; } } };
  };
  for (const arxi of ['ilios', 'kanoniko']) {
    const { ctx, fa, log, emf } = neo({ ilios: ilios(arxi) });
    await fa.vale('ola'); ctx.ilios.api.tropos('nyxta'); log.length = 0;
    fa.katharise();
    assert.deepEqual([ctx.ilios.api.tropos(), emf(), log.filter(x => /^ilios/.test(x))], ['nyxta', 'skiasi', []], arxi);
  }
});

/** Τα ΑΛΗΘΙΝΑ emfanisi.js και ilios_ui.js γύρω από τον χρωματισμό. syndesmos(): η προβολή που γράφει η σελίδα στον σύνδεσμο (γεγονός «emfanisi»). */
function meAlithinoIlio(arxiki) {
  const { ctx, fa } = neo();
  let syndesmos = arxiki;
  ctx.ev.on('emfanisi', t => { syndesmos = t; });
  for (const r of ctx.FL.values()) r.meshes = [];
  Object.assign(ctx, { oratotita: { apomonosi: false }, realistiki: { energi: false, energo() {}, oriseIlio() {} }, fota: [{ intensity: 1 }, { intensity: 1 }] });
  Object.assign(ctx.r, { emfanisi: arxiki, geo: { lat: 40, lon: 20 } });
  ctx.emfanisi = emfanisi(ctx); ctx.ilios = iliosUI(ctx);
  const fos = t => ctx.ilios.api.tropos(t), VIMATA = {
    anoigma: () => fa.vale('ola'), kleisimo: () => fa.katharise(), ilios: () => fos('ilios'), nyxta: () => fos('nyxta'), svisimo: () => fos('kanoniko'),
    syrma: () => ctx.emfanisi.api('syrma'),   // ο χρήστης διαλέγει προβολή
  };
  return { ctx, katastasi: () => [ctx.emfanisi.api(), syndesmos, fos()], trexe: async s => { for (const v of s.split(' ')) { assert.ok(VIMATA[v], v); await VIMATA[v](); } } };
}

test('αληθινός Ήλιος και Νύχτα γύρω από τον χρωματισμό: στο τέλος πάντα η προβολή του χρήστη, και στον σύνδεσμο', async () => {
  for (const arxiki of ['skiasi', 'grammes', 'syrma', 'realistiki', 'xray']) for (const s of [
    'anoigma ilios svisimo kleisimo', 'anoigma ilios kleisimo svisimo', 'anoigma nyxta svisimo kleisimo', 'anoigma nyxta kleisimo svisimo',
    'anoigma nyxta ilios svisimo kleisimo', 'anoigma nyxta ilios kleisimo svisimo', 'anoigma ilios svisimo ilios svisimo kleisimo kleisimo',
    'ilios anoigma kleisimo svisimo', 'ilios anoigma ilios svisimo kleisimo', 'ilios anoigma nyxta kleisimo svisimo', 'nyxta anoigma kleisimo svisimo', 'nyxta anoigma svisimo kleisimo',
    'anoigma ilios anoigma svisimo kleisimo anoigma kleisimo',
  ]) {
    const { katastasi, trexe } = meAlithinoIlio(arxiki);
    await trexe(s);
    assert.deepEqual(katastasi(), [arxiki, arxiki, 'kanoniko'], `${arxiki}: ${s}`);
  }
});

test('αληθινός Ήλιος και Νύχτα με ανοιχτό χρωματισμό: χωρίς Ήλιο το μοντέλο μένει ημιδιάφανο, εκτός αν ο χρήστης διάλεξε άλλη προβολή', async () => {
  const meta = async (arxiki, s) => { const { katastasi, trexe } = meAlithinoIlio(arxiki); await trexe(s); return katastasi(); };
  for (const arxiki of ['skiasi', 'realistiki']) {
    assert.deepEqual(await meta(arxiki, 'anoigma ilios'), ['realistiki', 'realistiki', 'ilios'], arxiki);
    assert.deepEqual(await meta(arxiki, 'anoigma ilios svisimo'), ['xray', arxiki, 'kanoniko'], arxiki);
    assert.deepEqual(await meta(arxiki, 'anoigma nyxta svisimo'), ['xray', arxiki, 'kanoniko'], arxiki);
    assert.deepEqual(await meta(arxiki, 'anoigma ilios nyxta'), ['xray', 'skiasi', 'nyxta'], arxiki);
    assert.deepEqual(await meta(arxiki, 'anoigma nyxta kleisimo'), ['skiasi', arxiki === 'realistiki' ? 'skiasi' : arxiki, 'nyxta'], `${arxiki}: η Νύχτα μένει, ποτέ με ρεαλιστική`);
    assert.deepEqual(await meta(arxiki, 'ilios anoigma kleisimo'), ['realistiki', 'realistiki', 'ilios'], `${arxiki}: ο Ήλιος που ίσχυε πριν γυρίζει`);
    for (const s of ['anoigma syrma kleisimo', 'anoigma ilios syrma', 'anoigma ilios syrma kleisimo', 'ilios anoigma syrma kleisimo', 'anoigma syrma ilios svisimo', 'anoigma syrma ilios svisimo kleisimo']) {
      assert.deepEqual(await meta(arxiki, s), ['syrma', 'syrma', 'kanoniko'], `${arxiki}: ${s}`);
    }
  }
});

test('το X-ray του χρωματισμού είναι προσωρινό: η σελίδα δεν μαθαίνει αλλαγή προβολής ούτε στο άνοιγμα ούτε στο κλείσιμο', async () => {
  const { fa, log, emf } = neo();
  await fa.vale('ola'); assert.equal(emf(), 'xray');
  fa.katharise(); assert.equal(emf(), 'skiasi');
  assert.deepEqual(log.filter(x => /^emfanisi/.test(x)), []);
});

test('μελέτη ανοιχτή πριν από το ανέβασμα: το νέο 3D δεν ζητά τίποτα από το xoroi3d.js, που εκείνη το έχει ήδη', () => {
  assert.doesNotMatch(readFileSync(new URL('../../public/v3/fos_aeras_3d.js', import.meta.url), 'utf8'), /from '\.\/xoroi3d\.js'/);
});

test('σφάλμα φόρτωσης: μήνυμα, η προβολή γυρίζει, νέα δοκιμή επιτρέπεται', async () => {
  let fores = 0;
  const { ctx, fa, emf } = neo({ pigi: async () => { fores++; throw new Error('δίκτυο'); } }), sf = [];
  ctx.ev.on('fos_aeras', e => sf.push(e.sfalma));
  assert.equal(await fa.vale('ola'), false);
  assert.deepEqual([fa.sxima(), emf(), fa.sfalma(), sf.at(-1)], [null, 'skiasi', 'δίκτυο', 'δίκτυο']);
  await fa.vale('ola'); assert.equal(fores, 2);
});
