// 3D-ΕΛΑΦ-02 (ADR-0036) στην αληθινή σελίδα, σε Chromium, με συνθετικό κτίριο 1.600 στοιχείων: η ακτίνα της σελίδας δίνει ό,τι και πριν
// (τομή, κρυφά, δύο προβολές), το ζουμ με τη ροδέλα μένει ελαφρύ ως το τέλος του, το φωτισμένο στοιχείο δεν ξανατρέχει το πέρασμα
// ταυτότητας, και η εικόνα στη στάση από κοντά είναι ίδια pixel προς pixel με και χωρίς τα τρίγωνα εκτός οθόνης.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 300_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const antikatastasi = (k, apo, se) => { assert.equal(k.split(apo).length, 2, `μία φορά: «${apo}»`); return k.replace(apo, se); };
const allagi = (p, k) => {
  if (p === '/index.html') return k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;");
  if (p === '/v3/perikopi_othonis.js') return antikatastasi(k, 'if (!energi ||', 'if (window.__xorisPerikopi || !energi ||');
  // ποιες τιμές άλλαξαν όταν ξανάτρεξε το πέρασμα ταυτότητας, και πόσες φορές έτρεξε
  if (p === '/v3/akmes_id.js') return antikatastasi(k, '      teleytaio = null;\n', `      (window.__id ??= []).push(teleytaio?.length !== neo.length ? 'μήκος' : neo.flatMap((x, i) => (idio(x, teleytaio[i]) ? [] : [[i, teleytaio[i], x]])).slice(0, 8));\n      teleytaio = null;\n`);
  if (p !== '/v3/pyrinas.js') return k;
  // ένα τεχνητά αργό καρέ, και ημερολόγιο: τι σχεδίασε κάθε καρέ και πόσες ακτίνες ζήτησε το ζουμ
  k = antikatastasi(k, 'renderer.info.reset();', 'renderer.info.reset(); for (const eos = performance.now() + (window.__argoMs || 0); performance.now() < eos;);');
  k = antikatastasi(k, 'teleytaioKare = performance.now();', 'teleytaioKare = performance.now(); (window.__kare ??= []).push({ elafry: !!ctx.elafry, triangles });');
  return antikatastasi(k, 'const ola = raycaster.intersectObjects(objs, false);', 'if (meElafria) window.__aktines = (window.__aktines || 0) + 1; const ola = raycaster.intersectObjects(objs, false);');
};

/** Δύο όροφοι από 800 κουτιά στο ίδιο περίγραμμα με το ψεύτικο κτίριο: 600 αδιαφανή, 200 κουφώματα. */
function megaloKtirio() {
  const vasi = pseytikiVasi(), kleidi = `montela/${PROEPILOGI}/index`, index = JSON.parse(vasi[kleidi]);
  for (const o of index.orofoi) {
    const h = o.stathmes.L, st = [];
    for (let i = 0; i < 800; i++) { const x = -5 + Math.floor(i / 40) * 0.5, z = -10 + (i % 20) * 0.5, y = h + (Math.floor(i / 20) % 2) * 1.5; st.push({ n: `ΣΤΟΙΧΕΙΟ_${o.id}_${i}`, y: i % 4 === 3 ? 1 : 0, bb: [x, y, z, x + 0.3, y + 1.2, z + 0.3] }); }
    const b = glb(st, index.materials), sha = createHash('sha256').update(b).digest('hex');
    vasi[`montela/${PROEPILOGI}/${o.id}`] = JSON.stringify({ sha, b64: b.toString('base64') });
    Object.assign(o, { sha256: sha, trigwna: 9600 });
  }
  vasi[kleidi] = JSON.stringify(index);
  return vasi;
}
async function anoixe() {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: megaloKtirio(), query: '?provoli=3d', allagi });
  await s.perimene(FORTOSE); await s.stathero('#v3');
  await s.trexe('__v3.kamera.provoli("prooptiki"); return __v3.omalaEtoima();');
  await iremia3D(s);
  return s;
}
const ILIKIA = `[...__v3.eswteriko.FL.values()].flatMap(r => r.meshes)`;
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ακτίνα της σελίδας: ίδια στοιχεία, σημεία και σειρά με το three.js, με τομή, κρυφά και στις δύο προβολές', EPILOGES, async () => {
  const s = await anoixe();
  try {
    const n = await s.trexe(`const { aktina, FL, kryfo } = __v3.eswteriko, THREE = await import('three'), plegmata = ${ILIKIA};
      const morfi = () => { const l = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) l.push(aktina(new THREE.Vector2(i / 9, j / 9)).map(h => [h.k, h.apostasi, ...h.simeio.toArray()].join())); return l; };
      const dika = plegmata.map(o => o._computeIntersections);
      if (!plegmata.some(o => Object.hasOwn(o, '_computeIntersections'))) return 'κανένα ευρετήριο';
      let xtypimata = 0;
      for (const provoli of ['prooptiki', 'orthografiki']) for (const tomi of [false, true]) for (const kryfa of [false, true]) {
        __v3.kamera.provoli(provoli);
        if (!!__v3.tomi.katastasi().orizontia !== tomi) __v3.tomi.orizontia();
        for (const r of FL.values()) for (let i = 0; i < 800; i += 3) r.kat.set(i, kryfo, kryfa);
        const nea = morfi();
        plegmata.forEach(o => { delete o._computeIntersections; });
        const palia = morfi();
        plegmata.forEach((o, i) => { o._computeIntersections = dika[i]; });
        if (JSON.stringify(nea) !== JSON.stringify(palia)) return provoli + ' τομή ' + tomi + ' κρυφά ' + kryfa;
        xtypimata += nea.flat().length;
      }
      return xtypimata;`);
    assert.ok(n > 1000, `${n}`);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ροδέλα σε αργό μηχάνημα: μία ακτίνα, κανένα πλήρες καρέ ως το τέλος της, και μετά η πλήρης εικόνα', EPILOGES, async t => {
  const s = await anoixe();
  try {
    const [x, y] = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width * 0.5, b.top + b.height * 0.5];`);
    const rodela = d => s.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: d });
    await s.trexe('window.__argoMs = 150; __kare.length = 0;');
    await rodela(-60);   // ένα αληθινό βήμα του browser· τα υπόλοιπα μέσα στη σελίδα
    // Η σειρά ζουμ τελειώνει μετά από 500 ms χωρίς βήμα (pausiZoumMs). Βήματα που έστελνε το node έφταναν αργότερα σε φορτωμένο μηχάνημα: κάθε
    // βήμα ήταν νέα σειρά, και η προστασία σωστά δεν άναβε. Εδώ κάθε βήμα έρχεται μόλις τελειώσει το καρέ του προηγούμενου: κανένα ρολόι.
    const prin = await s.trexe(`const c = __v3.eswteriko.renderer.domElement, raf = () => new Promise(requestAnimationFrame), ores = [];
      for (let i = 0; i < 14; i++) { const n = __kare.length; ores.push(Math.round(performance.now())); c.dispatchEvent(new WheelEvent('wheel', { clientX: ${x}, clientY: ${y}, deltaY: i % 2 ? -60 : 60, bubbles: true, cancelable: true })); while (__kare.length === n) await raf(); await raf(); }
      return { elafria: __kare.map(k => k.elafry), kena: ores.slice(1).map((t, i) => t - ores[i]) };`);
    t.diagnostic(`σε αργό μηχάνημα: ms ανά βήμα ${prin.kena}`);
    assert.ok(prin.elafria.at(-1), `η προστασία άναψε και κρατά: ${JSON.stringify(prin)}`);
    await s.perimene('!__kare.at(-1).elafry', 'σταμάτησε: πλήρης', 20_000);
    await iremia3D(s);
    await s.trexe('window.__argoMs = 0; __kare.length = 0; window.__aktines = 0;');
    // όλα τα βήματα μέσα στη σελίδα, ένα κάθε 350 ms: πάνω από τα 300 ms που έφερναν την πλήρη εικόνα ανάμεσα στα βήματα· και κάθε βήμα περιμένει
    // το καρέ του προηγούμενου, γιατί σε φορτωμένο μηχάνημα δύο βήματα έμπαιναν στο ίδιο καρέ
    // μέτρηση ισχύει μόνο αν το μηχάνημα κράτησε τον ρυθμό (κάτω από τα 500 ms που τελειώνουν τη σειρά)· αλλιώς ξαναγίνεται, ως πέντε φορές
    let r;
    for (let fora = 0; fora < 5; fora++) {
      if (fora) { await s.perimene('!__kare.at(-1).elafry', 'πλήρης πριν από νέα μέτρηση', 20_000); await iremia3D(s); await s.trexe('__kare.length = 0; window.__aktines = 0;'); }
      r = await s.trexe(`const c = __v3.eswteriko.renderer.domElement, ores = [];
        const kareMeta = async n => { while (__kare.length === n) await new Promise(requestAnimationFrame); };
        for (let i = 0; i < 6; i++) { const n = __kare.length; ores.push(performance.now()); c.dispatchEvent(new WheelEvent('wheel', { clientX: ${x}, clientY: ${y}, deltaY: -60, bubbles: true, cancelable: true })); await Promise.all([new Promise(f => setTimeout(f, 350)), kareMeta(n)]); }
        return { kare: __kare.slice(), aktines: __aktines, keno: Math.round(Math.max(...ores.slice(1).map((t, i) => t - ores[i]), performance.now() - ores.at(-1))) };`);
      if (r.keno < 480) break;
    }
    assert.ok(r.keno < 480, `το μηχάνημα δεν κράτησε τον ρυθμό των βημάτων: ${r.keno} ms`);
    t.diagnostic(`6 βήματα: ${r.kare.length} καρέ, πλήρη ${r.kare.filter(k => !k.elafry).length}, ακτίνες ${r.aktines}, τρίγωνα ανά καρέ ${r.kare.at(-1)?.triangles}`);
    assert.ok(r.kare.length >= 6 && r.kare.every(k => k.elafry), JSON.stringify(r));
    assert.equal(r.aktines, 1);
    await s.perimene('!__kare.at(-1).elafry', 'η πλήρης εικόνα γυρίζει', 10_000);
    await iremia3D(s);
    t.diagnostic(`πλήρες καρέ: ${await s.trexe('return __kare.at(-1).triangles;')} τρίγωνα`);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('στάση: φωτισμένο στοιχείο χωρίς πέρασμα ταυτότητας, και από κοντά λιγότερα τρίγωνα με την ίδια εικόνα', EPILOGES, async t => {
  const s = await anoixe();
  try {
    await s.perimene(`await (async () => { const m = await import('/v3/evretirio_aktinas.js'); return ${ILIKIA}.every(o => m.etoimoEvretirio(o.geometry)); })()`, 'τα ευρετήρια χτίστηκαν στην ηρεμία', 30_000);
    const kare = `const kare = async f => { __kare.length = 0; f(); while (!__kare.length) await new Promise(r => requestAnimationFrame(r)); return __kare.at(-1).triangles; };`;
    await iremia3D(s);
    const plires = await s.trexe(`${kare} return kare(() => { __v3.eswteriko.camera.position.x += 0.01; __v3.sxediase(); });`);
    await iremia3D(s);   // η κάμερα που άλλαξε ζητά και δεύτερο καρέ
    const f = [plires, ...await s.trexe(`${kare} window.__id = [];
      return [await kare(() => __v3.perasma.fotise({ orofos: '1', id: 4 })), await kare(() => __v3.perasma.fotise(null)), __id];`)];
    t.diagnostic(`τρίγωνα: άλλη κάμερα ${f[0]}, φωτισμένο στοιχείο ${f[1]}`);
    assert.ok(f[1] <= f[0] - 12_000 && f[2] === f[1] && !f[3].length, `χωρίς τα 14.400 αδιαφανή του περάσματος ταυτότητας: ${JSON.stringify(f)}`);
    const r = await s.trexe(`${kare} const out = [];
      for (const thesi of [[-1.2, 1.4, 1.5], [6.5, 4, -3], [0.4, 2.7, -4.1]]) for (const provoli of ['prooptiki', 'orthografiki']) {
        __v3.kamera.orise({ thesi, stoxos: [0, 1.4, -5], provoli, ypsos: 1.5 }, false);
        const neoId = () => { const k = __v3.eswteriko.FL.get('1').kat, h = __v3.eswteriko.kryfo, v = k.get(0, h); k.set(0, h, !v); k.set(0, h, v); };   // το πέρασμα ταυτότητας ξανά, χωρίς αλλαγή στην εικόνα
        neoId(); window.__xorisPerikopi = true; const olokliro = __v3.stigmiotypo(), a = __kare.at(-1).triangles;
        neoId(); window.__xorisPerikopi = false;
        const komeno = __v3.stigmiotypo(), b = __kare.at(-1).triangles;
        out.push({ idia: olokliro === komeno, mikos: komeno.length, a, b });
      }
      return out;`);
    t.diagnostic(`από κοντά, τρίγωνα πριν → μετά: ${r.map(k => `${k.a} → ${k.b}`).join(', ')}`);
    assert.ok(r.every(k => k.idia && k.mikos > 5000), JSON.stringify(r));
    assert.ok(r.some(k => k.b < k.a), 'κάτι έμεινε έξω');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});
