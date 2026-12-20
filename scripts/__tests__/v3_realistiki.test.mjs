// 3D-ΠΡΟΒ 3: ρεαλιστική προβολή — αρχική ποιότητα κατά συσκευή, αυτόματη πτώση, υλικό σκιάς (κρυφά + τομές), φως περιβάλλοντος.
// Τα ΙΔΙΑ modules της σελίδας, χωρίς browser· η εικόνα ελέγχεται στο selida_realistiki.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { V3 } from './v3_three.mjs';

const THREE = await import('three');
const R = await import('../../public/v3/realistiki.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');
const { TROPOI } = await import('../../public/v3/emfanisi.js');
const A = await import('../../public/v3/apodosi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

test('5η θέση στον επιλογέα προβολής, στο πακέτο και στα κουμπιά των δύο σελίδων', () => {
  assert.deepEqual(TROPOI, ['skiasi', 'grammes', 'xray', 'syrma', 'realistiki']);
  const pak = JSON.parse(readFileSync(join(V3, 'package.json'), 'utf8'));
  assert.ok(pak.files.includes('realistiki.js') && pak.exports['./realistiki'] === './realistiki.js');
  for (const s of [join(V3, '../index.html'), join(V3, 'dokimi.html')]) assert.match(readFileSync(s, 'utf8'), /<button data-e="realistiki" aria-pressed="false"[^>]*>Ρεαλιστική<\/button>/, s);
});

test('αρχική ποιότητα: απόδοση με λογισμικό ή ≤ 2 GB → χαμηλή · ≤ 4 GB → μεσαία · αλλιώς υψηλή', () => {
  const p = R.arxikiPoiotita;
  assert.equal(p({ gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', mnimi: 8 }), 'xamili');
  assert.equal(p({ gpu: 'llvmpipe (LLVM 15.0.7, 256 bits)' }), 'xamili');
  assert.equal(p({ gpu: 'Microsoft Basic Render Driver' }), 'xamili');
  assert.equal(p({ gpu: 'ANGLE (AMD, AMD Radeon HD 5450 Direct3D11 vs_5_0 ps_5_0)', mnimi: 2 }), 'xamili');
  assert.equal(p({ gpu: 'ANGLE (AMD, AMD Radeon HD 5450 Direct3D11 vs_5_0 ps_5_0)', mnimi: 4 }), 'mesaia');
  assert.equal(p({ gpu: 'ANGLE (NVIDIA, GeForce RTX 3060)', mnimi: 8 }), 'ypsili');
  assert.equal(p({ gpu: 'ANGLE (NVIDIA, GeForce RTX 3060)' }), 'ypsili', 'χωρίς deviceMemory (Firefox / Safari): από την κάρτα γραφικών');
  assert.equal(p(), 'ypsili');
});

test('αυτόματη πτώση: κάτω από 30 καρέ/″ ένα επίπεδο, το πολύ μία φορά ανά 2″, ποτέ κάτω από τη χαμηλή, ποτέ άνοδος', () => {
  const a = R.prosarmogiPoiotitas('ypsili');
  assert.equal(a.metrisi({ fps: 45, kare: 60 }, 0), null, 'γρήγορο');
  assert.equal(a.metrisi({ fps: 30, kare: 60 }, 0), null, 'στο όριο: μένει');
  assert.equal(a.metrisi({ fps: 12, kare: 10 }, 0), null, 'λίγα καρέ: δεν μετρά');
  assert.equal(a.metrisi({ fps: 22, kare: 40 }, 0), 'mesaia');
  assert.equal(a.metrisi({ fps: 18, kare: 40 }, 1500), null, 'αναμονή: ο νέος χάρτης σκιάς δεν έχει φανεί ακόμη στη μέτρηση');
  assert.equal(a.metrisi({ fps: 18, kare: 40 }, 2100), 'xamili');
  assert.equal(a.metrisi({ fps: 5, kare: 40 }, 9000), null, 'η χαμηλή είναι το κατώτατο');
  assert.equal(a.metrisi({ fps: 120, kare: 200 }, 20000), null);
  assert.equal(a.poiotita, 'xamili', 'καμία αυτόματη άνοδος');
  assert.equal(a.orise('ypsili'), 'ypsili', 'ο θεατής την ανεβάζει');
  assert.equal(a.orise('kati'), 'ypsili', 'άγνωστη τιμή: τίποτα');
  assert.equal(R.prosarmogiPoiotitas('kati').poiotita, 'ypsili');
  assert.deepEqual(R.POIOTITES.map(p => R.RYTHMISEIS[p].skia), [2048, 1024, 0], 'η χαμηλή χωρίς σκιές');
});

test('υλικό σκιάς: κρυφά στοιχεία και ό,τι κόβει η τομή δεν ρίχνουν σκιά (shader βάθους)', () => {
  const kat = new KatastasiStoixeion(3), uTomes = { uTomes: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uNTomes: { value: 0 } };
  const m = R.ylikoSkias(kat, { value: new THREE.Color() }, uTomes);
  assert.equal(m.type, 'MeshDepthMaterial'); assert.equal(m.depthPacking, THREE.RGBADepthPacking); assert.equal(m.side, THREE.DoubleSide);
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  m.onBeforeCompile(sh);
  assert.equal(sh.uniforms.uKat.value, kat.tex, 'η κατάσταση στοιχείων του ορόφου');
  assert.equal(sh.uniforms.uTomes, uTomes.uTomes); assert.equal(sh.uniforms.uNTomes, uTomes.uNTomes);
  assert.match(sh.fragmentShader, /if \(v3kat\.r > 0\.5\) discard;/, 'κρυφό → καμία σκιά');
  assert.match(sh.fragmentShader, /if \(dot\(vV3Kosmos, uTomes\[i\]\.xyz\) \+ uTomes\[i\]\.w < 0\.0\) discard;/, 'κομμένο → καμία σκιά');
  assert.match(sh.vertexShader, /vV3Kosmos = \(modelMatrix \* vec4\(transformed, 1\.0\)\)\.xyz;/, 'σε συντεταγμένες κόσμου, όπως τα επίπεδα του renderer');
  assert.ok(sh.vertexShader.indexOf('vV3Kosmos =') > sh.vertexShader.indexOf('#include <project_vertex>'));
  assert.match(m.customProgramCacheKey(), /^v3-stoixeia-MeshDepthMaterial.*-skia$/);
});

test('επίπεδα τομής → uniform: ίδια σύμβαση με το three.js (κρατιέται ό,τι έχει distanceToPoint ≥ 0)· έως 8', () => {
  const u = { uTomes: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9, 9, 9, 9)) }, uNTomes: { value: 0 } };
  const p = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.2);   // οριζόντια τομή +1,20: κρατά από κάτω
  assert.equal(R.grapseTomes([p], u), 1);
  const glsl = (x, y, z) => x * u.uTomes.value[0].x + y * u.uTomes.value[0].y + z * u.uTomes.value[0].z + u.uTomes.value[0].w;
  for (const v of [[0, 0.5, 0], [3, 1.19, -2], [0, 1.21, 0], [0, 4, 0]]) assert.equal(glsl(...v) >= 0, p.distanceToPoint(new THREE.Vector3(...v)) >= 0, `${v}`);
  assert.deepEqual(u.uTomes.value[1].toArray(), [0, 0, 0, 0], 'τα υπόλοιπα μηδενίζονται');
  assert.equal(R.grapseTomes(Array(10).fill(p), u), 8);
  assert.equal(R.grapseTomes([], u), 0);
});

test('φως περιβάλλοντος: παράγεται από κώδικα (ουρανός πάνω, έδαφος κάτω, δίσκος προς τον ήλιο), κανένα αρχείο', () => {
  const s = R.skiniPeriballontos(), [ouranos, diskos] = s.children;
  const c = ouranos.geometry.getAttribute('color'), p = ouranos.geometry.getAttribute('position');
  let pano = null, kato = null;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) === 50) pano = i; if (p.getY(i) === -50) kato = i; }
  assert.ok(c.getZ(pano) > c.getX(pano), 'ουρανός: γαλάζιος');
  assert.ok(c.getX(kato) < 0.4 && c.getY(kato) < 0.4, 'έδαφος: σκούρο');
  assert.equal(ouranos.material.side, THREE.BackSide);
  assert.ok(diskos.material.color.r > 1 && diskos.position.y > 0, 'ήλιος: φωτεινότερος από λευκό, πάνω από τον ορίζοντα');
  const kodikas = readFileSync(join(V3, 'realistiki.js'), 'utf8');
  assert.doesNotMatch(kodikas, /\b(fetch|TextureLoader|RGBELoader|EXRLoader|import\(|\.hdr|\.exr|\.jpe?g|\.png)\b/, 'κανένα αρχείο από δίκτυο ή βάση');
});

// ΤΕΣΤ-ΣΚΙΕΣ-01 (#89): η μέτρηση της κίνησης με ψεύτικο ρολόι, ανεξάρτητη από την ταχύτητα του εκτελεστή
test('μέτρηση κίνησης (apodosi.js) με ψεύτικο ρολόι: καρέ ανά 50 ms → 20 καρέ/″ → γεγονός · πτώση ποιότητας μία φορά', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { apodosi } = A;
  const ev = new Gegonota(), metriseis = [];
  const ctx = {
    ev, orofos: '1', leitourgia: 'one', elafry: false, xorisAkmes: false, info: { calls: 1, triangles: 3 },
    renderer: { getContext: () => ({}), getPixelRatio: () => 1 },
    oratotitaEpipedon() {}, megethos() {}, zitaSxediasi() {}, emfanisi: { efarmogi() {} },
  };
  const ap = apodosi(ctx);
  ev.on('apodosi', st => metriseis.push(st));
  const pros = R.prosarmogiPoiotitas('ypsili'), allages = [];
  ev.on('apodosi', st => { const p = pros.metrisi(st, st._t); if (p) allages.push(p); });
  // 40 καρέ ανά 50 ms (2″ κίνησης), χωρίς πραγματικό χρόνο
  let vt = 1000;
  const emit = ev.emit.bind(ev);
  ev.emit = (typos, d) => emit(typos, typos === 'apodosi' ? { ...d, _t: vt } : d);
  for (let i = 0; i < 40; i++) { ap.katagrafi(vt, 2); vt += 50; t.mock.timers.tick(10); }
  assert.ok(metriseis.length >= 1, 'μετρήθηκε η κίνηση');
  assert.ok(metriseis.every(m => m.fps === 20 && m.kare >= 20), JSON.stringify(metriseis.map(m => [m.fps, m.kare])));
  assert.deepEqual(allages, ['mesaia'], 'μία πτώση μέσα σε 2″');
  assert.equal(ctx.elafry, true, 'κάτω από 30 καρέ/″ → ελαφριά λειτουργία όσο κινείται');
  // σταματά η κίνηση (300 ms χωρίς καρέ) → πίσω στο κανονικό
  t.mock.timers.tick(300);
  assert.equal(ctx.elafry, false);
  ap.katastrofi();
});

test('μέτρηση κίνησης: καρέ με κενά πάνω από 120 ms δεν είναι συνεχής κίνηση → καμία μέτρηση', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const ev = new Gegonota(), metriseis = [];
  const ctx = { ev, orofos: '1', leitourgia: 'one', renderer: { getContext: () => ({}), getPixelRatio: () => 1 }, oratotitaEpipedon() {}, megethos() {}, zitaSxediasi() {}, emfanisi: { efarmogi() {} } };
  const ap = A.apodosi(ctx);
  ev.on('apodosi', st => metriseis.push(st));
  for (let i = 0, vt = 0; i < 40; i++, vt += 200) { ap.katagrafi(vt, 2); t.mock.timers.tick(10); }
  assert.deepEqual(metriseis, []);
  ap.katastrofi();
});

test('ΕΠΙΛ-01: επιλογή και πέρασμα του ποντικιού δεν ξαναφτιάχνουν τον χάρτη σκιάς· μόνο τα κρυφά', async () => {
  const { KANALI } = await import('../../public/v3/ylika.js');
  const k = new KatastasiStoixeion(4), e0 = k.ekdosiKryfon;
  k.set(1, KANALI.perasma, true); k.set(2, KANALI.epilogi, true);
  assert.equal(k.ekdosiKryfon, e0);
  k.set(3, KANALI.kryfo, true);
  assert.equal(k.ekdosiKryfon, e0 + 1);
  k.set(3, KANALI.kryfo, true);
  assert.equal(k.ekdosiKryfon, e0 + 1, 'ίδια τιμή: καμία αλλαγή');
  k.ola(KANALI.kryfo, false);
  assert.equal(k.ekdosiKryfon, e0 + 2);
  assert.equal(k.get(1, KANALI.perasma), true);
});
