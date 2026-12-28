// 3D-ΕΛΑΦ-03 (ADR-0036) στην αληθινή σελίδα, σε Chromium: το άνοιγμα του 3D με συνθετικό κτίριο 8.000 στοιχείων, με τον παλιό τρόπο (όλα
// στο νήμα της σελίδας) και με τον νέο (worker). Μετρά πόση δουλειά κάνει το νήμα της σελίδας ως την ηρεμία, σε εκτελέσεις κώδικα και όχι σε
// ms: τα διπλανά τεστ του CI παίρνουν πυρήνες, και το ρολόι χρεώνει την αναμονή σε όποιο άνοιγμα πέσει. Οι χρόνοι (πάγωμα από το Long Tasks
// API, πότε φαίνεται το κτίριο) γράφονται στην αναφορά, για ανάγνωση. Ελέγχει ότι οι
// ακμές ήρθαν πράγματι από τον worker, ίδιες, και ότι το αντίγραφο τομής γίνεται στην πρώτη τομή.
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
const antikatastasi = (k, apo, se) => { assert.equal(k.split(apo).length, 2, `μία φορά: «${apo}»`); return k.replace(apo, se); };
const METRISI = `<script>window.__makria = []; window.__kare = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __makria.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
  window.__gl = {}; for (const k of Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)) { const d = Object.getOwnPropertyDescriptor(WebGL2RenderingContext.prototype, k); if (typeof d.value !== 'function') continue;
    WebGL2RenderingContext.prototype[k] = function (...a) { const t = performance.now(); try { return d.value.apply(this, a); } finally { __gl[k] = (__gl[k] || 0) + performance.now() - t; } }; }</script>`;
/** palio: ακμές, ομαλή σκίαση και αντίγραφο τομής στο νήμα της σελίδας, μέσα στη φόρτωση, όπως πριν από το 3D-ΕΛΑΦ-03. */
const allagi = palio => (p, k) => {
  if (p === '/index.html') return antikatastasi(k, "box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;").replace('<head>', `<head>${METRISI}`);
  if (p === '/v3/akmes_fonto.js') return antikatastasi(k, 'ergatis.onmessage = ({ data }) => {', 'ergatis.onmessage = ({ data }) => { window.__ergatis = (window.__ergatis || 0) + 1;');
  if (p !== '/v3/pyrinas.js') return k;
  k = antikatastasi(k, 'const olokliro = ctx.perikopse(ctx.camera);', 'window.__arxi3d ??= performance.now(); const olokliro = ctx.perikopse(ctx.camera);');
  k = antikatastasi(k, 'teleytaioKare = performance.now();', 'teleytaioKare = performance.now(); __kare.push([Math.round(teleytaioKare), triangles, Math.round(teleytaioKare - t0)]);');
  // πού πάει ο χρόνος του καρέ: ανά βήμα, και ανά κλήση WebGL. linkProgram μέσα σε καρέ = shader που δεν ετοιμάστηκε από πριν
  k = antikatastasi(k, '    renderer.info.reset();\n', '    renderer.info.reset(); window.__gl = {}; const __v = [performance.now()], __s = () => __v.push(performance.now());\n');
  for (const x of ['const olokliro = ctx.perikopse(ctx.camera);', 'ctx.idAkmon.sxediase(renderer);', 'renderer.render(scene, ctx.camera);', 'for (const f of ctx.metaSxediasi) f(renderer);']) k = antikatastasi(k, x, `__s(); ${x} __s();`);
  k = antikatastasi(k, 'Math.round(teleytaioKare - t0)]', 'Math.round(teleytaioKare - t0), __v.slice(1).map((x, i) => Math.round(x - __v[i])), Object.entries(__gl).filter(x => x[1] > 20 || x[0] === "linkProgram").map(x => [x[0], Math.round(x[1])])]');
  if (!palio) return k;
  k = antikatastasi(k, 'await ctx.shaderEtoimoi(g.scene);', '');
  k = antikatastasi(k, "import { ouraOmalisFonto } from './omali_fonto.js';", "import { ouraOmalis } from './ylika.js';");
  k = antikatastasi(k, 'ouraOmalisFonto(rec.meshes, { fonto: ctx.fonto, iremia: ctx.iremia, energo:', 'ouraOmalis(rec.meshes, { idle: otanIremei, energo:');
  k = antikatastasi(k, 'ctx.fonto = fontoErgasion(', 'const fontoKeno = fontoErgasion(').replaceAll('ctx.fonto.', 'fontoKeno.');
  return antikatastasi(k, '      scene.add(rec.group);', '      ctx.gemisma.vale(rec);\n      scene.add(rec.group);');
};

/** Δύο όροφοι από 4.000 κουτιά, στο ίδιο περίγραμμα με το ψεύτικο κτίριο. */
function megaloKtirio() {
  const vasi = pseytikiVasi(), kleidi = `montela/${PROEPILOGI}/index`, index = JSON.parse(vasi[kleidi]);
  for (const o of index.orofoi) {
    const h = o.stathmes.L, st = [];
    for (let i = 0; i < 4000; i++) { const x = -5 + (i % 40) * 0.25, z = -10 + (Math.floor(i / 40) % 50) * 0.2, y = h + Math.floor(i / 2000) * 1.5; st.push({ n: `ΣΤΟΙΧΕΙΟ_${o.id}_${i}`, y: i % 4 === 3 ? 1 : 0, bb: [x, y, z, x + 0.15, y + 1.2, z + 0.1] }); }
    const b = glb(st, index.materials), sha = createHash('sha256').update(b).digest('hex');
    vasi[`montela/${PROEPILOGI}/${o.id}`] = JSON.stringify({ sha, b64: b.toString('base64') });
    Object.assign(o, { sha256: sha, trigwna: 48000 });
  }
  vasi[kleidi] = JSON.stringify(index);
  return vasi;
}
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

// V8 precise block coverage: πόσες φορές έτρεξε κάθε συνάρτηση και κάθε τμήμα της, από την αρχή της φόρτωσης. Ο worker έχει δική του μηχανή και
// δεν μετρά εδώ. Ίδιο άνοιγμα, ίδιος αριθμός, με όσο φόρτο κι αν έχει ο υπολογιστής.
const metra = async cdp => { await cdp('Profiler.enable'); await cdp('Profiler.startPreciseCoverage', { callCount: true, detailed: true }); };
async function douleiaSelidas(cdp) {
  const ana = {};
  for (const { url, functions } of (await cdp('Profiler.takePreciseCoverage')).result) for (const f of functions) for (const { count } of f.ranges) { const a = url.split('/').pop() || 'σελίδα'; ana[a] = (ana[a] || 0) + count; }
  await cdp('Profiler.stopPreciseCoverage');
  return { ola: Object.values(ana).reduce((a, b) => a + b, 0), prota: Object.entries(ana).sort((a, b) => b[1] - a[1]).slice(0, 5) };
}

async function anoigma(palio) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: megaloKtirio(), query: '?provoli=3d', allagi: allagi(palio), prin: metra });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`);
    await s.trexe('return __v3.omalaEtoima();'); await iremia3D(s);
    const douleia = await douleiaSelidas(s.cdp);
    const r = await s.trexe(`const FL = [...__v3.eswteriko.FL.values()], m = __makria.map(x => x[1]);
      const apotypoma = async g => { const d = []; for (const n of Object.keys(g.attributes).sort()) d.push(n + [...new Uint8Array(await crypto.subtle.digest('SHA-256', g.attributes[n].array.slice()))].join()); return d.join(); };
      return { ergatis: window.__ergatis || 0, akmes: FL.map(r => r.akmes?.geometry.attributes.fid.count / 2), idies: await Promise.all(FL.map(r => apotypoma(r.akmes.geometry))),
        antigrafo: FL.map(r => !!r.gemisma), synolo: m.reduce((a, b) => a + b, 0), megisto: Math.max(0, ...m),
        makria: __makria, kare: __kare.slice(), oloi: (__kare.find(k => k[1] >= 96000) || [0])[0] };`);
    r.douleia = douleia;
    // πρώτη τομή: τώρα φτιάχνεται το αντίγραφο
    r.tomi = await s.trexe(`const t0 = performance.now(); __v3.tomi.katheti('x'); return [Math.round(performance.now() - t0), __v3.eswteriko.renderer.clippingPlanes.length, [...__v3.eswteriko.FL.values()].map(r => r.gemisma?.kommenaOla.size ?? 0)];`);
    r.lathi = lathi(s);
    return r;
  } finally { await s.kleise(); }
}

test('άνοιγμα του 3D: πριν και μετά, ίδιες ακμές, λιγότερη δουλειά στο νήμα της σελίδας', EPILOGES, async t => {
  const prin = await anoigma(true), meta = await anoigma(false);
  const p = r => `πάγωμα σύνολο ${r.synolo} ms, μεγαλύτερο ${r.megisto} ms, πρώτη τομή ${r.tomi[0]} ms, όλο το κτίριο στην οθόνη στα ${r.oloi} ms, καρέ ${r.kare.length}`;
  t.diagnostic(`πριν: ${p(prin)}`); t.diagnostic(`μετά: ${p(meta)}`);
  for (const [o, r] of [['πριν', prin], ['μετά', meta]]) t.diagnostic(`${o}: καρέ [ώρα, τρίγωνα, ms, βήματα, WebGL] ${JSON.stringify(r.kare)} · μακριές εργασίες [ώρα, ms] ${JSON.stringify(r.makria)}`);
  for (const [o, { douleia: d }] of [['πριν', prin], ['μετά', meta]]) t.diagnostic(`${o}: δουλειά ${d.ola} εκτελέσεις · ${d.prota.map(x => x.join(' ')).join(' · ')}`);
  assert.equal(prin.ergatis, 0); assert.ok(meta.ergatis >= 2, `ο worker δούλεψε: ${meta.ergatis}`);
  assert.ok(meta.akmes.every(n => n > 10_000), `${meta.akmes}`); assert.deepEqual(meta.akmes, prin.akmes);
  assert.deepEqual(meta.idies, prin.idies, 'ίδιες ακμές, bit προς bit');
  assert.deepEqual(prin.antigrafo, [true, true]); assert.deepEqual(meta.antigrafo, [false, false], 'κανένα αντίγραφο τομής στο άνοιγμα');
  assert.deepEqual(meta.tomi.slice(1), prin.tomi.slice(1), 'ίδια τομή'); assert.ok(meta.tomi[1] >= 1 && meta.tomi[2].every(n => n > 0), JSON.stringify(meta.tomi));
  assert.ok(prin.douleia.ola > 10_000_000, `η μέτρηση έπιασε τον παλιό τρόπο: ${prin.douleia.ola}`);
  assert.ok(meta.douleia.ola < prin.douleia.ola * 0.8, `${meta.douleia.ola} < 80% του ${prin.douleia.ola}`);
  assert.deepEqual(meta.lathi, []); assert.deepEqual(prin.lathi, []);
});
