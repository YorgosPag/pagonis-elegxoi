// 3D-ΠΡΟΒ 3 στην αληθινή σελίδα, σε Chromium: η ρεαλιστική προβολή (5η θέση), με ψεύτικα δεδομένα.
// Κατά απαίτηση · χρώμα του ΥΛΙΚΟΥ από το IFC · φως περιβάλλοντος · σκιές που σέβονται κρυφά / τομές · ποιότητα · επιστροφή χωρίς ίχνη.
// Τα χρώματα διαβάζονται από τα εικονοστοιχεία της σχεδίασης, όχι από μεταβλητές του κώδικα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Ένα καρέ → εικονοστοιχεία (κρατούνται στο window.__b) και χρώματα {χρώμα: πλήθος}, κβαντισμένα ανά 8, χωρίς τη γωνία των αξόνων. */
const VOITHOI = `
  window.__xromata = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); window.__b = { b, w, h };
      const m = {}, g = 100 * renderer.getPixelRatio(); for (let i = 0; i < b.length; i += 4) { if ((i / 4) % w < g && i / 4 / w < g) continue; const k = [b[i] >> 3, b[i + 1] >> 3, b[i + 2] >> 3].join(); m[k] = (m[k] || 0) + 1; } ok(m); }); })); });
  window.__token = n => { const i = document.createElement('i'); i.style.color = 'var(' + n + ')'; document.body.append(i); const c = getComputedStyle(i).color.match(/\\d+/g).slice(0, 3).map(x => x >> 3).join(); i.remove(); return c; };
  /** Πόσα εικονοστοιχεία άλλαξαν (> 24 σε κάποιο κανάλι) από την προηγούμενη λήψη· η λήψη μένει για την επόμενη σύγκριση. */
  window.__diafora = async () => { const a = window.__b?.b; await __xromata(); const b = window.__b.b; if (!a || a.length !== b.length) return -1;
    let n = 0; for (let i = 0; i < b.length; i += 4) if (Math.abs(a[i] - b[i]) > 24 || Math.abs(a[i + 1] - b[i + 1]) > 24 || Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
  /** Τι έχει η σκηνή αυτή τη στιγμή. */
  window.__skini = () => { const { scene, renderer, FL } = __v3.eswteriko, m = [...FL.values()].flatMap(r => r.meshes);
    return { env: !!scene.environment, skiesRenderer: renderer.shadowMap.enabled, ylika: [...new Set(m.map(o => o.material.type))].join(),
      rixnoun: m.filter(o => o.castShadow).length, dexontai: m.filter(o => o.receiveShadow).length, ilios: scene.getObjectByName('realistiki-ilios')?.visible ?? null,
      fota: scene.children.filter(o => o.isLight && o.visible && o.name !== 'realistiki-ilios').length }; };`;

async function anoixe(opts = {}) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi, ...opts });
  await s.perimene(FORTOSE);
  await s.trexe(VOITHOI);
  await yp(900);
  return s;
}
const patimeno = (s, g) => s.trexe(`return [...document.querySelectorAll('${g} button[aria-pressed=true]')].map(b => b.dataset.e || b.dataset.v).join();`);
const url = async s => new URL(await s.trexe('return location.href;')).searchParams.get('emfanisi');
const eikona = s => s.trexe(`const m = await __xromata(); return { ink: m[__token('--ink')] || 0, polla: Object.entries(m).filter(e => e[1] > 30).map(e => e[0]) };`);
const kokkino = c => { const [r, g, b] = c.split(',').map(Number); return r > g + 4 && r > b + 4; };
const katastasi = s => s.trexe('return __v3.realistiki.katastasi();');
const pathitikaLathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ρεαλιστική: τίποτα πριν τη διαλέξεις · κουμπί + URL · υλικό PBR με το χρώμα του υλικού, φως περιβάλλοντος, σκιές · κλικ · επιστροφή χωρίς ίχνη', EPILOGES, async () => {
  const s = await anoixe();
  try {
    // κατά απαίτηση: ούτε φως περιβάλλοντος ούτε σκιές ούτε υλικά PBR στην προεπιλογή
    const prin = await s.trexe('return __skini();');
    assert.deepEqual(await katastasi(s), { energi: false, poiotita: null, skies: false, periballon: false, enimeroseisSkias: 0 });
    assert.deepEqual([prin.env, prin.skiesRenderer, prin.ylika, prin.rixnoun], [false, false, 'MeshLambertMaterial', 0]);
    const skiasi = await eikona(s);
    // 3D-ΑΚΜ-01: οι ακμές της σκίασης είναι πια απαλές (όχι στο χρώμα του μελανιού)· το «μελάνι» των ακμών μετριέται στις «Γραμμές»
    await s.klik('#v3emf [data-e=grammes]');
    const grammes = await eikona(s);
    await s.klik('#v3emf [data-e=skiasi]');
    assert.ok(skiasi.polla.some(kokkino) && skiasi.ink > 200, 'σκίαση: χρώμα επιπέδου και ακμές');

    await s.klik('#v3emf [data-e=realistiki]');
    assert.deepEqual([await patimeno(s, '#v3emf'), await url(s), await s.trexe('return __v3.emfanisi();')], ['realistiki', 'realistiki', 'realistiki']);
    const k = await katastasi(s);
    assert.ok(k.energi && k.periballon, 'φτιάχτηκε μόλις διαλέχτηκε');
    assert.equal(k.poiotita, 'xamili', `απόδοση με λογισμικό (${k.gpu}) → χαμηλή, χωρίς σκιές`);
    assert.equal(k.skies, false);
    const x = await s.trexe('return __skini();');
    assert.deepEqual([x.env, x.ylika, x.ilios, x.fota], [true, 'MeshStandardMaterial', true, 0], 'ένας ήλιος + περιβάλλον· τα φώτα της σκίασης σβηστά');
    assert.equal(prin.fota, 3, 'σκίαση: ημισφαιρικό + 2 κατευθυντικά');
    const real = await eikona(s);
    assert.ok(!real.polla.some(kokkino), `το χρώμα του ΥΛΙΚΟΥ (γκρι), όχι του επιπέδου (κόκκινο): ${real.polla}`);
    // χωρίς ακμές· ό,τι μένει στο χρώμα του μελανιού είναι το γέμισμα της τομής +1,00
    assert.deepEqual(await s.trexe('return [...__v3.eswteriko.FL.values()].map(r => !!r.akmes?.visible);'), [false], 'χωρίς ακμές');
    assert.ok(real.ink < grammes.ink * 0.7, `λιγότερο μελάνι από τις γραμμές (${real.ink} < ${grammes.ink})`);

    // υψηλή: σκιές, και φαίνονται (η εικόνα αλλάζει)
    await s.trexe('__v3.realistiki.poiotita("xamili"); await __xromata();');
    assert.equal(await s.trexe('return __v3.realistiki.poiotita("ypsili");'), 'ypsili');
    const d = await s.trexe('return __diafora();'), y = await s.trexe('return __skini();');
    assert.ok((await katastasi(s)).skies && y.skiesRenderer && y.rixnoun > 0 && y.dexontai > y.rixnoun, `σκιές ενεργές (${JSON.stringify(y)}), τα τζάμια δεν ρίχνουν`);
    assert.ok(d > 300, `οι σκιές φαίνονται: ${d} εικονοστοιχεία άλλαξαν`);
    assert.equal(await s.trexe('return __v3.realistiki.poiotita("kati");'), 'ypsili', 'άγνωστη τιμή: τίποτα');

    // το κλικ βρίσκει το στοιχείο
    await s.klik('#v3cuts [data-c=h]'); await s.klik('#v3top'); await yp(1200);
    await s.trexe('await __v3.epilogi.katharise();');
    await s.klik('#v3');
    assert.equal(await s.trexe(`return document.querySelector('#info .kod')?.textContent;`), 'K1.1');
    await s.trexe('await __v3.epilogi.katharise(); __v3.kamera.iso();'); await yp(1200);

    // επιστροφή: όλα όπως πριν
    await s.klik('#v3emf [data-e=skiasi]');
    const meta = await s.trexe('return __skini();');
    assert.deepEqual([meta.env, meta.skiesRenderer, meta.ylika, meta.rixnoun, meta.ilios, meta.fota], [false, false, 'MeshLambertMaterial', 0, false, 3]);
    const e = await eikona(s);
    // 3D-ΑΚΜ-01: οι ακμές της σκίασης δεν είναι πια στο χρώμα του μελανιού· ελέγχονται ως ορατές
    assert.ok(e.polla.some(kokkino), 'ξανά χρώμα επιπέδου');
    await s.trexe('await __xromata(); return 1;'); await yp(300);   // οι ακμές ανάβουν στο επόμενο καρέ
    assert.deepEqual(await s.trexe('return [...__v3.eswteriko.FL.values()].map(r => !!r.akmes?.visible);'), [true], 'ξανά ακμές');
    assert.equal((await katastasi(s)).energi, false);

    // ανανέωση με σύνδεσμο: ανοίγει κατευθείαν σε ρεαλιστική
    await s.trexe(`window.__v3 = null; setTimeout(() => { location.href = '/index.html?provoli=3d&emfanisi=realistiki'; });`); await yp(800);
    await s.perimene(FORTOSE); await yp(600);
    assert.equal(await patimeno(s, '#v3emf'), 'realistiki');
    assert.ok((await s.trexe('return __v3.realistiki.katastasi();')).energi);
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

test('σκιές: νέος χάρτης μόνο όταν αλλάζει το μοντέλο (κρυφό στοιχείο, τομή, όροφος), όχι όταν κινείται η κάμερα · θέμα · αυτόματη πτώση ποιότητας', EPILOGES, async () => {
  const s = await anoixe({ query: '?provoli=3d&emfanisi=realistiki' });
  const n = async () => { await s.trexe('await __xromata();'); return (await katastasi(s)).enimeroseisSkias; };
  try {
    await s.trexe('__v3.realistiki.poiotita("ypsili");');
    const a = await n();
    assert.ok(a >= 1, 'ο πρώτος χάρτης σκιάς');
    assert.equal(await n(), a, 'κανένα νέο καρέ χωρίς αλλαγή');
    await s.trexe('__v3.kamera.pano();'); await yp(1300);
    assert.equal(await n(), a, 'η κάμερα δεν ξαναϋπολογίζει τις σκιές');
    await s.trexe('__v3.kamera.iso();'); await yp(1300);

    // κρυφό στοιχείο: νέος χάρτης, και η εικόνα αλλάζει
    await s.trexe('await __diafora();');
    await s.trexe(`const i = __v3.stoixeia('1').findIndex(f => /ΚΟΛΩΝΑ/.test(f.n)); await __v3.epilogi.stoixeio('1', i); __v3.epilogi.krypse(); await __v3.epilogi.katharise();`);
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 1);
    const df = await s.trexe('return __diafora();'), b = await n();
    assert.ok(b > a, `κρυφό στοιχείο → νέος χάρτης σκιάς (${a} → ${b})`);
    assert.ok(df > 50, `η κολώνα και η σκιά της έφυγαν (${df})`);
    await s.trexe('__v3.epilogi.deixeOla();');
    assert.ok(await n() > b, 'ξανά ορατή → νέος χάρτης');

    // τομή: νέος χάρτης, και ακολουθεί το επίπεδο
    const c0 = await n();
    await s.klik('#v3cuts [data-c=h]');
    const c1 = await n();
    assert.ok(c1 > c0, `τομή → νέος χάρτης σκιάς (${c0} → ${c1})`);

    // όροφος: ο νέος όροφος φορτώνεται με υλικό PBR και σκιές, και ο χάρτης ξαναϋπολογίζεται
    await s.trexe(`await __v3.orofos('2', 'upto');`); await yp(900);
    const c2 = await n(), o = await s.trexe('return __skini();');
    assert.ok(c2 > c1, `όροφος → νέος χάρτης σκιάς (${c1} → ${c2})`);
    assert.equal(o.ylika, 'MeshStandardMaterial', 'και ο νέος όροφος σε ρεαλιστική');
    assert.equal(await s.trexe(`return [...__v3.eswteriko.FL.values()].every(r => r.meshes.every(m => m.receiveShadow && !!m.customDepthMaterial));`), true);

    // σκοτεινό θέμα: το ρεαλιστικό υλικό δεν παίρνει το χρώμα του επιπέδου
    await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await yp(900);
    assert.ok(!(await eikona(s)).polla.some(kokkino), 'σκοτεινό θέμα: ακόμη το χρώμα του υλικού');
    assert.equal((await s.trexe('return __skini();')).ylika, 'MeshStandardMaterial');

    // αυτόματη πτώση: συνεχής περιστροφή με το ποντίκι· όσο οι μετρήσεις της κίνησης βγαίνουν κάτω από 30 καρέ/″ → ένα επίπεδο κάτω
    await s.trexe(`window.__poiotites = []; window.__fps = []; __v3.on('poiotita', e => __poiotites.push(e)); __v3.on('apodosi', e => __fps.push(e.fps));`);
    const [x, y] = await s.trexe(`document.querySelector('#v3').scrollIntoView({ block: 'center' }); const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await s.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    // σε αργό εκτελεστή (CI) οι μετρήσεις έρχονται αργότερα: συνεχίζουμε την κίνηση ώσπου να υπάρξει μία (έως ~12″)
    for (let i = 1; i <= 220 || (i <= 750 && !(await s.trexe('return __fps.length;'))); i++) { await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + 120 * Math.sin(i / 15), y, button: 'left', buttons: 1 }); await yp(16); }
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await yp(600);
    const ep = await s.trexe('return __poiotites;'), fps = await s.trexe('return __fps;');
    assert.ok(fps.length > 0, 'μετρήθηκε η κίνηση');
    if (fps.some(f => f < 30)) assert.ok(ep.some(e => e.aytomata && e.poiotita !== 'ypsili'), `${fps} καρέ/″ → πτώση: ${JSON.stringify(ep)}`);
    else assert.deepEqual(ep, [], `${fps} καρέ/″: καμία αλλαγή`);
    assert.ok(ep.every(e => e.aytomata), 'καμία άνοδος, μόνο αυτόματες πτώσεις');
    assert.ok(ep.length <= 2, 'το πολύ ένα επίπεδο ανά 2″');
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});
