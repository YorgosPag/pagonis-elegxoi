// 3D-ΠΡΟΒ 2 στην αληθινή σελίδα, σε Chromium: οι 4 προβολές, η κάμερα, το γέμισμα τομής και το κλικ, με ψεύτικα δεδομένα.
// Τα χρώματα διαβάζονται από τα εικονοστοιχεία της σχεδίασης, όχι από μεταβλητές του κώδικα.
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

/** Σχεδιάζει ένα καρέ και μετρά τα χρώματα: {χρώμα: πλήθος}, κβαντισμένα ανά 8, χωρίς τη γωνία του συμβόλου αξόνων (κάτω αριστερά, 100 px). */
const VOITHOI = `
  window.__xromata = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { scene, camera, renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); window.__b = { b, w, h };
      const m = {}, g = 100 * renderer.getPixelRatio(); for (let i = 0; i < b.length; i += 4) { if ((i / 4) % w < g && i / 4 / w < g) continue; const k = [b[i] >> 3, b[i + 1] >> 3, b[i + 2] >> 3].join(); m[k] = (m[k] || 0) + 1; } ok(m); }); })); });
  window.__token = n => { const i = document.createElement('i'); i.style.color = 'var(' + n + ')'; document.body.append(i); const c = getComputedStyle(i).color.match(/\\d+/g).slice(0, 3).map(x => x >> 3).join(); i.remove(); return c; };
  /** ΚΑΤ-ΕΡΓ-01: πόσα εικονοστοιχεία έχουν το χρώμα των ορατών ακμών (LineSegments) της σκηνής, όπως βγαίνει στην οθόνη (sRGB). */
  window.__akmi = m => { const k = new Set(); __v3.eswteriko.scene.traverseVisible(o => { if (o.isLineSegments && o.material && o.material.color) k.add(Object.values(o.material.color.getRGB({}, 'srgb')).map(x => Math.round(x * 255) >> 3).join()); }); return [...k].reduce((a, x) => a + (m[x] || 0), 0); };
  /** Πόσα εικονοστοιχεία αλλάζουν οι ακμές: ίδιο καρέ με και χωρίς αυτές. Το πλήθος του καθαρού --ink αλλάζει πολύ (173–242)
   *  όταν ο καμβάς μετακινηθεί λίγα px, γιατί η εξομάλυνση απλώνει τη γραμμή σε δύο εικονοστοιχεία. */
  window.__akmes = async () => { await __xromata(); const a = window.__b.b, ak = []; __v3.eswteriko.scene.traverseVisible(o => { if (o.isLineSegments) ak.push(o); });
    ak.forEach(o => { o.visible = false; }); await __xromata(); const b = window.__b.b; ak.forEach(o => { o.visible = true; });
    let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(b[i] + b[i + 1] + b[i + 2] - a[i] - a[i + 1] - a[i + 2]) > 96) n++; return n; };
  /** Χρώμα στο σημείο του κόσμου (3D). */
  window.__sto = async (...p) => { await __xromata(); const { camera } = __v3.eswteriko; camera.updateMatrixWorld();
    const v = camera.position.clone().set(...p).project(camera), { b, w, h } = window.__b, i = (Math.round((v.y + 1) / 2 * h) * w + Math.round((v.x + 1) / 2 * w)) * 4; return [b[i], b[i + 1], b[i + 2]]; };`;

async function anoixe({ klasiko = true, ...opts } = {}) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi, ...opts });
  await s.perimene(FORTOSE);
  // σε αργή μηχανή το apodosi.js σβήνει τις ακμές όσο σχεδιάζει· εδώ μετριούνται εικονοστοιχεία ακμών, άρα η προσαρμογή είναι κλειστή
  await s.trexe('__v3.apodosi.prosarmogi(false);');
  if (klasiko) await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
  await s.trexe('return __v3.omalaEtoima();');   // 3D-ΑΚΜ-02: η ομαλή σκίαση (αδρανή διαστήματα) πριν από κάθε μέτρηση
  await s.trexe(VOITHOI);
  await yp(900);
  return s;
}
const patimeno = (s, g) => s.trexe(`return [...document.querySelectorAll('${g} button[aria-pressed=true]')].map(b => b.dataset.e || b.dataset.v).join();`);
const url = async s => new URL(await s.trexe('return location.href;')).searchParams.get('emfanisi');
/** Μοναδικά χρώματα με πάνω από 30 εικονοστοιχεία, και πόσα έχει το μελάνι (--ink). */
const eikona = s => s.trexe(`const m = await __xromata(); return { ink: m[__token('--ink')] || 0, paper: m[__token('--paper')] || 0, akmi: __akmi(m), polla: Object.entries(m).filter(e => e[1] > 30).map(e => e[0]) };`);
const kokkino = c => { const [r, g, b] = c.split(',').map(Number); return r > g + 4 && r > b + 4; };
const pathitikaLathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

/** V3-ΠΡΟΕΠ-01: η σελίδα ανοίγει το 3D σε Όλο · Υλικά · Σκίαση · Προοπτική και ΔΕΝ θυμάται την προβολή του θεατή.
 *  Μεταβατικό: ώσπου το αυτόματο ανέβασμα να ξαναφτιάξει το public/index.html από την πηγή, η σελίδα έχει ακόμη τις παλιές
 *  προεπιλογές (Ως εδώ · Επίπεδα · Σκίαση · Ορθογραφική, μνήμη ανά θεατή)· το τεστ τις αναγνωρίζει από την κάμερα του ανοίγματος. */
const neesProepiloges = s => s.trexe(`return __v3.eswteriko.camera.type === 'PerspectiveCamera';`);

test('4 προβολές: κουμπί, URL, προεπιλογές του ανοίγματος, εικόνα, και κλικ σε κάθε μία', EPILOGES, async () => {
  const s = await anoixe({ klasiko: false });
  try {
    const neo = await neesProepiloges(s);
    const pat = g => s.trexe(`return [...document.querySelectorAll('${g} button[aria-pressed=true]')].map(b => b.dataset.m || b.dataset.k).join();`);
    assert.deepEqual([await patimeno(s, '#v3emf'), await patimeno(s, '#v3kam'), await url(s), await pat('#v3modes'), await pat('#v3cols')],
      neo ? ['skiasi', 'prooptiki', null, 'all', 'yliko'] : ['skiasi', 'orthografiki', null, 'upto', 'layer'], 'προεπιλογή');
    if (neo) assert.deepEqual(await s.trexe('return __v3.leitourgia;'), 'all', 'ο πυρήνας: Όλο');
    // οι εικόνες παρακάτω μετρούν το χρώμα του επιπέδου σε παράλληλη προβολή, όροφο «ως εδώ»
    await klasiko3D(s);
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)· μετρά το χρώμα του επιπέδου
    // ΤΟΜΗ-ISO-01: οι εικόνες μετρούν ακμές και χρώμα επιπέδου· το περίγραμμα της τομής (μελάνι) σβηστό εδώ, το μετρά το selida_tomi_iso
    await s.trexe('__v3.perigrammaTomis(false);');
    const e = { skiasi: await eikona(s) };
    for (const t of ['grammes', 'xray', 'syrma']) {
      await s.klik(`#v3emf [data-e=${t}]`);
      assert.deepEqual([await patimeno(s, '#v3emf'), await url(s), await s.trexe('return __v3.emfanisi();')], [t, t, t]);
      e[t] = { ...await eikona(s), akmes: await s.trexe('return __akmes();') };
    }
    // ΚΑΤ-ΓΡΑΜΜΕΣ-01: ο καμβάς άλλαξε ύψος, άρα το όριο είναι σχετικό με το μελάνι των «Γραμμών» στο ίδιο καρέ, όχι σταθερό πλήθος
    assert.ok(e.skiasi.akmi > 50 && e.skiasi.akmi > e.grammes.ink / 2, `σκίαση: οι (απαλές) ακμές φαίνονται (${e.skiasi.akmi}, γραμμές ${e.grammes.ink})`);   // ΚΑΤ-ΕΡΓ-01: όχι πια μελάνι από την ετικέτα ύψους (έγινε DOM)
    assert.ok(e.skiasi.polla.some(kokkino), 'σκίαση: το χρώμα του επιπέδου (ΦΕΡΩΝ, κόκκινο)');
    assert.ok(e.grammes.akmes > 800 && !e.grammes.polla.some(kokkino), `κρυμμένες γραμμές: ακμές (${e.grammes.akmes}), κανένα χρώμα επιπέδου (${e.grammes.polla})`);
    assert.ok(!e.syrma.polla.some(kokkino) && e.syrma.akmes > e.grammes.akmes, `συρματόπλεγμα: και οι πίσω ακμές (${e.syrma.akmes} > ${e.grammes.akmes})`);
    const axno = c => { const [r, g, b] = c.split(',').map(Number); return r > g && r > b && g > 16; };
    assert.ok(e.xray.polla.some(axno) && !e.xray.polla.some(kokkino), `X-ray: το χρώμα του επιπέδου αχνό, από κάτω φαίνεται το χαρτί (${e.xray.polla})`);

    assert.deepEqual(await s.trexe('return __v3.perigrammaTomis(true);'), { energo: true, platos: 3, akmes: 1 });

    // το κλικ βρίσκει το στοιχείο σε κάθε προβολή
    await s.klik('#v3cuts [data-c=h]'); await s.klik('#v3top'); await yp(1200);
    for (const t of ['syrma', 'xray', 'grammes', 'skiasi']) {
      await s.klik(`#v3emf [data-e=${t}]`);
      await s.trexe('await __v3.epilogi.katharise();');
      await s.klik('#v3');
      assert.equal(await s.trexe(`return document.querySelector('#info .kod')?.textContent;`), 'K1.1', t);
    }
    // ανανέωση χωρίς σύνδεσμο: Σκίαση (V3-ΠΡΟΕΠ-01· παλιά σελίδα: η τελευταία του θεατή)· ο σύνδεσμος νικά
    await s.klik('#v3emf [data-e=xray]');
    for (const [q, t] of [['?provoli=3d', neo ? 'skiasi' : 'xray'], ['?provoli=3d&emfanisi=grammes', 'grammes']]) {
      await s.trexe(`window.__v3 = null; setTimeout(() => { location.href = '/index.html${q}'; });`); await yp(800);
      await s.perimene(FORTOSE);
      assert.equal(await patimeno(s, '#v3emf'), t, q);
    }
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

test('κάμερα: «3D» ισομετρική, «Πάνω» κατακόρυφα, με την ίδια κάμερα (V3-ΠΡΟΕΠ-01)· ζουμ, περιστροφή, κουτί τομής σε ορθογραφική', EPILOGES, async () => {
  const s = await anoixe({ klasiko: false });
  const k = () => s.trexe(`const k = __v3.kamera.katastasi(), c = __v3.eswteriko.camera; return { ...k, typos: c.type, zoom: c.zoom };`);
  const isometriki = d => d.every(v => Math.abs(Math.abs(v) - 1 / Math.sqrt(3)) < 1e-3);
  try {
    // «3D» / «Πάνω» κρατούν την κάμερα που διάλεξε ο χρήστης (όπως ο ViewCube των Revit / Autodesk Viewer)
    for (const [v, typos] of [['prooptiki', 'PerspectiveCamera'], ['orthografiki', 'OrthographicCamera']]) {
      await s.klik(`#v3kam [data-v=${v}]`);
      await s.klik('#v3iso'); await yp(1200);
      const a = await k();
      assert.equal(a.typos, typos); assert.ok(isometriki(a.kateythynsi), `${v}: ${a.kateythynsi}`);
      assert.equal(await patimeno(s, '#v3kam'), v, 'το κουμπί δείχνει την πραγματική κάμερα');
      await s.klik('#v3top'); await yp(1200);
      const p = await k();
      assert.equal(p.typos, typos); assert.ok(p.kateythynsi[1] < -0.9999, `${v}: κατακόρυφα ${p.kateythynsi}`);
    }

    // ροδέλα: αλλάζει το πλαίσιο (zoom), όχι η απόσταση
    await s.klik('#v3iso'); await yp(1200);
    const z = await k(), [x, y] = await s.trexe(`document.querySelector('#v3').scrollIntoView({ block: 'center' }); const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -240 }); await yp(900);
    const z2 = await k();
    assert.ok(z2.zoom > z.zoom * 1.05 && z2.ypsos < z.ypsos, `zoom ${z.zoom} → ${z2.zoom}`);

    // σύρσιμο: περιστροφή γύρω από το σημείο του κλικ· η κλίμακα μένει. Αν δεν γυρίσει, το σφάλμα γράφει πού έφτασε κάθε γεγονός του δείκτη
    await s.trexe(`window.__deiktis = []; for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'])
      addEventListener(t, e => __deiktis.push([t, e.target.id || e.target.tagName, Math.round(e.clientX), e.buttons].join(' ')), true);`);
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await s.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 6; i++) await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + i * 15, y, button: 'left', buttons: 1 });
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x + 90, y, button: 'left', clickCount: 1 });
    await s.perimene(`!__v3.kamera.katastasi().kateythynsi.every(v => Math.abs(Math.abs(v) - 1 / Math.sqrt(3)) < 1e-3)`, 'η κάμερα γύρισε', 10_000)
      .catch(async e => { throw new Error(`${e.message}\nδείκτης: ${(await s.trexe('return __deiktis;')).join(' · ')}`); });
    await yp(900);
    const r = await k();
    assert.ok(!isometriki(r.kateythynsi), 'γύρισε'); assert.ok(Math.abs(r.ypsos - z2.ypsos) < 1e-6, 'ίδια κλίμακα');
    assert.ok(r.bcf.orthogonal_camera && Math.abs(r.bcf.orthogonal_camera.view_to_world_scale - r.ypsos) < 1e-9);

    // κουτί τομής: 6 επίπεδα, και το μοντέλο φαίνεται
    await s.trexe(`__v3.kamera.iso(); __v3.tomi.kouti(true);`); await yp(1200);
    assert.ok((await eikona(s)).polla.some(kokkino));
    assert.equal(await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;') >= 6, true);
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

test('γέμισμα τομής: από ακριβώς πάνω η κομμένη κολώνα έχει το χρώμα --wall, η επιλεγμένη το --pink· X-ray σε απομόνωση', EPILOGES, async () => {
  const s = await anoixe();
  try {
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
    await s.klik('#v3top'); await yp(1200);
    const stoiva = () => s.trexe(`return { kolona: (await __sto(0.1, 1, -5.1)).map(x => x >> 3).join(), wall: __token('--wall'), dipla: (await __sto(3, 1, -5)).map(x => x >> 3).join(), paper: __token('--paper') };`);
    const a = await stoiva();
    assert.equal(a.kolona, a.wall, 'γέμισμα με την τομή +1,00'); assert.equal(a.dipla, a.paper, 'έξω από το στερεό: κενό');
    await s.klik('#v3');
    assert.equal(await s.trexe(`return document.querySelector('#info .kod')?.textContent;`), 'K1.1', 'κλικ πάνω στην τομή');
    await s.stathero('#v3');   // η πρώτη επιλογή ανοίγει το πλαϊνό πάνελ και ο καμβάς στενεύει (ΚΑΤ-ΕΡΓ-01): μέτρηση στο τελικό μέγεθος
    const [r, g, b] = await s.trexe('return await __sto(0.1, 1, -5.1);');
    assert.ok(r > g + 40 && r > b, `επιλεγμένο γέμισμα ροζ: ${[r, g, b]}`);
    await s.trexe('__v3.epilogi.katharise();');
    await s.klik('#v3cuts [data-c=h]');
    assert.notEqual((await stoiva()).kolona, a.wall, 'χωρίς τομή: η πάνω όψη της κολώνας');

    // X-ray: «Μόνο αυτό» → το στοιχείο συμπαγές, ο τοίχος γκρίζος ημιδιάφανος (στις άλλες προβολές: κρυφός)
    await s.trexe(`const i = __v3.stoixeia('1').findIndex(f => /ΚΟΛΩΝΑ/.test(f.n)); await __v3.epilogi.stoixeio('1', i); __v3.epilogi.monoAuto(); await __v3.epilogi.katharise(); __v3.kamera.iso();`); await yp(1200);
    const toixos = () => s.trexe(`return (await __sto(-4.7, 1.5, -2)).map(x => x >> 3).join();`);
    assert.equal(await toixos(), a.paper, 'σκίαση: κρυφός');
    await s.klik('#v3emf [data-e=xray]');
    const f = await toixos(), [x, y, w] = f.split(',').map(Number);
    assert.notEqual(f, a.paper, 'X-ray: φαίνεται'); assert.ok(Math.max(x, y, w) - Math.min(x, y, w) <= 4, `γκρίζο: ${f}`);
    assert.ok((await eikona(s)).polla.some(kokkino), 'η κολώνα με το χρώμα της');
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

test('σκοτεινό θέμα: ακμές και χαρτί από τα tokens· ελαφριά λειτουργία: χωρίς ακμές, εκτός από το συρματόπλεγμα', EPILOGES, async () => {
  const s = await anoixe({ query: '?provoli=3d&emfanisi=grammes' });
  try {
    const f = await eikona(s), fAkmes = await s.trexe('return __akmes();'), melani = await s.trexe(`return __token('--ink');`);
    await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await yp(900);
    const d = await eikona(s), dAkmes = await s.trexe('return __akmes();');
    assert.ok(fAkmes > 800 && dAkmes > 800 && d.paper > 1000, `ακμές: φωτεινό ${fAkmes}, σκοτεινό ${dAkmes}`);
    assert.ok(f.ink > 100 && d.ink > 100, `με το χρώμα --ink του θέματος: φωτεινό ${f.ink}, σκοτεινό ${d.ink}`);
    assert.notEqual(await s.trexe(`return __token('--ink');`), melani, 'το θέμα άλλαξε πράγματι');
    const meElafry = t => s.trexe(`__v3.emfanisi('${t}'); const ap = [];
      const p = __v3.apodosi.metrisi({ leitourgies: ['one'], diarkeia: 900, akmes: false });
      await new Promise(r => setTimeout(r, 700)); ap.push([...__v3.eswteriko.FL.values()].some(r => r.akmes?.visible)); await p; ap.push([...__v3.eswteriko.FL.values()].some(r => r.akmes?.visible)); return ap;`);
    assert.deepEqual(await meElafry('skiasi'), [false, true], 'όσο κινείται χωρίς, μετά με ακμές');
    assert.deepEqual(await meElafry('syrma'), [true, true]);
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

/** Ένα καρέ με τα χρώματα (3D-ΑΚΜ-01). */
const __sxediase = s => s.trexe('await __xromata(); return 1;');

test('3D-ΑΚΜ-01: οι ακμές έχουν περίγραμμα / εσωτερική, δεύτερο στοιχείο και μέγεθος· η «Σκίαση» σκούρο γκρι, οι «Γραμμές» μελάνι', EPILOGES, async () => {
  const s = await anoixe();
  try {
    const a = await s.trexe(`const r = [...__v3.eswteriko.FL.values()].find(r => r.akmes); if (!r) return null;
      const g = r.akmes.geometry, n = g.getAttribute('position').count;
      return { n, ap: ['fid', 'fid2', 'pykn', 'megethos', 'k1', 'k2'].map(k => [k, g.getAttribute(k)?.count]), norm: g.getAttribute('k1').normalized, itemK: g.getAttribute('k1').itemSize,
        megethos: Math.min(...g.getAttribute('megethos').array) > 0 };`);
    assert.ok(a && a.n > 0, 'ακμές στην προεπιλογή');
    assert.deepEqual(a.ap.filter(([, c]) => c !== a.n), [], 'όλα τα attribute έχουν ένα στοιχείο ανά κορυφή');
    assert.ok(a.norm && a.itemK === 4 && a.megethos, 'κάθετα Int8 κανονικοποιημένα· μέγεθος > 0');
    const skiasi = await eikona(s);
    await s.klik('#v3emf [data-e=grammes]');
    const grammes = await eikona(s);
    assert.ok(skiasi.ink < 30 && grammes.ink > 100, `μελάνι (--ink) μόνο στις «Γραμμές»: σκίαση ${skiasi.ink}, γραμμές ${grammes.ink}`);
    for (const t of ['xray', 'syrma', 'skiasi']) { await s.klik(`#v3emf [data-e=${t}]`); await __sxediase(s); }
    assert.deepEqual(pathitikaLathi(s), [], 'το shader μεταγλωττίζεται χωρίς σφάλμα σε όλες τις προβολές');
  } finally { await s.kleise(); }
});
