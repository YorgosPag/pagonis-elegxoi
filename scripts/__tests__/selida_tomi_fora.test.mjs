// ΤΟΜ-ΦΟΡΑ στην αληθινή σελίδα, σε Chromium: με τομή, στερεό με ΑΝΑΠΟΔΗ φορά τριγώνων (καθρεφτισμένο κομμάτι στην εξαγωγή)
// δεν «ανοίγει». Πριν, με τομή τα κλειστά στερεά σχεδιάζονταν μόνο με τις μπροστινές όψεις: η κοντινή όψη ενός ανάποδου στερεού
// πετιόταν και φαινόταν ό,τι ήταν πίσω της (κουφώματα πίσω από πράσινο τοίχο, 6ος όροφος, μοντέλο έργου).
// Εδώ: κέλυφος με ανάποδα τρίγωνα γύρω από την κόκκινη κολώνα· το εικονοστοιχείο της κολώνας πρέπει να δείχνει το κέλυφος.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Χρώμα [r, g, b] στο σημείο του κόσμου (3D), από τα εικονοστοιχεία της σχεδίασης (όπως στο selida_emfanisi). */
const VOITHOI = `
  window.__sto = (...p) => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { camera, renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); camera.updateMatrixWorld();
      const v = camera.position.clone().set(...p).project(camera), i = (Math.round((v.y + 1) / 2 * h) * w + Math.round((v.x + 1) / 2 * w)) * 4;
      ok([b[i], b[i + 1], b[i + 2]]); }); })); });`;
const prasino = ([r, g, b]) => g > r + 20 && g > b + 20;
const kokkino = ([r, g, b]) => r > g + 20 && r > b + 20;

test('ΤΟΜ-ΦΟΡΑ: με οριζόντια τομή, στερεό με ανάποδα τρίγωνα κρύβει ό,τι είναι πίσω του (όπως χωρίς τομή)', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ anapodo: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
    await s.trexe('return __v3.omalaEtoima();');
    await s.trexe(VOITHOI);
    await s.trexe('__v3.kamera.iso();'); await yp(1200);
    // η κολώνα (κόκκινη, 0,5 μ. μέσα στο κέλυφος), στο +0,20: κάτω από την τομή του +1,00, και η ματιά μπαίνει από το πλάι του κελύφους
    const kolona = () => s.trexe('return await __sto(0, 0.2, -5);');
    assert.equal(await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;'), 1, 'οριζόντια τομή ενεργή');
    const meTomi = await kolona();
    assert.ok(prasino(meTomi) && !kokkino(meTomi), `με τομή: το κέλυφος, όχι η κολώνα πίσω του (${meTomi})`);
    await s.klik('#v3cuts [data-c=h]'); await yp(600);
    assert.equal(await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;'), 0, 'χωρίς τομή');
    const xoris = await kolona();
    assert.ok(prasino(xoris) && !kokkino(xoris), `χωρίς τομή: το κέλυφος (${xoris})`);
  } finally { await s.kleise(); }
});

test('ανοιχτό στερεό με ανάποδα τρίγωνα, ματιά από πλάι: το χρώμα της τομής μένει στο επίπεδο, δεν βάφει την όψη', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ anapodo: 'anoixto' }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);
    await s.trexe("__v3.tomi.orise({ orizontia: true, ypsos: null }); __v3.kamera.orise({ thesi: [2, 6, 20], stoxos: [0, 0.5, -3.5] }, false);");
    await s.trexe('return __v3.omalaEtoima();');
    await s.trexe(VOITHOI); await yp(900);
    for (const p of [[0, 0.2, -3.5], [-1.2, 0.8, -3.5], [1.2, 0.5, -3.5]]) {
      const x = await s.trexe(`return await __sto(${p});`);
      assert.ok(prasino(x), `η όψη κρατά το χρώμα της στο ${p} (${x})`);
    }
    const tomi = await s.trexe('return await __sto(1.25, 1, -4.5);');
    assert.ok(!prasino(tomi) && !kokkino(tomi) && Math.max(...tomi) < 200, `πάνω στο επίπεδο: γέμισμα (${tomi})`);
  } finally { await s.kleise(); }
});
