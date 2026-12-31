// 3D-ΕΛΑΦ-01 (ADR-0036) στην αληθινή σελίδα, σε Chromium: σε πολύ αργό μηχάνημα τα κουφώματα και οι ακμές κρύβονται όσο γυρίζει το
// κτίριο με το ποντίκι και γυρίζουν όταν σταματά, η οθόνη δεν μένει ποτέ κενή, και ο μετρητής μετρά όλα τα περάσματα του καρέ.
// Η αργή μηχανή είναι ψεύτικη. window.__argoStathera: κάθε καρέ κρατά τόσα ms ΣΥΝΟΛΙΚΑ, μαζί με την αληθινή σχεδίαση (το readPixels την
// περιμένει). Αν τα ms προσθέτονταν στην αληθινή σχεδίαση, φορτωμένος εκτελεστής χωρίς GPU έκανε τα pixel να φαίνονται ακριβά, και σωστά
// έπεφτε η ανάλυση. window.__argoAnaPixel: επιπλέον ms ανά pixel.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const ARXI = 'renderer.info.reset();', TELOS = 'teleytaioKare = performance.now();';
const allagi = (p, k) => {
  if (p === '/index.html') return k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;");
  if (p !== '/v3/pyrinas.js') return k;
  for (const x of [ARXI, TELOS]) assert.equal(k.split(x).length, 2, `ο πυρήνας έχει μία φορά το «${x}»`);
  return k.replace(ARXI, `${ARXI} const __arxi = performance.now(); for (const eos = __arxi + (window.__argoAnaPixel || 0) * renderer.getPixelRatio() ** 2; performance.now() < eos;);`)
    .replace(TELOS, `if (window.__argoStathera) { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); while (performance.now() < __arxi + window.__argoStathera); } ${TELOS} (window.__kare ||= []).push([Math.round(t), ctx.elafry ? 'ε' : 'π', renderer.getPixelRatio()]); if (window.__katharos) window.__kena = (window.__kena || 0) + 1;`);
};
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Τι φαίνεται τώρα: [κουφώματα, ακμές, pixel ratio]. */
const FAINETAI = `const { FL, renderer } = __v3.eswteriko, recs = [...FL.values()].filter(r => r.group.visible);
  return [recs.flatMap(r => r.meshes).filter(o => o.userData.elafry).every(o => o.visible), recs.every(r => r.akmes?.visible), renderer.getPixelRatio()];`;

/** Κάθε καρέ: ms ως το επόμενο requestAnimationFrame, ελαφριά (ε) ή πλήρης (π), ανάλυση. */
const seiraKare = kare => kare.slice(1).map((k, i) => `${k[0] - kare[i][0]}${kare[i][1]}${kare[i][2]}`).join(' ');

test('πολύ αργό μηχάνημα: κουφώματα και ακμές κρύβονται όσο γυρίζει το κτίριο, γυρίζουν όταν σταματά, χωρίς κενή οθόνη', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.stathero('#v3');
    // οθόνη υψηλής ανάλυσης: η ελαφριά εικόνα αλλάζει και το μέγεθος του καμβά, που σβήνει ό,τι σχεδιάστηκε
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1.5, mobile: false });
    await s.trexe('__v3.megethos();');
    await s.trexe('return __v3.omalaEtoima();');
    await iremia3D(s);
    await s.perimene(`(() => { ${FAINETAI} })().join() === 'true,true,1.5'`, 'στη στάση: κουφώματα, ακμές, πλήρης ανάλυση');
    assert.ok(await s.trexe(`return [...__v3.eswteriko.FL.values()].some(r => r.meshes.some(o => o.userData.elafry));`), 'το ψεύτικο κτίριο έχει κουφώματα');
    await s.trexe(`window.__elafry = []; __v3.on('elafry', on => __elafry.push(on));
      const r = __v3.eswteriko.renderer, megethos = r.setSize, sxediase = r.render;   // καθαρός καμβάς = άλλαξε μέγεθος και δεν ξανασχεδιάστηκε
      r.setSize = function (...x) { window.__katharos = true; return megethos.apply(this, x); };
      r.render = function (...x) { if (!r.getRenderTarget()) window.__katharos = false; return sxediase.apply(this, x); };
      window.__argoStathera = 400; window.__argoAnaPixel = 60; window.__kare = [];`);   // τα 60 μέσα στα 400: εκτελεστής που τον βαραίνουν τα pixel, σε μηχάνημα που δεν το βαραίνουν
    const [x, y] = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width * 0.4, b.top + b.height * 0.6];`);
    const pontiki = (type, i, buttons) => s.cdp('Input.dispatchMouseEvent', { type, x: x + 9 * i, y: y + 2 * i, button: 'left', buttons, clickCount: 1 });
    const gyrise = async (apo, eos) => { for (let i = apo; i <= eos; i++) await pontiki('mouseMoved', i, 1); };

    await pontiki('mousePressed', 0, 1);
    await gyrise(1, 16);
    await s.perimene('__elafry.length', 'η προστασία άναψε με καρέ πάνω από 150 ms', 20_000);
    await gyrise(17, 19);
    const [kouf, akmes, analysi] = await s.trexe(FAINETAI), seira = seiraKare(await s.trexe('return __kare;'));
    t.diagnostic(`καρέ: ${seira}`);
    // 1, ή 0,66 όσο δοκιμάζεται αν φταίνε τα pixel (εδώ δεν φταίνε: κάθε καρέ κρατά το ίδιο)
    assert.ok(!kouf && !akmes && [1, 0.66].includes(analysi), `όσο γυρίζει: χωρίς κουφώματα και ακμές, ανάλυση ${analysi} · ${seira}`);
    await yp(1200);
    assert.deepEqual(await s.trexe('return __elafry;'), [true], 'κρατά το κουμπί χωρίς να κουνά: δεν γυρίζει στο βαρύ');
    await pontiki('mouseReleased', 19, 0);
    await s.perimene(`(() => { ${FAINETAI} })().join() === 'true,true,1.5'`, 'σταμάτησε: ξανά η πλήρης εικόνα', 20_000);
    await iremia3D(s);
    assert.deepEqual(await s.trexe('return __elafry;'), [true, false], 'μία φορά, κανένα αναβόσβημα');

    // δεύτερη κίνηση στον ίδιο όροφο: από το πρώτο καρέ της, ακόμη και χωρίς αργά καρέ
    await s.trexe('window.__argoStathera = window.__argoAnaPixel = 0; window.__elafry.length = 0;');
    await pontiki('mousePressed', 0, 1);
    await gyrise(1, 3);
    await s.perimene('__elafry[0] === true', 'ο αργός όροφος θυμάται', 10_000);
    // στιγμιότυπο (θέμα, εξαγωγή) στη μέση της κίνησης: με τα κουφώματα
    assert.deepEqual(await s.trexe(`__v3.stigmiotypo(); ${FAINETAI}`), [true, true, 1.5]);
    await pontiki('mouseReleased', 3, 0);
    // η πλήρης περιμένει όσο κράτησε η προηγούμενη πλήρης, ως 1,5″ (anamoniPlirous): περισσότερο από τα 0,5″ που ζητά η ηρεμία
    await s.perimene(`(() => { ${FAINETAI} })().join() === 'true,true,1.5'`, 'σταμάτησε και η δεύτερη: ξανά η πλήρης εικόνα', 20_000);
    await iremia3D(s);
    assert.deepEqual(await s.trexe(FAINETAI), [true, true, 1.5]);
    assert.equal(await s.trexe('return window.__kena || 0;'), 0, 'κανένα καρέ δεν έμεινε με σβησμένο καμβά');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});

test('μηχάνημα που το βαραίνουν τα pixel: η ανάλυση πέφτει ως το μισό όσο γυρίζει, και στη στάση γυρίζει ολόκληρη', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.stathero('#v3');
    await s.trexe('return __v3.omalaEtoima();');
    await iremia3D(s);
    await s.trexe('window.__argoAnaPixel = 500; window.__kare = [];');   // 1 → 500 ms, 0,66 → 218 ms, 0,5 → 125 ms
    const [x, y] = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width * 0.5, b.top + b.height * 0.6];`);
    const pontiki = (type, i, buttons) => s.cdp('Input.dispatchMouseEvent', { type, x: x + 60 * Math.sin(i / 5), y, button: 'left', buttons, clickCount: 1 });
    await pontiki('mousePressed', 0, 1);
    const analyseis = new Set();
    for (let i = 1; i <= 80 && !analyseis.has(0.5); i++) { await pontiki('mouseMoved', i, 1); analyseis.add((await s.trexe(FAINETAI))[2]); }
    const kare = await s.trexe('return __kare;'), seira = seiraKare(kare);
    t.diagnostic(`καρέ: ${seira}`);
    assert.deepEqual([...analyseis], [1, 0.66, 0.5], seira);
    const prwto = kare.findIndex(k => k[1] === 'ε');
    assert.ok(prwto > 0 && prwto <= 8, `ελαφριά από το καρέ ${prwto}: ${seira}`);
    await pontiki('mouseReleased', 0, 0);
    await s.perimene(`(() => { ${FAINETAI} })().join() === 'true,true,1'`, 'στη στάση: πλήρης εικόνα και ανάλυση', 20_000);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});

test('μετρητής: όλα τα περάσματα του καρέ (με ακμές, και το πέρασμα ταυτότητας) και δοκιμή σε μισή ανάλυση', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.trexe('return __v3.omalaEtoima();');
    await iremia3D(s);
    const metra = o => s.trexe(`return __v3.apodosi.metrisi({ leitourgies: ['all'], diarkeia: 500, ...${JSON.stringify(o)} });`);
    const [me] = (await metra({ misiAnalysi: true })).apotelesmata, [xoris] = (await metra({ akmes: false })).apotelesmata;
    // το ψεύτικο κτίριο: δύο όροφοι με τρία κουτιά (36 τρίγωνα)· το πέρασμα ταυτότητας ξανασχεδιάζει τα αδιαφανή (24 ανά όροφο)
    assert.equal(me.trigwna - xoris.trigwna, 48, `τρίγωνα: με ακμές ${me.trigwna}, χωρίς ${xoris.trigwna}`);
    assert.ok(xoris.trigwna >= 72, `ολόκληρο το μοντέλο (${xoris.trigwna})`);
    assert.ok(me.calls > xoris.calls, `κλήσεις: με ακμές ${me.calls}, χωρίς ${xoris.calls}`);
    assert.ok(me.misi_analysi.klimaka === 0.5 && me.misi_analysi.kare > 0 && ['pixel', 'trigwna', 'kamia'].includes(me.aitia), JSON.stringify(me));
    assert.equal(await s.trexe('return __v3.eswteriko.renderer.getPixelRatio();'), 1, 'μετά τη δοκιμή: η κανονική ανάλυση');
  } finally { await s.kleise(); }
});
