// Ακμές κουφωμάτων πάνω σε τοίχο που είναι ΜΠΡΟΣΤΑ τους (ζωντανή 45.36): το polygonOffset factor έσπρωχνε τις λοξές όψεις
// πίσω ως ~1 px κλίσης βάθους. Τώρα οι όψεις έχουν μόνο units (logiki.OFFSET_KLISIS = 0) και οι ακμές μετατοπίζονται προς την
// κάμερα, με όριο max(μ., px) (ylika.METATOPISI_AKMON). Συνθετικά: τοίχος σε βάθος d, γωνία θ, κούφωμα Δ πίσω του.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const THREE = await import('three');
const { KatastasiStoixeion, meKatastasi, METATOPISI_AKMON, metatopisiAkmis } = await import('../../public/v3/ylika.js');
const L = await import('../../public/v3/logiki.js');

// kamera.js: FOV 38°, near 0.1, far 2000· βάθος 24 bit· καμβάς 900 px
const n = 0.1, f = 2000, r = 2 ** -24, H = 900, fov = 38 * Math.PI / 180;
const mAnaPx = d => d * 2 * Math.tan(fov / 2) / H;
const rad = t => t * Math.PI / 180;
/** Πόσο πίσω (μ.) πηγαίνει στο βάθος d μια όψη με γωνία θ και polygonOffset [factor, units]. */
const opsiPisw = ([fa, u], d, th) => fa * mAnaPx(d) * Math.tan(th) + u * r * d * d * (f - n) / (f * n);
/** Η ακμή ενός στοιχείου Δ μ. πίσω από την όψη φαίνεται όταν (μετατόπιση ακμής + όψη πίσω) ≥ Δ. */
const perna = (offset, d, th, delta, akmi = 0) => akmi + opsiPisw(offset, d, th) >= delta;

test('σενάριο: κούφωμα 5 εκ. πίσω από λοξό τοίχο (10 μ., 80°): πριν περνούσε, τώρα κρύβεται', () => {
  const d = 10, th = rad(80), delta = 0.05;
  assert.ok(perna([1, 3], d, th, delta * 0.8), 'με factor 1 ο τοίχος πήγαινε ~4 εκ. πίσω: το παλιό σφάλμα');
  const tixos = L.OFFSET_ROLOU.vasi, akmi = metatopisiAkmis(Math.cos(th), mAnaPx(d));
  assert.ok(!perna(tixos, d, th, delta, akmi), 'τώρα: units + μετατόπιση ακμής < 5 εκ.');
  for (const dd of [5, 10, 20, 50]) for (const t of [0, 45, 70, 80, 85, 89]) {
    const orio = Math.max(0.02, 2.5 * mAnaPx(dd));   // 2 εκ. από κοντά, 2,5 px από μακριά (όπου 2 εκ. είναι κάτω από 1 px)
    assert.ok(!perna(tixos, dd, rad(t), orio, metatopisiAkmis(Math.cos(rad(t)), mAnaPx(dd))), `κανένα στοιχείο ${orio.toFixed(3)} μ. πίσω δεν περνά (d ${dd}, θ ${t}°)`);
  }
});

test('οι ακμές της ίδιας της όψης μένουν μπροστά της ως το όριο (1 px κλίσης)', () => {
  for (const d of [2, 10, 30]) for (const t of [0, 30, 60, 75]) {
    const th = rad(t), xreiazetai = 0.5 * mAnaPx(d) * Math.tan(th);   // η γραμμή απέχει ως ~½ px από το κέντρο του pixel της όψης
    if (xreiazetai >= Math.max(METATOPISI_AKMON.megisti, METATOPISI_AKMON.megistiPx * mAnaPx(d))) continue;
    assert.ok(metatopisiAkmis(Math.cos(th), mAnaPx(d)) + opsiPisw(L.OFFSET_ROLOU.finirisma, d, th) >= xreiazetai, `d ${d}, θ ${t}°`);
  }
  assert.equal(metatopisiAkmis(1, 0.01), 0, 'μετωπικά: καμία μετατόπιση');
  assert.equal(metatopisiAkmis(0, 0.001), METATOPISI_AKMON.megisti, 'πλάγια, από κοντά: το όριο σε μ.');
  assert.equal(metatopisiAkmis(0, 0.05), METATOPISI_AKMON.megistiPx * 0.05, 'πλάγια, από μακριά: το όριο σε px');
  assert.equal(metatopisiAkmis(-1, 0.01), 0, 'το πρόσημο της καθέτου δεν μετρά');
});

test('από μακριά (4 προβολές, ~7 εκ. ανά px): οι ακμές λοξών όψεων μένουν μπροστά τους (CI του #487)', () => {
  for (const mPx of [0.03, 0.075, 0.15]) for (const t of [0, 30, 45, 60]) {
    const th = rad(t), xreiazetai = 0.5 * mPx * Math.tan(th);
    assert.ok(metatopisiAkmis(Math.cos(th), mPx) >= xreiazetai, `${mPx} μ./px, θ ${t}°: ${metatopisiAkmis(Math.cos(th), mPx)} < ${xreiazetai}`);
  }
});

test('3D-ΦΙΝ-01 μένει λυμένο: συμπτωματικές στρώσεις, ίδια κλίση, σειρά από τα units σε κάθε γωνία', () => {
  for (const t of [0, 60, 85]) {
    const p = rolos => opsiPisw(L.OFFSET_ROLOU[rolos], 10, rad(t));
    assert.ok(p('finirisma') < p('monosi') && p('monosi') < p('vasi'), `θ ${t}°`);
  }
});

test('shader ακμών: μετατόπιση μετά τον υπολογισμό, με τις σταθερές του METATOPISI_AKMON', () => {
  const m = meKatastasi(new THREE.LineBasicMaterial(), new KatastasiStoixeion(4), { value: new THREE.Color() }, { uPx: { value: 1 } });
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  m.onBeforeCompile(sh);
  const v = sh.vertexShader;
  assert.ok(v.indexOf('gl_Position = projectionMatrix * akmiMv;') > v.indexOf('#include <project_vertex>'));
  assert.match(v, /float akmiMetat = min\(max\(0\.01, 2\.0 \* uPx \* gl_Position\.w\), 1\.0 \* uPx \* gl_Position\.w/);
  const opsi = meKatastasi(new THREE.MeshLambertMaterial(), new KatastasiStoixeion(4), { value: new THREE.Color() });
  const sh2 = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  opsi.onBeforeCompile(sh2);
  assert.ok(!sh2.vertexShader.includes('akmiMv'), 'οι όψεις δεν μετατοπίζονται');
});

// #484, 2η περίπτωση (ζωντανή 45.38, πριν από το #487): διπλό κούφωμα ΚΟΜΜΕΝΟ από την οριζόντια τομή, ρολό μισοκατεβασμένο. Η τομή
// αφαιρεί το κουτί του ρολού και το πάνω μέρος του τοίχου, οπότε η κάμερα βλέπει από ψηλά τα φιλαράκια σχεδόν ξυστά (κατακόρυφες
// όψεις, ματιά προς τα κάτω). Εκεί το παλιό factor έσπρωχνε τις όψεις των φιλαριών πίσω και περνούσαν οι ακμές του πλαισίου. Στο
// διπλανό, άκοπο κούφωμα το κουτί κρύβει τα φιλαράκια: γι' αυτό φαινόταν μόνο στο κομμένο.
test('κομμένο από την τομή: τα φιλαράκια του ρολού, ξυστά από ψηλά, κρύβουν τις ακμές του πλαισίου πίσω τους', () => {
  assert.ok(perna([1, 3], 6, rad(85), 0.03), 'έλεγχος του σεναρίου: με το παλιό factor (6 μ., 85°) περνούσε πλαίσιο 3 εκ. πίσω');
  for (const d of [3, 6, 12]) for (const t of [60, 75, 85, 88]) for (const delta of [0.03, 0.05, 0.08]) {
    const th = rad(t);
    assert.ok(!perna(L.OFFSET_ROLOU.vasi, d, th, delta, metatopisiAkmis(Math.cos(th), mAnaPx(d))), `d ${d}, θ ${t}°, πλαίσιο ${delta} μ. πίσω`);
  }
});

test('κομμένο από την τομή: η ακμή κόβεται στο ΙΔΙΟ σημείο με την όψη (η μετατόπιση δεν αγγίζει το mvPosition του clipping)', () => {
  const m = meKatastasi(new THREE.LineBasicMaterial(), new KatastasiStoixeion(4), { value: new THREE.Color() }, { uPx: { value: 1 } });
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  m.onBeforeCompile(sh);
  const v = sh.vertexShader, klip = v.indexOf('#include <clipping_planes_vertex>');
  assert.ok(klip > v.indexOf('gl_Position = projectionMatrix * akmiMv;'), 'το clipping υπολογίζεται μετά τη μετατόπιση');
  assert.match(THREE.ShaderChunk.clipping_planes_vertex, /vClipPosition = - mvPosition\.xyz/, 'το clipping διαβάζει το mvPosition');
  assert.doesNotMatch(v, /mvPosition(\.xyz)?\s*[+\-*]?=(?!=)/, 'το mvPosition δεν αλλάζει: η ακμή δεν βγαίνει πάνω από το επίπεδο της τομής ούτε κόβεται νωρίτερα');
});
